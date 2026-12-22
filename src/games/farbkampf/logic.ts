// Farbkampf rules (pure, deterministic). One shared paper wall; every tap throws a paint splat that covers what is below.
//  - Paint: TANK splats fit into the bucket, it refills by itself (twice as fast in the last RUSH_S seconds).
//  - Bonus on the wall: bucket (huge splat) or roller (a stripe across the whole wall). It has to be filled: every splat that
//    hits it is one drop, and whoever puts in the LAST drop gets it.
//  - Largest area wins. Teams: area of the team first, then who painted most.
// The client runs the same `paintSplat` on the same grid, so picture and score always match. Snapshots repeat the splats
// of the last seconds and carry one row of the grid each time, which repairs whatever got lost.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { createRng, forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import { rankTeamPlayers } from '../_arena/team-match';

export const W = 100, H = 34;            // cells
export const TANK = 5, REFILL = 1.25, RUSH_S = 10;
/** Paint per second by speed and difficulty (hard: little paint, so every splat has to sit). */
export const refill = (speed: 1 | 2 | 3, diff: 1 | 2 | 3): number => REFILL * [0.85, 1, 1.2][speed - 1] * [1.4, 1, 0.7][diff - 1];
export const R_SPLAT = 4.2, R_BUCKET = 10, ROLLER_H = 7;
export const CORNERS = 11;
export const REPEAT_S = 1.2;
export const BUCKET = 1, ROLLER = 2;     // splat kinds and bonus kinds; 0 = normal splat
/** Seconds a bonus stays on the wall, by difficulty. Bots leave it alone for the first BOT_WAIT seconds, so people can see it first. */
export const BONUS_LIFE = [15, 12, 9], BOT_WAIT = 1.6;
/** Drops a bonus needs: more players fill it faster. */
export const dropsFor = (players: number): number => Math.min(8, 3 + Math.ceil(players / 2));
/** `fill` = owner of every drop so far, `need` = drops until it goes off. */
export interface Bonus { id: number; k: number; x: number; y: number; until: number; need: number; fill: number[] }
/** One paint event: number, owner, thrower, kind, position in cells. */
export interface Splat { n: number; o: number; by: number; k: number; x: number; y: number; t: number }

/** Outline of a splat (x, y pairs): a jagged paper star, always the same for the same number. */
export function outline(n: number, k: number, x: number, y: number): number[] {
  if (k === ROLLER) return [0, y - ROLLER_H / 2, W, y - ROLLER_H / 2, W, y + ROLLER_H / 2, 0, y + ROLLER_H / 2];
  const r = createRng((n * 7919 + 13) >>> 0), size = k === BUCKET ? R_BUCKET : R_SPLAT, a0 = r.next() * 6.283, p: number[] = [];
  for (let i = 0; i < CORNERS; i++) { const a = a0 + (i + (r.next() - 0.5) * 0.5) / CORNERS * 6.2832, d = size * (i % 2 ? 0.74 + r.next() * 0.16 : 1.02 + r.next() * 0.28); p.push(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  return p;
}
/** Colour all cells whose centre lies inside the outline. Calls `changed(previous owner)` per changed cell. */
export function paintSplat(grid: Uint8Array, s: { n: number; k: number; x: number; y: number }, owner: number, changed?: (old: number) => void): void {
  const p = outline(s.n, s.k, s.x, s.y); let y0 = 1e9, y1 = -1e9;
  for (let i = 1; i < p.length; i += 2) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
  const xs: number[] = [];
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
    const cy = y + 0.5; xs.length = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > cy) !== (p[j + 1] > cy)) xs.push(p[i] + (cy - p[i + 1]) / (p[j + 1] - p[i + 1]) * (p[j] - p[i]));
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let x = Math.max(0, Math.ceil(xs[q] - 0.5)); x < W && x + 0.5 < xs[q + 1]; x++) {
      const c = y * W + x, old = grid[c]; if (old !== owner) { grid[c] = owner; changed?.(old); }
    }
  }
}
export const rowText = (g: Uint8Array, y: number): string => { let s = ''; for (let x = 0; x < W; x++) s += g[y * W + x].toString(36); return s; };

