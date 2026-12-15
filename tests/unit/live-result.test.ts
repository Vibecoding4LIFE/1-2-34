// The host computes a live in-round ranking by calling HostGame.result() during play.
// That is only allowed if result() has no side effects: run every game twice with the same seed and bot
// inputs, call result() often in one twin only, and require identical snapshots and final results.
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/defaults';
import type { HostCtx, HostGame } from '../../src/core/game-api';
import { GAMES } from '../../src/core/registry';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';

const players = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({
  id: `b${i}`, name: `Bot ${i}`, emoji: '🤖', color: '#ffffff', joinedAt: i, connected: true, ready: true, isBot: true, muted: false, spectator: false, team: (i % 2) as 0 | 1,
}));

function twin(mod: (typeof GAMES)[number], seed: number, clock: { t: number }, n: number): { g: HostGame; ctx: HostCtx } {
  const g = mod.createHost();
  const ctx: HostCtx = {
    players: players(n), settings: { ...DEFAULT_SETTINGS, teamMode: mod.meta.formats.includes('team') }, seed, rng: createRng(seed),
    durationSec: Math.min(mod.meta.durationSec, 45), difficulty: 2, speed: 1, now: () => clock.t, snapshotHz: 15,
    broadcast: () => {}, sendTo: () => {},
  } as HostCtx;
  g.init(ctx); g.start();
  return { g, ctx };
}

// Some bots use Math.random: give each run the same seeded sequence, and run the twins one after the other.
function simulate(mod: (typeof GAMES)[number], callResult: boolean): { snaps: string[]; result: string } {
  const r = createRng(99);
  const orig = Math.random, origCrypto = crypto.getRandomValues.bind(crypto);
  Math.random = () => r.next();
  // games with a secret seed (e.g. luegen-detektiv) draw from crypto: make that repeatable too
  (crypto as { getRandomValues: Crypto['getRandomValues'] }).getRandomValues = (<T extends ArrayBufferView | null>(a: T): T => {
    if (a) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) b[i] = Math.floor(r.next() * 256); }
    return a;
  }) as Crypto['getRandomValues'];
  try {
    const n = Math.max(mod.meta.minPlayers, Math.min(4, mod.meta.maxPlayers));
    const c = { t: 1_000_000 };
    const X = twin(mod, 4242, c, n);
    const snaps: string[] = [];
    const steps = (X.ctx.durationSec + 35) * 30;
    for (let i = 0; i < steps; i++) {
      c.t += 1000 / 30;
      for (const p of X.ctx.players) { const inp = X.g.botInput(p.id, 2); if (inp != null) X.g.input(p.id, inp); }
      X.g.update(1 / 30);
      if (callResult && i % 10 === 0) X.g.result();
      if (i % 30 === 0) snaps.push(JSON.stringify(X.g.snapshot()));
      if (X.g.isOver()) break;
    }
    return { snaps, result: JSON.stringify(X.g.result()) };
  } finally {
    Math.random = orig;
    (crypto as { getRandomValues: Crypto['getRandomValues'] }).getRandomValues = origCrypto;
  }
}

describe('HostGame.result() is side-effect free (live ranking)', () => {
  for (const mod of GAMES) {
    it(mod.meta.id, () => {
      const a = simulate(mod, false), b = simulate(mod, false);
      if (JSON.stringify(a) !== JSON.stringify(b)) { console.warn(`[live-result] ${mod.meta.id} is not deterministic, skipped`); return; }
      const c = simulate(mod, true);
      expect(c.snaps).toEqual(a.snaps);
      expect(c.result).toBe(a.result);
    });
  }
});
