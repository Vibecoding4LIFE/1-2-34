// Laser-Tanz, Farbinsel, Falsche Türen: the games on the shared running base.
import { describe, expect, it } from 'vitest';
import { DOWN, GHOST, LaufGame, OK } from '../../src/games/_arena/lauf';
import { beamDist, HEARTS, LaserGame, LINE, RING, stageAt, SWEEP } from '../../src/games/laser-tanz/logic';
import { CALL, centre, InselGame, inHex, keepOn, nearest, RUN, SINK } from '../../src/games/farbinsel/logic';
import { TuerenGame, wallX } from '../../src/games/falsche-tueren/logic';
import { goldFor, lit, MuseumGame, PLAY, ray, thingsFor } from '../../src/games/nacht-im-museum/logic';
import { VoelkerGame } from '../../src/games/papier-voelkerball/logic';

const DT = 1 / 30, ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
type D = 1 | 2 | 3;
const until = (g: InselGame, p: number) => { for (let k = 0; k < 2000 && g.phase !== p; k++) g.update(DT); expect(g.phase).toBe(p); };
const play = <T extends LaufGame>(g: T, diff: (i: number) => D = () => 2): T => { while (!g.over) { g.ids.forEach((id, i) => { const m = g.bot(id, diff(i)); if (m) g.input(id, m); }); g.update(DT); for (let i = 0; i < g.n; i++) expect(Number.isFinite(g.w.x[i] + g.w.y[i])).toBe(true); } return g; };
const make = { laser: (n: number, s = 1, d: D = 2) => new LaserGame(ids(n), 45, 2, s, d), insel: (n: number, s = 1, d: D = 2) => new InselGame(ids(n), 60, 2, s, d), tueren: (n: number, s = 1, d: D = 2) => new TuerenGame(ids(n), 45, 2, s, d), museum: (n: number, s = 1, d: D = 2) => new MuseumGame(ids(Math.max(3, n)), 100, 2, s, d), ball: (n: number, s = 1, d: D = 2) => new VoelkerGame(ids(n), 60, 2, s, d) };