export class FarbGame {
  readonly n: number;
  readonly owners: number;                // players or 2 teams
  /** 0 = blank, otherwise owner + 1. */
  readonly grid = new Uint8Array(W * H);
  readonly area: number[];
  readonly made: number[]; readonly stolen: number[]; readonly bonuses: number[]; readonly throws: number[];
  readonly ink: number[];
  private readonly lastN: number[];
  splats: Splat[] = [];
  bonus: Bonus[] = [];
  count = 0;
  time = 0;
  private nextId = 1; private bonusAt = 5; private row = 0;
  private rng: Rng; private brng: Rng;
  private botNext: number[]; private botN: number[];

  constructor(readonly ids: string[], readonly team: number[] | null, readonly dur: number, readonly speed: 1 | 2 | 3, seed: number, readonly diff: 1 | 2 | 3 = 2) {
    this.n = ids.length; this.owners = team ? 2 : this.n;
    const z = (k: number, v = 0) => new Array<number>(k).fill(v);
    this.area = z(this.owners); this.made = z(this.n); this.stolen = z(this.n); this.bonuses = z(this.n); this.throws = z(this.n);
    this.ink = z(this.n, TANK); this.lastN = z(this.n); this.botN = z(this.n);
    this.rng = forkRng(seed, 'bonus'); this.brng = forkRng(seed, 'bots');
    this.botNext = ids.map(() => 0.4 + this.brng.next());
  }
  get over(): boolean { return this.time >= this.dur; }
  owner(i: number): number { return this.team ? this.team[i] : i; }

