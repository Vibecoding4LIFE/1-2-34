// Wackel-Turm – pure, deterministic stacker rules. The host re-simulates every player's tower from the list of
// drop times alone, so a client can never claim a height. No DOM, no Math.sin (triangle wave only) -> identical on every device.

import type { Rng } from '../../core/game-api';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const W0 = 100;              // width of the base platform / maximum block width
export const HALF = 110;            // the swinging block's centre travels within ±HALF
export const BLOCK_H = 26;          // visual height of one block (world units)
export const PERFECT_TOL = 4;       // |offset| <= this snaps the block (perfect drop)
export const MIN_OVERLAP = 3;       // less overlap than this = complete miss
export const FIRST_SPAWN_MS = 700;  // first block appears this long after the start
export const SPAWN_DELAY_MS = 420;  // next block appears this long after a drop
export const MIN_HOLD_MS = 180;     // a block cannot be dropped sooner than this after it appeared
export const MAX_DROPS = 400;
export const FUTURE_TOL_MS = 1500;  // a drop may be stamped this far ahead of the host clock (clock skew)
export const LEVELS = 420;

export type BlockType = 0 | 1 | 2;  // normal, fast, slow
export interface Level { type: BlockType; speed: number; phase: number; tol: number }

const PACE = [0, 0.8, 1, 1.22], TOL = [0, 7, PERFECT_TOL, 2.5];   // by difficulty: swing speed, reach of a perfect drop
const SPEED_MUL = [0, 0.88, 1, 1.14];

/** Same levels on every device: block types, speeds and start phases come from the shared seeded rng. */
export function makeLevels(rng: Rng, speed: 1 | 2 | 3, count = LEVELS, diff: 1 | 2 | 3 = 2): Level[] {
  const out: Level[] = [];
  for (let i = 0; i < count; i++) {
    const r = rng.next();
    const phase = rng.next() * 2;
    let type: BlockType = 0;
    if (i >= 3) type = r < 0.2 ? 1 : r < 0.36 ? 2 : 0;
    const base = Math.min(340, 150 + 9 * i) * SPEED_MUL[speed] * PACE[diff];
    out.push({ type, speed: base * (type === 1 ? 1.35 : type === 2 ? 0.72 : 1), phase, tol: TOL[diff] });
  }
  return out;
}

/** Centre of the swinging block `tMs` after it appeared (triangle wave between -HALF and +HALF). */
export function blockPos(lv: Level, tMs: number): number {
  const u = (lv.phase + (lv.speed * (tMs / 1000)) / (2 * HALF)) % 2;
  return -HALF + 2 * HALF * (u < 1 ? u : 2 - u);
}

export interface Tower { h: number; cx: number; w: number; S: number; lastD: number; perfects: number; streak: number; bestStreak: number; over: boolean }
export const newTower = (): Tower => ({ h: 0, cx: 0, w: W0, S: FIRST_SPAWN_MS, lastD: 0, perfects: 0, streak: 0, bestStreak: 0, over: false });

export interface DropResult { kind: 'perfect' | 'ok' | 'miss'; x: number; oldCx: number; oldW: number; newCx: number; newW: number }

/** Is a drop at shared time `d` (ms since start) legal for this tower? */
export const canDrop = (tw: Tower, d: number): boolean => !tw.over && Number.isFinite(d) && d >= tw.S + MIN_HOLD_MS && d >= tw.lastD;

/** Drop the swinging block at time d. Caller checks canDrop first. */
export function dropBlock(tw: Tower, levels: Level[], d: number): DropResult {
  const lv = levels[Math.min(tw.h, levels.length - 1)];
  const x = blockPos(lv, d - tw.S);
  const oldCx = tw.cx, oldW = tw.w;
  const lo = Math.max(x - oldW / 2, oldCx - oldW / 2), hi = Math.min(x + oldW / 2, oldCx + oldW / 2);
  const ov = hi - lo;
  tw.lastD = d;
  if (ov < MIN_OVERLAP) { tw.over = true; return { kind: 'miss', x, oldCx, oldW, newCx: oldCx, newW: oldW }; }
  let kind: DropResult['kind'];
  if (Math.abs(x - oldCx) <= lv.tol) {
    kind = 'perfect';
    tw.w = Math.min(W0, oldW + 3 + Math.min(3, tw.streak));
    tw.streak++; tw.perfects++; tw.bestStreak = Math.max(tw.bestStreak, tw.streak);
  } else {
    kind = 'ok';
    tw.w = ov; tw.cx = (lo + hi) / 2; tw.streak = 0;
  }
  tw.h++;
  tw.S = d + SPAWN_DELAY_MS;
  return { kind, x, oldCx, oldW, newCx: tw.cx, newW: tw.w };
}

