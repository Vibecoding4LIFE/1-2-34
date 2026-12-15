import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { BombHost } from '../../src/games/bomben-weitergabe';
import { BombGame, MIN_FUSE, MIN_REACT, SYMBOLS, WRONG_LOCK, fuseTarget, makeTask, taskAnswer } from '../../src/games/bomben-weitergabe/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 8, durationSec = 60, secret = 123) {
  const bc: any[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => 0, snapshotHz: 10, broadcast: (e: unknown) => bc.push(e), sendTo: () => {},
  } as HostCtx;
  const host = new BombHost(secret); host.init(ctx); host.start();
  const advance = (sec: number) => { for (let x = 0; x < sec; x += 1 / 30) { for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(1 / 30); if (host.isOver()) break; } };
  return { host, game: host.game, bc, advance };
}
const toLive = (g: BombGame) => { while (g.phase !== 'live') g.update(0.05); };
const solve = (g: BombGame) => ({ k: 'a', n: g.serial, a: taskAnswer(g.task) });

describe('bomben-weitergabe tasks', () => {
  it('tasks are valid, deterministic and have a unique correct answer', () => {
    for (let s = 1; s < 50; s++) for (const d of [1, 2, 3] as const) {
      const t = makeTask(createRng(s), d), t2 = makeTask(createRng(s), d);
      expect(t).toEqual(t2); expect(new Set(t.o).size).toBe(4); expect(t.o).toContain(t.sy);
      const a = taskAnswer(t); expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(4);
      if (t.k === 0) expect(t.o[a]).toBe(t.sy);
      if (d === 1) expect(t.k).not.toBe(2);
    }
    expect(SYMBOLS.length).toBeGreaterThanOrEqual(8);
  });
  it('fuse target scales with players and time and stays in bounds', () => {
    expect(fuseTarget(60, 12)).toBeLessThan(fuseTarget(60, 3)); expect(fuseTarget(1, 2)).toBeGreaterThanOrEqual(3.5); expect(fuseTarget(1000, 2)).toBeLessThanOrEqual(14);
  });
});

