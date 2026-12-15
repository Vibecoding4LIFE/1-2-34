import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { LuegenHost } from '../../src/games/luegen-detektiv';
import { LuegenGame, NARRATOR_PER_FOOLED, REACTIONS, VOTER_BASE, roundsFor, timingFor, truthSequence } from '../../src/games/luegen-detektiv/logic';
import { STATEMENTS } from '../../src/games/luegen-detektiv/statements';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 4, durationSec = 90, secret = 77) {
  const sent: { to: string; e: any }[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: (to: string, e: unknown) => sent.push({ to, e }),
  } as HostCtx;
  const host = new LuegenHost(secret); host.init(ctx); host.start();
  const advance = (sec: number) => { for (let x = 0; x < sec; x += 1 / 30) { for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(1 / 30); } };
  return { host, game: host.game, sent, advance };
}

const toPhase = (h: ReturnType<typeof setup>, ph: 'vote' | 'reveal') => { while (h.game.phase !== ph && !h.game.over) h.host.update(1 / 30); };

describe('luegen-detektiv statements', () => {
  it('has at least 120 clean, distinct statements', () => {
    expect(STATEMENTS.length).toBeGreaterThanOrEqual(120);
    const seen = new Set<string>();
    for (const [t, f] of STATEMENTS) {
      expect(t.trim().length).toBeGreaterThan(10); expect(f.trim().length).toBeGreaterThan(10);
      expect(t.length).toBeLessThanOrEqual(130); expect(f.length).toBeLessThanOrEqual(130);
      expect(t).not.toBe(f);
      expect(seen.has(t)).toBe(false); expect(seen.has(f)).toBe(false); seen.add(t); seen.add(f);
      expect(t).toMatch(/[.!?]$/); expect(f).toMatch(/[.!?]$/);
    }
  });
  it('contains no offensive words', () => {
    const bad = /(scheiß|fick|arsch|hure|nazi|hitler|sex|tötet|selbstmord|drogen)/i;
    for (const [t, f] of STATEMENTS) { expect(bad.test(t)).toBe(false); expect(bad.test(f)).toBe(false); }
  });
  it('has 8 reactions without free text', () => { expect(REACTIONS.length).toBe(8); for (const r of REACTIONS) { expect(r.e.length).toBeGreaterThan(0); expect(r.t.length).toBeLessThan(30); } });
});