describe('running base', () => {
  it.each(Object.entries(make))('%s: ends in time, everybody is ranked, small snapshots, same seed = same result, better bots win', (name, mk) => {
    for (const d of [1, 2, 3] as const) for (const n of [2, 5, 12]) { const g = play<LaufGame>(mk(n, 5, d)), r = g.result(); expect(r.placements).toHaveLength(g.n); expect(r.highlights.length).toBeGreaterThan(0); expect(JSON.stringify(g.snapshot()).length).toBeLessThan(1100); }
    expect(play<LaufGame>(mk(5, 9)).result()).toEqual(play<LaufGame>(mk(5, 9)).result());
    let good = 0; for (let s = 1; s <= 14; s++) { const g = play<LaufGame>(mk(4, s), (i) => (i % 2 ? 3 : 1)); if (Number(g.result().placements[0].playerId.slice(1)) % 2) good++; }
    expect(good).toBeGreaterThan(name === 'museum' ? 6 : 9); // museum: a lot depends on who is the guard
  }, 20000);
  it('junk input changes nothing', () => { const g = make.insel(2); for (const m of [null, 3, 'x', {}, { x: NaN, y: 2 }, { a: -1 }, { a: 1.5 }]) g.input('p0', m); g.input('nobody', { x: 16, y: 0 }); expect(g.slots[0]).toMatchObject({ sx: 0, sy: 0, a: 0 }); });
});
describe('laser-tanz', () => {
  it('announced beams are harmless, burning ones cost one heart, a hop saves, the last heart makes a ghost with an own beam', () => {
    const g = make.laser(3); const put = (t: number) => { g.beams = [{ id: 1, k: LINE, a: 0, b: 0, c: 0, t0: t, w: 0.5, l: 0.5, o: -1 }]; };
    for (let k = 0; k < 33; k++) g.update(DT);
    g.place(0, 0, 0); g.place(1, 3, 0); g.place(2, 0, 6); put(g.time); for (let k = 0; k < 13; k++) g.update(DT); expect(g.hearts).toEqual([4, 4, 4]);
    g.input('p1', { a: 1 }); for (let k = 0; k < 6; k++) g.update(DT); expect(g.hearts).toEqual([3, 4, 4]);
    g.hearts[0] = 1; g.safe[0] = 0; g.beams = []; g.place(0, 0, 0); g.beams = [{ id: 2, k: LINE, a: 0, b: 0, c: 0, t0: g.time - 1, w: 0.5, l: 2, o: -1 }]; g.update(DT); expect(g.state[0]).toBe(GHOST);
    g.beams = []; g.cd[0] = 0; g.input('p0', { a: 9 }); g.update(DT); expect(g.beams.some((b) => b.o === 0)).toBe(true);
  });
  it('sweep and ring really have a gap, the stage shrinks', () => {
    const s = { id: 1, k: SWEEP, a: 0, b: 12, c: 2, t0: 0, w: 0, l: 2, o: -1 }; expect(beamDist(s, 1, 12, 2, 0)).toBeGreaterThan(2); expect(beamDist(s, 1, 12, -5, 0)).toBeLessThan(0.1);
    const r = { id: 1, k: RING, a: 0, b: 1, c: 0.5, t0: 0, w: 0, l: 2, o: -1 }; expect(beamDist(r, 1, 12, 6.3, 0)).toBe(9); expect(beamDist(r, 1, 12, -6.3, 0)).toBe(9); expect(beamDist(r, 1, 12, 0, 6.3)).toBeLessThan(0.1);
    expect(stageAt(4, 45, 40)).toBeLessThan(stageAt(4, 45, 0) * 0.55); expect(HEARTS[0]).toBeGreaterThan(HEARTS[2]);
  });
});
describe('farbinsel', () => {
  it('islands: points outside are pulled back in, nearest finds the right one', () => { for (let k = 0; k < 7; k++) { const [x, y] = centre(k, 5); expect(nearest(x, y, 5)).toBe(k); } const [x, y] = keepOn(100, -80, 5), k = nearest(x, y, 5), [cx, cy] = centre(k, 5); expect(inHex(x - cx, y - cy, 5.01)).toBe(true); });
  it('who stands on the called island is safe, the others lose a heart and come back', () => {
    const g = make.insel(3); until(g, CALL); const safe = [0, 1, 2, 3, 4, 5, 6].findIndex((k) => g.safeMask & (1 << k)), wet = (safe + 1) % 7; g.place(0, ...centre(safe, g.a)); g.place(1, ...centre(wet, g.a)); g.place(2, ...centre(wet, g.a));
    until(g, SINK); for (let k = 0; k < 12; k++) g.update(DT); expect(g.hearts).toEqual([3, 2, 2]); expect(g.state).toEqual([OK, DOWN, DOWN]); until(g, RUN); expect(g.state).toEqual([OK, OK, OK]);
  });
  it('the called island can be reached by everybody, calls get faster', () => { for (let s = 1; s < 9; s++) { const g = make.insel(6, s); until(g, CALL); let m = 9e9; for (let k = 0; k < 7; k++) if (g.safeMask & (1 << k)) m = Math.min(m, Math.max(...g.ids.map((_, i) => Math.hypot(g.w.x[i] - centre(k, g.a)[0], g.w.y[i] - centre(k, g.a)[1])))); expect((m - g.a) / 11).toBeLessThan(g.left); } });
});
describe('falsche-tueren', () => {
  it('a painted door throws you back and is marked, a real one opens for everybody', () => {
    const g = make.tueren(2), all = [0, 1, 2, 3], real = all.find((d) => g.real[0] & (1 << d))!, fake = all.find((d) => !(g.real[0] & (1 << d)))!;
    g.place(0, wallX(0) - 4, g.doorY(fake)); g.place(1, wallX(0) - 4, g.doorY(real)); g.input('p0', { x: 16, y: 0 }); g.input('p1', { x: 16, y: 0 }); for (let k = 0; k < 24; k++) g.update(DT);
    expect(g.bonks[0]).toBe(1); expect(g.bad[0]).toBe(1 << fake); expect(g.pass).toEqual([0, 1]); expect(g.open[0]).toBe(1 << real); expect(g.stun[0]).toBeGreaterThan(0);
    g.place(0, wallX(0) - 3, g.doorY(real)); g.stun[0] = 0; for (let k = 0; k < 20; k++) g.update(DT); expect(g.pass[0]).toBe(1);
  });
  it('each wall can be passed, the phone never learns which doors are real', () => { for (const d of [1, 2, 3] as const) { const g = make.tueren(7, 3, d); g.real.forEach((m, k) => { expect(m).toBeGreaterThan(0); expect(m & g.bad[k]).toBe(0); }); expect(JSON.stringify(g.snapshot())).not.toContain('real'); } });
});
describe('nacht-im-museum', () => {
  it('light: walls block it, exhibits standing still are safe, thieves are caught, the cage can be opened, a wrong grab costs time', () => {
    expect(ray(-15, 3, 1, 0, 20)).toBeCloseTo(3); expect(lit(-15, 3, 0, -9, 3, 2)).toBe(false); expect(lit(0, 14, 0, 6, 14, 2)).toBe(true); expect(lit(0, 14, 0, -6, 14, 2)).toBe(false);
    const g = make.museum(3); while (g.phase !== PLAY) g.update(DT); const [a, b] = [0, 1, 2].filter((i) => i !== g.guard), G = g.guard; g.things.length = 0; g.w.segs = []; g.ang = 0; g.safe.fill(0); g.gold = goldFor(1, 0, 3, []).map((q) => ({ ...q, x: 30, y: 18 }));
    g.place(G, -8, 15); g.place(a, 0, 15); g.place(b, 25, 5); g.dis[a] = 0; for (let k = 0; k < 40; k++) g.update(DT); expect(g.jail[a]).toBe(0);
    g.dis[a] = -1; for (let k = 0; k < 20; k++) g.update(DT); expect(g.jail[a]).toBe(1); expect(g.points[G]).toBe(3); g.place(b, 0, -4); g.update(DT); expect(g.jail[a]).toBe(0); expect(g.points[b]).toBe(2);
    g.things.push({ x: -5.5, y: 15, k: 0 }); g.place(b, 25, 5); g.place(a, 25, -5); g.input(`p${G}`, { x: 0, y: 0, a: 1 }); g.update(DT); expect(g.stun[G]).toBeGreaterThan(1);
  });
  it('strong bots collect more than weak ones', () => { let a = 0, b = 0; for (let s = 1; s <= 8; s++) { const g = play(make.museum(6, s), (i) => (i % 2 ? 3 : 1)); g.points.forEach((p, i) => (i % 2 ? (b += p) : (a += p))); } expect(b).toBeGreaterThan(a * 1.1); });
  it('exhibits and gold stand free, everywhere the same', () => { for (let s = 1; s < 20; s++) { const t = thingsFor(s), q = goldFor(s, 1, 6, t); expect(t.length).toBeGreaterThan(16); expect(q).toHaveLength(20); expect(q).toEqual(goldFor(s, 1, 6, thingsFor(s))); } });
});
describe('papier-voelkerball', () => {
  it('a hit changes sides, a catch sends the thrower over', () => {
    const g = make.ball(2), L = g.team.indexOf(0), R = 1 - L; g.safe.fill(0); g.place(L, -5, 0); g.place(R, 8, 0); g.balls[1].hold = L; g.balls[1].age = 0; g.input(`p${L}`, { x: 0, y: 0, a: 1 }); for (let k = 0; k < 20; k++) g.update(DT); expect(g.team[R]).toBe(0); expect(g.points[L]).toBe(5); /* hit +2, set +3 */
    const h = make.ball(3), l = h.team.indexOf(0), r = h.team.indexOf(1); h.safe.fill(0); h.place(l, -5, 0); h.place(r, 8, 0); h.balls[1].hold = l; h.balls[1].age = 0; h.input(`p${l}`, { a: 1, x: 0, y: 0 }); for (let k = 0; k < 5; k++) h.update(DT); h.input(`p${r}`, { a: 1, x: 0, y: 0 }); for (let k = 0; k < 9; k++) h.update(DT); expect(h.caught[r]).toBe(1); expect(h.team[l]).toBe(1);
  });
});
