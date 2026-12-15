import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import { QuizHost } from '../../src/games/quiz-rakete';
import mod from '../../src/games/quiz-rakete';
import { LATENCY_GRACE_MS, LEAD_MS, MAX_POINTS, MIN_POINTS, QuizGame, buildDeck, parseAnswer, planRound, pointsFor, sanitizeCustom, type QuizEvent } from '../../src/games/quiz-rakete/logic';
import { BANK, QUIZ_CATS } from '../../src/games/quiz-rakete/questions';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 3, durationSec = 60, custom: any[] = [], secret = 1234) {
  const clock = { t: 7_000_000 };
  const events: QuizEvent[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: { customQuestions: custom } as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => clock.t, snapshotHz: 10, broadcast: (e: unknown) => events.push(e as QuizEvent), sendTo: () => {},
  } as HostCtx;
  const host = new QuizHost(secret); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  return { host, clock, advance, events };
}

describe('quiz-rakete question bank', () => {
  it('has >= 160 questions, all fields present, unique, exactly one correct answer', () => {
    expect(BANK.length).toBeGreaterThanOrEqual(160);
    const seen = new Set<string>();
    for (const [cat, q, ...a] of BANK) {
      expect(Object.keys(QUIZ_CATS)).toContain(cat);
      expect(q.trim().length).toBeGreaterThan(8);
      expect(q.length).toBeLessThanOrEqual(120);
      expect(q.endsWith('?')).toBe(true);
      expect(a).toHaveLength(4);
      for (const x of a) { expect(typeof x).toBe('string'); expect(x.trim()).toBe(x); expect(x.length).toBeGreaterThan(0); expect(x.length).toBeLessThanOrEqual(34); }
      expect(new Set(a.map((x) => x.toLowerCase())).size).toBe(4);   // the correct answer is not repeated among the wrong ones
      const key = q.toLowerCase();
      expect(seen.has(key), `duplicate: ${q}`).toBe(false);
      seen.add(key);
    }
  });
  it('covers every category with at least 25 questions', () => {
    for (const cat of Object.keys(QUIZ_CATS)) expect(BANK.filter((b) => b[0] === cat).length, cat).toBeGreaterThanOrEqual(25);
  });
});

describe('quiz-rakete deck', () => {
  it('is deterministic for the same seed + secret, differs with another secret', () => {
    const mk = (seed: number, secret: number) => buildDeck(createRng(seed ^ secret), createRng(secret), 8);
    expect(mk(5, 7)).toEqual(mk(5, 7));
    expect(mk(5, 7)).not.toEqual(mk(5, 8));
  });
  it('correct index points at the right text and is spread over all positions', () => {
    const d = buildDeck(createRng(1), createRng(2), 120);
    const hist = [0, 0, 0, 0];
    for (const q of d) {
      const b = BANK.find((x) => x[1] === q.q)!;
      expect(q.a[q.correct]).toBe(b[2]);
      expect([...q.a].sort()).toEqual([b[2], b[3], b[4], b[5]].sort());
      hist[q.correct]++;
    }
    for (const c of hist) expect(c).toBeGreaterThan(15);
  });
  it('never repeats a question and mixes categories', () => {
    const d = buildDeck(createRng(9), createRng(9), 12);
    expect(new Set(d.map((q) => q.q)).size).toBe(12);
    expect(new Set(d.map((q) => q.cat)).size).toBeGreaterThanOrEqual(5);
  });
  it('custom questions are preferred and validated', () => {
    const custom = sanitizeCustom([
      { q: 'Wie heißt unser Hund?', a: ['Bello', 'Rex', 'Luna'], correct: 0 },
      { q: '', a: ['a', 'b'], correct: 0 },
      { q: 'Nur eine?', a: ['a'], correct: 0 },
      { q: 'Falscher Index?', a: ['a', 'b'], correct: 5 },
      { q: 'Doppelt?', a: ['a', 'A'], correct: 0 },
      { q: 'Wie heißt unser Hund?', a: ['x', 'y'], correct: 1 },
    ] as any);
    expect(custom).toHaveLength(1);
    const d = buildDeck(createRng(1), createRng(2), 5, custom);
    expect(d[0].q).toBe('Wie heißt unser Hund?');
    expect(d[0].a[d[0].correct]).toBe('Bello');
    expect(d).toHaveLength(5);
  });
  it('round plan scales with duration; practice (10 s) has one question', () => {
    expect(planRound(10, 1).n).toBe(1);
    expect(planRound(60, 1).n).toBeGreaterThanOrEqual(5);
    expect(planRound(90, 1).n).toBeGreaterThan(planRound(60, 1).n);
    expect(planRound(60, 3).n).toBeGreaterThan(planRound(60, 1).n);
    const p = planRound(60, 1);
    expect(p.windowMs).toBeGreaterThan(5000);
  });
});

