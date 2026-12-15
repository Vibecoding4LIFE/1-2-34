import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { ShowdownHost } from '../../src/games/showdown';
import {
  ANNOUNCE_MS, CHAOS_N, REACT_MIN_MS, SAMPLE_MS, chaosPrompts, circleAt, flashPlan, memLen, memPalette, memSequence, memShowMs, parseMsg, pathParams, radiusFor, stagePts, taskStart, timeline, totalMs,
} from '../../src/games/showdown/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 21, durationSec = 70, secret = 77) {
  const clock = { t: 3_000_000 };
  const events: any[] = [];
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const, now: () => clock.t, snapshotHz: 10, broadcast: (e: unknown) => events.push(e), sendTo: () => {} } as HostCtx;
  const host = new ShowdownHost(secret); host.init(ctx); host.start();
  const g = host.game, t0 = g.t0;
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  const to = (e: number) => { if (clock.t - t0 < e) advance(e - (clock.t - t0)); };
  return { host, clock, g, t0, advance, to, events };
}

describe('showdown timeline and content', () => {
  it('fits the duration; practice is a short two-stage version', () => {
    for (const d of [40, 70, 120]) { const tl = timeline(d); expect(totalMs(tl)).toBeLessThanOrEqual(d * 1000 + (d < 60 ? 5000 : 1500)); expect(tl.task).toBeGreaterThanOrEqual(8000); expect(tl.task).toBeLessThanOrEqual(15000); expect(tl.stages).toEqual([0, 1, 2, 3]); }
    const p = timeline(10); expect(p.stages).toEqual([0, 2]); expect(totalMs(p)).toBeLessThan(10_800);
  });
  it('asks for extra time only when the duration setting is shorter than the minimum playable length', () => {
    expect(setup(['a'], [], 2, 1, 70).host.extraTimeSec()).toBeLessThan(1);
    const e = setup(['a'], [], 2, 1, 40).host.extraTimeSec(); expect(e).toBeGreaterThan(3); expect(e).toBeLessThanOrEqual(30);
  });
  it('content is deterministic and valid', () => {
    expect(flashPlan(5, timeline(70))).toEqual(flashPlan(5, timeline(70)));
    for (const f of flashPlan(9, timeline(70))) { expect(f.at - f.announce).toBe(ANNOUNCE_MS); expect(f.at + 1500).toBeLessThanOrEqual(timeline(70).task); }
    expect(flashPlan(1, timeline(10))).toHaveLength(1); expect(flashPlan(1, timeline(70))).toHaveLength(3);
    expect(memSequence(3, 2)).toEqual(memSequence(3, 2)); expect(memSequence(3, 3)).toHaveLength(memLen(3));
    for (const s of memSequence(8, 1)) expect(s).toBeLessThan(memPalette(1));
    const a = chaosPrompts(4, 2), b = chaosPrompts(4, 2); expect(a).toEqual(b); expect(a).toHaveLength(CHAOS_N);
    for (const p of a) { expect(p.answer).toBeGreaterThanOrEqual(0); expect(p.answer).toBeLessThan(4); if (p.kind === 1) expect(p.answer).toBe(3 - p.sym); if (p.kind === 3) expect(p.answer).toBe(p.word); }
    const pp = pathParams(5, 2), r = radiusFor(2);
    for (let t = 0; t < 15000; t += 250) { const c = circleAt(pp, r, t); expect(c.x).toBeGreaterThanOrEqual(r); expect(c.x).toBeLessThanOrEqual(1000 - r); expect(c.y).toBeGreaterThanOrEqual(r); expect(c.y).toBeLessThanOrEqual(1000 - r); }
  });
  it('stage points by place; parses messages strictly', () => {
    expect([stagePts(1), stagePts(2), stagePts(8)]).toEqual([10, 7, 0]);
    for (const bad of [null, {}, { k: 'r', i: 9, t: 1 }, { k: 'm', s: [], t: 1 }, { k: 'm', s: [9], t: 1 }, { k: 'g', n: 0, p: [1, 2, 3] }, { k: 'g', n: 0, p: [1, 2000] }, { k: 'c', a: [4], t: 1 }, { k: 'x' }]) expect(parseMsg(bad)).toBeNull();
    expect(parseMsg({ k: 'c', a: [0, 3], t: 5 })).toEqual({ k: 'c', a: [0, 3], t: 5 });
  });
});

