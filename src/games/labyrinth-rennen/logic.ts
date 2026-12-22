// Labyrinth-Rennen – pure maze rules: seeded generator, run-length path codec, host-side path validation, ranking.
// Directions: 0 up, 1 right, 2 down, 3 left. `open[c]` is a bitmask of the directions that are NOT walled off.

import type { Rng } from '../../core/game-api';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
export const opposite = (d: number): number => (d + 2) & 3;

export interface Maze { cols: number; rows: number; open: Uint8Array; start: number; goal: number; dist: Int16Array /* steps to goal */ }

/** Maze size by difficulty and player count (taller than wide, the client rotates it to fit the screen). */
export function mazeDims(difficulty: 1 | 2 | 3, players: number): { cols: number; rows: number } {
  const base = [0, 6, 8, 10][difficulty] + (players > 6 ? 2 : 0);
  return { cols: base, rows: Math.round(base * 2.3) };
}
/** Nominal run speed in cells per second; the host accepts at most MAX_CPS_FACTOR times this (plus a burst allowance). */
export const cellsPerSec = (speed: 1 | 2 | 3): number => [0, 5.5, 6.5, 7.5][speed];
export const MAX_CPS_FACTOR = 1.35;
export const BURST_CELLS = 3;
export const BURST_SEC = 1.2;
export const MAX_MOVES = 1500;

export const cellAt = (m: { cols: number }, x: number, y: number): number => y * m.cols + x;

export function bfsFrom(m: Pick<Maze, 'cols' | 'rows' | 'open'>, from: number): Int16Array {
  const n = m.cols * m.rows, dist = new Int16Array(n).fill(-1), q = new Int32Array(n);
  let h = 0, t = 0; q[t++] = from; dist[from] = 0;
  while (h < t) {
    const c = q[h++], x = c % m.cols, y = (c / m.cols) | 0;
    for (let d = 0; d < 4; d++) {
      if (!(m.open[c] & (1 << d))) continue;
      const nc = cellAt(m, x + DX[d], y + DY[d]);
      if (dist[nc] < 0) { dist[nc] = dist[c] + 1; q[t++] = nc; }
    }
  }
  return dist;
}

export function generateMaze(rng: Rng, cols: number, rows: number, braid = 0.06): Maze {
  const n = cols * rows, open = new Uint8Array(n), seen = new Uint8Array(n);
  const start = cellAt({ cols }, 0, rng.int(0, rows - 1));
  const stack = [start]; seen[start] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1], x = c % cols, y = (c / cols) | 0;
    const opts: number[] = [];
    for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx]) opts.push(d); }
    if (!opts.length) { stack.pop(); continue; }
    const d = rng.pick(opts), nc = (y + DY[d]) * cols + x + DX[d];
    open[c] |= 1 << d; open[nc] |= 1 << opposite(d); seen[nc] = 1; stack.push(nc);
  }
  // a few extra openings make loops (more than one route to the goal)
  for (let k = 0, loops = Math.floor(n * braid); k < loops; k++) {
    const c = rng.int(0, n - 1), d = rng.int(0, 3), x = c % cols, y = (c / cols) | 0, nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    open[c] |= 1 << d; open[ny * cols + nx] |= 1 << opposite(d);
  }
  const fromStart = bfsFrom({ cols, rows, open }, start);
  let goal = start;
  for (let c = 0; c < n; c++) if (fromStart[c] > fromStart[goal]) goal = c;
  return { cols, rows, open, start, goal, dist: bfsFrom({ cols, rows, open }, goal) };
}

/** Shortest cell route a -> b (inclusive) – used by clients to animate other players along corridors. */
export function route(m: Maze, a: number, b: number): number[] {
  if (a === b) return [a];
  const n = m.cols * m.rows, par = new Int32Array(n).fill(-1), q = [a]; par[a] = a;
  for (let h = 0; h < q.length && par[b] < 0; h++) {
    const c = q[h], x = c % m.cols, y = (c / m.cols) | 0;
    for (let d = 0; d < 4; d++) { if (!(m.open[c] & (1 << d))) continue; const nc = cellAt(m, x + DX[d], y + DY[d]); if (par[nc] < 0) { par[nc] = c; q.push(nc); } }
  }
  if (par[b] < 0) return [b];
  const out = [b]; for (let c = b; c !== a; c = par[c]) out.push(par[c]);
  return out.reverse();
}

