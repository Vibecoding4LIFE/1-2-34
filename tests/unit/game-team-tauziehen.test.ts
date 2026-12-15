import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { TugHost } from '../../src/games/team-tauziehen';
import { GOOD_MS, LEAD_MS, MAX_BATCH, MIN_GAP_MS, PERFECT_MS, assign, beatMsFor, gradeTap, parseQte, parseTaps, pmPlan } from '../../src/games/team-tauziehen/logic';

const player = (id: string, isBot = false, team?: 0 | 1): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false, team });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 9, durationSec = 60, teamMode = false, teams: (0 | 1 | undefined)[] = []) {
  const clock = { t: 5_000_000 };
  const ctx = { players: ids.map((i, k) => player(i, bots.includes(i), teams[k])), settings: { teamMode } as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = new TugHost(); host.init(ctx); host.start();
  const g = host.game;
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  return { host, clock, g, advance };
}
const onBeat = (g: { t0: number; beatMs: number }, k: number, off = 0) => Math.round(g.t0 + k * g.beatMs + off);

describe('team-tauziehen logic', () => {
  it('grades by distance to the beat grid and each beat counts once', () => {
    const b = beatMsFor(1);
    expect(gradeTap(1000 + 3 * b + 10, 1000, b, 2).grade).toBe('perfect');
    expect(gradeTap(1000 + 3 * b + PERFECT_MS + 5, 1000, b, 2).grade).toBe('good');
    expect(gradeTap(1000 + 3 * b + GOOD_MS + 5, 1000, b, 2).grade).toBe('off');
    expect(gradeTap(1000 + 3 * b, 1000, b, 3).grade).toBe('off');           // beat already used
    expect(gradeTap(-200, 1000, b, -1).grade).toBe('off');                    // before the first beat
  });
  it('power-moment plan is deterministic and sensible', () => {
    expect(pmPlan(4, 60, 2)).toEqual(pmPlan(4, 60, 2));
    expect(pmPlan(4, 60, 2).length).toBeGreaterThanOrEqual(2);
    expect(pmPlan(4, 10, 2)).toHaveLength(1);
    expect(pmPlan(4, 60, 3)[0].seq).toHaveLength(4);
    for (const p of pmPlan(9, 60, 1)) { expect(p.at).toBeGreaterThan(0); for (const s of p.seq) expect(s).toBeLessThan(4); }
  });
  it('parses input strictly', () => {
    for (const bad of [null, {}, { k: 't', c: 0, t: [] }, { k: 't', c: 1, t: 'x' }, { k: 't', c: 1, t: [NaN] }, { k: 't', c: 1.5, t: [] }, { k: 't', c: 1, t: new Array(MAX_BATCH + 1).fill(1) }]) expect(parseTaps(bad)).toBeNull();
    expect(parseTaps({ k: 't', c: 2, t: [1, 2] })).toEqual({ c: 2, t: [1, 2] });
    for (const bad of [null, { k: 'q', q: 0, s: [], t: 1 }, { k: 'q', q: 0, s: [9], t: 1 }, { k: 'q', q: -1, s: [1], t: 1 }]) expect(parseQte(bad)).toBeNull();
  });
  it('teams: lobby teams only when both populated, otherwise alternate by seat', () => {
    expect(assign([{ team: 1 }, { team: 1 }, { team: 0 }, { team: 0 }], true)).toEqual([1, 1, 0, 0]);
    expect(assign([{ team: 0 }, { team: 0 }, { team: 0 }], true)).toEqual([0, 1, 0]);
    expect(assign([{ team: 1 }, { team: 1 }], false)).toEqual([0, 1]);
  });
});

describe('team-tauziehen host', () => {
  it('on-beat taps pull the rope towards the own team, idempotent on resend', () => {
    const s = setup(['a', 'b']); const g = s.g; // a team0, b team1
    s.advance(LEAD_MS + 2000);
    const ts = [onBeat(g, 0), onBeat(g, 1), onBeat(g, 2)].filter((t) => t <= s.clock.t);
    const msg = { k: 't', c: ts.length, t: ts };
    s.host.input('a', msg); const r1 = g.rope;
    expect(r1).toBeLessThan(0);
    s.host.input('a', msg); expect(g.rope).toBe(r1);                          // resend: nothing new
    s.host.input('b', { k: 't', c: ts.length, t: ts });
    expect(Math.abs(g.rope)).toBeLessThan(Math.abs(r1) * 0.2);                 // equal pull (plus rubber band) nearly cancels
    expect(g.stat(0).perfects).toBe(ts.length);
  });
  it('rhythm beats spam: a rhythmic team beats a spamming team', () => {
    const s = setup(['a', 'b']); const g = s.g; s.advance(LEAD_MS + 500);
    let spamT = g.t0 - 300, c = 0;
    for (let k = 0; k < 40; k++) {
      s.advance(g.beatMs);
      const bt = onBeat(g, k);
      if (bt <= s.clock.t) s.host.input('a', { k: 't', c: k + 1, t: [bt] });
      const spam: number[] = [];
      for (let x = 0; x < g.beatMs - 1; x += 90) { spamT += 90; if (spamT <= s.clock.t) spam.push(spamT); }
      for (const t of spam) { c++; s.host.input('b', { k: 't', c, t: [t] }); }
    }
    expect(g.rope).toBeLessThan(-0.1);                                       // team 0 (rhythm) clearly ahead
    expect(g.stat(1).offs).toBeGreaterThan(g.stat(1).perfects);
    expect(g.stat(0).contrib).toBeGreaterThan(g.stat(1).contrib);
  });
  it('rejects too-fast, future and stale timestamps', () => {
    const s = setup(['a', 'b']); const g = s.g; s.advance(LEAD_MS + 3000);
    const t = s.clock.t;
    s.host.input('a', { k: 't', c: 1, t: [t + 2000] }); expect(g.stat(0).rejected).toBe(1);
    s.host.input('a', { k: 't', c: 2, t: [t - 9000] }); expect(g.stat(0).rejected).toBe(2);
    const b0 = onBeat(g, 3);
    s.host.input('a', { k: 't', c: 4, t: [b0, b0 + MIN_GAP_MS - 20] });
    expect(g.stat(0).rejected).toBe(3); expect(g.stat(0).perfects + g.stat(0).goods + g.stat(0).offs).toBe(1);
    s.host.input('a', { k: 't', c: 5000, t: [] });                           // absurd cumulative jump with no data
    expect(g.stat(0).count).toBeLessThan(5000);
  });
  it('power moment: only the exact sequence inside the window counts, once', () => {
    const s = setup(['a', 'b']); const g = s.g; const p = g.plan[0];
    s.advance(LEAD_MS + p.at - 200);
    const start = g.t0 + p.at;
    s.host.input('a', { k: 'q', q: 0, s: p.seq, t: start + 400 });           // too early (window not open yet on host clock)
    expect(g.stat(0).pm[0]).toBe(0);
    s.advance(1300);
    s.host.input('a', { k: 'q', q: 0, s: p.seq.map((x) => (x + 1) % 4), t: s.clock.t });
    expect(g.stat(0).pm[0]).toBe(0);
    const before = g.rope;
    s.host.input('a', { k: 'q', q: 0, s: p.seq, t: s.clock.t });
    expect(g.stat(0).pm[0]).toBeGreaterThan(0); expect(g.rope).toBeLessThan(before);
    const after = g.rope; s.host.input('a', { k: 'q', q: 0, s: p.seq, t: s.clock.t }); expect(g.rope).toBe(after);
    s.host.input('b', { k: 'q', q: 0, s: p.seq, t: start + 5 });             // impossibly fast
    expect(g.stat(1).pm[0]).toBe(0);
    s.host.input('b', { k: 'q', q: 7, s: p.seq, t: s.clock.t }); expect(g.stat(1).pm[0]).toBe(0);
  });
  it('snapshot for 12 players is small', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids, 2); s.advance(20000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(400);
  });
});