  /** `{ n, x, y }`: n = running number of the tap (a repeated message counts once), position in cells. */
  input(id: string, raw: unknown): boolean {
    const i = this.ids.indexOf(id);
    if (i < 0 || this.over || typeof raw !== 'object' || raw === null) return false;
    const m = raw as { n?: unknown; x?: unknown; y?: unknown };
    if (!Number.isInteger(m.n) || typeof m.x !== 'number' || typeof m.y !== 'number' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return false;
    if ((m.n as number) <= this.lastN[i] || m.x < 0 || m.y < 0 || m.x > W || m.y > H) return false;
    this.lastN[i] = m.n as number;
    if (this.ink[i] < 1) return false;
    this.ink[i] -= 1; this.throws[i]++;
    const x = Math.round(m.x * 2) / 2, y = Math.round(m.y * 2) / 2;
    this.paint(i, 0, x, y);
    for (const b of [...this.bonus]) if (Math.hypot(b.x - x, b.y - y) < R_SPLAT + 2.5) { b.fill.push(this.owner(i)); if (b.fill.length < b.need) continue; this.bonus.splice(this.bonus.indexOf(b), 1); this.bonuses[i]++; this.paint(i, b.k, b.x, b.y); }
    return true;
  }
  private paint(i: number, k: number, x: number, y: number): void {
    const s: Splat = { n: ++this.count, o: this.owner(i), by: i, k, x, y, t: this.time };
    this.splats.push(s);
    paintSplat(this.grid, s, s.o + 1, (old) => { this.area[s.o]++; this.made[i]++; if (old) { this.area[old - 1]--; this.stolen[i]++; } });
  }
  update(dt: number): void {
    if (this.over) return;
    this.time += dt;
    const fill = refill(this.speed, this.diff) * (this.dur - this.time < RUSH_S ? 2 : 1) * dt;
    for (let i = 0; i < this.n; i++) this.ink[i] = Math.min(TANK, this.ink[i] + fill);
    this.bonus = this.bonus.filter((b) => b.until > this.time);
    if (this.time >= this.bonusAt) {
      this.bonusAt = this.time + 4.5 + this.rng.next() * 3;
      if (this.bonus.length < 3) this.bonus.push({ id: this.nextId++, k: this.rng.next() < 0.6 ? BUCKET : ROLLER, x: this.rng.int(12, W - 12), y: this.rng.int(8, H - 8), until: this.time + BONUS_LIFE[this.diff - 1], need: dropsFor(this.n), fill: [] });
    }
  }
  percent(o: number): number { return Math.round(this.area[o] / (W * H) * 1000) / 10; }
  result(): Ranking {
    const pct = (i: number) => (this.team ? this.made[i] : this.area[i]) / (W * H) * 100;
    const placements = (this.team ? rankTeamPlayers(this.ids, this.team, this.made, this.area).placements : rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.area[i]]))))
      .map((p) => ({ ...p, label: `${pct(this.ids.indexOf(p.playerId)).toFixed(1).replace('.', ',')} %` }));
    const hl: Highlight[] = [], top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1);
    const st = top(this.stolen), bo = top(this.bonuses), th = top(this.throws);
    if (st >= 0) hl.push({ title: 'Übermaler', playerId: this.ids[st], detail: `${Math.round(this.stolen[st] / (W * H) * 100)} % geklaut` });
    if (bo >= 0) hl.push({ title: 'Eimer-Jäger', playerId: this.ids[bo], detail: `${this.bonuses[bo]}× Bonus` });
    if (th >= 0) hl.push({ title: 'Klecks-Maschine', playerId: this.ids[th], detail: `${this.throws[th]} Kleckse` });
    return { placements, highlights: hl };
  }
  /** t seconds left, m number of the last splat, p recent splats [n, thrower*4 + kind, x*2, y*2, ...], a area per owner, i paint*10, b bonuses [id, kind, x, y, drops needed, ...], f owners of the drops per bonus (base 36), r/g one row of the wall. */
  snapshot(): { t: number; m: number; p: number[]; a: number[]; i: number[]; b: number[]; f: string[]; r: number; g: string } {
    this.row = (this.row + 1) % H;
    const from = this.splats.findIndex((s) => this.time - s.t <= REPEAT_S);
    if (from > 60) this.splats.splice(0, from); else if (from < 0 && this.splats.length > 60) this.splats = [];
    const p = this.splats.filter((s) => this.time - s.t <= REPEAT_S).flatMap((s) => [s.n, s.by * 4 + s.k, s.x * 2, s.y * 2]);
    return { t: Math.max(0, Math.round((this.dur - this.time) * 10) / 10), m: this.count, p, a: this.area.slice(), i: this.ink.map((v) => Math.floor(v * 10)), b: this.bonus.flatMap((b) => [b.id, b.k, b.x, b.y, b.need]), f: this.bonus.map((b) => b.fill.map((o) => o.toString(36)).join('')), r: this.row, g: rowText(this.grid, this.row) };
  }
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.ids.indexOf(id), r = this.brng;
    if (i < 0 || this.over || this.time < this.botNext[i] || this.ink[i] < 1) return null;
    this.botNext[i] = this.time + [1.15, 0.7, 0.35][diff - 1] * (0.6 + r.next() * 0.8);
    const me = this.owner(i) + 1; let bx = 0, by = 0, best = -1;
    const free = this.bonus.filter((b) => b.until - this.time <= BONUS_LIFE[this.diff - 1] - BOT_WAIT);
    const hot = free.find((b) => b.need - b.fill.length === 1); // the last drop decides: good bots go for it
    if (free.length && r.next() < (hot ? [0.15, 0.4, 0.75] : [0.12, 0.3, 0.45])[diff - 1]) { const b = hot ?? r.pick(free); bx = b.x; by = b.y; }
    else for (let k = 0; k < [1, 4, 12][diff - 1]; k++) {
      const x = 3 + r.next() * (W - 6), y = 3 + r.next() * (H - 6); let v = 0;
      for (let dy = -3; dy <= 3; dy += 1.5) for (let dx = -3; dx <= 3; dx += 1.5) { const cx = Math.floor(x + dx), cy = Math.floor(y + dy); if (cx >= 0 && cy >= 0 && cx < W && cy < H && this.grid[cy * W + cx] !== me) v++; }
      if (v > best) { best = v; bx = x; by = y; }
    }
    return { n: (this.botN[i] = Math.max(this.botN[i], this.lastN[i]) + 1), x: bx, y: by };
  }
}
