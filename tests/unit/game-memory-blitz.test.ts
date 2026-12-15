import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { MemHost } from '../../src/games/memory-blitz';
import { MIN_TAP_MS, MemoryGame, levelPlan, makeSequence, padCount, parseInput, pitchesFor, type MemEvent } from '../../src/games/memory-blitz/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 3, durationSec = 70, secret = 5) {
  const clock = { t: 1_000_000 };
  const events: MemEvent[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => clock.t, snapshotHz: 10, broadcast: (e: unknown) => events.push(e as MemEvent), sendTo: () => {},
  } as HostCtx;
  const host = new MemHost(secret); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(); } };
  const toInput = () => { while (host.game.phase !== 'input') advance(33); };
  return { host, clock, advance, events, toInput };
}

describe('memory-blitz basics', () => {
  it('sequence is deterministic, in range, no triple repeats', () => {
    expect(makeSequence(createRng(3), 4)).toEqual(makeSequence(createRng(3), 4));
    for (const pads of [4, 6]) {
      const s = makeSequence(createRng(pads), pads);
      for (const p of s) { expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(pads); }
      for (let i = 2; i < s.length; i++) expect(s[i] === s[i - 1] && s[i] === s[i - 2]).toBe(false);
    }
  });
  it('4 pads on easy/normal, 6 on hard, distinct pitches', () => {
    expect([padCount(1), padCount(2), padCount(3)]).toEqual([4, 4, 6]);
    for (const n of [4, 6] as const) expect(new Set(pitchesFor(n)).size).toBe(n);
  });
  it('levels get longer; step time never below 300 ms', () => {
    expect(levelPlan(5, 1).showMs).toBeGreaterThan(levelPlan(2, 1).showMs);
    expect(levelPlan(40, 3).stepMs).toBeGreaterThan(0);
    expect(levelPlan(40, 1).stepMs).toBeGreaterThanOrEqual(300);
  });
  it('parses cumulative input strictly', () => {
    for (const bad of [null, 1, {}, { L: 0, p: [], t: 1 }, { L: 1, p: [9], t: 1 }, { L: 1, p: [0.5], t: 1 }, { L: 1, p: 'x', t: 1 }, { L: 1, p: [0], t: NaN }]) expect(parseInput(bad, 4)).toBeNull();
    expect(parseInput({ L: 2, p: [0, 3], t: 5 }, 4)).toEqual({ L: 2, p: [0, 3], t: 5 });
  });
});