describe('team-tauziehen bots and results', () => {
  function play(d1: 1 | 2 | 3, d2: 1 | 2 | 3, seed: number): number {
    const ids = ['a', 'b', 'c', 'd']; // a,c team0 (difficulty d1)  b,d team1 (d2)
    const clock = { t: 1e6 };
    const ctx = { players: ids.map((i) => player(i, true)), settings: {} as any, seed, rng: createRng(seed), durationSec: 50, difficulty: 2, speed: 1 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
    const host = new TugHost(); host.init(ctx); host.start();
    let guard = 0;
    while (!host.isOver() && guard++ < 3000) { clock.t += 33; ids.forEach((id, i) => { const m = host.botInput(id, i % 2 === 0 ? d1 : d2); if (m) host.input(id, m); }); host.update(); }
    return host.game.rope;
  }
  it('hard bots beat easy bots, equal bots stay close, game ends', () => {
    let r = 0; for (const seed of [1, 2, 3, 4]) r += play(3, 1, seed);
    expect(r).toBeLessThan(-0.5);
    for (const seed of [1, 2]) expect(Math.abs(play(2, 2, seed))).toBeLessThan(0.9);
  });
  it('ends early when the rope reaches the end and ranks the winning team first, ties share a place', () => {
    const s = setup(['a', 'b', 'c', 'd'], [], 2, 3, 60, true, [0, 1, 0, 1]);
    const g = s.g; s.advance(LEAD_MS + 1000);
    g.rope = -1;  // team 0 (a,c) dragged the rope over the line
    s.host.input('a', { k: 't', c: 1, t: [onBeat(g, 0)] });
    s.advance(2000);
    expect(s.host.isOver()).toBe(true);
    const res = s.host.result();
    expect(res.placements).toHaveLength(4);
    const winners = res.placements.filter((p) => ['a', 'c'].includes(p.playerId));
    expect(Math.max(...winners.map((p) => p.place))).toBeLessThanOrEqual(2);
    const losers = res.placements.filter((p) => ['b', 'd'].includes(p.playerId));
    expect(losers.map((p) => p.place)).toEqual([3, 3]);                       // both 0 contribution: tie shares 3
    expect(res.highlights.length).toBeGreaterThanOrEqual(1);
    expect(res.highlights.length).toBeLessThanOrEqual(3);
  });
  it('time out decides by rope position; draw ranks by contribution only', () => {
    const s = setup(['a', 'b'], [], 2, 3, 20); s.advance(21000);
    expect(s.host.isOver()).toBe(true);
    expect(s.host.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('team-tauziehen'); expect(mod.meta.formats).toContain('team'); });
});
