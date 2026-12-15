import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/wackel-turm';
import { FIRST_SPAWN_MS, HALF, MIN_HOLD_MS, PERFECT_TOL, W0, blockPos, canDrop, dropBlock, makeLevels, newTower, parseDrops, replay } from '../../src/games/wackel-turm/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 5, durationSec = 60) {
  const clock = { t: 5_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 2 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = mod.createHost(); host.init(ctx); host.start();
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(step / 1000); } };
  return { host, clock, advance, levels: makeLevels(createRng(seed), 2) };
}

/** Time at which the swinging block is exactly over the tower top (search forward). */
function perfectTime(tw: ReturnType<typeof newTower>, levels: ReturnType<typeof makeLevels>): number {
  const lv = levels[tw.h];
  for (let t = tw.S + MIN_HOLD_MS; t < tw.S + 6000; t++) if (Math.abs(blockPos(lv, t - tw.S) - tw.cx) <= PERFECT_TOL * 0.5) return t;
  throw new Error('no perfect time');
}

describe('wackel-turm logic', () => {
  it('levels are deterministic per seed and the same for everyone', () => {
    expect(makeLevels(createRng(9), 2)).toEqual(makeLevels(createRng(9), 2));
    expect(makeLevels(createRng(9), 2)).not.toEqual(makeLevels(createRng(10), 2));
    const lv = makeLevels(createRng(1), 2);
    expect(lv.slice(0, 3).every((l) => l.type === 0)).toBe(true);
    expect(lv.some((l) => l.type === 1)).toBe(true);
    expect(lv.some((l) => l.type === 2)).toBe(true);
    expect(lv[40].speed).toBeGreaterThan(lv[0].speed);
  });
  it('block position stays inside the swing range and is periodic', () => {
    const lv = makeLevels(createRng(2), 2)[5];
    for (let t = 0; t < 20000; t += 37) { const x = blockPos(lv, t); expect(x).toBeGreaterThanOrEqual(-HALF - 1e-9); expect(x).toBeLessThanOrEqual(HALF + 1e-9); }
  });
  it('perfect drop keeps width and restores some; offset drop cuts the overhang; total miss ends', () => {
    const levels = makeLevels(createRng(3), 2);
    const tw = newTower();
    let r = dropBlock(tw, levels, perfectTime(tw, levels));
    expect(r.kind).toBe('perfect'); expect(tw.w).toBe(W0); expect(tw.h).toBe(1);
    // an offset drop narrows
    const lv = levels[1]; let t = tw.S + MIN_HOLD_MS; while (Math.abs(blockPos(lv, t - tw.S) - tw.cx - 30) > 1) t++;
    r = dropBlock(tw, levels, t);
    expect(r.kind).toBe('ok'); expect(Math.abs(tw.w - (W0 - 30))).toBeLessThan(2); expect(Math.abs(tw.cx - 15)).toBeLessThan(2);
    // far away -> miss
    const lv2 = levels[2]; let t2 = tw.S + MIN_HOLD_MS; while (Math.abs(blockPos(lv2, t2 - tw.S) - tw.cx) < tw.w / 2 + W0 / 2 + 5) t2++;
    expect(dropBlock(tw, levels, t2).kind).toBe('miss'); expect(tw.over).toBe(true); expect(canDrop(tw, t2 + 5000)).toBe(false);
  });
  it('regained width never exceeds the base width', () => {
    const levels = makeLevels(createRng(4), 2); const tw = newTower();
    for (let i = 0; i < 12; i++) dropBlock(tw, levels, perfectTime(tw, levels));
    expect(tw.w).toBe(W0); expect(tw.perfects).toBe(12); expect(tw.bestStreak).toBe(12);
  });
  it('replay equals incremental simulation and rejects illegal drop lists', () => {
    const levels = makeLevels(createRng(6), 2); const tw = newTower(); const drops: number[] = [];
    for (let i = 0; i < 8; i++) { const d = perfectTime(tw, levels) + i * 3; drops.push(d); dropBlock(tw, levels, d); }
    const rep = replay(drops, levels, 1e9);
    expect(rep.h).toBe(tw.h); expect(rep.cx).toBeCloseTo(tw.cx, 9);
    expect(replay([FIRST_SPAWN_MS + 5], levels, 1e9).h).toBe(0);        // too soon after the block appeared
    expect(parseDrops({ d: [1, NaN] })).toBeNull(); expect(parseDrops({ d: [-5] })).toBeNull(); expect(parseDrops({ d: 'x' })).toBeNull(); expect(parseDrops(null)).toBeNull();
    expect(parseDrops({ d: new Array(500).fill(1000) })).toBeNull();
  });
});

