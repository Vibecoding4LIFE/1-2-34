// Registers the offline service worker (public/sw.js) - only in production builds, over https or localhost,
// never inside an iframe and not under automated browsers (so tests are not affected). ?sw=1 forces it for checks.
export function registerServiceWorker(): void {
  try {
    if (!('serviceWorker' in navigator)) return;
    const force = new URLSearchParams(location.search).get('sw') === '1';
    if (!import.meta.env.PROD && !force) return;
    if (window.top !== window.self) return;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
    if (navigator.webdriver && !force) return;
    window.addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
  } catch { /* offline start is a nice-to-have */ }
}
