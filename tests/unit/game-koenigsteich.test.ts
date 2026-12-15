import { describe, expect, it } from 'vitest';
import koenigsteich, { KoenigHost } from '../../src/games/koenigsteich';
import { KoenigGame, ALIVE, FALLING, GHOST, floeRadius0, decodeEntity, STRIDE } from '../../src/games/koenigsteich/logic';
import { createRng } from '../../src/core/rng';
import type { HostCtx } from '../../src/core/game-api';
import type { Player } from '../../src/core/types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const mkPlayers = (n: number): Player[] => ids(n).map((id, i) => ({ id, name: id, emoji: '🙂', color: '#00ff00', joinedAt: i, connected: true, ready: true, isBot: i > 0, muted: false, spectator: false }));
const mkCtx = (n: number, dur = 30, diff: 1 | 2 | 3 = 2): HostCtx => ({ players: mkPlayers(n), settings: {} as never, seed: 7, rng: createRng(7), durationSec: dur, difficulty: diff, speed: 2, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} });
const STEP = 1 / 30;

function play(n: number, diff: 1 | 2 | 3, dur = 40, seed = 3): KoenigGame {
  const g = new KoenigGame(ids(n), dur, 2, seed);
  let guard = 0;
  while (!g.over && guard++ < dur * 30 + 10) { for (const id of g.ids) { const i = g.bot(id, diff); if (i) g.input(id, i); } g.update(STEP); }
  return g;
}

