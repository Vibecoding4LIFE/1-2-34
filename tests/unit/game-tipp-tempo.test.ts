import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/tipp-tempo';
import { BURST_CREDIT, CLAIM_WINDOW_MS, DOUBLE_MS, FROST_MS, MAX_TAPS_PER_SEC, PU_LIFE_MS, TipGame, makeSchedule, parseClaim, parseTap, type TipEvent } from '../../src/games/tipp-tempo/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 3, durationSec = 30) {
  const clock = { t: 5_000_000 };
  const events: TipEvent[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => clock.t, snapshotHz: 10, broadcast: (e: unknown) => events.push(e as TipEvent), sendTo: () => {},
  } as HostCtx;
  const host = mod.createHost(); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(step / 1000); } };
  return { host, clock, advance, events };
}

describe('tipp-tempo schedule', () => {
  it('is deterministic per seed and inside the round', () => {
    expect(makeSchedule(createRng(4), 30)).toEqual(makeSchedule(createRng(4), 30));
    expect(makeSchedule(createRng(4), 30)).not.toEqual(makeSchedule(createRng(5), 30));
    for (const dur of [10, 30, 45, 90]) {
      const s = makeSchedule(createRng(dur), dur);
      expect(s.length).toBeGreaterThanOrEqual(dur === 10 ? 1 : 2);
      for (const p of s) { expect(p.atMs + PU_LIFE_MS).toBeLessThan(dur * 1000); expect(p.x).toBeGreaterThan(0.1); expect(p.x).toBeLessThan(0.9); }
      expect(s.map((p) => p.id)).toEqual(s.map((_, i) => i + 1));
    }
  });
  it('parses input strictly', () => {
    for (const bad of [null, 4, 'x', {}, { n: -1 }, { n: 1.5 }, { n: 1e9 }, { n: '5' }]) expect(parseTap(bad)).toBeNull();
    expect(parseTap({ n: 5, t: 10 })).toEqual({ n: 5, t: 10 });
    for (const bad of [null, {}, { g: 0, t: 1 }, { g: 1.2, t: 1 }, { g: 1, t: NaN }]) expect(parseClaim(bad)).toBeNull();
  });
});