describe('showdown host validation', () => {
  it('reaction: first tap counts, <130 ms is a false start, before announcement rejected', () => {
    const s = setup(['a', 'b', 'c']); const { g } = s; const ts = taskStart(g.tl, 0);
    const f0 = g.flashes[0], T = s.t0 + ts + f0.at;
    s.to(ts + f0.announce + 20);
    expect(s.events.some((e) => e.k === 'fl' && e.i === 0 && e.T === T)).toBe(true);
    s.to(ts + f0.at + 400);
    s.host.input('a', { k: 'r', i: 0, t: T + 250 });
    s.host.input('a', { k: 'r', i: 0, t: T + 100 });                      // second tap on the same flash is ignored
    s.host.input('b', { k: 'r', i: 0, t: T + REACT_MIN_MS - 20 });        // too fast for a human
    s.host.input('c', { k: 'r', i: 0, t: T + 9000 });                      // from the future
    expect(g.stat(0).react[0]).toBe(250); expect(g.stat(1).react[0]).toBe(-1); expect(g.stat(2).react[0]).toBe(-2);
    const sn = s.host.snapshot() as any; expect(sn.fl).toEqual([0, T]);
  });
  it('reaction tap before the announcement does not count', () => {
    const s = setup(['a']); const ts = taskStart(s.g.tl, 0); s.to(ts + 100);
    s.host.input('a', { k: 'r', i: 2, t: s.clock.t }); expect(s.g.stat(0).react[2]).toBe(-2); expect(s.g.stat(0).rejected).toBe(1);
  });
  it('memory: correct sequence scores, wrong one stops, entering during the show is rejected', () => {
    const s = setup(['a', 'b', 'c']); const { g } = s; const ts = taskStart(g.tl, 1), seq = g.seq, showEnd = s.t0 + ts + memShowMs(seq.length);
    s.to(ts + memShowMs(seq.length) + 1500);
    s.host.input('a', { k: 'm', s: seq, t: showEnd + 1200 });
    s.host.input('b', { k: 'm', s: [seq[0], (seq[1] + 1) % 4], t: showEnd + 700 });
    s.host.input('c', { k: 'm', s: seq, t: showEnd - 1000 });                // typed before the symbols were hidden
    expect(g.stat(0).memDoneAt).toBeGreaterThan(0); expect(g.stat(1).memFailed).toBe(true); expect(g.stat(1).memOk).toBe(1); expect(g.stat(2).memDoneAt).toBe(0);
    s.host.input('a', { k: 'm', s: seq.slice().reverse(), t: showEnd + 1400 }); expect(g.stat(0).memDoneAt).toBeGreaterThan(0);
  });
  it('skill: samples are re-checked against the seeded path; teleporting and future samples are rejected', () => {
    const s = setup(['a', 'b', 'c']); const { g } = s; const ts = taskStart(g.tl, 2);
    s.to(ts + 3000);
    const perfect: number[] = [], bad: number[] = [];
    for (let i = 0; i < 25; i++) { const c = circleAt(g.path, g.R, i * SAMPLE_MS); perfect.push(Math.round(c.x), Math.round(c.y)); bad.push(i % 2 ? 0 : 1000, i % 2 ? 0 : 1000); }
    s.host.input('a', { k: 'g', n: 0, p: perfect.slice(0, 50) });
    expect(g.stat(0).inside).toBe(25);
    s.host.input('a', { k: 'g', n: 0, p: perfect.slice(0, 50) });             // resend: idempotent
    expect(g.stat(0).inside).toBe(25);
    s.host.input('b', { k: 'g', n: 0, p: bad.slice(0, 50) });                  // teleports between corners
    expect(g.stat(1).gBad).toBeGreaterThan(0);
    s.host.input('c', { k: 'g', n: 40, p: [1, 1, 2, 2] });                     // gap
    s.host.input('c', { k: 'g', n: 0, p: new Array(60).fill(500) });         // more samples than time has passed
    expect(g.stat(2).inside).toBeLessThan(31);
  });
  it('chaos: answers evaluated against the prompts, history cannot be rewritten, absurd counts rejected', () => {
    const s = setup(['a', 'b']); const { g } = s; const ts = taskStart(g.tl, 3); s.to(ts + 6000);
    const ok = g.prompts.slice(0, 4).map((p) => p.answer);
    s.host.input('a', { k: 'c', a: ok, t: s.clock.t });
    expect(g.stat(0).chOk).toBe(4); expect(g.stat(0).chErr).toBe(0);
    s.host.input('a', { k: 'c', a: [(ok[0] + 1) % 4, ...ok.slice(1), ok[0]], t: s.clock.t }); // rewrites answer 0
    expect(g.stat(0).chOk).toBe(4);
    s.host.input('b', { k: 'c', a: [(g.prompts[0].answer + 1) % 4, g.prompts[0].answer], t: s.clock.t });
    expect(g.stat(1).chOk).toBe(1); expect(g.stat(1).chErr).toBe(1);
    s.host.input('b', { k: 'c', a: new Array(60).fill(0), t: s.clock.t }); expect(g.stat(1).chOk).toBe(1);
  });
  it('inputs outside their stage are ignored', () => {
    const s = setup(['a']); s.to(100);
    expect(s.g.input(0, { k: 'c', a: [0], t: s.clock.t }, s.clock.t)).toBe(false);
    expect(s.g.input(0, 'junk', s.clock.t)).toBe(false);
  });
  it('snapshot for 12 players is small', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids); s.to(taskStart(s.g.tl, 2) + 5000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(350);
  });
});