describe('quiz-rakete rules', () => {
  it('points fall linearly from 1000 to 500', () => {
    expect(pointsFor(0, 7000)).toBe(MAX_POINTS);
    expect(pointsFor(7000, 7000)).toBe(MIN_POINTS);
    expect(pointsFor(3500, 7000)).toBe(750);
    expect(pointsFor(99999, 7000)).toBe(MIN_POINTS);
  });
  it('validates answer input', () => {
    for (const bad of [null, 1, {}, { q: 0, a: 4, t: 1 }, { q: 0, a: -1, t: 1 }, { q: 0.5, a: 1, t: 1 }, { q: 0, a: 1, t: NaN }, { q: '0', a: 1, t: 1 }]) expect(parseAnswer(bad)).toBeNull();
    expect(parseAnswer({ q: 2, a: 3, t: 5 })).toEqual({ q: 2, a: 3, t: 5 });
  });
  it('the correct index is never part of a question event, only of the reveal', () => {
    const s = setup(['a', 'b']);
    s.advance(LEAD_MS + 200);
    const q = s.events.find((e) => e.k === 'q') as Extract<QuizEvent, { k: 'q' }>;
    expect(q).toBeTruthy();
    expect(JSON.stringify(q)).not.toMatch(/correct/);
    expect(Object.keys(q).sort()).toEqual(['a', 'at', 'c', 'i', 'k', 'n', 'q', 'w']);
    expect(s.events.some((e) => e.k === 'r')).toBe(false);
    const snap = JSON.stringify(s.host.snapshot());
    expect(snap).not.toMatch(/correct/);
    s.advance(s.host.game.windowMs + LATENCY_GRACE_MS + 100);
    expect(s.events.some((e) => e.k === 'r')).toBe(true);
  });
  it('right answer scores by speed, wrong scores nothing, second answer is ignored', () => {
    const s = setup(['a', 'b', 'c']);
    s.advance(LEAD_MS + 100);
    const g = s.host.game, q = g.deck[0];
    const wrong = (q.correct + 1) % 4;
    s.advance(1000);
    s.host.input('a', { q: 0, a: q.correct, t: s.clock.t });
    s.advance(3000);
    s.host.input('b', { q: 0, a: q.correct, t: s.clock.t });
    s.host.input('c', { q: 0, a: wrong, t: s.clock.t });
    s.host.input('c', { q: 0, a: q.correct, t: s.clock.t });   // changing the mind later does not work
    s.advance(g.windowMs + LATENCY_GRACE_MS);
    const a = g.scoreOf('a'), b = g.scoreOf('b');
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThanOrEqual(MIN_POINTS);
    expect(g.scoreOf('c')).toBe(0);
    expect(a).toBeGreaterThan(900);
  });
  it('rejects answers for other questions, too late, too early stamps, unknown players', () => {
    const s = setup(['a', 'b']);
    const g = s.host.game, q = g.deck[0];
    s.advance(LEAD_MS - 100);
    s.host.input('a', { q: 0, a: q.correct, t: s.clock.t });   // before the question opened
    s.advance(300);
    s.host.input('a', { q: 1, a: q.correct, t: s.clock.t });   // wrong index
    s.host.input('ghost', { q: 0, a: q.correct, t: s.clock.t });
    s.host.input('a', { q: 0, a: 9, t: s.clock.t });
    // claims an impossibly early stamp: still counts as at least MIN_REACT after the start, capped by arrival
    s.host.input('b', { q: 0, a: q.correct, t: 0 });
    s.advance(g.windowMs + LATENCY_GRACE_MS + 50);
    expect(g.scoreOf('a')).toBe(0);
    expect(g.scoreOf('b')).toBeLessThanOrEqual(MAX_POINTS);
    expect(g.scoreOf('b')).toBeGreaterThan(900);
    // late answer for question 0 arriving in the reveal phase after the grace is dropped
    s.host.input('a', { q: 0, a: q.correct, t: s.clock.t });
    s.advance(100);
    expect(g.scoreOf('a')).toBe(0);
  });
  it('a future-dated stamp cannot buy extra points', () => {
    const s = setup(['a']);
    s.advance(LEAD_MS + 4000);
    s.host.input('a', { q: 0, a: s.host.game.deck[0].correct, t: s.clock.t + 99999 });
    s.advance(s.host.game.windowMs + LATENCY_GRACE_MS);
    expect(s.host.game.scoreOf('a')).toBeLessThanOrEqual(pointsFor(3900, s.host.game.windowMs));
  });
  it('isOver after the last reveal; whole round finishes within the duration', () => {
    const s = setup(['a', 'b'], ['b'], 2, 4, 30);
    expect(s.host.isOver()).toBe(false);
    s.advance(30_000);
    expect(s.host.isOver()).toBe(true);
    expect(s.events.filter((e) => e.k === 'q').length).toBe(s.host.game.n);
    expect(s.events.filter((e) => e.k === 'r').length).toBe(s.host.game.n);
  });
  it('snapshot is tiny', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids.slice(1));
    s.advance(LEAD_MS + 3000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(160);
  });
});