/** Validate a client's cumulative drop list: finite, non-negative integers (ms). */
export function parseDrops(input: unknown): number[] | null {
  if (typeof input !== 'object' || input === null) return null;
  const d = (input as { d?: unknown }).d;
  if (!Array.isArray(d) || d.length > MAX_DROPS) return null;
  for (const v of d) if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 3_600_000) return null;
  return d as number[];
}

/** Full re-simulation from a drop list (used by tests and as the reference for the incremental host path). */
export function replay(drops: number[], levels: Level[], limitMs: number): Tower {
  const tw = newTower();
  for (const d of drops) {
    if (d > limitMs || !canDrop(tw, d)) break;
    dropBlock(tw, levels, d);
    if (tw.over) break;
  }
  return tw;
}

const gauss = (rng: Rng): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng.next()))) * Math.cos(6.283185307179586 * rng.next());
export const BOT_SIGMA = [0, 16, 8.5, 4.2];

/** Bot: pick the first moment where the swinging block is close to an (inaccurately) chosen target. */
export function planDrop(tw: Tower, levels: Level[], rng: Rng, difficulty: 1 | 2 | 3): number {
  const lv = levels[Math.min(tw.h, levels.length - 1)];
  const sigma = BOT_SIGMA[difficulty] * (1 + tw.h * 0.05) * (lv.type === 1 ? 1.4 : 1);
  const target = tw.cx + gauss(rng) * sigma;
  const react = MIN_HOLD_MS + 60 + rng.next() * (difficulty === 1 ? 500 : difficulty === 2 ? 300 : 160);
  const tol = Math.max(1, lv.speed * 0.004);
  let best = tw.S + react, bestErr = Infinity;
  for (let t = tw.S + react; t < tw.S + react + 4200; t += 8) {
    const e = Math.abs(blockPos(lv, t - tw.S) - target);
    if (e <= tol) return Math.round(t);
    if (e < bestErr) { bestErr = e; best = t; }
  }
  return Math.round(best);
}

export interface PState { tower: Tower; drops: number[]; plan: number; misses: number }

export class StackerGame {
  readonly st: Record<PlayerId, PState> = {};
  readonly levels: Level[];
  constructor(readonly ids: PlayerId[], readonly durationMs: number, levels: Level[]) {
    this.levels = levels;
    for (const id of ids) this.st[id] = { tower: newTower(), drops: [], plan: -1, misses: 0 };
  }

  /** Apply a cumulative drop list. Only entries beyond the accepted prefix are processed; each is re-simulated. */
  apply(id: PlayerId, input: unknown, nowRel: number): number {
    const s = this.st[id]; const list = parseDrops(input);
    if (!s || !list) return 0;
    let n = 0;
    for (let k = s.drops.length; k < list.length; k++) {
      const d = Math.round(list[k]);
      if (s.tower.over || d > this.durationMs || d > nowRel + FUTURE_TOL_MS || !canDrop(s.tower, d)) break;
      dropBlock(s.tower, this.levels, d);
      s.drops.push(d); n++;
    }
    return n;
  }

  allDone(): boolean { return this.ids.every((id) => this.st[id].tower.over || this.st[id].tower.S + MIN_HOLD_MS > this.durationMs); }

  snapshot(): { h: number[]; o: number } {
    let o = 0;
    this.ids.forEach((id, i) => { if (this.st[id].tower.over) o |= 1 << i; });
    return { h: this.ids.map((id) => this.st[id].tower.h), o };
  }

  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = this.st[id].tower.h;
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    const top = placements[0];
    if (top && top.score > 0) hl.push({ title: 'Höchster Turm', playerId: top.playerId, detail: `${top.score} Blöcke` });
    const perf = [...this.ids].sort((a, b) => this.st[b].tower.perfects - this.st[a].tower.perfects)[0];
    if (perf && this.st[perf].tower.perfects >= 2) hl.push({ title: 'Präzisionsarbeit', playerId: perf, detail: `${this.st[perf].tower.perfects} perfekte Drops` });
    const streak = [...this.ids].sort((a, b) => this.st[b].tower.bestStreak - this.st[a].tower.bestStreak)[0];
    if (streak && this.st[streak].tower.bestStreak >= 3) hl.push({ title: 'Perfekt-Serie', playerId: streak, detail: `${this.st[streak].tower.bestStreak} am Stück` });
    if (hl.length === 0 && top) hl.push({ title: 'Mutiger Stapler', playerId: top.playerId, detail: `${top.score} Blöcke` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
