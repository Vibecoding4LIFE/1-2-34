import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/labyrinth-rennen';
import { DX, DY, bfsFrom, cellAt, cellsPerSec, decodePath, encodePath, generateMaze, mazeDims, route } from '../../src/games/labyrinth-rennen/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 7, durationSec = 60) {
  const clock = { t: 7_000_000 };
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 2 as const, now: () => clock.t, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = mod.createHost(); host.init(ctx); host.start();
  const { cols, rows } = mazeDims(difficulty, ids.length);
  const maze = generateMaze(createRng(seed), cols, rows);
  const advance = (ms: number, step = 33) => { for (let x = 0; x < ms; x += step) { clock.t += step; for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(step / 1000); } };
  return { host, clock, advance, maze, game: (host as any).game };
}

/** Shortest path from start to goal as a list of directions. */
function solve(m: ReturnType<typeof generateMaze>): number[] {
  const r = route(m, m.start, m.goal), out: number[] = [];
  for (let i = 1; i < r.length; i++) for (let d = 0; d < 4; d++) if ((m.open[r[i - 1]] & (1 << d)) && cellAt(m, (r[i - 1] % m.cols) + DX[d], ((r[i - 1] / m.cols) | 0) + DY[d]) === r[i]) { out.push(d); break; }
  return out;
}

describe('labyrinth logic', () => {
  it('is deterministic per seed, fully connected, goal far from start', () => {
    const a = generateMaze(createRng(5), 11, 16), b = generateMaze(createRng(5), 11, 16), c = generateMaze(createRng(6), 11, 16);
    expect(Array.from(a.open)).toEqual(Array.from(b.open)); expect(a.start).toBe(b.start); expect(a.goal).toBe(b.goal);
    expect(Array.from(a.open)).not.toEqual(Array.from(c.open));
    const d = bfsFrom(a, a.start);
    expect(Array.from(d).every((v) => v >= 0)).toBe(true);
    expect(d[a.goal]).toBeGreaterThan(20);
    expect(a.dist[a.start]).toBe(d[a.goal]);
  });
  it('walls are symmetric (no one-way openings) and the border is closed', () => {
    const m = generateMaze(createRng(9), 13, 18);
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d], o = !!(m.open[y * m.cols + x] & (1 << d));
      if (nx < 0 || ny < 0 || nx >= m.cols || ny >= m.rows) expect(o).toBe(false);
      else expect(o).toBe(!!(m.open[ny * m.cols + nx] & (1 << ((d + 2) & 3))));
    }
  });
  it('size grows with difficulty and player count', () => {
    expect(mazeDims(1, 4).cols).toBeLessThan(mazeDims(2, 4).cols); expect(mazeDims(2, 4).cols).toBeLessThan(mazeDims(3, 4).cols);
    expect(mazeDims(2, 10).cols).toBeGreaterThan(mazeDims(2, 4).cols);
  });
  it('path codec round-trips and rejects junk', () => {
    const moves = [1, 1, 1, 2, 2, 3, ...new Array(80).fill(0), 1];
    expect(decodePath(encodePath(moves))).toEqual(moves);
    expect(encodePath([1, 1, 1, 1])).toBe('14');
    for (const bad of ['x', '5a', '1', '1z!', 12, null, '10']) expect(decodePath(bad)).toBeNull();
  });
});

