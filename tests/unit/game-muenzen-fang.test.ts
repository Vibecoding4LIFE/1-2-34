import { describe, expect, it } from 'vitest';
import muenzen, { MuenzenHost } from '../../src/games/muenzen-fang';
import { MuenzenGame, COIN_BIG, COIN_MAGNET, COIN_SMALL, CAP, STRIDE, MAGNET_T } from '../../src/games/muenzen-fang/logic';
import { createRng } from '../../src/core/rng';
import type { HostCtx } from '../../src/core/game-api';
import type { Player } from '../../src/core/types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const mkPlayers = (n: number): Player[] => ids(n).map((id, i) => ({ id, name: id, emoji: '🙂', color: '#00ff00', joinedAt: i, connected: true, ready: true, isBot: i > 0, muted: false, spectator: false }));
const mkCtx = (n: number, dur = 30): HostCtx => ({ players: mkPlayers(n), settings: {} as never, seed: 9, rng: createRng(9), durationSec: dur, difficulty: 2, speed: 2, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} });
const STEP = 1 / 30;

function play(n: number, diff: 1 | 2 | 3, dur = 40, seed = 3, diffs?: (id: string) => 1 | 2 | 3): MuenzenGame {
  const g = new MuenzenGame(ids(n), dur, 2, seed);
  let guard = 0;
  while (!g.over && guard++ < dur * 30 + 5) { for (const id of g.ids) { const i = g.bot(id, diffs ? diffs(id) : diff); if (i) g.input(id, i); } g.update(STEP); }
  return g;
}
const clear = (g: MuenzenGame) => g.calive.fill(0);

