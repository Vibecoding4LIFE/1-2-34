import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { RhythmHost } from '../../src/games/rhythmus-party';
import { FUTURE_MS, GOOD_MS, LEAD_MS, MIN_GAP_MS, PERFECT_MS, WINDOW_MS, judge, makeChart, makeSong, maxScore, multiplier, parseHits, lanesFor } from '../../src/games/rhythmus-party/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 11, durationSec = 40) {
  const clock = { t: 9_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = new RhythmHost(); host.init(ctx); host.start();
  const g = host.game;
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  const toSong = (ms: number) => { const target = g.t0 + ms; if (clock.t < target) advance(target - clock.t); };
  return { host, clock, g, advance, toSong };
}

describe('rhythmus-party chart', () => {
  it('chart and song are deterministic per seed, lanes by difficulty, notes sorted and playable', () => {
    for (const d of [1, 2, 3] as const) {
      const a = makeChart(5, 60, 1, d), b = makeChart(5, 60, 1, d);
      expect(a).toEqual(b); expect(a.lanes).toBe(lanesFor(d));
      expect(a.notes.length).toBeGreaterThan(d === 1 ? 20 : 40);
      for (let i = 1; i < a.notes.length; i++) expect(a.notes[i].t - a.notes[i - 1].t).toBeGreaterThanOrEqual(200);
      for (const n of a.notes) { expect(n.lane).toBeGreaterThanOrEqual(0); expect(n.lane).toBeLessThan(a.lanes); }
    }
    expect(makeChart(5, 60, 1, 2)).not.toEqual(makeChart(6, 60, 1, 2));
    expect(makeSong(5, makeChart(5, 60, 1, 2))).toEqual(makeSong(5, makeChart(5, 60, 1, 2)));
  });
  it('a practice chart fits into 10 s including the lead-in', () => {
    const c = makeChart(1, 10, 1, 2); expect(c.notes.length).toBeGreaterThan(5);
    expect(LEAD_MS + c.notes[c.notes.length - 1].t).toBeLessThan(10_000);
  });
  it('judging windows and multiplier', () => {
    expect(judge(PERFECT_MS)).toBe('perfect'); expect(judge(-GOOD_MS)).toBe('good'); expect(judge(WINDOW_MS)).toBe('daneben'); expect(judge(WINDOW_MS + 1)).toBeNull();
    expect([multiplier(0), multiplier(9), multiplier(10), multiplier(35), multiplier(99)]).toEqual([1, 1, 2, 4, 4]);
  });
  it('parses hit lists strictly', () => {
    for (const bad of [null, {}, { k: 'h', c: 0, l: [] }, { k: 'h', c: 1, l: [[1]] }, { k: 'h', c: 1, l: [[99, 0]] }, { k: 'h', c: 1, l: [[1.5, 0]] }, { k: 'h', c: 1, l: [[1, NaN]] }, { k: 'h', c: 1, l: new Array(20).fill([0, 0]) }]) expect(parseHits(bad, 10)).toBeNull();
    expect(parseHits({ k: 'h', c: 1, l: [[1, 5]] }, 10)).toEqual({ c: 1, l: [[1, 5]] });
  });
});

