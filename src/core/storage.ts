// Versioned, failure-tolerant localStorage wrapper. All keys live under "1234:v1:".
// Bump VERSION to invalidate old data after incompatible changes.
const NS = '1234';
const VERSION = 'v1';
const full = (k: string) => `${NS}:${VERSION}:${k}`;

/** Session-only fallback when localStorage cannot be used at all (sandboxed frame, blocked storage):
 *  the app still remembers the profile and settings until the page is closed. */
const mem = new Map<string, string>();

export function loadJson<T>(k: string, fallback: T): T {
  try {
    let raw: string | null;
    try { raw = localStorage.getItem(full(k)); } catch { raw = mem.get(full(k)) ?? null; }
    if (raw == null) return fallback;
    const v = JSON.parse(raw) as T;
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(k: string, v: unknown): boolean {
  try {
    const raw = JSON.stringify(v);
    mem.set(full(k), raw);
    localStorage.setItem(full(k), raw);
    return true;
  } catch {
    return false; // private mode / quota
  }
}

export function removeKey(k: string): void {
  mem.delete(full(k));
  try { localStorage.removeItem(full(k)); } catch { /* ignore */ }
}

/** Merge stored data onto defaults; only keeps keys whose type matches the default's type. */
export function mergeDefaults<T extends object>(defaults: T, stored: unknown): T {
  const out = { ...defaults } as Record<string, unknown>;
  if (stored && typeof stored === 'object') {
    for (const [k, v] of Object.entries(stored as Record<string, unknown>)) {
      if (k in defaults && typeof v === typeof (defaults as Record<string, unknown>)[k]) out[k] = v;
    }
  }
  return out as T;
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function randomUuid(): string {
  try { if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID(); } catch { /* fall through */ }
  const b = new Uint8Array(16);
  for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const x = [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

let deviceIdCache: string | null = null;
/** Random anonymous id of this browser (created once, kept in localStorage). Used for leaderboards and the local group. */
export function getDeviceId(): string {
  if (deviceIdCache) return deviceIdCache;
  const saved = loadJson<string | null>('device', null);
  if (typeof saved === 'string' && UUID_V4.test(saved)) return (deviceIdCache = saved.toLowerCase());
  const fresh = randomUuid().toLowerCase();
  saveJson('device', fresh);
  return (deviceIdCache = fresh);
}