// ------------------------------------------------------------------ path codec ("1c3a" = 12x right, 10x down)
export function encodePath(moves: ArrayLike<number>): string {
  let s = '', i = 0;
  while (i < moves.length) {
    let j = i; while (j < moves.length && moves[j] === moves[i] && j - i < 35) j++;
    s += String(moves[i]) + (j - i).toString(36); i = j;
  }
  return s;
}
export function decodePath(s: unknown): number[] | null {
  if (typeof s !== 'string' || s.length > MAX_MOVES * 2 || !/^([0-3][1-9a-z])*$/.test(s)) return null;
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 2) { const d = s.charCodeAt(i) - 48, n = parseInt(s[i + 1], 36); for (let k = 0; k < n; k++) out.push(d); }
  return out.length > MAX_MOVES ? null : out;
}

export interface Report { p: number[]; t: number }
export function parseReport(input: unknown): Report | null {
  if (typeof input !== 'object' || input === null) return null;
  const { p, t } = input as { p?: unknown; t?: unknown };
  const moves = decodePath(p);
  if (!moves || typeof t !== 'number' || !Number.isFinite(t) || t < 0) return null;
  return { p: moves, t };
}

interface PState { cell: number; steps: number; finishMs: number; wasted: number; seen: Set<number>; bot?: BotState }
interface BotState { moves: number[]; ld: number; nextAt: number; exploring: number; cell: number }

export class MazeGame {
  readonly st: Record<PlayerId, PState> = {};
  private botRng: Rng;
  constructor(readonly maze: Maze, readonly ids: PlayerId[], readonly durationMs: number, readonly cps: number, botRng: Rng) {
    this.botRng = botRng;
    for (const id of ids) this.st[id] = { cell: maze.start, steps: 0, finishMs: 0, wasted: 0, seen: new Set([maze.start]) };
  }

  private allowed(relMs: number): number { return Math.floor(this.cps * MAX_CPS_FACTOR * (relMs / 1000 + BURST_SEC)) + BURST_CELLS; }

  /** Replay the cumulative path from the start: every new step must be legal and not faster than the speed limit. */
  apply(id: PlayerId, input: unknown, relMs: number): void {
    const s = this.st[id], r = parseReport(input);
    if (!s || !r || s.finishMs > 0 || relMs > this.durationMs + 1500) return;
    const cap = Math.min(r.p.length, this.allowed(relMs));
    const m = this.maze;
    for (let k = s.steps; k < cap; k++) {
      const d = r.p[k];
      if (!(m.open[s.cell] & (1 << d))) { return; }                      // walks through a wall: reject the rest
      s.cell = cellAt(m, (s.cell % m.cols) + DX[d], ((s.cell / m.cols) | 0) + DY[d]);
      s.steps = k + 1;
      if (s.seen.has(s.cell)) s.wasted++; else s.seen.add(s.cell);
      if (s.cell === m.goal) {
        const minT = (s.steps / (this.cps * MAX_CPS_FACTOR)) * 1000 - BURST_SEC * 1000;
        s.finishMs = Math.max(1, Math.min(relMs, Math.max(r.t, minT)));
        return;
      }
    }
  }

  allFinished(): boolean { return this.ids.every((id) => this.st[id].finishMs > 0); }

  snapshot(): { c: number[]; f: number } {
    let f = 0;
    this.ids.forEach((id, i) => { if (this.st[id].finishMs > 0) f |= 1 << i; });
    return { c: this.ids.map((id) => this.st[id].cell), f };
  }