describe('wackel-turm host', () => {
  it('re-simulates drops: a client cannot claim a height', () => {
    const s = setup(['a', 'b']); const g = (s.host as any).game;
    s.advance(20000);
    const tw = newTower(); const drops: number[] = [];
    for (let i = 0; i < 5; i++) { const d = perfectTime(tw, s.levels); drops.push(d); dropBlock(tw, s.levels, d); }
    s.host.input('a', { d: drops, h: 99 });                           // extra claim ignored
    expect(g.st.a.tower.h).toBe(5);
    s.host.input('b', { d: [1000, 1001, 1002, 1003] });               // impossible rhythm: only the first one counts
    expect(g.st.b.tower.h).toBeLessThanOrEqual(1);
    s.host.input('b', { h: 50 }); s.host.input('b', null); s.host.input('b', 'cheat');
    expect(g.st.b.tower.h).toBeLessThanOrEqual(1);
    expect((s.host.snapshot() as any).h[0]).toBe(5);
  });
  it('rejects drops stamped in the future and after the end; repeats are idempotent', () => {
    const s = setup(['a']); const g = (s.host as any).game;
    const tw = newTower(); const drops: number[] = [];
    for (let i = 0; i < 3; i++) { const d = perfectTime(tw, s.levels); drops.push(d); dropBlock(tw, s.levels, d); }
    s.host.input('a', { d: drops });                                   // host clock is at 0 ms -> far future
    expect(g.st.a.tower.h).toBe(0);
    s.advance(drops[2] + 100);
    s.host.input('a', { d: drops }); s.host.input('a', { d: drops });
    expect(g.st.a.tower.h).toBe(3);
  });
  it('bots on every difficulty build towers, harder bots build higher on average', () => {
    const avg: number[] = [];
    for (const diff of [1, 2, 3] as const) {
      let total = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const s = setup(['b1', 'b2'], ['b1', 'b2'], diff, seed); s.advance(61_000);
        const g = (s.host as any).game; total += g.st.b1.tower.h + g.st.b2.tower.h;
      }
      avg.push(total / 12);
    }
    expect(avg[0]).toBeGreaterThan(1);
    expect(avg[2]).toBeGreaterThan(avg[0]);
    expect(avg[0]).toBeLessThan(avg[2] * 0.9);
  });
  it('isOver when time is up or everyone has toppled; result shape with shared places', () => {
    const s = setup(['a', 'b', 'c'], ['b'], 1);
    expect(s.host.isOver()).toBe(false);
    s.advance(61_000);
    expect(s.host.isOver()).toBe(true);
    const r = s.host.result();
    expect(r.placements).toHaveLength(3);
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    for (const h of r.highlights) { expect(typeof h.title).toBe('string'); expect(['a', 'b', 'c']).toContain(h.playerId); }
    const t = setup(['x', 'y']); t.advance(5000);
    const rr = t.host.result();   // nobody dropped: tie for first
    expect(rr.placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('ends early when every tower has toppled', () => {
    const s = setup(['b1', 'b2'], ['b1', 'b2'], 1, 11);
    for (let i = 0; i < 2000 && !s.host.isOver(); i++) s.advance(500);
    expect(s.host.isOver()).toBe(true);
  });
});
