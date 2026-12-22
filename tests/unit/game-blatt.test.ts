// Rules of the games on the common sheet ("Blatt"): Straße frei!, Minigolf ...
import { describe, expect, it } from 'vitest';
import type { BlattLogic } from '../../src/games/_arena/blatt';
import { pointsFor as uhrPunkte, RUN, SHOW as UHR_SHOW, SiebenGame } from '../../src/games/blinde-sieben/logic';
import { FaltGame, plan as faltPlan } from '../../src/games/faltet-sich/logic';
import { THINGS } from '../../src/games/faltet-sich/things';
import { COURT, END as RAUM_ENDE, FLY, RaumGame } from '../../src/games/raumschiff/logic';
import { KUEHLER, order, PARTS, PUMPE, SCHUB } from '../../src/games/raumschiff/parts';
import { ESCAPED, GUESSED, LAST, SpionGame, TALK, VOTE } from '../../src/games/spion/logic';
import { PLACES } from '../../src/games/spion/places';
import { spriteUrl } from '../../src/ui/floors';
import { KeksGame, Ritzer, SPEED } from '../../src/games/keks-ritzer/logic';
import { SAMPLES, SHAPES } from '../../src/games/keks-ritzer/shapes';
import { CLUE, GUESS, pointsFor as wellePunkte, WelleGame } from '../../src/games/wellenlaenge/logic';
import { SCALES } from '../../src/games/wellenlaenge/scales';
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
  keks: (n, s = 1, d = 2) => new KeksGame(ids(n), 50, 2, s, d),
  sieben: (n, s = 1, d = 2) => new SiebenGame(ids(n), 60, 2, s, d, () => 0),
  falten: (n, s = 1, d = 2) => new FaltGame(ids(n), 75, 2, s, d),
  welle: (n, s = 1, d = 2) => new WelleGame(ids(Math.max(3, n)), 150, 2, s, d, s * 77),
  raum: (n, s = 1, d = 2) => new RaumGame(ids(Math.min(8, n)), 110, 2, s, d),
  spion: (n, s = 1, d = 2) => new SpionGame(ids(Math.max(4, n)), 240, 2, s, d, s * 91),
};
const MAX: Record<string, number> = { golf: 130, sieben: 72, falten: 80, welle: 155, raum: 116, spion: 370 };
function play(g: Logic, lvl: (i: number) => D = () => 2, max = 60): Logic { let t = 0; while (!g.over && t < max) { g.ids.forEach((id, i) => { const m = g.bot(id, lvl(i)); if (m) g.input(id, m); }); g.update(DT); g.mail?.splice(0); t += DT; } return g; }