describe('memory-blitz host', () => {
  it('sends the sequence prefix per level, deterministic for seed+secret', () => {
    const a = setup(['a', 'b']); a.advance(1300);
    const L1 = a.events.find((e) => e.k === 'L') as Extract<MemEvent, { k: 'L' }>;
    expect(L1.L).toBe(1); expect(L1.seq).toHaveLength(1); expect(L1.pads).toBe(4);
    const b = setup(['a', 'b']); b.advance(1300);
    expect((b.events.find((e) => e.k === 'L') as any).seq).toEqual(L1.seq);
  });
  it('correct cumulative input completes the level, a wrong pad knocks out only this level', () => {
    const s = setup(['a', 'b']); s.toInput();
    const g = s.host.game;
    s.advance(400);
    s.host.input('a', { L: 1, p: [g.seq[0]], t: s.clock.t });
    s.host.input('b', { L: 1, p: [(g.seq[0] + 1) % 4], t: s.clock.t });
    expect(g.stats('a').status).toBe(1); expect(g.stats('b').status).toBe(2);
    s.advance(100);
    expect(s.events.some((e) => e.k === 'E')).toBe(true);
    expect(g.stats('a').best).toBe(1); expect(g.stats('b').best).toBe(0);
    // next level: b is back in
    s.advance(2200);
    expect(g.level).toBe(2); expect(g.stats('b').status).toBe(0);
    s.toInput(); s.advance(800);
    s.host.input('b', { L: 2, p: g.seq.slice(0, 2), t: s.clock.t });
    expect(g.stats('b').status).toBe(1);
    s.advance(9000);   // level closes when 'a' runs out of time
    expect(g.scoreOf('b')).toBeGreaterThanOrEqual(2000);
    expect(g.scoreOf('b')).toBeLessThan(3000);
  });
  it('rejects cheats: wrong level, too early, impossibly fast, too long, repeats, unknown player', () => {
    const s = setup(['a', 'b']);
    const g = s.host.game;
    s.advance(1300);
    expect(g.phase).toBe('show');
    s.host.input('a', { L: 1, p: [g.seq[0]], t: s.clock.t });                 // during playback
    expect(g.stats('a').status).toBe(0); expect(g.stats('a').prog).toBe(0);
    s.toInput();
    s.host.input('a', { L: 2, p: [g.seq[0]], t: s.clock.t });                 // wrong level
    s.host.input('a', { L: 1, p: [g.seq[0], g.seq[0]], t: s.clock.t });       // longer than the sequence
    s.host.input('ghost', { L: 1, p: [g.seq[0]], t: s.clock.t });
    s.host.input('a', 'junk');
    expect(g.stats('a').prog).toBe(0);
    s.advance(500);
    s.host.input('a', { L: 1, p: [g.seq[0]], t: s.clock.t });
    expect(g.stats('a').status).toBe(1);
    s.host.input('a', { L: 1, p: [(g.seq[0] + 1) % 4], t: s.clock.t });       // already done: ignored
    expect(g.stats('a').status).toBe(1);
  });
  it('a level-N list sent too soon (faster than humanly possible) is dropped', () => {
    const s = setup(['a', 'b'], ['b']);
    const g = s.host.game;
    while (g.level < 4) { s.advance(100); }
    s.toInput();
    s.host.input('a', { L: g.level, p: g.seq.slice(0, g.level), t: s.clock.t });
    expect(g.stats('a').status).toBe(0);
    s.advance(g.level * MIN_TAP_MS + 400);
    s.host.input('a', { L: g.level, p: g.seq.slice(0, g.level), t: s.clock.t });
    expect(g.stats('a').status).toBe(1);
  });
  it('running out of time counts as a mistake; if nobody succeeds the game ends', () => {
    const s = setup(['a', 'b']);
    s.advance(20_000);
    expect(s.host.isOver()).toBe(true);
    expect(s.events.filter((e) => e.k === 'L').length).toBe(1);
    const r = s.host.result();
    expect(r.placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('speed breaks ties between equal lengths', () => {
    const s = setup(['a', 'b']); s.toInput();
    const g = s.host.game;
    s.advance(300); s.host.input('a', { L: 1, p: [g.seq[0]], t: s.clock.t });
    s.advance(1500); s.host.input('b', { L: 1, p: [g.seq[0]], t: s.clock.t });
    s.advance(200);
    expect(g.scoreOf('a')).toBeGreaterThan(g.scoreOf('b'));
    expect(g.scoreOf('a') - g.scoreOf('b')).toBeLessThan(1000);
    expect(g.result().placements[0].playerId).toBe('a');
  });
  it('snapshot is tiny', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids.slice(1)); s.advance(5000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(200);
  });
});

describe('memory-blitz bots and result', () => {
  const play = (d: 1 | 2 | 3, seed: number) => { const s = setup(['x'], ['x'], d, seed, 120); s.advance(120_000); return s.host.game.stats('x').best; };
  it('bots play on all 3 difficulties and get better', () => {
    const avg = (d: 1 | 2 | 3) => { let t = 0; for (let seed = 1; seed <= 12; seed++) t += play(d, seed); return t / 12; };
    const [e, n, h] = [avg(1), avg(2), avg(3)];
    expect(e).toBeGreaterThan(0.5); expect(n).toBeGreaterThan(e); expect(h).toBeGreaterThan(n);
    expect(e).toBeLessThan(5);
  });
  it('is deterministic with same seed/secret', () => {
    const run = () => { const s = setup(['a', 'b', 'c'], ['a', 'b', 'c'], 2, 21); s.advance(70_000); return JSON.stringify(s.host.result()); };
    expect(run()).toBe(run());
  });
  it('isOver near the duration, result shape with German highlights', () => {
    const s = setup(['a', 'b', 'c'], ['a', 'b', 'c'], 3, 9);
    s.advance(90_000);
    expect(s.host.isOver()).toBe(true);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3); expect(r.placements[0].place).toBe(1);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    expect(new MemoryGame(['a'], 30, 1, 1, createRng(1), 1, 1).result().highlights.length).toBeLessThanOrEqual(3);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('memory-blitz'); expect(mod.meta.category).toBe('memory'); });
});
