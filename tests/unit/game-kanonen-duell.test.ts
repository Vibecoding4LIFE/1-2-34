import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { DuelHost } from '../../src/games/kanonen-duell';
import { A_MAX, ROWS, groundTime, landingX, parseAim, resolveFlight, ringLength, shellAt, towerX, windFor, wrap } from '../../src/games/kanonen-duell/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 7, durationSec = 75) {
  const clock = { t: 1_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = new DuelHost(); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  const toAim = () => { while (host.game.phase !== 'aim') advance(33); };
  return { host, clock, advance, toAim, g: host.game };
}

describe('kanonen-duell physics', () => {
  it('is deterministic and the ring wraps', () => {
    const hp1 = [6, 6, 6, 6], hp2 = [6, 6, 6, 6];
    const shots = [{ si: 0, a: 40, p: 80 }, { si: 2, a: 140, p: 90 }];
    expect(resolveFlight(shots, hp1, 10)).toEqual(resolveFlight(shots, hp2, 10));
    expect(windFor(5, 3)).toBe(windFor(5, 3));
    expect(Math.abs(windFor(5, 1))).toBeLessThanOrEqual(35);
    expect(wrap(470, 480)).toBe(-10);
    expect(ringLength(12)).toBe(1200); expect(ringLength(2)).toBe(480);
  });
  it('a computed landing x really hits the neighbour tower', () => {
    const n = 4, hp = [ROWS, ROWS, ROWS, ROWS];
    const m = { x: towerX(0, n), y: ROWS * 22 + 8 };
    let best = { a: 45, p: 50, e: 1e9 };
    for (let a = 5; a <= 85; a++) for (let p = 30; p <= 100; p++) { const e = Math.abs(landingX(m, { a, p }, 0) - towerX(1, n)); if (e < best.e) best = { a, p, e }; }
    const r = resolveFlight([{ si: 0, a: best.a, p: best.p }], hp, 0);
    expect(r.out[0].hit).toBe(1); expect(hp[1]).toBe(ROWS - 1); expect(r.dmg[0]).toBe(1);
    expect(shellAt(m, { a: 45, p: 100 }, 0, groundTime(m, { a: 45, p: 100 })).y).toBeCloseTo(0, 5);
  });
  it('destroyed towers stop absorbing shells and kills are credited', () => {
    const hp = [ROWS, 1, ROWS, ROWS], n = 4; const m = { x: towerX(0, n), y: ROWS * 22 + 8 };
    let best = { a: 45, p: 50, e: 1e9 };
    for (let a = 5; a <= 85; a++) for (let p = 30; p <= 100; p++) { const e = Math.abs(landingX(m, { a, p }, 0) - towerX(1, n)); if (e < best.e) best = { a, p, e }; }
    const r = resolveFlight([{ si: 0, a: best.a, p: best.p }], hp, 0);
    expect(hp[1]).toBe(0); expect(r.kills[0]).toBe(1); expect(r.out[0].kill).toBe(true);
  });
  it('own tower is never hit', () => {
    const hp = [ROWS, ROWS]; const r = resolveFlight([{ si: 0, a: 90, p: 40 }], hp, 0);
    expect(r.out[0].hit).toBe(-1); expect(hp[0]).toBe(ROWS);
  });
});