describe('labyrinth host', () => {
  it('accepts the shortest path, ranks finisher above non-finishers and records the time', () => {
    const s = setup(['a', 'b']); const path = solve(s.maze);
    s.advance(path.length / cellsPerSec(2) * 1000 + 1500);
    s.host.input('a', { p: encodePath(path), t: s.clock.t - 7_000_000 });
    const g = s.game;
    expect(g.st.a.cell).toBe(s.maze.goal); expect(g.st.a.finishMs).toBeGreaterThan(0);
    expect(s.host.result().placements[0].playerId).toBe('a');
    expect((s.host.snapshot() as any).f).toBe(1);
  });
  it('rejects walking through walls (path is cut at the first illegal step)', () => {
    const s = setup(['a']); const m = s.maze; const good = solve(m).slice(0, 4);
    s.advance(10_000);
    let bad = -1; for (let d = 0; d < 4; d++) if (!(m.open[m.start] & (1 << d))) bad = d;
    s.host.input('a', { p: encodePath([bad]), t: 100 });
    expect(s.game.st.a.steps).toBe(0);
    s.host.input('a', { p: encodePath([...good.slice(0, 2), ...good.slice(0, 2).map((d) => d)]), t: 100 });
    expect(s.game.st.a.steps).toBeGreaterThanOrEqual(2);
    // cumulative repeats are idempotent
    const steps = s.game.st.a.steps; s.host.input('a', { p: encodePath(good.slice(0, 2)), t: 100 });
    expect(s.game.st.a.steps).toBe(steps);
  });
  it('clamps impossible speed: a full solution reported at t=0 is not accepted yet', () => {
    const s = setup(['a']); const path = solve(s.maze);
    s.advance(500);
    s.host.input('a', { p: encodePath(path), t: 1 });
    expect(s.game.st.a.steps).toBeLessThan(path.length);
    expect(s.game.st.a.finishMs).toBe(0);
    s.advance(path.length / cellsPerSec(2) * 1000 / 1.2);        // time passes: the same cumulative claim becomes legal
    s.host.input('a', { p: encodePath(path), t: 1 });
    expect(s.game.st.a.steps).toBeGreaterThan(10);
  });
  it('ignores malformed input and finish time cannot be faster than the speed limit', () => {
    const s = setup(['a']); s.advance(3000);
    for (const bad of [null, 'x', {}, { p: 5, t: 1 }, { p: '1a', t: NaN }, { p: '9a', t: 1 }, { t: 5 }]) s.host.input('a', bad);
    expect(s.game.st.a.steps).toBe(0);
  });
  it('bots on every difficulty finish eventually; harder bots are faster', () => {
    const t: number[] = [];
    for (const diff of [1, 2, 3] as const) {
      let sum = 0;
      for (let seed = 1; seed <= 4; seed++) {
        const s = setup(['b'], ['b'], diff, seed, 120); s.advance(120_000);
        expect(s.game.st.b.steps).toBeGreaterThan(10);
        sum += s.game.st.b.finishMs > 0 ? s.game.st.b.finishMs : 120_000;
      }
      t.push(sum / 4);
    }
    expect(t[2]).toBeLessThan(t[0]);
    expect(t[2]).toBeLessThan(60_000);
  });
  it('isOver when all finished or time is up; ties share a place; result shape', () => {
    const s = setup(['a', 'b', 'c'], [], 2);
    expect(s.host.isOver()).toBe(false);
    s.advance(61_000);
    expect(s.host.isOver()).toBe(true);
    const r = s.host.result();
    expect(r.placements.map((p) => p.place)).toEqual([1, 1, 1]);   // nobody moved
    expect(r.highlights.length).toBeGreaterThanOrEqual(1); expect(r.highlights.length).toBeLessThanOrEqual(3);
    const f = setup(['a', 'b'], ['a', 'b'], 3, 3, 120); f.advance(120_000);
    expect(f.host.isOver()).toBe(true);
    const rr = f.host.result();
    expect(rr.placements).toHaveLength(2); expect(rr.placements[0].score).toBeGreaterThan(0);
  });
  it('non-finishers are ranked by distance to the goal', () => {
    const s = setup(['near', 'far']); const path = solve(s.maze);
    s.advance(15_000);
    s.host.input('near', { p: encodePath(path.slice(0, 8)), t: 1000 });
    s.host.input('far', { p: encodePath(path.slice(0, 3)), t: 1000 });
    const r = s.host.result();
    expect(r.placements[0].playerId).toBe('near'); expect(r.placements[1].place).toBe(2);
  });
});