describe('luegen-detektiv plan', () => {
  it('scales rounds with duration and players, short practice has one round', () => {
    expect(roundsFor(12, 10, 2)).toBe(1);
    expect(roundsFor(3, 90, 1)).toBe(3);
    expect(roundsFor(12, 90, 1)).toBeLessThanOrEqual(5);
    expect(roundsFor(12, 90, 3)).toBeGreaterThan(roundsFor(12, 90, 1));
    expect(timingFor(10, 1).vote).toBeLessThan(timingFor(90, 1).vote);
  });
  it('truth sequences are balanced and deterministic per rng', () => {
    const a = truthSequence(10, createRng(1)), b = truthSequence(10, createRng(1));
    expect(a).toEqual(b); expect(a.filter(Boolean).length).toBe(5);
    expect(truthSequence(1, createRng(3)).length).toBe(1);
  });
  it('each player narrates at most once and statements do not repeat', () => {
    const { game } = setup(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(new Set(game.narrators).size).toBe(game.narrators.length);
    expect(new Set(game.picks.map((p) => p[0])).size).toBe(game.picks.length);
  });
});

describe('luegen-detektiv host', () => {
  it('tells only the narrator the truth and never leaks it in snapshots before the reveal', () => {
    const h = setup(['a', 'b', 'c']);
    const first = h.sent.filter((s) => s.e.k === 's');
    expect(first.length).toBe(1);
    expect(first[0].to).toBe(h.game.narrator);
    expect(first[0].e.v).toBe(h.game.truth ? 1 : 0);
    const snap = h.host.snapshot() as any;
    expect(snap.tr).toBeUndefined(); expect(snap.tx).toBeUndefined();
    toPhase(h, 'vote');
    expect((h.host.snapshot() as any).tr).toBeUndefined();
    expect(JSON.stringify(h.host.snapshot()).length).toBeLessThan(600);
    toPhase(h, 'reveal');
    expect((h.host.snapshot() as any).tr).toBe(h.game.truth ? 1 : 0);
  });
  it('resends the secret on request, but only to the narrator', () => {
    const h = setup(['a', 'b', 'c']);
    const n = h.game.narrator; const other = ['a', 'b', 'c'].find((i) => i !== n)!;
    h.host.input(other, { k: 'need', r: 0 });
    expect(h.sent.filter((s) => s.e.k === 's').length).toBe(1);
    h.host.input(n, { k: 'need', r: 0 });
    expect(h.sent.filter((s) => s.e.k === 's').length).toBe(2);
  });
  it('validates votes: phase, narrator, duplicates, round, garbage', () => {
    const h = setup(['a', 'b', 'c']);
    const n = h.game.narrator; const [v1, v2] = ['a', 'b', 'c'].filter((i) => i !== n);
    expect(h.game.vote(v1, { k: 'v', r: 0, a: 1 })).toBe(false); // not in vote phase
    toPhase(h, 'vote');
    expect(h.game.vote(n, { k: 'v', r: 0, a: 1 })).toBe(false);
    expect(h.game.vote(v1, { k: 'v', r: 5, a: 1 })).toBe(false);
    expect(h.game.vote(v1, { k: 'v', r: 0, a: 7 })).toBe(false);
    expect(h.game.vote(v1, null)).toBe(false);
    expect(h.game.vote('ghost', { k: 'v', r: 0, a: 1 })).toBe(false);
    expect(h.game.vote(v1, { k: 'v', r: 0, a: 1 })).toBe(true);
    expect(h.game.vote(v1, { k: 'v', r: 0, a: 0 })).toBe(false);
    expect(h.game.votes.size).toBe(1);
    h.host.input(v2, 'junk'); h.host.input(v2, { k: 'zzz' }); h.host.input(v2, undefined);
  });
  it('validates reactions: only the narrator, valid index, limited changes', () => {
    const h = setup(['a', 'b', 'c']);
    const n = h.game.narrator; const o = ['a', 'b', 'c'].find((i) => i !== n)!;
    expect(h.game.react(o, { k: 'rx', r: 0, i: 1 })).toBe(false);
    expect(h.game.react(n, { k: 'rx', r: 0, i: 99 })).toBe(false);
    expect(h.game.react(n, { k: 'rx', r: 0, i: 1.5 })).toBe(false);
    expect(h.game.react(n, { k: 'rx', r: 1, i: 1 })).toBe(false);
    expect(h.game.react(n, { k: 'rx', r: 0, i: 2 })).toBe(true);
    expect(h.game.reaction).toBe(2);
    for (let i = 0; i < 20; i++) h.game.react(n, { k: 'rx', r: 0, i: i % 8 });
    expect(h.game.reactionChanges).toBeLessThanOrEqual(8);
  });
  it('scores correct voters and the narrator per fooled voter; ends vote early when all voted', () => {
    const h = setup(['a', 'b', 'c', 'd']);
    const g = h.game; const n = g.narrator; const vs = ['a', 'b', 'c', 'd'].filter((i) => i !== n);
    toPhase(h, 'vote');
    const truth = g.truth;
    g.vote(vs[0], { r: 0, a: truth ? 1 : 0 }); g.vote(vs[1], { r: 0, a: truth ? 0 : 1 }); expect(g.phase).toBe('vote');
    g.vote(vs[2], { r: 0, a: truth ? 0 : 1 });
    expect(g.phase).toBe('reveal');
    expect(g.scores[vs[0]]).toBeGreaterThanOrEqual(VOTER_BASE); expect(g.scores[vs[0]]).toBeLessThanOrEqual(VOTER_BASE + 50);
    expect(g.scores[vs[1]]).toBe(0);
    expect(g.scores[n]).toBe(2 * NARRATOR_PER_FOOLED);
  });
  it('non-voters get nothing; unanimous correct crowd leaves the narrator at 0', () => {
    const g = new LuegenGame(['a', 'b', 'c'], 90, 1, createRng(1), createRng(2), 1);
    const n = g.narrator; const vs = ['a', 'b', 'c'].filter((i) => i !== n);
    while (g.phase !== 'vote') g.update(0.1);
    g.vote(vs[0], { r: 0, a: g.truth ? 1 : 0 });
    while (g.phase === 'vote') g.update(0.1);
    expect(g.scores[vs[1]]).toBe(0); expect(g.scores[n]).toBe(0); expect(g.scores[vs[0]]).toBeGreaterThan(0);
  });
  it('plays all rounds and is over; ties share a place', () => {
    const g = new LuegenGame(['a', 'b'], 90, 1, createRng(1), createRng(2), 1);
    expect(g.rounds).toBe(2);
    for (let i = 0; i < 3000 && !g.over; i++) g.update(0.1);
    expect(g.over).toBe(true);
    const r = g.result();
    expect(r.placements.map((p) => p.place)).toEqual([1, 1]);
    expect(r.placements.every((p) => p.score === 0)).toBe(true);
    expect(r.highlights.length).toBe(0);
  });
  it('is deterministic for same seed + secret', () => {
    const run = () => { const h = setup(['h', 'b1', 'b2', 'b3'], ['b1', 'b2', 'b3'], 2, 9); h.advance(100); return JSON.stringify([h.game.scores, h.game.log]); };
    expect(run()).toBe(run());
  });
});

describe('luegen-detektiv bots', () => {
  for (const d of [1, 2, 3] as const) {
    it(`bots finish a full game on difficulty ${d} and the result is well-formed`, () => {
      const ids = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'];
      const h = setup(ids, ids, d, 31 + d, 90, 5 + d);
      h.advance(95);
      expect(h.host.isOver()).toBe(true);
      const r = h.host.result();
      expect(r.placements.length).toBe(6);
      expect(r.placements[0].place).toBe(1);
      expect(r.highlights.length).toBeLessThanOrEqual(3);
      for (const hl of r.highlights) expect(ids).toContain(hl.playerId);
      const total = Object.values(h.game.scores).reduce((a, b) => a + b, 0);
      expect(total).toBeGreaterThan(0);
    });
  }
  it('harder bots detect lies more often', () => {
    const acc = (d: 1 | 2 | 3) => {
      let ok = 0, n = 0;
      for (let s = 1; s <= 12; s++) { const ids = ['a', 'b', 'c', 'd', 'e', 'f']; const h = setup(ids, ids, d, s, 90, s); h.advance(95); for (const l of h.game.log) { ok += l.correct.length; n += l.voters; } }
      return ok / n;
    };
    expect(acc(3)).toBeGreaterThan(acc(1));
  });
});

describe('luegen-detektiv module', () => {
  it('meta is complete', () => { expect(mod.meta.id).toBe('luegen-detektiv'); expect(mod.meta.durationSec).toBeGreaterThanOrEqual(60); expect(mod.meta.description.length).toBeGreaterThan(20); });
  it('practice-length game has one round and ends', () => {
    const h = setup(['a', 'b', 'c'], ['a', 'b', 'c'], 2, 3, 10);
    expect(h.game.rounds).toBe(1);
    h.advance(11); expect(h.host.isOver()).toBe(true);
  });
});
