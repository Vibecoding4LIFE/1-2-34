import { describe, expect, it } from 'vitest';
import { dropsFor, BONUS_LIFE, BOT_WAIT, FarbGame, H, paintSplat, rowText, TANK, W } from '../../src/games/farbkampf/logic';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`), DT = 1 / 30;
const recount = (g: FarbGame) => { const a = new Array(g.owners).fill(0); g.grid.forEach((o) => { if (o) a[o - 1]++; }); return a; };
const bots = (g: FarbGame, d: (i: number) => 1 | 2 | 3) => { g.ids.forEach((id, i) => { const m = g.bot(id, d(i)); if (m) g.input(id, m); }); g.update(DT); };

describe('farbkampf', () => {
  it('a tap paints, covers others, and the area always matches the wall', () => {
    const g = new FarbGame(ids(2), null, 45, 2, 1);
    expect(g.input('p0', { n: 1, x: 50, y: 20 })).toBe(true); const a = g.area[0]; expect(a).toBeGreaterThan(30); expect(a).toBeLessThan(90);
    g.input('p1', { n: 1, x: 51, y: 20 }); expect(g.area[0]).toBeLessThan(a); expect(g.stolen[1]).toBeGreaterThan(10); expect(recount(g)).toEqual(g.area);
  });
  it('empty bucket, repeated numbers and junk do nothing; paint refills', () => {
    const g = new FarbGame(ids(2), null, 45, 2, 1);
    for (let k = 1; k <= TANK; k++) expect(g.input('p0', { n: k, x: k * 15, y: 10 })).toBe(true);
    expect(g.input('p0', { n: 9, x: 5, y: 5 })).toBe(false);
    for (let k = 0; k < 40; k++) g.update(DT);
    expect(g.input('p0', { n: 9, x: 5, y: 5 })).toBe(false); expect(g.input('p0', { n: 10, x: 5, y: 5 })).toBe(true);
    for (const m of [null, 3, {}, { n: 99 }, { n: 99, x: NaN, y: 1 }, { n: 99, x: -1, y: 1 }, { n: 99, x: 1, y: H + 1 }, { n: 1.5, x: 1, y: 1 }]) expect(g.input('p1', m)).toBe(false);
    expect(g.input('nobody', { n: 1, x: 1, y: 1 })).toBe(false);
  });
  it('bucket and roller cover a lot', () => {
    for (const k of [1, 2]) { const g = new FarbGame(ids(2), null, 45, 2, 1); g.bonus = [{ id: 1, k, x: 50, y: 20, until: 99, need: 1, fill: [] }]; g.input('p0', { n: 1, x: 51, y: 21 }); expect(g.area[0]).toBeGreaterThan(250); expect(g.bonus.length).toBe(0); expect(g.bonuses[0]).toBe(1); }
  });
  it('a bonus has to be filled, and whoever puts in the last drop gets it', () => {
    const g = new FarbGame(ids(3), null, 45, 2, 1); g.bonus = [{ id: 1, k: 1, x: 50, y: 17, until: 99, need: dropsFor(3), fill: [] }]; expect(dropsFor(3)).toBe(5);
    for (let k = 1; k <= 4; k++) g.input('p0', { n: k, x: 50, y: 17 });
    expect(g.bonus[0].fill).toEqual([0, 0, 0, 0]); expect(g.bonuses).toEqual([0, 0, 0]); expect(g.snapshot().f).toEqual(['0000']);
    g.input('p1', { n: 1, x: 90, y: 5 }); expect(g.bonus.length).toBe(1);           // a miss is no drop
    g.input('p2', { n: 1, x: 50, y: 17 }); expect(g.bonus.length).toBe(0); expect(g.bonuses).toEqual([0, 0, 1]); expect(g.area[2]).toBeGreaterThan(200);
  });
  it('12 bots: a client that loses every 3rd packet ends with the same wall, snapshots stay small', () => {
    const g = new FarbGame(ids(12), null, 45, 3, 7), mine = new Uint8Array(W * H); let last = 0, n = 0, max = 0;
    for (let t = 0; !g.over; t++) {
      bots(g, () => 3); if (t % 3) continue;
      const s = g.snapshot(); max = Math.max(max, JSON.stringify(s).length); if (++n % 3 === 0) continue;
      for (let q = 0; q < s.p.length; q += 4) if (s.p[q] > last) paintSplat(mine, { n: s.p[q], k: s.p[q + 1] & 3, x: s.p[q + 2] / 2, y: s.p[q + 3] / 2 }, (s.p[q + 1] >> 2) + 1);
      last = s.m; expect(rowText(mine, s.r)).toBe(s.g);
    }
    expect(recount(g)).toEqual(g.area); expect(max).toBeLessThan(1500);
  });
  it('harder bots win, result is deterministic, teams rank the winning side first', () => {
    const play = (team: number[] | null) => { const g = new FarbGame(ids(4), team, 45, 2, 5); while (!g.over) bots(g, (i) => (i % 2 ? 3 : 1)); return g; };
    const a = play(null).result(); expect(['p1', 'p3']).toContain(a.placements[0].playerId); expect(a.placements[0].label).toMatch(/%$/); expect(play(null).result()).toEqual(a);
    const t = play([0, 1, 0, 1]), r = t.result(); expect(t.area[1]).toBeGreaterThan(t.area[0]); expect(r.placements.slice(0, 2).map((p) => p.playerId).sort()).toEqual(['p1', 'p3']); expect(r.highlights.length).toBe(3);
  });
  it('bots leave a new bonus alone at first, so people can see it', () => {
    const g = new FarbGame(ids(2), null, 45, 2, 1, 2), aims = (until: number) => { g.bonus = [{ id: 1, k: 1, x: 50.25, y: 20.25, until, need: 5, fill: [] }]; let n = 0; for (let q = 0; q < 200; q++) { g.time = 5 + q * 0.0001; (g as unknown as { botNext: number[] }).botNext[0] = 0; const m = g.bot('p0', 3) as { x: number } | null; if (m?.x === 50.25) n++; } return n; };
    expect(aims(5 + BONUS_LIFE[1])).toBe(0);
    expect(aims(5 + BONUS_LIFE[1] - BOT_WAIT - 0.1)).toBeGreaterThan(50);
  });
});