  // ---- bots: follow the distance field to the goal; at junctions they may wander into a wrong branch
  botReport(id: PlayerId, difficulty: 1 | 2 | 3, relMs: number): { p: string; t: number } | null {
    const s = this.st[id], m = this.maze;
    if (!s || s.finishMs > 0) return null;
    const b = (s.bot ??= { moves: [], ld: -1, nextAt: 1200 + this.botRng.next() * 600, exploring: 0, cell: m.start });
    const perr = [0, 0.6, 0.42, 0.3][difficulty], frac = [0, 0.42, 0.56, 0.72][difficulty], hesitate = [0, 500, 260, 100][difficulty];
    let changed = false, cell = b.cell;
    // the bot walks on its own copy; the host then validates the resulting path like any other input
    let guard = 0;
    while (relMs >= b.nextAt && guard++ < 6) {
      const x = cell % m.cols, y = (cell / m.cols) | 0;
      const exits: number[] = [];
      for (let d = 0; d < 4; d++) if (m.open[cell] & (1 << d) && d !== (b.ld < 0 ? -1 : opposite(b.ld))) exits.push(d);
      if (!exits.length) exits.push(opposite(b.ld));
      let pick = exits[0];
      const best = exits.reduce((a, d) => (m.dist[cellAt(m, x + DX[d], y + DY[d])] < m.dist[cellAt(m, x + DX[a], y + DY[a])] ? d : a), exits[0]);
      if (b.exploring > 0) { pick = this.botRng.pick(exits); b.exploring--; }
      else if (exits.length >= 2 && this.botRng.next() < perr) { const wrong = exits.filter((d) => d !== best); pick = this.botRng.pick(wrong); b.exploring = this.botRng.int(4, 14); }
      else pick = best;
      if (b.exploring > 0 && exits.length === 1 && pick === opposite(b.ld)) b.exploring = 0;
      b.moves.push(pick); b.ld = pick; changed = true;
      cell = cellAt(m, x + DX[pick], y + DY[pick]);
      b.nextAt += 1000 / (this.cps * frac) + (exits.length >= 2 ? this.botRng.next() * hesitate : 0);
      if (cell === m.goal) break;
    }
    b.cell = cell;
    return changed ? { p: encodePath(b.moves), t: relMs } : null;
  }

  result(): Ranking {
    const m = this.maze, far = Math.max(1, m.dist[m.start]);
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) {
      const s = this.st[id];
      scores[id] = s.finishMs > 0 ? 1000 + Math.round((this.durationMs - s.finishMs) / 10) : Math.round(999 * Math.max(0, 1 - m.dist[s.cell] / far));
    }
    const placements = rankByScore(scores, true).map((p) => {
      const s = this.st[p.playerId];
      return { ...p, label: s.finishMs > 0 ? `Ziel: ${(s.finishMs / 1000).toFixed(1).replace('.', ',')} s` : `${Math.round(100 * Math.max(0, 1 - m.dist[s.cell] / far))} % des Wegs` };
    });
    const hl: Highlight[] = [];
    const fin = this.ids.filter((id) => this.st[id].finishMs > 0).sort((a, b) => this.st[a].finishMs - this.st[b].finishMs);
    if (fin.length) hl.push({ title: 'Zuerst im Ziel', playerId: fin[0], detail: `${(this.st[fin[0]].finishMs / 1000).toFixed(1).replace('.', ',')} s` });
    const short = m.dist[m.start];
    const eff = fin.filter((id) => this.st[id].steps <= short * 1.08 + 1)[0];
    if (eff && fin.length > 1) hl.push({ title: 'Kürzester Weg', playerId: eff, detail: `${this.st[eff].steps} Felder, kaum Umwege` });
    const wander = [...this.ids].sort((a, b) => this.st[b].wasted - this.st[a].wasted)[0];
    if (wander && this.st[wander].wasted >= 8 && this.ids.length > 1) hl.push({ title: 'Irrgarten-Wanderer', playerId: wander, detail: `${this.st[wander].wasted} Felder doppelt gelaufen` });
    if (!hl.length && placements[0]) hl.push({ title: 'Am weitesten gekommen', playerId: placements[0].playerId, detail: `noch ${m.dist[this.st[placements[0].playerId].cell]} Felder bis zum Ziel` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
