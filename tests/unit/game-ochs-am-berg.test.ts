import { describe, expect, it } from 'vitest';
import { AWAY, COUNT, CPU, GOAL, LOSS, OchsGame, PAUSE, REACH, WATCH } from '../../src/games/ochs-am-berg/logic';

const DT = 1 / 30, ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const until = (g: OchsGame, phase: number, act: () => void = () => {}) => { for (let k = 0; k < 3000 && g.phase !== phase && !g.over; k++) { act(); g.update(DT); } expect(g.phase).toBe(phase); };
const play = (n: number, diff: (i: number) => 1 | 2 | 3, seed: number, d: 1 | 2 | 3 = 2, dur = 45) => { const g = new OchsGame(ids(n), dur, 2, seed, d); while (!g.over) { g.ids.forEach((id, i) => { const m = g.bot(id, diff(i)); if (m) g.input(id, m); }); g.update(DT); } return g; };

describe('ochs-am-berg', () => {
  it('holding walks, letting go stops, whoever moves while the ox looks is sent back', () => {
    const g = new OchsGame(ids(2), 99, 2, 3); g.input('p0', { h: 1 }); g.input('p1', { h: 1 });
    until(g, COUNT); const before = g.x[1]; g.input('p1', { h: 0 }); until(g, WATCH); const y = g.x[1];
    for (let k = 0; k < 15; k++) g.update(DT);
    expect(before).toBeGreaterThan(3); expect(g.caught).toEqual([1, 0]); expect(g.x[0]).toBe(0); expect(g.x[1]).toBeCloseTo(y, 1);
  });
  it('letting go right at the turn is still in time (reaction and network)', () => {
    const g = new OchsGame(ids(2), 99, 2, 3); g.input('p0', { h: 1 }); until(g, WATCH); g.input('p0', { h: 0 }); until(g, AWAY); expect(g.caught[0]).toBe(0);
  });
  it('whoever reaches the ox gets points and is the next ox; the ox decides when to turn and may trick', () => {
    const g = new OchsGame(ids(3), 99, 2, 1); g.x[2] = GOAL - 0.1; g.input('p2', { h: 1 }); g.update(DT);
    expect(g.phase).toBe(PAUSE); expect(g.points).toEqual([0, 0, REACH]); until(g, AWAY); expect(g.ox).toBe(2); expect(g.x).toEqual([0, 0, 0]);
    g.input('p2', { h: 1, t: 1 }); expect(g.phase).toBe(AWAY);                       // too soon after turning away
    for (let k = 0; k < 30; k++) g.update(DT);
    g.input('p2', { h: 1, t: 1 }); expect(g.phase).toBe(AWAY);                       // a repeated message is no new tap
    g.input('p0', { t: 1 }); expect(g.phase).toBe(AWAY);                             // only the ox may turn
    g.input('p2', { h: 1, t: 2 }); expect(g.phase).toBe(COUNT); g.input('p2', { h: 1, t: 3 }); expect(g.phase).toBe(AWAY);
    g.input('p0', { h: 1 }); for (let k = 0; k < 30; k++) g.update(DT);
    g.input('p2', { t: 4 }); until(g, WATCH); for (let k = 0; k < 12; k++) g.update(DT);
    expect(g.points[2]).toBe(REACH + 1); expect(g.x[2]).toBe(0);
  });
  it('an idle ox turns by itself, junk input changes nothing', () => {
    const g = new OchsGame(ids(2), 99, 2, 1); g.ox = 0; g.winner = 0; until(g, WATCH);
    for (const m of [null, 3, 'x', {}, { h: 7 }, { t: 1.5 }, { t: NaN }]) g.input('p1', m);
    g.input('nobody', { h: 1 }); expect(g.hold).toEqual([false, false]);
  });
  it('harder costs more way', () => { expect(LOSS[0]).toBeLessThan(LOSS[1]); expect(LOSS[1]).toBeLessThan(LOSS[2]); });
  it('bots: legs are won on every level, the ox changes, better bots win, same seed = same result', () => {
    for (const d of [1, 2, 3] as const) for (const n of [2, 5, 12]) { const g = play(n, () => 2, 7, d); expect(g.legs).toBeGreaterThan(0); expect(g.ox).not.toBe(CPU); }
    let good = 0; for (let s = 1; s <= 12; s++) { const g = play(4, (i) => (i % 2 ? 3 : 1), s), p = g.points; if (p[1] + p[3] > p[0] + p[2]) good++; } expect(good).toBeGreaterThan(8);
    expect(play(5, () => 2, 9).result()).toEqual(play(5, () => 2, 9).result());
    const r = play(12, () => 2, 4); expect(r.result().placements).toHaveLength(12); expect(JSON.stringify(r.snapshot()).length).toBeLessThan(400);
  });
});
