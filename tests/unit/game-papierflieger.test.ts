import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/papierflieger';
import { cfgFor, EV_GROUND, EV_RING, EV_STAR, EV_STORM, HZ, makeCourse, newSim, parseActions, parseReport, run, START_Y, stepSim, TOP, V_MAX, V_MIN, type Item, type Sim } from '../../src/games/papierflieger/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });
function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 4, durationSec = 45) {
  const clock = { t: 3_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 2 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = mod.createHost(); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(step / 1000); } };
  return { host, clock, advance, items: makeCourse(createRng(seed), difficulty), game: (host as any).game };
}
const cfg = cfgFor(2);
/** Regular press/release waves: `up` ticks held, `down` ticks free. */
const waves = (up: number, down: number, ticks: number): number[] => { const a: number[] = []; for (let t = down; t < ticks; t += up + down) a.push(t * 2 + 1, (t + up) * 2); return a; };
const fly = (acts: number[], items: Item[], ticks: number): Sim => { const s = newSim(); run(s, acts, 0, items, cfg, ticks); return s; };

describe('papierflieger logic', () => {
  it('course: same for the same seed, sorted, everything reachable, storms always leave a way', () => {
    for (let seed = 1; seed < 40; seed++) {
      const it_ = makeCourse(createRng(seed), 3); expect(it_).toEqual(makeCourse(createRng(seed), 3));
      it_.forEach((i, n) => { if (n) expect(i.x).toBeGreaterThanOrEqual(it_[n - 1].x); if (i.k !== 3) { expect(i.y).toBeGreaterThan(0.8); expect(i.y).toBeLessThan(TOP - 0.8); } });
      const st = it_.filter((i) => i.k === 2); expect(st.length).toBeGreaterThan(5);
      st.forEach((s, n) => { expect(Math.max(s.y, TOP - s.y) - s.w - 0.35).toBeGreaterThan(4); if (n) expect(s.x - st[n - 1].x).toBeGreaterThan(18); });
    }
    expect(makeCourse(createRng(3), 2)).not.toEqual(makeCourse(createRng(4), 2));
    expect(new Set(makeCourse(createRng(8), 2).map((i) => i.k)).size).toBe(4);
    expect(makeCourse(createRng(8), 2).at(-1)!.x).toBeGreaterThan(V_MAX * 60); // never flies out of the course
  });
  it('holding climbs and costs speed, letting go sinks and gains speed', () => {
    const up = newSim(), dn = newSim(); up.hold = 1; dn.hold = 0;
    for (let i = 0; i < 45; i++) { stepSim(up, [], cfg); stepSim(dn, [], cfg); }
    expect(up.y).toBeGreaterThan(START_Y + 1); expect(dn.y).toBeLessThan(START_Y - 1); expect(dn.vx).toBeGreaterThan(up.vx + 2);
  });
  it('always stays inside the sky and the speed limits', () => {
    for (const a of [[], [1], waves(30, 30, 3000), waves(5, 9, 3000)]) {
      const s = newSim(); let ai = 0; const items = makeCourse(createRng(9), 3);
      for (let t = 1; t < 2700; t++) { ai = run(s, a, ai, items, cfg, t); expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y).toBeLessThanOrEqual(TOP); expect(s.vx).toBeGreaterThanOrEqual(V_MIN); expect(s.vx).toBeLessThanOrEqual(V_MAX); }
    }
  });
  it('star, ring, storm and ground: each works once and does what it shows', () => {
    const go = (it_: Item[], y = START_Y, n = 90) => { const s = newSim(); s.y = y; let ev = 0; for (let i = 0; i < n; i++) { s.hold = s.y < y ? 1 : 0; ev |= stepSim(s, it_, cfg); } return { s, ev }; };
    const plain = go([]);
    const star = go([{ k: 0, x: 6, y: START_Y, w: 1 }]); expect(star.ev & EV_STAR).toBeTruthy(); expect(star.s.stars).toBe(1); expect(star.s.x).toBeGreaterThan(plain.s.x);
    const ring = go([{ k: 1, x: 6, y: START_Y, w: 1 }]); expect(ring.ev & EV_RING).toBeTruthy(); expect(ring.s.rings).toBe(1); expect(ring.s.x).toBeGreaterThan(star.s.x);
    const storm = go([{ k: 2, x: 6, y: START_Y, w: 1 }]); expect(storm.ev & EV_STORM).toBeTruthy(); expect(storm.s.hits).toBe(1); expect(storm.s.x).toBeLessThan(plain.s.x);
    expect(go([], 0.3, 200).ev & EV_GROUND).toBeTruthy();
    const lift = newSim(), none = newSim(); for (let i = 0; i < 60; i++) { stepSim(lift, [{ k: 3, x: 2, y: 0, w: 6 }], cfg); stepSim(none, [], cfg); } expect(lift.y).toBeGreaterThan(none.y + 1);
  });
  it('glides level until the first touch and never gets stuck on the meadow', () => {
    const l = newSim(); for (let i = 0; i < 80; i++) stepSim(l, [], cfg); expect(l.y).toBeCloseTo(START_Y);
    const s = newSim(); s.y = 0.2; s.vx = V_MIN; s.hold = 0; let top = 0;             // slow and low: holding after the bounce must lead back up
    for (let i = 0; i < 240; i++) { if (s.bumps) s.hold = 1; stepSim(s, [], cfg); top = Math.max(top, s.y); } expect(top).toBeGreaterThan(4);
  });
  it('doing nothing or holding all the time is worse than flying', () => {
    let nothing = 0, hold = 0, wave = 0;
    for (let seed = 1; seed <= 10; seed++) { const i = makeCourse(createRng(seed), 2); nothing += fly([], i, 45 * HZ).x; hold += fly([1], i, 45 * HZ).x; wave += fly(waves(40, 40, 45 * HZ), i, 45 * HZ).x; }
    console.log('flug', nothing / 10, hold / 10, wave / 10); expect(wave).toBeGreaterThan(nothing * 1.1); expect(wave).toBeGreaterThan(hold * 1.1);
  });
  it('parser refuses junk, spam, double presses and reordering', () => {
    expect(parseActions([21, 40, 61])).toEqual([21, 40, 61]);
    for (const bad of [[20], [21, 41], [21, 24], [41, 20], [-1], [1.5], 'x', null, new Array(1000).fill(1)]) expect(parseActions(bad)).toBeNull();
    expect(parseReport({ a: [], k: NaN })).toBeNull(); expect(parseReport({ a: [], k: 10.7 })).toEqual({ a: [], k: 10 });
  });
});