describe('quiz-rakete bots and result', () => {
  const play = (difficulty: 1 | 2 | 3, seed: number) => {
    const s = setup(['x'], ['x'], difficulty, seed, 90); s.advance(90_000);
    return s.host.game.stats('x');
  };
  it('bots answer on all 3 difficulties and get better with level', () => {
    const avg = (d: 1 | 2 | 3) => { let r = 0; for (let seed = 1; seed <= 10; seed++) r += play(d, seed).right; return r / 10; };
    const [e, n, h] = [avg(1), avg(2), avg(3)];
    expect(e).toBeGreaterThan(1); expect(n).toBeGreaterThan(e); expect(h).toBeGreaterThan(n);
  });
  it('easy bots are slower than hard bots', () => {
    const fastest = (d: 1 | 2 | 3) => { let r = 0; for (let seed = 1; seed <= 10; seed++) r += play(d, seed).fastest; return r / 10; };
    expect(fastest(1)).toBeGreaterThan(fastest(3));
  });
  it('is deterministic for same seed/secret', () => {
    const run = () => { const s = setup(['a', 'b', 'c'], ['b', 'c'], 2, 21); s.advance(60_000); return JSON.stringify(s.host.result()); };
    expect(run()).toBe(run());
  });
  it('result: places share on ties, highlights 1-3 in German', () => {
    const s = setup(['a', 'b', 'c'], ['a', 'b', 'c'], 3, 8);
    s.advance(60_000);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3);
    expect(r.placements[0].place).toBe(1);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    const g = new QuizGame(['a', 'b', 'c'], 30, 1, createRng(1), 1, 1);
    expect(g.result().placements.map((p) => p.place)).toEqual([1, 1, 1]);
  });
  it('module meta is sane', () => {
    expect(mod.meta.id).toBe('quiz-rakete');
    expect(mod.meta.netMode).toBe('shared');
  });
});
