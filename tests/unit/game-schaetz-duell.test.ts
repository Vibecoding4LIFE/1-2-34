import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { DuelHost } from '../../src/games/schaetz-duell';
import { CLOSEST_BONUS, DuelGame, LATENCY_GRACE_MS, LEAD_MS, MAX_GUESS, accuracy, buildDeck, parseGuess, planRound, type DuelEvent } from '../../src/games/schaetz-duell/logic';
import { ESTIMATES } from '../../src/games/schaetz-duell/questions';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 3, durationSec = 75, secret = 99) {
  const clock = { t: 3_000_000 };
  const events: DuelEvent[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => clock.t, snapshotHz: 10, broadcast: (e: unknown) => events.push(e as DuelEvent), sendTo: () => {},
  } as HostCtx;
  const host = new DuelHost(secret); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  return { host, clock, advance, events };
}

describe('schaetz-duell question bank', () => {
  it('has >= 80 entries with sane fields, no duplicates', () => {
    expect(ESTIMATES.length).toBeGreaterThanOrEqual(80);
    const seen = new Set<string>();
    for (const [q, a, u] of ESTIMATES) {
      expect(q.endsWith('?')).toBe(true);
      expect(q.length).toBeGreaterThan(10); expect(q.length).toBeLessThanOrEqual(100);
      expect(Number.isInteger(a)).toBe(true);
      expect(a).toBeGreaterThan(0); expect(a).toBeLessThanOrEqual(MAX_GUESS);
      expect(typeof u).toBe('string'); expect(u.length).toBeLessThanOrEqual(28);
      expect(seen.has(q.toLowerCase()), q).toBe(false); seen.add(q.toLowerCase());
    }
    expect(new Set(ESTIMATES.map((e) => e[1])).size).toBeGreaterThan(ESTIMATES.length * 0.85);   // answers differ, so memorising one value does not help
  });
  it('answers are not years', () => {
    for (const [q, a] of ESTIMATES) if (a >= 1500 && a <= 2100) expect(q, q).not.toMatch(/Jahr(?!e dauer)/i);
  });
});

describe('schaetz-duell scoring', () => {
  it('accuracy is symmetric in the ratio and bounded', () => {
    expect(accuracy(100, 100)).toBe(1000);
    expect(accuracy(200, 100)).toBe(accuracy(50, 100));
    expect(accuracy(300, 100)).toBe(0);
    expect(accuracy(1_000_000, 100)).toBe(0);
    expect(accuracy(0, 100)).toBe(0);
    expect(accuracy(110, 100)).toBeGreaterThan(accuracy(150, 100));
    expect(accuracy(90, 100)).toBeGreaterThan(800);
  });
  it('validates guesses', () => {
    for (const bad of [null, 5, {}, { q: 0, g: -1 }, { q: 0, g: 1.5 }, { q: 0, g: MAX_GUESS + 1 }, { q: 0, g: '5' }, { q: -1, g: 5 }, { q: 0, g: NaN }]) expect(parseGuess(bad)).toBeNull();
    expect(parseGuess({ q: 1, g: 40 })).toEqual({ q: 1, g: 40 });
  });
  it('deck is deterministic per seed+secret and has no repeats', () => {
    expect(buildDeck(createRng(5), 6)).toEqual(buildDeck(createRng(5), 6));
    expect(buildDeck(createRng(5), 6)).not.toEqual(buildDeck(createRng(6), 6));
    expect(new Set(buildDeck(createRng(1), 40).map((d) => d.q)).size).toBe(40);
  });
  it('round plan: ~12 s window, practice has one short question', () => {
    const p = planRound(75, 1);
    expect(p.n).toBeGreaterThanOrEqual(3); expect(p.windowMs).toBeGreaterThanOrEqual(10_000); expect(p.windowMs).toBeLessThanOrEqual(14_000);
    expect(planRound(10, 1).n).toBe(1);
    expect(planRound(10, 1).windowMs).toBeGreaterThanOrEqual(5000);
  });
});

