// 1-2-34 service worker. The page itself: network first (a new deploy is picked up immediately), cache as fallback.
// Files in assets/ carry a hash in their name and never change: cache first, so the second visit starts at once.
// Supabase / WebRTC traffic and everything cross-origin is never touched.
const CACHE = 'p4-v2', FILES = 'p4-dateien', MOST = 900;
const SHELL = './';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(SHELL, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== FILES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/** Old deploys leave files behind: the oldest go first. */
let since = 0;
const keep = async (req, res) => {
  const c = await caches.open(FILES); await c.put(req, res);
  if (++since % 60 === 0) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MOST))) await c.delete(k); }
};
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(SHELL, copy)); }
        return res;
      }).catch(() => caches.match(SHELL).then((r) => r || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }))),
    );
  } else if (u.pathname.includes('/assets/') && !req.headers.has('range')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.status === 200) { const copy = res.clone(); e.waitUntil(keep(req, copy).catch(() => {})); } return res; })));
  }
});