describe('showdown bots, results, ending', () => {
  const play = (d: 1 | 2 | 3, seed: number, durationSec = 70) => {
    const ids = ['a', 'b', 'c', 'd']; const s = setup(ids, ids, d, seed, durationSec, seed * 7);
    let guard = 0; while (!s.host.isOver() && guard++ < 4000) s.advance(33);
    return s;
  };
  it('bots on all difficulties finish a full game; better bots earn more', () => {
    const tot = (d: 1 | 2 | 3) => { let t = 0; for (const seed of [1, 2]) { const s = play(d, seed); expect(s.host.isOver()).toBe(true); t += s.g.stat(0).stageScore.reduce((x, y) => x + y, 0) + s.g.stat(1).stageScore.reduce((x, y) => x + y, 0); } return t; };
    const e = tot(1), m = tot(2), h = tot(3);
    expect(h).toBeGreaterThan(e); expect(m).toBeGreaterThan(e * 0.9);
  });
  it('hard bots do well in every stage (react, memory, skill, chaos all > 0)', () => {
    const s = play(3, 4); for (let st = 0; st < 4; st++) expect(s.g.stat(0).stageScore[st]).toBeGreaterThan(0);
    expect(s.g.stat(0).stageScore[2]).toBeGreaterThan(s.g.tl.task / SAMPLE_MS * 10 * 0.6);
  });
  it('result: ranking by total stage points, ties share places, 1-3 highlights', () => {
    const s = play(2, 3); const res = s.host.result();
    expect(res.placements).toHaveLength(4); expect(res.placements[0].place).toBe(1);
    let prev = Infinity; for (const p of res.placements) { expect(p.score).toBeLessThanOrEqual(prev); prev = p.score; }
    expect(res.highlights.length).toBeGreaterThanOrEqual(1); expect(res.highlights.length).toBeLessThanOrEqual(3);
    const idle = setup(['x', 'y']); idle.to(totalMs(idle.g.tl) + 100);
    expect(idle.host.isOver()).toBe(true);
    expect(idle.host.result().placements.map((p) => p.place)).toEqual([1, 1]);          // nobody scored: shared place, no free points
    expect(idle.g.totalPts(0)).toBe(0);
  });
  it('practice (10 s) runs two stages and ends in time', () => {
    const s = play(2, 5, 10); expect(s.g.tl.stages).toEqual([0, 2]); expect(s.host.isOver()).toBe(true);
    expect(s.g.stat(0).stageScore[0]).toBeGreaterThanOrEqual(0);
  });
  it('module meta: id is showdown (finale), parallel, up to 12', () => { expect(mod.meta.id).toBe('showdown'); expect(mod.meta.maxPlayers).toBe(12); expect(mod.meta.music.mood).toBe('epic'); });
});