describe('papierflieger host', () => {
  it('computes the distance itself: equals the client flight, claims are ignored', () => {
    const s = setup(['a', 'b']), acts = waves(38, 42, 40 * HZ);
    for (let t = 0; t < 46_000; t += 330) { s.advance(330); const k = Math.min(45 * HZ, Math.floor((t + 330) * HZ / 1000)); s.host.input('a', { a: acts.filter((v) => v >> 1 < k), k, x: 99999 }); }
    const ref = fly(acts, s.items, 45 * HZ), a = s.host.result().placements.find((p) => p.playerId === 'a')!;
    expect(a.score).toBe(Math.floor(ref.x)); expect(a.place).toBe(1); expect(s.host.isOver()).toBe(true);
  });
  it('refuses the future, rewritten history and malformed input', () => {
    const s = setup(['a', 'f']), g = s.game; s.advance(2000);
    s.host.input('f', { a: [5000 * 2 + 1], k: 5000 }); expect(g.slots.f.acts).toHaveLength(0); expect(g.slots.f.sim.tick).toBeLessThanOrEqual(150);
    s.host.input('a', { a: [121], k: 100 }); s.host.input('a', { a: [131, 160], k: 110 }); expect(g.slots.a.acts).toEqual([121]);
    for (const bad of [null, 5, 'x', {}, { a: 'z', k: 1 }, { a: [], k: -1 }]) s.host.input('a', bad);
    s.host.input('nobody', { a: [], k: 1 }); expect(g.slots.a.acts).toEqual([121]);
  });
  it('snapshot for 12 players stays small and inside the sky; asking for the ranking changes nothing', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`), s = setup(ids, ids.slice(1)); s.advance(10_000);
    const p = (s.host.snapshot() as { p: number[] }).p; expect(p).toHaveLength(36); expect(JSON.stringify(p).length).toBeLessThan(200);
    for (let i = 0; i < 12; i++) { expect(p[i * 3]).toBeLessThan(V_MAX * 115); expect(p[i * 3 + 1]).toBeLessThanOrEqual(TOP * 10); }
    const before = JSON.stringify(s.game.slots); s.host.result(); expect(JSON.stringify(s.game.slots)).toBe(before);
  });
  it('bots: better levels fly farther and hit fewer storms, nobody just crawls', () => {
    const d: number[] = [], h: number[] = [];
    for (const diff of [1, 2, 3] as const) { let x = 0, hit = 0; for (let seed = 1; seed <= 8; seed++) { const s = setup(['b'], ['b'], diff, seed); // same course difficulty for a fair comparison
      s.game.items.splice(0, 1e9, ...makeCourse(createRng(seed), 2)); s.advance(46_000); const f = s.game.finals().b; x += f.x / 8; hit += f.hits / 8; } d.push(Math.round(x)); h.push(hit); }
    console.log('bots', d, h);
    expect(d[1]).toBeGreaterThan(d[0]); expect(d[2]).toBeGreaterThan(d[1]); expect(h[2]).toBeLessThan(h[0]); expect(d[0]).toBeGreaterThan(330);
  });
});