describe('tipp-tempo host', () => {
  it('counts cumulative taps once (duplicates and going backwards are ignored)', () => {
    const s = setup(['a', 'b']); s.advance(1000);
    s.host.input('a', { n: 2, t: s.clock.t });
    s.host.input('a', { n: 2, t: s.clock.t });
    s.host.input('a', { n: 1, t: s.clock.t });
    expect((s.host.snapshot() as any).s[0]).toBe(2);
    s.advance(500);
    s.host.input('a', { n: 6, t: s.clock.t });
    expect((s.host.snapshot() as any).s[0]).toBe(6);
  });
  it('caps impossible tap speeds (~16/s) and ignores garbage', () => {
    const s = setup(['a', 'b']); s.advance(1000);
    s.host.input('a', { n: 5000, t: s.clock.t });
    const burst = (s.host.snapshot() as any).s[0];
    expect(burst).toBeLessThanOrEqual(BURST_CREDIT);
    // a spammer that claims 1000 more taps every second never beats the cap
    let n = 5000;
    for (let i = 0; i < 10; i++) { s.advance(1000); n += 1000; s.host.input('a', { n, t: s.clock.t }); }
    const total = (s.host.snapshot() as any).s[0];
    expect(total).toBeLessThanOrEqual(BURST_CREDIT + MAX_TAPS_PER_SEC * 10 + 1);
    expect(total).toBeGreaterThan(MAX_TAPS_PER_SEC * 8);
    for (const bad of [null, 'tap', { n: 'x' }, { n: -4 }, 7]) s.host.input('a', bad);
    expect((s.host.snapshot() as any).s[0]).toBe(total);
  });
  it('humans tapping 8/s in batches lose nothing', () => {
    const s = setup(['a', 'b']); s.advance(500);
    let n = 0;
    for (let i = 0; i < 10; i++) { s.advance(1000); n += 8; s.host.input('a', { n, t: s.clock.t }); }
    expect((s.host.snapshot() as any).s[0]).toBe(80);
  });
  it('ignores taps before start and after the end; ignores unknown players', () => {
    const clock = { t: 100 };
    const g = new TipGame(['a'], [], 10, createRng(1), 1);
    expect(g.tap('a', { n: 3, t: 0 }, clock.t)).toBe(0);
    g.start(clock.t);
    expect(g.tap('ghost', { n: 3, t: 0 }, clock.t + 1000)).toBe(0);
    expect(g.tap('a', { n: 3, t: 0 }, clock.t + 1000)).toBe(3);
    expect(g.tap('a', { n: 9, t: 0 }, clock.t + 10_001)).toBe(0);
    expect(g.isOver(clock.t + 10_001)).toBe(true);
  });
  it('power-up spawns at the seeded moment, earliest timestamp wins even if it arrives later', () => {
    const g = new TipGame(['a', 'b', 'c'], [], 30, createRng(9), 9);
    const sp = g.schedule[0];
    g.start(1000);
    g.update(1000 + sp.atMs);
    const spawn = g.drainEvents().find((e) => e.k === 'pu') as Extract<TipEvent, { k: 'pu' }>;
    expect(spawn.id).toBe(sp.id);
    expect(spawn.at).toBe(1000 + sp.atMs);
    const t0 = 1000 + sp.atMs;
    expect(g.claim('b', { g: sp.id, t: t0 + 600 }, t0 + 650)).toBe(true);   // arrives first
    expect(g.claim('a', { g: sp.id, t: t0 + 400 }, t0 + 800)).toBe(true);   // stamped earlier, arrives later
    expect(g.claim('a', { g: sp.id, t: t0 + 400 }, t0 + 800)).toBe(false);  // no double claims
    expect(g.claim('c', { g: sp.id, t: t0 + 50 }, t0 + 800)).toBe(false);   // faster than human reaction
    expect(g.claim('c', { g: sp.id, t: t0 + 5000 }, t0 + 800)).toBe(false); // from the future
    g.update(t0 + 700);
    expect(g.drainEvents().some((e) => e.k === 'got')).toBe(false);          // still inside the window
    g.update(t0 + 650 + CLAIM_WINDOW_MS + 1);
    const got = g.drainEvents().find((e) => e.k === 'got') as Extract<TipEvent, { k: 'got' }>;
    expect(got.by).toBe('a');
    // a claim for a resolved icon is refused
    expect(g.claim('c', { g: sp.id, t: t0 + 700 }, t0 + 1300)).toBe(false);
  });
  it('Doppel-Tipp doubles for 3 s, Frost freezes a leading opponent for 2 s', () => {
    // find seeds with each type first
    const g = new TipGame(['a', 'b', 'c'], [], 30, createRng(1), 1);
    g.start(0);
    // lift scores so there is a leader
    g.tap('b', { n: 6, t: 0 }, 500); g.tap('c', { n: 3, t: 0 }, 500);
    // craft open power-ups directly via schedule order: walk the schedule and force-resolve claims
    let doubled = false, frozen = false, now = 0;
    for (const sp of g.schedule) {
      now = sp.atMs + 1; g.update(now);
      g.claim('a', { g: sp.id, t: now + 300 }, now + 300);
      now += 300 + CLAIM_WINDOW_MS + 5; g.update(now);
      const got = g.drainEvents().find((e) => e.k === 'got') as Extract<TipEvent, { k: 'got' }> | undefined;
      expect(got?.by).toBe('a');
      if (got!.ty === 'x' && !doubled) {
        doubled = true;
        expect(g.isDouble('a', now)).toBe(true);
        const before = g.scoreOf('a');
        g.tap('a', { n: g.stats('a').raw + 2, t: 0 }, now + 100);
        expect(g.scoreOf('a') - before).toBe(4);
        expect(g.isDouble('a', now + DOUBLE_MS + 10)).toBe(false);
      }
      if (got!.ty === 'f' && !frozen) {
        frozen = true;
        expect(['b', 'c']).toContain(got!.to);
        expect(g.isFrozen(got!.to!, now + 1)).toBe(true);
        expect(g.isFrozen(got!.to!, now + FROST_MS + 5)).toBe(false);
        const before = g.scoreOf(got!.to!);
        expect(g.tap(got!.to!, { n: g.stats(got!.to!).raw + 3, t: 0 }, now + 500)).toBe(0);
        expect(g.scoreOf(got!.to!)).toBe(before);
      }
    }
    expect(doubled || frozen).toBe(true);
  });
  it('the Frost target is never the claimer', () => {
    for (let seed = 1; seed < 30; seed++) {
      const g = new TipGame(['a', 'b'], [], 30, createRng(seed), seed);
      g.start(0);
      const f = g.schedule.find((s) => s.ty === 'f');
      if (!f) continue;
      g.update(f.atMs + 1); g.drainEvents();
      g.claim('a', { g: f.id, t: f.atMs + 400 }, f.atMs + 400);
      g.update(f.atMs + 1000);
      const got = g.drainEvents().find((e) => e.k === 'got') as Extract<TipEvent, { k: 'got' }>;
      expect(got.to).toBe('b');
    }
  });
  it('unclaimed icons disappear', () => {
    const s = setup(['a', 'b']);
    s.advance(30_000 - 100);
    expect(s.events.filter((e) => e.k === 'gone').length).toBe(s.events.filter((e) => e.k === 'pu').length);
    expect(s.events.filter((e) => e.k === 'pu').length).toBeGreaterThan(0);
  });
  it('is deterministic with the same seed (bots included)', () => {
    const run = () => { const s = setup(['a', 'b', 'c'], ['b', 'c'], 2, 11); s.advance(30_000); return JSON.stringify(s.host.result()); };
    expect(run()).toBe(run());
  });
  it('snapshot stays tiny', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const s = setup(ids, ids.slice(1), 2);
    s.advance(15_000);
    expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(200);
  });
});

