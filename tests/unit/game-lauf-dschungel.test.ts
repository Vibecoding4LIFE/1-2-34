import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/lauf-dschungel';
import { ACT_JUMP, ACT_SLIDE, HZ, actDistance, wantsSecondJump, cfgFor, makeObstacles, maxDistance, newSim, parseActions, parseReport, replay, simSpeed, stepSim } from '../../src/games/lauf-dschungel/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 4, durationSec = 60) {
  const clock = { t: 3_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 2 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = mod.createHost(); host.init(ctx); host.start();
  const cfg = cfgFor(2), obs = makeObstacles(createRng(seed), difficulty, cfg);
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(step / 1000); } };
  return { host, clock, advance, obs, cfg, game: (host as any).game };
}

/** Perfect-run action list generated with the same lookahead as a flawless player (searches the best tick for each obstacle). */
function perfectActions(obs: ReturnType<typeof makeObstacles>, cfg: ReturnType<typeof cfgFor>, ticks: number): number[] {
  const acts: number[] = []; const s = newSim(); let planned = -1;
  while (s.tick < ticks) {
    let act = 0;
    const o = obs[s.oi];
    if (o && planned !== s.oi) {
      const v = simSpeed(s, cfg), d = o.x - s.x, ideal = actDistance(o.type, v);
      if (d <= Math.max(0.4, ideal)) { act = o.type === 1 ? ACT_SLIDE : ACT_JUMP; planned = s.oi; acts.push(s.tick * 4 + act); }
    }
    if (!act && o?.type === 3 && planned === s.oi && wantsSecondJump(s)) { act = ACT_JUMP; acts.push(s.tick * 4 + act); }
    stepSim(s, obs, cfg, act);
  }
  return acts;
}

describe('lauf-dschungel logic', () => {
  it('level is deterministic per seed and spaced for reaction', () => {
    const cfg = cfgFor(2);
    expect(makeObstacles(createRng(3), 2, cfg)).toEqual(makeObstacles(createRng(3), 2, cfg));
    expect(makeObstacles(createRng(3), 2, cfg)).not.toEqual(makeObstacles(createRng(4), 2, cfg));
    const o = makeObstacles(createRng(8), 3, cfg);
    expect(o[0].x).toBeGreaterThanOrEqual(20);
    for (let i = 1; i < o.length; i++) expect(o[i].x - (o[i - 1].x + o[i - 1].w)).toBeGreaterThanOrEqual(8);
    expect(new Set(o.map((x) => x.type)).size).toBe(4);
  });
  it('running without input crashes into the first obstacle and slows down but keeps going', () => {
    const { obs, cfg } = setup(['a']);
    const s = replay([], obs, cfg, 20 * HZ);
    expect(s.crashes).toBeGreaterThan(0); expect(s.x).toBeGreaterThan(40);
    expect(s.x).toBeLessThanOrEqual(maxDistance(cfg, 20));
  });
  it('a flawless action list clears 400 m without a crash; jump over stone, slide under log, double jump works', () => {
    const { obs, cfg } = setup(['a']);
    const acts = perfectActions(obs, cfg, 50 * HZ);
    const s = replay(acts, obs, cfg, 50 * HZ);
    expect(s.crashes).toBe(0); expect(s.x).toBeGreaterThan(250);
    const j = newSim(); stepSim(j, [], cfg, ACT_JUMP); for (let i = 0; i < 8; i++) stepSim(j, [], cfg, 0); const h1 = j.y; stepSim(j, [], cfg, ACT_JUMP); for (let i = 0; i < 10; i++) stepSim(j, [], cfg, 0);
    expect(j.y).toBeGreaterThan(h1); expect(j.jumps).toBe(2);
  });
  it('action parser rejects junk, spam and reordering', () => {
    expect(parseActions([4 * 10 + 1, 4 * 20 + 2])).toEqual([41, 82]);
    for (const bad of [[4 * 10 + 1, 4 * 11 + 1], [10, 5], [-1], [1.5], [4 * 10 + 3], 'x', null, new Array(800).fill(1)]) expect(parseActions(bad as any)).toBeNull();
    expect(parseReport({ a: [], k: NaN })).toBeNull(); expect(parseReport({ a: [], k: 10 })).toEqual({ a: [], k: 10 });
  });
});