describe('koenigsteich rules', () => {
  it('meta is valid', () => {
    const m = koenigsteich.meta;
    expect(m.id).toBe('koenigsteich'); expect(m.netMode).toBe('shared'); expect(m.maxPlayers).toBe(12); expect(m.controls.kind).toContain('joystick');
  });

  it('is deterministic for the same seed and inputs', () => {
    const a = play(8, 2, 20, 11), b = play(8, 2, 20, 11);
    expect(a.w.hash()).toBe(b.w.hash());
    expect(JSON.stringify(a.result())).toBe(JSON.stringify(b.result()));
  });

  it('players start on the floe, floe shrinks and a body past the edge falls and becomes a ghost', () => {
    const g = new KoenigGame(ids(3), 30, 2, 1);
    for (let i = 0; i < 3; i++) expect(Math.hypot(g.w.x[i], g.w.y[i])).toBeLessThan(g.radius());
    expect(g.radius(30)).toBeLessThan(g.radius(0) * 0.4);
    g.w.x[0] = g.radius() + 1; g.w.y[0] = 0;
    g.update(STEP);
    expect(g.state[0]).toBe(FALLING);
    for (let k = 0; k < 40; k++) g.update(STEP);
    expect(g.state[0]).toBe(GHOST);
    expect(g.outAt[0]).toBeGreaterThanOrEqual(0);
  });

  it('dash has a cooldown and moves faster than walking', () => {
    const g = new KoenigGame(ids(2), 30, 2, 1);
    g.w.x[0] = 0; g.w.y[0] = 0; g.w.x[1] = 8; g.w.y[1] = 0;
    for (let k = 0; k < 30; k++) g.update(STEP);   // initial cooldown over
    g.w.vx[0] = g.w.vy[0] = 0;
    g.input('p0', { x: 16, y: 0, a: 1 });
    g.update(STEP);
    expect(g.w.vx[0]).toBeGreaterThan(15);
    const cd = g.cd[0]; expect(cd).toBeGreaterThan(2);
    g.input('p0', { x: 16, y: 0, a: 2 });
    const before = g.w.vx[0];
    g.update(STEP);
    expect(g.w.vx[0]).toBeLessThanOrEqual(before + 1.5);   // second dash refused (only walking acceleration)
  });

  it('credits knock-outs, ghosts can gust and cannot win', () => {
    const g = new KoenigGame(ids(3), 30, 2, 1);
    g.lastTouch[1] = 0; g.touchT[1] = g.time;
    g.w.x[1] = g.radius() + 1; g.w.y[1] = 0;
    g.update(STEP);
    expect(g.ko[0]).toBe(1);
    for (let k = 0; k < 40; k++) g.update(STEP);
    expect(g.state[1]).toBe(GHOST);
    g.w.x[1] = g.w.x[2] + 2; g.w.y[1] = g.w.y[2]; g.w.vx[2] = 0; g.w.vy[2] = 0; g.cd[1] = 0;
    g.input('p1', { x: 0, y: 0, a: 1 });
    g.update(STEP);
    expect(g.nudges[1]).toBe(1); expect(Math.hypot(g.w.vx[2], g.w.vy[2])).toBeGreaterThan(3);
  });

  it('ends early with a single survivor, who wins; ghosts rank by fall time; ties share', () => {
    const g = new KoenigGame(ids(3), 60, 2, 1);
    g.w.x[1] = g.radius() + 1; g.update(STEP);
    for (let k = 0; k < 30; k++) g.update(STEP);
    g.w.x[2] = g.radius() + 1; g.update(STEP);
    expect(g.over).toBe(true);
    const r = g.result();
    expect(r.placements.map((p) => p.playerId)).toEqual(['p0', 'p2', 'p1']);
    expect(r.placements.map((p) => p.place)).toEqual([1, 2, 3]);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    const t = new KoenigGame(ids(3), 60, 2, 1);
    t.w.x[1] = t.radius() + 1; t.w.x[2] = t.radius() + 1; t.update(STEP);
    expect(t.result().placements.filter((p) => p.place === 2).length).toBe(2);
  });

  it('time limit ends the round; survivors tie only on equal score', () => {
    const g = new KoenigGame(ids(2), 3, 2, 1);
    for (let k = 0; k < 100; k++) g.update(STEP);
    expect(g.over).toBe(true);
    expect(g.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });

  it('bots on all difficulties play to a result, 12 players', () => {
    for (const d of [1, 2, 3] as const) {
      const g = play(12, d, 45, d);
      expect(g.over).toBe(true);
      const r = g.result();
      expect(r.placements).toHaveLength(12);
      expect(r.placements[0].place).toBe(1);
      expect(new Set(r.placements.map((p) => p.playerId)).size).toBe(12);
    }
  });

  it('smarter bots outlast clumsy ones on average', () => {
    // bot 0 plays at the tested difficulty, the other 5 at difficulty 2
    const run = (d: 1 | 3, seed: number) => {
      const g = new KoenigGame(ids(6), 40, 2, seed);
      let guard = 0;
      while (!g.over && guard++ < 1500) { for (const id of g.ids) { const i = g.bot(id, id === 'p0' ? d : 2); if (i) g.input(id, i); } g.update(STEP); }
      return g.scoreOf(0);
    };
    let lo = 0, hi = 0;
    for (let s = 1; s <= 12; s++) { lo += run(1, s); hi += run(3, s); }
    expect(hi).toBeGreaterThan(lo);
  });

  it('snapshot is small for 12 players and decodes', () => {
    const g = play(12, 2, 10, 5);
    const snap = g.snapshot();
    const size = JSON.stringify(snap).length;
    console.log('koenigsteich snapshot bytes (12 players):', size);
    expect(size).toBeLessThan(1000);
    expect(snap.e.length).toBe(12 * STRIDE);
    expect(decodeEntity(snap.e, 0).st & 3).toBeLessThanOrEqual(GHOST);
  });
});

describe('koenigsteich host adapter', () => {
  it('ignores junk input and works before start', () => {
    const h = new KoenigHost(); h.init(mkCtx(4));
    h.input('p0', { x: 16, y: 0 }); h.update(STEP);
    h.start();
    for (const junk of [null, undefined, 5, 'x', { x: 'a' }, { x: Infinity, y: 0 }, { a: 1e9 }, {}]) h.input('p0', junk);
    h.input('nobody', { x: 1, y: 1 });
    for (let k = 0; k < 10; k++) h.update(STEP);
    expect(h.isOver()).toBe(false);
    const snap = h.snapshot() as { e: number[] };
    expect(snap.e).toHaveLength(4 * STRIDE);
    expect(ALIVE).toBe(0);
  });
  it('isOver after the duration and result has all players', () => {
    const h = new KoenigHost(); h.init(mkCtx(5, 4)); h.start();
    for (let k = 0; k < 140; k++) { for (const p of ['p1', 'p2', 'p3', 'p4']) { const i = h.botInput(p, 2); if (i) h.input(p, i); } h.update(STEP); }
    expect(h.isOver()).toBe(true);
    expect(h.result().placements).toHaveLength(5);
    expect(floeRadius0(12)).toBeGreaterThan(floeRadius0(2));
  });
});