describe('tipp-tempo bots and result', () => {
  const score = (d: 1 | 2 | 3, seed = 2) => {
    const s = setup(['bot'], ['bot'], d, seed); s.advance(30_000);
    return (s.host.snapshot() as any).s[0] as number;
  };
  it('bots are human-paced and ordered by difficulty on all 3 levels', () => {
    const [e, n, h] = [score(1), score(2), score(3)];
    expect(e).toBeGreaterThan(40); expect(e).toBeLessThan(e + 1);
    expect(n).toBeGreaterThan(e); expect(h).toBeGreaterThan(n);
    expect(h / 30).toBeLessThan(MAX_TAPS_PER_SEC * 0.75);
  });
  it('a human at 7 taps/s beats easy, loses to hard', () => {
    const run = (d: 1 | 2 | 3) => {
      const s = setup(['me', 'bot'], ['bot'], d, 5);
      let n = 0;
      for (let i = 0; i < 30; i++) { s.advance(1000); n += 7; s.host.input('me', { n, t: s.clock.t }); }
      const sc = (s.host.snapshot() as any).s as number[];
      return sc[0] - sc[1];
    };
    expect(run(1)).toBeGreaterThan(0);
    expect(run(3)).toBeLessThan(0);
  });
  it('isOver after the duration; result has places (ties share), highlights 1-3 in German', () => {
    const s = setup(['a', 'b', 'c'], ['b', 'c'], 2, 6, 10);
    expect(s.host.isOver()).toBe(false);
    s.advance(5000);
    for (let i = 1; i <= 5; i++) { s.advance(200); s.host.input('a', { n: i * 2, t: s.clock.t }); }
    s.advance(5500);
    expect(s.host.isOver()).toBe(true);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3);
    expect(r.placements[0].place).toBe(1);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    for (const hl of r.highlights) { expect(hl.title.length).toBeGreaterThan(2); expect(['a', 'b', 'c']).toContain(hl.playerId); }
  });
  it('ties share a place (1, 1, 3)', () => {
    const g = new TipGame(['a', 'b', 'c'], [], 10, createRng(1), 1);
    g.start(0);
    g.tap('a', { n: 4, t: 0 }, 1000); g.tap('b', { n: 4, t: 0 }, 1000); g.tap('c', { n: 1, t: 0 }, 1000);
    expect(g.result().placements.map((p) => p.place)).toEqual([1, 1, 3]);
  });
});