describe('lauf-dschungel host', () => {
  it('replays accepted actions: distance equals the reference simulation, claimed distance is ignored', () => {
    const s = setup(['a', 'b']);
    const acts = perfectActions(s.obs, s.cfg, 40 * HZ);
    s.advance(41_000);
    s.host.input('a', { a: acts, k: 40 * HZ, x: 99999, d: 99999 });
    s.advance(20_000);
    const ref = replay(acts, s.obs, s.cfg, 60 * HZ);
    const res = s.host.result();
    const a = res.placements.find((p) => p.playerId === 'a')!;
    expect(a.score).toBe(Math.floor(ref.x));
    expect(a.score).toBeLessThan(maxDistance(s.cfg, 60) + 1);
    expect(a.place).toBe(1);
  });
  it('rejects future-stamped actions, rewritten history, spam and malformed input', () => {
    const s = setup(['a', 'f']); const g = s.game;
    s.advance(2000);                                                  // host tick ~120
    s.host.input('f', { a: [4 * 5000 + 1], k: 5000 });                // far in the future
    expect(g.slots.f.acts).toHaveLength(0);
    expect(g.slots.f.sim.tick).toBeLessThanOrEqual(120 + 30);         // a lying tick cannot push the committed sim ahead of the host clock
    s.host.input('a', { a: [4 * 60 + 1], k: 100 });
    expect(g.slots.a.acts).toEqual([4 * 60 + 1]);
    s.host.input('a', { a: [4 * 61 + 2, 4 * 80 + 1], k: 110 });       // rewrites the stored prefix
    expect(g.slots.a.acts).toEqual([4 * 60 + 1]);
    s.host.input('a', { a: [4 * 60 + 1, 4 * 61 + 1], k: 110 });       // 1 tick later = spam
    expect(g.slots.a.acts).toEqual([4 * 60 + 1]);
    for (const bad of [null, 5, 'x', {}, { a: 'z', k: 1 }, { a: [], k: -1 }]) s.host.input('a', bad);
    expect(g.slots.a.acts).toHaveLength(1);
  });
  it('snapshot carries committed positions bounded by the speed curve (12 players stay small)', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`); const s = setup(ids, ids.slice(1), 2);
    s.advance(10_000);
    const snap = s.host.snapshot() as { x: number[]; s: number };
    expect(snap.x).toHaveLength(12);
    for (const x of snap.x) expect(x / 10).toBeLessThanOrEqual(maxDistance(s.cfg, 10 + 1.5) + 1);
    expect(JSON.stringify(snap).length).toBeLessThan(160);
  });
  it('bots on all difficulties run; harder bots get farther on average and crash less', () => {
    const d: number[] = [], c: number[] = [];
    for (const diff of [1, 2, 3] as const) {
      let dist = 0, cr = 0;
      for (let seed = 1; seed <= 4; seed++) {
        const s = setup(['b'], ['b'], diff, seed); s.advance(61_000);
        const r = s.host.result(); dist += r.placements[0].score; cr += s.game.slots.b.sim.crashes;
      }
      d.push(dist / 4); c.push(cr / 4);
    }
    expect(d[0]).toBeGreaterThan(60);
    expect(d[2]).toBeGreaterThan(d[0]); expect(c[2]).toBeLessThan(c[0]);
  });
  it('isOver after the round, ties share a place, result shape', () => {
    const s = setup(['a', 'b', 'c'], [], 2, 9, 20);
    expect(s.host.isOver()).toBe(false);
    s.advance(21_000);
    expect(s.host.isOver()).toBe(true);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3);
    expect(r.placements.map((p) => p.place)).toEqual([1, 1, 1]);      // identical no-input runs
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    for (const h of r.highlights) expect(['a', 'b', 'c']).toContain(h.playerId);
  });
});