describe('blatt games', () => {
  it.each(Object.keys(make))('%s: ends in time, ranks everybody, small snapshots, repeatable, better bots win', (k) => {
    const mk = make[k], max = MAX[k] ?? 62;
    for (const d of [1, 2, 3] as const) for (const n of [2, 5, 12]) { const g = play(mk(n, 5, d), undefined, max), r = g.result(); expect(g.over).toBe(true); expect(r.placements).toHaveLength(g.ids.length); expect(r.highlights.length).toBeGreaterThan(0); expect(JSON.stringify(g.snapshot()).length).toBeLessThan(1100); if (LOG) console.log(k, 'd' + d, 'n' + n, r.placements.map((p) => p.score).join(' ')); }
    expect(play(mk(5, 9), undefined, max).result()).toEqual(play(mk(5, 9), undefined, max).result());
    let good = 0; for (let s = 1; s <= 12; s++) { const g = play(mk(4, s), (i) => (i % 2 ? 3 : 1), max); if (Number(g.result().placements[0].playerId.slice(1)) % 2) good++; } if (LOG) console.log(k, 'stark gewinnt', good, '/ 12'); expect(good).toBeGreaterThan(({ welle: 4, raum: 4, spion: 3 } as Record<string, number>)[k] ?? 7);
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
describe('keks-ritzer', () => {
  /** Follows the line exactly with speed v (units per second). */
  const trace = (shape: number, v: number, off = 0, d: D = 2) => { const z = new Ritzer(shape, d), q = SHAPES[shape].pts, h = 1 / 60; let at = 0, t = 0; const out: string[] = []; while (!z.done && !z.broken && t < 60) { t += h; z.cool(h); if (z.rest > 0) { at = z.p; continue; } at = Math.min(SAMPLES, at + (v * h * SAMPLES) / SHAPES[shape].len); const i = Math.floor(at), j = Math.min(SAMPLES, i + 1), f = at - i, r = z.move(q[i * 2] + (q[j * 2] - q[i * 2]) * f - z.x, q[i * 2 + 1] + (q[j * 2 + 1] - q[i * 2 + 1]) * f + off - z.y, h); if (r) out.push(r); } return { z, out, t }; };
  it('every shape can be scratched without a crack, too fast breaks it, beside the line breaks it', () => { SHAPES.forEach((s, i) => { expect(trace(i, 0.8).out, s.name).toEqual(['done']); expect(trace(i, SPEED[1] * 2.6).z.broken, s.name).toBe(true); expect(trace(i, 0.8, 0.4).z.broken).toBe(true); }); });
  it('the host refuses impossible progress', () => { const g = new KeksGame(ids(2), 50, 2, 1, 2); g.update(0.5); g.input('p0', { k: 0, p: SAMPLES, c: 0, b: 0 }); expect(g.k[0]).toBe(0); for (let i = 0; i < 300; i++) g.update(DT); g.input('p0', { k: 0, p: SAMPLES, c: 0, b: 0 }); expect(g.k[0]).toBe(1); });
});
describe('blinde-sieben', () => {
  it('starts with 7, the best gets the bonus, a time that does not fit the arrival is refused', () => { const g = new SiebenGame(ids(3), 60, 2, 1, 2, () => 0); expect(g.rounds[0].goal).toBe(7); expect(g.rounds.length).toBeGreaterThan(2); while (g.phase !== RUN) g.update(DT); g.input('p0', { r: 0, t: 7000 }); expect(g.press[0]).toBe(-1); while (g.t < 7.05) g.update(DT); g.input('p0', { r: 0, t: 7010 }); g.input('p1', { r: 0, t: 6500 }); expect(JSON.stringify(g.snapshot())).not.toContain('7010'); while ((g.phase as number) !== UHR_SHOW) g.update(DT); expect(g.gain[0]).toBe(uhrPunkte(10, 2) + 30); expect(g.gain[1]).toBe(uhrPunkte(500, 2)); expect(g.gain[2]).toBe(0); });
});
describe('faltet-sich', () => {
  it('every picture can be loaded', () => { for (const [n] of THINGS) expect(spriteUrl(n), n).not.toBe(''); });
  it('four different names, one is right, no picture twice', () => { for (let s = 1; s < 30; s++) { const p = faltPlan(s, 75, 2, 2); expect(new Set(p.map((b) => b.thing)).size).toBe(p.length); for (const b of p) { expect(new Set(b.options).size).toBe(4); expect(b.options).toContain(b.thing); } } expect(new Set(THINGS.map((t) => t[1])).size).toBe(THINGS.length); });
  it('one try, early is worth more, nobody sees early who was right', () => { const g = new FaltGame(ids(2), 75, 2, 1, 2); while (g.t < 1) g.update(DT); const c = g.cur.options.indexOf(g.cur.thing); g.input('p0', { r: 0, o: c }); g.input('p0', { r: 0, o: (c + 1) % 4 }); expect(g.pick[0]).toBe(c); expect((g.snapshot() as { s: number[] }).s[0]).toBe(0); while (g.t < 6) g.update(DT); g.input('p1', { r: 0, o: c }); expect(g.pts[0]).toBeGreaterThan(g.pts[1] + 20); });
});
describe('wellenlaenge', () => {
  it('scales are usable: 5 or more words between 0 and 100, both ends covered', () => { for (const s of SCALES) { expect(s.w.length).toBeGreaterThan(4); for (const [w, v] of s.w) { expect(w.length).toBeGreaterThan(1); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); } expect(Math.min(...s.w.map((q) => q[1]))).toBeLessThan(20); expect(Math.max(...s.w.map((q) => q[1]))).toBeGreaterThan(74); } });
  it('only the giver learns the target, points by distance, the giver gets the average', () => { const g = new WelleGame(ids(4), 150, 2, 1, 2, 99), v = g.giver; expect(g.mail).toHaveLength(1); expect(g.mail[0].to).toBe(`p${v}`); expect(g.phase).toBe(CLUE); expect((g.snapshot() as { z?: number }).z).toBeUndefined(); g.input(`p${(v + 1) % 4}`, { r: 0, go: 1 }); expect(g.phase).toBe(CLUE); g.input(`p${v}`, { r: 0, go: 1 }); expect(g.phase).toBe(GUESS); const T = g.target; [0, 7, 60].forEach((d, k) => g.input(`p${(v + 1 + k) % 4}`, { r: 0, x: T + (T > 50 ? -d : d), l: 1 })); expect((g.snapshot() as { z?: number }).z).toBe(T); expect([1, 2, 3].map((k) => g.gain[(v + k) % 4])).toEqual([5, wellePunkte(7, 2), 0]); expect(g.gain[v]).toBe(Math.ceil((5 + wellePunkte(7, 2)) / 3)); });
});
describe('raumschiff', () => {
  const fly = (n: number, seed = 1) => { const g = new RaumGame(ids(n), 110, 2, seed, 2); while (!g.tasks.some((t) => t)) g.update(DT); return g; };
  it('orders are always for somebody else and every value has its own text', () => { for (let s = 1; s < 12; s++) { const g = fly(4, s); for (let i = 0; i < 900 && g.phase === FLY; i++) { g.update(DT); g.tasks.forEach((t, k) => { if (t) { expect(g.owner[t.c]).not.toBe(k); expect(g.owner[t.c]).toBeGreaterThanOrEqual(0); } }); } } PARTS.forEach((p, c) => expect(new Set(p.opts.map((_, v) => order(c, v))).size).toBe(p.opts.length)); });
  it('controls really work: thrust, pump, cooler; only the owner may use them', () => { const g = fly(4), o = `p${g.owner[SCHUB]}`, x = `p${(g.owner[SCHUB] + 1) % 4}`, v = g.moving; g.input(x, { c: SCHUB, v: 2 }); expect(g.moving).toBe(v); g.input(o, { c: SCHUB, v: 2 }); expect(g.moving).toBeGreaterThan(v); g.fuel = 0; expect(g.moving).toBe(0); for (let i = 0; i < 4; i++) g.input(`p${g.owner[PUMPE]}`, { c: PUMPE, v: 0 }); expect(g.fuel).toBeGreaterThan(20); g.heat = 90; g.input(`p${g.owner[KUEHLER]}`, { c: KUEHLER, v: 0 }); for (let i = 0; i < 10; i++) g.update(DT); expect(g.heat).toBeLessThan(85); });
  it('nobody does anything: the ship breaks; the court punishes one', () => { const g = fly(4); for (let i = 0; i < 4000 && !g.over; i++) g.update(DT); expect(g.over).toBe(true); expect(g.won).toBe(false); expect(g.phase).toBe(RAUM_ENDE); const h = fly(4); h.phase = COURT as 0; h.pts[2] = 40; ['p0', 'p1', 'p3'].forEach((p) => h.input(p, { j: 2 })); h.input('p2', { j: 2 }); expect(h.guilty).toBe(-1); h.input('p2', { j: 0 }); expect(h.guilty).toBe(2); expect(h.gum[2]).toBe(true); expect(h.pts[2]).toBe(25); });
  it('a normal crew reaches the goal more often than not, a sleepy one does not', () => { const wins = (d: D) => { let w = 0; for (let s = 1; s <= 40; s++) { const g = new RaumGame(ids(4), 110, 2, s, 2); for (let i = 0; i < 5000 && !g.over; i++) { g.update(DT); if (i % 6 === 0) g.ids.forEach((p) => { const m = g.bot(p, d); if (m) g.input(p, m); }); } if (g.won) w++; } return w; }; const r = [wins(1), wins(2), wins(3)]; expect(r[1]).toBeGreaterThan(22); expect(r[2]).toBeGreaterThan(r[1]); expect(r[0]).toBeLessThan(r[1]); });
});
describe('spion', () => {
  const S = () => { const g = new SpionGame(ids(5), 240, 2, 3, 2, 12345); while (g.phase !== TALK) g.update(DT); return g; }, no = (g: SpionGame, k = 0) => g.ids.filter((_, i) => i !== g.spy)[k];
  it('places can be drawn and the snapshot never tells spy or place before the end', () => { for (const p of PLACES) expect(spriteUrl(p.pic), p.name).not.toBe(''); const g = S(), m = g.mail as { to: string; msg: { role: string; place: number } }[]; expect(m).toHaveLength(5); expect(m.filter((q) => q.msg.role === 'spy').map((q) => q.to)).toEqual([`p${g.spy}`]); expect(m.find((q) => q.msg.role === 'spy')!.msg.place).toBe(-1); expect(Object.keys(g.snapshot() as object)).not.toContain('y'); expect(Object.keys(g.snapshot() as object)).not.toContain('z'); });
  it('the spy wins with the right place, others cannot guess', () => { const g = S(); g.input(no(g), { g: g.place }); expect(g.phase).toBe(TALK); g.input(`p${g.spy}`, { g: g.place }); expect(g.end).toBe(GUESSED); expect(g.pts[g.spy]).toBe(120); });
  it('more time, vote by majority, last chance when caught, a draw lets the spy go', () => { const g = S(), t = g.talk; g.t = g.talk - 20; g.input('p0', { more: 1 }); expect(g.talk).toBe(t + 30); ['p0', 'p1', 'p2'].forEach((p) => g.input(p, { ready: 1 })); expect(g.phase).toBe(VOTE); g.ids.forEach((p, i) => g.input(p, { v: i === g.spy ? (i + 1) % 5 : g.spy })); expect(g.phase).toBe(LAST); const h = S(); ['p0', 'p1', 'p2'].forEach((p) => h.input(p, { ready: 1 })); h.ids.forEach((p, i) => h.input(p, { v: (i + 1) % 5 })); expect(h.end).toBe(ESCAPED); });
});