describe('bomben-weitergabe rules', () => {
  it('hidden fuse differs per secret, never appears in snapshots or events', () => {
    const a = setup(['a', 'b', 'c'], [], 2, 8, 60, 1), b = setup(['a', 'b', 'c'], [], 2, 8, 60, 2);
    toLive(a.game); toLive(b.game);
    expect(a.game.fuse).not.toBe(b.game.fuse);
    expect(a.game.fuse).toBeGreaterThanOrEqual(MIN_FUSE);
    const snap = JSON.stringify(a.host.snapshot());
    expect(snap).not.toContain(String(a.game.fuse)); expect(Object.keys(a.host.snapshot() as object)).not.toContain('fuse');
    expect(JSON.stringify(a.bc)).not.toContain('fuse');
  });
  it('only the holder can pass, with the right answer, a fresh serial and after the minimum reaction time', () => {
    const { game: g } = setup(['a', 'b', 'c']);
    toLive(g);
    const h = g.holder; const o = ['a', 'b', 'c'].find((i) => i !== h)!;
    g.update(0.5);
    expect(g.answer(o, solve(g))).toBe('ignored');
    expect(g.answer(h, { ...solve(g), n: g.serial + 1 })).toBe('ignored');
    expect(g.answer(h, { k: 'a', n: g.serial, a: 9 })).toBe('ignored'); expect(g.answer(h, null)).toBe('ignored'); expect(g.answer(h, { k: 'a', n: g.serial, a: 1.5 })).toBe('ignored');
    const s0 = g.serial;
    expect(g.answer(h, solve(g))).toBe('pass');
    expect(g.holder).not.toBe(h); expect(g.serial).toBe(s0 + 1); expect(g.passes[h]).toBe(1);
    expect(g.answer(h, solve(g))).toBe('ignored'); // no longer the holder
  });
  it('rejects answers faster than a human can react', () => {
    const { game: g } = setup(['a', 'b']);
    toLive(g); expect(g.taskAge).toBeLessThan(MIN_REACT);
    expect(g.answer(g.holder, solve(g))).toBe('ignored');
  });
  it('a wrong answer locks the holder briefly and issues a new task', () => {
    const { game: g } = setup(['a', 'b', 'c']);
    toLive(g); g.update(0.5);
    const h = g.holder; const wrong = (taskAnswer(g.task) + 1) % 4; const s0 = g.serial;
    expect(g.answer(h, { k: 'a', n: g.serial, a: wrong })).toBe('miss');
    expect(g.holder).toBe(h); expect(g.serial).toBe(s0 + 1);
    g.update(0.5); expect(g.answer(h, solve(g))).toBe('ignored');
    g.update(WRONG_LOCK); expect(g.answer(h, solve(g))).toBe('pass');
  });
  it('passes never go to eliminated players or back to the sender when others exist', () => {
    const { game: g } = setup(['a', 'b', 'c', 'd']);
    let passes = 0;
    for (let i = 0; i < 400 && !g.over; i++) {
      g.update(0.1);
      if (g.phase !== 'live') continue;
      const h = g.holder;
      if (g.answer(h, solve(g)) === 'pass') { passes++; expect(g.alive).toContain(g.holder); expect(g.holder).not.toBe(h); }
    }
    expect(passes).toBeGreaterThan(3);
  });
  it('the holder at the explosion is out, elimination order decides the ranking, survivors tie for first', () => {
    const g = new BombGame(['a', 'b', 'c'], 12, 2, 1, createRng(5), 1);
    for (let i = 0; i < 4000 && !g.over; i++) g.update(0.05);
    expect(g.over).toBe(true);
    expect(g.out.length).toBeGreaterThanOrEqual(1);
    const r = g.result();
    const first = r.placements.find((p) => p.playerId === g.out[0])!;
    for (const p of r.placements) if (p.playerId !== g.out[0]) expect(p.place).toBeLessThanOrEqual(first.place);
    expect(r.placements.filter((p) => p.place === 1).length).toBe(g.alive.length);
  });
  it('a full elimination ends with one survivor when time allows, last eliminated is second', () => {
    const g = new BombGame(['a', 'b', 'c', 'd'], 60, 2, 1, createRng(7), 2);
    for (let i = 0; i < 6000 && !g.over; i++) g.update(0.05);
    expect(g.alive.length).toBeLessThanOrEqual(2);
    if (g.alive.length === 1) { const r = g.result(); expect(r.placements[0].playerId).toBe(g.alive[0]); expect(r.placements[0].place).toBe(1); expect(r.placements.find((p) => p.playerId === g.out[g.out.length - 1])!.place).toBe(2); expect(r.placements.map((p) => p.place)).toEqual([1, 2, 3, 4]); }
  });
  it('time up explodes the bomb and ends the game with tied survivors', () => {
    const g = new BombGame(['a', 'b', 'c', 'd', 'e', 'f'], 8, 2, 1, createRng(9), 3);
    for (let i = 0; i < 2000 && !g.over; i++) g.update(0.05);
    expect(g.over).toBe(true); expect(g.alive.length).toBeGreaterThanOrEqual(1);
    const r = g.result(); expect(r.placements.length).toBe(6);
    expect(r.placements.filter((p) => p.place === 1).length).toBe(g.alive.length);
  });
  it('single player finishes immediately; result shape is valid', () => {
    const { host } = setup(['solo']); host.update(0.1); expect(host.isOver()).toBe(true);
    const r = host.result(); expect(r.placements.length).toBe(1); expect(r.placements[0].place).toBe(1);
  });
  it('is deterministic for the same seed + secret with bots', () => {
    const run = () => { const s = setup(['b1', 'b2', 'b3', 'b4'], ['b1', 'b2', 'b3', 'b4'], 2, 11, 60, 99); s.advance(70); return JSON.stringify([s.game.out, s.game.passes]); };
    expect(run()).toBe(run());
  });
  it('snapshot is small and events carry player indexes only', () => {
    const s = setup(Array.from({ length: 12 }, (_, i) => `p${i}`), Array.from({ length: 12 }, (_, i) => `p${i}`), 3);
    s.advance(20); expect(JSON.stringify(s.host.snapshot()).length).toBeLessThan(250);
    expect(s.bc.some((e) => e.k === 'pass')).toBe(true);
    for (const e of s.bc) expect(['pass', 'boom', 'miss']).toContain(e.k);
  });
});

describe('bomben-weitergabe bots', () => {
  for (const d of [1, 2, 3] as const) {
    it(`bots play to the end on difficulty ${d}`, () => {
      const ids = ['b0', 'b1', 'b2', 'b3', 'b4'];
      const s = setup(ids, ids, d, 20 + d, 60);
      s.advance(70);
      expect(s.host.isOver()).toBe(true);
      const r = s.host.result();
      expect(r.placements.length).toBe(5); expect(r.placements[0].place).toBe(1);
      expect(r.highlights.length).toBeGreaterThan(0); expect(r.highlights.length).toBeLessThanOrEqual(3);
      for (const h of r.highlights) expect(ids).toContain(h.playerId);
      expect(s.game.out.length).toBeGreaterThanOrEqual(1);
    });
  }
  it('harder bots pass faster', () => {
    const avg = (d: 1 | 2 | 3) => { let t = 0, n = 0; for (let k = 1; k <= 6; k++) { const ids = ['b0', 'b1', 'b2']; const s = setup(ids, ids, d, k, 40); s.advance(45); for (const e of s.bc) if (e.k === 'pass') { t += e.ms; n++; } } return t / n; };
    expect(avg(3)).toBeLessThan(avg(1));
  });
  it('module meta', () => { expect(mod.meta.id).toBe('bomben-weitergabe'); expect(mod.meta.durationSec).toBeGreaterThanOrEqual(30); });
});
