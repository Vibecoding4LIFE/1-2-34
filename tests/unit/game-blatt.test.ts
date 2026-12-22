// Rules of the games on the common sheet ("Blatt"): Straße frei!, Minigolf ...
import { describe, expect, it } from 'vitest';
import type { BlattLogic } from '../../src/games/_arena/blatt';
import { Bahn, PLANS } from '../../src/games/minigolf/bahn';
import { GolfGame, PLAY } from '../../src/games/minigolf/logic';
import { GRASS, RAIL, ROAD, ROWS, StrasseGame, Street } from '../../src/games/strasse-frei/logic';

const DT = 1 / 30, ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const LOG = !!(globalThis as { LOG_SPIELE?: boolean }).LOG_SPIELE;
type D = 1 | 2 | 3;
interface Logic extends BlattLogic { ids: string[] }
export const make: Record<string, (n: number, s?: number, d?: D) => Logic> = {
  strasse: (n, s = 1, d = 2) => new StrasseGame(ids(n), 50, 2, s, d),
  golf: (n, s = 1, d = 2) => new GolfGame(ids(n), 110, 2, s, d),
};
const MAX: Record<string, number> = { golf: 130 };
function play(g: Logic, lvl: (i: number) => D = () => 2, max = 60): Logic { let t = 0; while (!g.over && t < max) { g.ids.forEach((id, i) => { const m = g.bot(id, lvl(i)); if (m) g.input(id, m); }); g.update(DT); g.mail?.splice(0); t += DT; } return g; }