describe('rhythmus-party host re-scoring', () => {
  it('a player hitting every note perfectly gets the maximum score', () => {
    const s = setup(['a', 'b']); const n = s.g.chart.notes;
    let c = 0;
    n.forEach((note, i) => { s.toSong(note.t + 5); c++; s.host.input('a', { k: 'h', c, l: [[i, note.t]] }); s.host.update(); });
    s.toSong(n[n.length - 1].t + 1500);
    s.g.finalise();
    expect(s.g.stat(0).score).toBe(maxScore(s.g.chart));
    expect(s.g.stat(0).perfect).toBe(n.length);
    expect(s.g.stat(1).score).toBe(0); expect(s.g.stat(1).miss).toBe(n.length);
  });
  it('is idempotent for resent cumulative lists and rejects duplicates', () => {
    const s = setup(['a']); const nt = s.g.chart.notes; s.toSong(nt[1].t + 20);
    const msg = { k: 'h', c: 2, l: [[0, nt[0].t], [1, nt[1].t]] };
    s.host.input('a', msg); s.host.input('a', msg); s.host.input('a', { k: 'h', c: 2, l: [[0, nt[0].t], [1, nt[1].t]] });
    s.host.input('a', { k: 'h', c: 3, l: [[1, nt[1].t]] });               // note 1 again
    s.toSong(nt[nt.length - 1].t + 3000); s.g.finalise();
    expect(s.g.stat(0).perfect).toBe(2);
    expect(s.g.stat(0).rejected).toBe(1);
  });
  it('rejects impossible timings: wrong note, future, too fast, too late, bad index', () => {
    const s = setup(['a']); const nt = s.g.chart.notes; s.toSong(nt[2].t + 10);
    s.host.input('a', { k: 'h', c: 1, l: [[0, nt[0].t + 600]] });                  // claims note 0 at a time far from it
    s.host.input('a', { k: 'h', c: 2, l: [[3, nt[3].t]] });                         // note 3 not yet reached on the host clock
    expect(s.g.stat(0).rejected).toBe(2);
    s.host.input('a', { k: 'h', c: 3, l: [[1, nt[1].t]] });
    s.host.input('a', { k: 'h', c: 4, l: [[2, nt[1].t + MIN_GAP_MS - 10]] });       // tap gap too small (also the wrong time)
    expect(s.g.stat(0).rejected).toBe(3);
    expect(FUTURE_MS).toBeLessThan(1000);
    s.host.input('a', { k: 'h', c: 99999, l: [] });                                  // absurd count jump without entries
    expect(s.g.stat(0).count).toBeLessThan(99999);
    s.host.input('zzz', { k: 'h', c: 1, l: [[0, 0]] });
  });
  it('late but in-window hit lists are still accepted, hits on settled notes are not', () => {
    const s = setup(['a']); const nt = s.g.chart.notes; s.toSong(nt[0].t + 600);
    s.host.input('a', { k: 'h', c: 1, l: [[0, nt[0].t + 20]] });
    expect(s.g.stat(0).taken.get(0)).toBe('perfect');
    s.toSong(nt[1].t + 2500);
    s.host.input('a', { k: 'h', c: 2, l: [[1, nt[1].t]] });
    expect(s.g.stat(0).taken.get(1)).toBeUndefined();
  });
  it('combo resets on a miss and multiplier grows', () => {
    const s = setup(['a']); const nt = s.g.chart.notes; let c = 0;
    for (let i = 0; i < 12; i++) { s.toSong(nt[i].t + 5); c++; s.host.input('a', { k: 'h', c, l: [[i, nt[i].t]] }); }
    s.toSong(nt[14].t + 1500); s.g.finalise();
    expect(s.g.stat(0).maxCombo).toBe(12);
    expect(s.g.stat(0).score).toBe(10 * 100 + 2 * 200);
  });
  it('snapshot for 12 players is small', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids); s.toSong(8000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(400);
  });
});

describe('rhythmus-party bots and results', () => {
  const run = (d: 1 | 2 | 3, seed: number) => {
    const ids = ['a', 'b', 'c']; const s = setup(ids, ids, d, seed, 40);
    let guard = 0; while (!s.host.isOver() && guard++ < 3000) s.advance(33);
    const res = s.host.result();
    return { s, res, total: ids.reduce((x, _, i) => x + s.g.stat(i).score, 0) };
  };
  it('bots on all difficulties: harder = higher score, hard bots rarely miss', () => {
    let e = 0, m = 0, h = 0;
    for (const seed of [1, 2]) { e += run(1, seed).total; m += run(2, seed).total; h += run(3, seed).total; }
    expect(m).toBeGreaterThan(e * 0.8); expect(h).toBeGreaterThan(e);
    const r = run(3, 3);
    expect(r.s.g.stat(0).miss).toBeLessThan(r.s.g.chart.notes.length * 0.15);
    expect(r.s.g.stat(0).rejected).toBeLessThan(3);
  });
  it('result: shape, ties share places, game ends on time', () => {
    const s = setup(['a', 'b', 'c']);
    s.advance(40_000); expect(s.host.isOver()).toBe(true);
    const res = s.host.result();
    expect(res.placements.map((p) => p.place)).toEqual([1, 1, 1]);
    expect(res.highlights.length).toBeGreaterThanOrEqual(1); expect(res.highlights.length).toBeLessThanOrEqual(3);
    const t = run(3, 5).res;
    expect(t.placements).toHaveLength(3); expect(t.placements[0].place).toBe(1);
    for (const hl of t.highlights) expect(['a', 'b', 'c']).toContain(hl.playerId);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('rhythmus-party'); expect(mod.meta.netMode).toBe('parallel'); });
});