describe('schaetz-duell host', () => {
  const answerOf = (g: DuelGame, i = 0) => g.deck[i].a;
  it('question events never carry the answer; the reveal does', () => {
    const s = setup(['a', 'b']);
    s.advance(LEAD_MS + 300);
    const q = s.events.find((e) => e.k === 'q') as Extract<DuelEvent, { k: 'q' }>;
    expect(q).toBeTruthy();
    expect(Object.keys(q).sort()).toEqual(['at', 'i', 'k', 'n', 'q', 'rv', 'u', 'w']);
    expect(JSON.stringify(s.host.snapshot())).not.toContain(String(answerOf(s.host.game)));
    s.advance(s.host.game.windowMs + LATENCY_GRACE_MS + 100);
    const r = s.events.find((e) => e.k === 'r') as Extract<DuelEvent, { k: 'r' }>;
    expect(r.a).toBe(answerOf(s.host.game));
  });
  it('closest guess wins the bonus, the last valid guess counts, no guess = 0', () => {
    const s = setup(['a', 'b', 'c']);
    const g = s.host.game, truth = answerOf(g);
    s.advance(LEAD_MS + 2000);
    s.host.input('a', { q: 0, g: Math.round(truth * 1.5) });
    s.host.input('b', { q: 0, g: truth * 5 });
    s.host.input('b', { q: 0, g: Math.round(truth * 1.05) });      // corrected
    s.advance(g.windowMs + LATENCY_GRACE_MS);
    const r = s.events.find((e) => e.k === 'r') as Extract<DuelEvent, { k: 'r' }>;
    expect(r.best).toEqual([1]);
    expect(g.scoreOf('b')).toBe(accuracy(Math.round(truth * 1.05), truth) + CLOSEST_BONUS);
    expect(g.scoreOf('a')).toBe(accuracy(Math.round(truth * 1.5), truth));
    expect(g.scoreOf('c')).toBe(0);
    expect(r.g[2]).toBe(-1);
  });
  it('ties share the bonus', () => {
    const s = setup(['a', 'b', 'c']);
    const g = s.host.game, truth = answerOf(g);
    s.advance(LEAD_MS + 1000);
    s.host.input('a', { q: 0, g: truth }); s.host.input('b', { q: 0, g: truth }); s.host.input('c', { q: 0, g: truth * 2 });
    s.advance(g.windowMs + LATENCY_GRACE_MS);
    expect(g.scoreOf('a')).toBe(1000 + CLOSEST_BONUS);
    expect(g.scoreOf('b')).toBe(1000 + CLOSEST_BONUS);
    expect(g.scoreOf('c')).toBeLessThan(g.scoreOf('a'));
    expect(g.result().placements.map((p) => p.place).slice(0, 2)).toEqual([1, 1]);
  });
  it('rejects wrong question index, too early, too late, unknown players, garbage', () => {
    const s = setup(['a', 'b']);
    const g = s.host.game, truth = answerOf(g);
    s.advance(LEAD_MS - 200);
    s.host.input('a', { q: 0, g: truth });                    // not open yet
    s.advance(500);
    s.host.input('a', { q: 1, g: truth });                    // wrong question
    s.host.input('ghost', { q: 0, g: truth });
    s.host.input('a', 'x'); s.host.input('a', { q: 0, g: -5 }); s.host.input('a', { q: 0, g: 1e15 });
    s.advance(g.windowMs + LATENCY_GRACE_MS - 300 + 40);
    s.host.input('b', { q: 0, g: truth });                    // after the window + grace
    s.advance(200);
    expect(g.scoreOf('a')).toBe(0); expect(g.scoreOf('b')).toBe(0);
  });
  it('isOver after the last reveal; one reveal per question', () => {
    const s = setup(['a', 'b'], ['b'], 2, 5, 40);
    expect(s.host.isOver()).toBe(false);
    s.advance(40_000);
    expect(s.host.isOver()).toBe(true);
    expect(s.events.filter((e) => e.k === 'r').length).toBe(s.host.game.n);
  });
  it('snapshot is tiny', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids.slice(1));
    s.advance(LEAD_MS + 5000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(160);
  });
});

describe('schaetz-duell bots and result', () => {
  const avgAcc = (d: 1 | 2 | 3) => {
    let tot = 0, cnt = 0;
    for (let seed = 1; seed <= 12; seed++) { const s = setup(['x'], ['x'], d, seed, 120); s.advance(120_000); const st = s.host.game.stats('x'); tot += st.sumAcc; cnt += st.guesses; }
    return tot / cnt;
  };
  it('bots always answer and improve with difficulty (all 3 levels)', () => {
    const [e, n, h] = [avgAcc(1), avgAcc(2), avgAcc(3)];
    expect(e).toBeGreaterThan(50); expect(n).toBeGreaterThan(e); expect(h).toBeGreaterThan(n); expect(h).toBeGreaterThan(700);
    expect(e).toBeLessThan(600);   // beatable
  });
  it('is deterministic for the same seed/secret', () => {
    const run = () => { const s = setup(['a', 'b', 'c'], ['b', 'c'], 2, 21); s.advance(75_000); return JSON.stringify(s.host.result()); };
    expect(run()).toBe(run());
  });
  it('result shape: places, 1-3 German highlights', () => {
    const s = setup(['a', 'b', 'c'], ['a', 'b', 'c'], 3, 8);
    s.advance(75_000);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3); expect(r.placements[0].place).toBe(1);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    const none = new DuelGame(['a', 'b'], 30, 1, createRng(1), 1, 1);
    expect(none.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('schaetz-duell'); expect(mod.meta.netMode).toBe('shared'); });
});