describe('blatt games', () => {
  it.each(Object.keys(make))('%s: ends in time, ranks everybody, small snapshots, repeatable, better bots win', (k) => {
    const mk = make[k], max = MAX[k] ?? 62;
    for (const d of [1, 2, 3] as const) for (const n of [2, 5, 12]) { const g = play(mk(n, 5, d), undefined, max), r = g.result(); expect(g.over).toBe(true); expect(r.placements).toHaveLength(g.ids.length); expect(r.highlights.length).toBeGreaterThan(0); expect(JSON.stringify(g.snapshot()).length).toBeLessThan(1100); if (LOG) console.log(k, 'd' + d, 'n' + n, r.placements.map((p) => p.score).join(' ')); }
    expect(play(mk(5, 9), undefined, max).result()).toEqual(play(mk(5, 9), undefined, max).result());
    let good = 0; for (let s = 1; s <= 12; s++) { const g = play(mk(4, s), (i) => (i % 2 ? 3 : 1), max); if (Number(g.result().placements[0].playerId.slice(1)) % 2) good++; } if (LOG) console.log(k, 'stark gewinnt', good, '/ 12'); expect(good).toBeGreaterThan(7);
  });
  it.each(Object.keys(make))('%s: junk input is ignored', (k) => { const g = make[k](4); for (const j of [{}, { s: 9 }, { s: 'x' }, { a: NaN, p: 1 }, { a: 1 }, { n: 1 }, { x: 1e99, y: null }, { w: -5 }, { t: 'lang'.repeat(500) }]) { g.input('p0', j); g.input('fremd', j); g.update(DT); } expect(() => JSON.stringify(g.snapshot())).not.toThrow(); expect(g.result().placements).toHaveLength(4); });
});
describe('strasse-frei', () => {
  it('streets are the same for everybody, every group ends on grass that can be passed', () => { for (let s = 1; s < 30; s++) for (const d of [1, 2, 3] as const) { const a = new Street(s, d, 2), b = new Street(s, d, 2); let run = 0; for (let l = 0; l < 120; l++) { const q = a.get(l); expect(q).toEqual(b.get(l)); run = q.t === GRASS ? 0 : run + 1; expect(run).toBeLessThan(6); if (q.t === GRASS) expect(Array.from({ length: ROWS }, (_, r) => a.solid(l, r)).filter(Boolean).length).toBeLessThan(4); if (q.item && q.t === GRASS) expect(a.solid(l, q.row)).toBe(false); } } });
  it('cars run you over, a shield saves once, the train is announced', () => {
    const g = new StrasseGame(ids(2), 50, 2, 3, 2), S = g.street; let l = 0; while (S.get(l).t !== ROAD) l++; g.lane[0] = l; g.cam = l - 5; g.y[0] = 3; g.safe[0] = 0; for (let k = 0; k < 400 && g.down[0] <= 0; k++) { g.lane[0] = l; g.cam = l - 5; g.update(DT); } expect(g.crash[0]).toBe(1);
    const h = new StrasseGame(ids(2), 50, 2, 3, 2); h.shield[0] = 1; for (let k = 0; k < 400 && h.shield[0]; k++) { h.lane[0] = l; h.y[0] = 3; h.cam = l - 5; h.update(DT); } expect(h.shield[0]).toBe(0); expect(h.crash[0]).toBe(0);
    let r = 0; while (S.get(r).t !== RAIL) r++; for (let t = 0; t < 20; t += 0.05) if (S.hit(r, 4, t)) expect(S.warned(r, t - 0.6)).toBe(true);
  });
  it('walking into somebody shoves him on, not into a tree', () => { const g = new StrasseGame(ids(2), 50, 2, 1, 2); g.lane[0] = 0; g.lane[1] = 1; g.y[0] = g.y[1] = 4; g.input('p0', { s: 0 }); g.update(DT); expect([g.lane[0], g.lane[1]]).toEqual([1, 2]); expect(g.shoves[0]).toBe(1); });
});
describe('minigolf', () => {
  it('every lane can be finished: tee, route and hole are free, strong bots get in', () => { PLANS.forEach((p, i) => { const b = new Bahn(i, 12); for (let k = 0; k < 12; k++) { const [x, y] = b.start(k); expect(b.clear(x, y - 0.01, x, y)).toBe(true); } for (const q of p.way) if (!p.pipe?.some((z) => z[0] === q[0] && z[1] === q[1])) expect(b.clear(q[0], q[1] - 0.01, q[0], q[1])).toBe(true); const g = new GolfGame(ids(4), 110, 2, 7, 2); (g.lanes as number[])[0] = i; g.lane = -1; (g as unknown as { next(): void }).next(); let t = 0; while (g.lane === 0 && t < 30) { for (const id of g.ids) { const m = g.bot(id, 3); if (m) g.input(id, m); } g.update(DT); t += DT; if (g.order.length) break; } expect(g.order.length, p.name).toBeGreaterThan(0); }); });
  it('balls never leave the lane, not even at full power', () => { PLANS.forEach((_, i) => { const b = new Bahn(i, 8); b.onHole = b.onWater = () => {}; for (let k = 0; k < 40; k++) { for (let j = 0; j < 8; j++) b.shoot(j, k * 1.3 + j, 1); for (let q = 0; q < 40; q++) b.step(); for (let j = 0; j < 8; j++) { expect(b.w.x[j]).toBeGreaterThan(0); expect(b.w.x[j]).toBeLessThan(40); expect(b.w.y[j]).toBeGreaterThan(0); expect(b.w.y[j]).toBeLessThan(18); } } }); });
  it('no second shot while rolling, water brings the ball back', () => { const g = new GolfGame(ids(2), 110, 2, 1, 2); while (g.phase !== PLAY) g.update(DT); g.input('p0', { a: 0, p: 60 }); expect(g.strokes[0]).toBe(1); g.update(DT); g.input('p0', { a: 0, p: 60 }); expect(g.strokes[0]).toBe(1); const x = g.bahn.w.x[1]; g.bahn.onWater(1); for (let k = 0; k < 30; k++) g.update(DT); expect(g.bahn.live[1]).toBe(true); expect(g.bahn.w.x[1]).toBeCloseTo(x, 1); });
});