describe('muenzen-fang rules', () => {
  it('meta', () => { expect(muenzen.meta.id).toBe('muenzen-fang'); expect(muenzen.meta.netMode).toBe('shared'); });

  it('is deterministic (seeded coins, same inputs)', () => {
    const a = play(6, 2, 20, 4), b = play(6, 2, 20, 4);
    expect(JSON.stringify(a.snapshot())).toBe(JSON.stringify(b.snapshot()));
    expect(JSON.stringify(a.result())).toBe(JSON.stringify(b.result()));
    const c = play(6, 2, 20, 5);
    expect(JSON.stringify(c.snapshot().c)).not.toBe(JSON.stringify(a.snapshot().c));
  });

  it('host decides pick-ups: touching a coin pays its value, far coins do not', () => {
    const g = new MuenzenGame(ids(2), 30, 2, 1);
    clear(g);
    g.put(COIN_SMALL, g.w.x[0] + 0.5, g.w.y[0], 0, 0); g.put(COIN_BIG, g.w.x[1] + 20, g.w.y[1], 0, 0);
    g.update(STEP);
    expect(g.coins[0]).toBe(1); expect(g.coins[1]).toBe(0);
  });

  it('magnet pulls and collects nearby coins for its duration', () => {
    const g = new MuenzenGame(ids(2), 30, 2, 1);
    clear(g);
    g.w.x[0] = 0; g.w.y[0] = 0; g.w.x[1] = 25; g.w.y[1] = 10;
    g.put(COIN_MAGNET, 0.5, 0, 0, 0);
    g.update(STEP);
    expect(g.magnet[0]).toBeCloseTo(MAGNET_T, 1);
    g.put(COIN_SMALL, 6, 3, 0, 0); g.put(COIN_BIG, -5, -4, 0, 0);
    for (let k = 0; k < 40; k++) g.update(STEP);
    expect(g.coins[0]).toBe(6);
    expect(g.magnetCoins[0]).toBe(6);
  });

  it('dash steals up to 3 coins as droppable coins, victim is immune, can not chain', () => {
    const g = new MuenzenGame(ids(2), 30, 2, 1);
    clear(g);
    for (let k = 0; k < 20; k++) g.update(STEP);
    clear(g);
    g.w.x[0] = -5; g.w.y[0] = 0; g.w.x[1] = 0; g.w.y[1] = 0; g.w.vx[0] = g.w.vy[0] = g.w.vx[1] = g.w.vy[1] = 0;
    g.coins[1] = 5;
    g.input('p0', { x: 16, y: 0, a: 1 });
    for (let k = 0; k < 8; k++) g.update(STEP);
    expect(g.coins[1]).toBe(2); expect(g.steals[0]).toBe(3);
    expect(g.coinCount()).toBeGreaterThanOrEqual(3);
    expect(g.immune[1]).toBeGreaterThan(0.5);
    g.cd[0] = 0; g.dashT[0] = 0.3;
    g.update(STEP);
    expect(g.coins[1]).toBe(2);
    g.coins[0] = 1; g.dashT[1] = 0.3; g.immune[0] = 0; g.w.x[1] = g.w.x[0] + 2; g.w.y[1] = g.w.y[0];
    g.update(STEP);
    expect(g.coins[0]).toBe(0);   // victim with fewer than 3 only loses what it has
  });

  it('crown pays its wearer and changes hands with a dash; gold rain drops coins', () => {
    const g = new MuenzenGame(ids(2), 40, 2, 1);
    while (g.time < 5.1) g.update(STEP);
    expect([...g.ctype].some((t, k) => t === 3 && g.calive[k] === 1)).toBe(true);
    g.w.x[0] = 0; g.w.y[0] = 0; g.w.x[1] = 15; g.w.y[1] = 8; g.update(STEP);
    expect(g.crown).toBe(0);
    const c0 = g.crownCoins[0]; for (let k = 0; k < 50; k++) g.update(STEP); expect(g.crownCoins[0]).toBe(c0 + 1);
    g.w.x[1] = g.w.x[0] + 2; g.w.y[1] = g.w.y[0]; g.immune[0] = 0; g.dashT[1] = 0.3; g.update(STEP);
    expect(g.crown).toBe(1);
    while (g.time < 11.2) g.update(STEP);
    expect(g.snapshot().r).toHaveLength(2);
  });

  it('dash has a cooldown and bodies stay in the arena', () => {
    const g = new MuenzenGame(ids(3), 30, 2, 1);
    for (let k = 0; k < 20; k++) g.update(STEP);
    g.input('p0', { x: 16, y: 0, a: 1 }); g.update(STEP);
    const cd = g.cd[0]; expect(cd).toBeGreaterThan(2.5);
    g.input('p0', { x: 16, y: 0, a: 2 }); g.update(STEP);
    expect(g.cd[0]).toBeLessThan(cd);
    for (let k = 0; k < 300; k++) { g.input('p0', { x: 16, y: 0 }); g.update(STEP); }
    expect(g.w.x[0]).toBeLessThanOrEqual(g.hx);
  });

  it('coin pool never exceeds its capacity and big coins appear near the last player', () => {
    const g = play(12, 2, 40, 2);
    expect(g.coinCount()).toBeLessThanOrEqual(CAP);
    const h = new MuenzenGame(ids(4), 30, 2, 1);
    clear(h); h.coins[0] = 9; h.coins[1] = 9; h.coins[2] = 9; h.coins[3] = 0; h.w.x[3] = h.hx - 5; h.w.y[3] = 0;
    let near = 0;
    for (let t = 0; t < 20; t++) { clear(h); h.spawn(COIN_BIG); const k = [...h.calive].indexOf(1); if (h.cx[k] > 0) near++; }
    expect(near).toBeGreaterThan(10);
  });

  it('result ranks by coins and ties share a place; highlights 1-3', () => {
    const g = new MuenzenGame(ids(4), 30, 2, 1);
    g.coins.set([5, 5, 2, 9]); g.steals[2] = 3;
    const r = g.result();
    expect(r.placements.map((p) => p.place)).toEqual([1, 2, 2, 4]);
    expect(r.placements[0].playerId).toBe('p3');
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    expect(r.highlights.some((h) => h.title === 'Meisterdieb' && h.playerId === 'p2')).toBe(true);
  });

  it('bots on all difficulties collect coins; sharp bots beat clumsy ones', () => {
    for (const d of [1, 2, 3] as const) { const g = play(6, d, 30, d); expect(g.over).toBe(true); expect(g.coins.reduce((a, b) => a + b, 0)).toBeGreaterThan(5); }
    let lo = 0, hi = 0;
    for (let s = 1; s <= 6; s++) {
      lo += play(5, 2, 30, s, (id) => (id === 'p0' ? 1 : 2)).coins[0];
      hi += play(5, 2, 30, s, (id) => (id === 'p0' ? 3 : 2)).coins[0];
    }
    expect(hi).toBeGreaterThan(lo);
  });

  it('snapshot < 1 KB for 12 players', () => {
    let max = 0;
    const g = new MuenzenGame(ids(12), 60, 2, 3);
    let guard = 0;
    while (!g.over && guard++ < 1800) { for (const id of g.ids) { const i = g.bot(id, 2); if (i) g.input(id, i); } g.update(STEP); if (guard % 15 === 0) max = Math.max(max, JSON.stringify(g.snapshot()).length); }
    console.log('muenzen-fang snapshot bytes (12 players, max over a round):', max);
    expect(max).toBeLessThan(1000);
    expect(g.snapshot().e.length).toBe(12 * STRIDE);
    expect(COIN_MAGNET).toBe(2);
  });
});

describe('muenzen-fang host adapter', () => {
  it('validates junk and ends after the duration', () => {
    const h = new MuenzenHost(); h.init(mkCtx(4, 3)); h.input('p0', { x: 16, y: 0 }); h.start();
    for (const j of [null, 3, 'a', { x: 'q', y: 1 }, { a: 'x' }, { x: 1e9, y: 1e9 }, []]) h.input('p0', j);
    h.input('ghost', { x: 1, y: 1 });
    for (let k = 0; k < 100; k++) { for (const p of ['p1', 'p2', 'p3']) { const i = h.botInput(p, 3); if (i) h.input(p, i); } h.update(STEP); }
    expect(h.isOver()).toBe(true);
    expect(h.result().placements).toHaveLength(4);
  });
});
