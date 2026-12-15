// Picks the session implementation: the mock (?mock=1, or when the real net layer cannot be loaded)
// or the real room layer (src/net/room.ts -> createSessionFactory).
// import.meta.glob keeps the build working even while room.ts does not exist yet.
import type { SessionFactory } from './net/session-api';
import { createMockFactory } from './net/mock-session';

const real = import.meta.glob<{ createSessionFactory: () => SessionFactory }>('./net/room.ts');

export const isMock = (): boolean => new URLSearchParams(location.search).get('mock') === '1';

/** Offline build (`npm run build:offline`): no network at all, one device, the real engine against bots.
 *  Used for sandboxed hosts (e.g. a Claude artifact) that block Supabase and WebRTC. */
export const isOffline = (): boolean => import.meta.env.VITE_OFFLINE === '1';

export async function getSessionFactory(): Promise<SessionFactory> {
  if (isOffline() && !isMock()) {
    const [{ createSessionFactory }, { MemoryBus }] = await Promise.all([import('./net/room'), import('./net/memory-transport')]);
    const bus = new MemoryBus();
    return createSessionFactory({ transport: (me) => bus.transport(me) });
  }
  if (!isMock()) {
    const load = real['./net/room.ts'];
    if (load) {
      try { return (await load()).createSessionFactory(); } catch (e) { console.warn('[app] real net layer failed to load, using mock', e); }
    } else console.warn('[app] src/net/room.ts not found, using mock');
  }
  return createMockFactory();
}