describe('kanonen-duell host validation', () => {
  it('parses aims strictly', () => {
    for (const bad of [null, 1, {}, { r: 0, a: 40, p: 50 }, { r: 1, a: 3, p: 50 }, { r: 1, a: 40, p: 5 }, { r: 1, a: 40.5, p: 50 }, { r: 1, a: A_MAX + 1, p: 50 }, { r: 1, a: 40, p: 'x' }]) expect(parseAim(bad)).toBeNull();
    expect(parseAim({ r: 2, a: 40, p: 50, f: 1 })).toEqual({ r: 2, a: 40, p: 50, f: true });
  });
  it('only accepts aims for the current round inside the aim window, from living players, and locks after fire', () => {
    const s = setup(['a', 'b', 'c']); s.toAim();
    const r = s.g.round;
    s.host.input('a', { r: r + 1, a: 60, p: 70, f: 0 });
    expect(s.g.stat(0).aim).toBeNull();
    s.host.input('a', { r, a: 60, p: 70, f: 0 }); expect(s.g.stat(0).aim).toEqual({ a: 60, p: 70 });
    s.host.input('a', { r, a: 61, p: 71, f: 1 }); expect(s.g.stat(0).aim).toEqual({ a: 61, p: 71 });
    s.host.input('a', { r, a: 10, p: 10, f: 0 }); expect(s.g.stat(0).aim).toEqual({ a: 61, p: 71 });
    s.host.input('nobody', { r, a: 60, p: 70, f: 0 });
    s.advance(8000);
    s.host.input('b', { r, a: 60, p: 70, f: 0 });
    expect(s.g.stat(1).aim === null || s.g.phase !== 'aim').toBe(true);
    expect(s.g.phase).not.toBe('aim');
  });
  it('ends the aim window early when everybody locked, resolves, and reports a small snapshot', () => {
    const s = setup(['a', 'b']); s.toAim(); const r = s.g.round;
    s.advance(1600);
    s.host.input('a', { r, a: 45, p: 80, f: 1 }); s.host.input('b', { r, a: 135, p: 80, f: 1 });
    s.advance(100);
    expect(['fly', 'cool']).toContain(s.g.phase);
    const snap = s.host.snapshot() as any;
    expect(snap.sh).toHaveLength(2);
    expect(s.g.hp.reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(2 * ROWS);
  });
  it('snapshot for 12 players stays small', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids, 2); s.toAim(); s.advance(8000);
    const bytes = JSON.stringify(s.host.snapshot()).length;
    expect(bytes).toBeLessThan(900);
  });
});

describe('kanonen-duell bots and results', () => {
  function hitsOf(difficulty: 1 | 2 | 3, seed: number): number {
    const ids = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5'];
    const s = setup(ids, ids, difficulty, seed, 120);
    let guard = 0; while (!s.host.isOver() && guard++ < 6000) s.advance(100);
    return ids.reduce((x, _, i) => x + s.g.stat(i).hits, 0);
  }
  it('bots on all three difficulties play to the end; hard bots hit more than easy ones', () => {
    let e = 0, m = 0, h = 0;
    for (const seed of [1, 2, 3]) { e += hitsOf(1, seed); m += hitsOf(2, seed); h += hitsOf(3, seed); }
    expect(h).toBeGreaterThan(e); expect(m).toBeGreaterThanOrEqual(e);
  });
  it('game ends within the nominal time plus the announced extra time, and result has the right shape', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const s = setup(ids, ids, 2, 4, 40);
    let guard = 0; let maxExtra = 0;
    while (!s.host.isOver() && guard++ < 4000) { s.advance(33); maxExtra = Math.max(maxExtra, s.host.extraTimeSec()); }
    expect(s.host.isOver()).toBe(true);
    expect(maxExtra).toBeLessThanOrEqual(30);
    const res = s.host.result();
    expect(res.placements).toHaveLength(4);
    expect(res.placements[0].place).toBe(1);
    expect(res.highlights.length).toBeGreaterThanOrEqual(1); expect(res.highlights.length).toBeLessThanOrEqual(3);
    for (const hl of res.highlights) expect(ids).toContain(hl.playerId);
  });
  it('ties share a place and the next place skips', () => {
    const s = setup(['a', 'b', 'c']);
    const res = s.host.result(); // nobody shot: all have identical score
    expect(res.placements.map((p) => p.place)).toEqual([1, 1, 1]);
    s.g.hp[2] = 3;  // c is worse
    expect(s.host.result().placements.map((p) => p.place)).toEqual([1, 1, 3]);
  });
  it('is over when one tower is left', () => {
    const s = setup(['a', 'b', 'c']); s.toAim(); s.g.hp[1] = 0; s.g.hp[2] = 0;
    s.advance(10000);
    let guard = 0; while (!s.host.isOver() && guard++ < 400) s.advance(100);
    expect(s.host.isOver()).toBe(true);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('kanonen-duell'); expect(mod.meta.maxPlayers).toBe(12); });
});
