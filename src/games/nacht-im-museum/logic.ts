// Nacht im Museum rules (pure, deterministic). A big dark museum, one round after the other with a new guard each time.
//  - Thieves collect gold. Button = turn into an exhibit (and back). An exhibit is only suspicious while it moves.
//  - The guard has a torch. A thief in the light is caught after a moment. Button = grab the exhibit in front: a thief is
//    caught, a real exhibit costs time. Walls block the light.
//  - Caught thieves sit in the cage in the great hall; every free thief who touches the cage lets them out.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { createRng } from '../../core/rng';
import { BODY, LaufGame, MAXV } from '../_arena/lauf';
import type { Seg } from '../_arena/physics';

export const HX = 33, HY = 20, INTRO = 0, PLAY = 1, REVEAL = 2, INTRO_S = 2.6, REVEAL_S = 1.8;
export const RANGE = [14, 17, 19], CONE = [0.42, 0.5, 0.56], SEE_S = [0.7, 0.45, 0.32], GRAB = 4, SLOW = 3.6, CAGE = 3;
export const KINDS = ['kiste', 'busch_l', 'stein', 'rakete', 'bienen'] as const;
/** Inner walls [x1, y1, x2, y2]: three halls with side rooms, every room has two ways out. */
export const WALLS: readonly (readonly [number, number, number, number])[] = [
  [-12, -20, -12, -14], [-12, -7, -12, 7], [-12, 14, -12, 20], [12, -20, 12, -14], [12, -7, 12, 7], [12, 14, 12, 20],
  [-33, 0, -27, 0], [-20, 0, -12, 0], [12, 0, 20, 0], [27, 0, 33, 0], [-12, -9.5, -5, -9.5], [5, -9.5, 12, -9.5], [-12, 9.5, -5, 9.5], [5, 9.5, 12, 9.5],
];
export const FRAME: readonly (readonly [number, number, number, number])[] = [[-HX, -HY, HX, -HY], [HX, -HY, HX, HY], [HX, HY, -HX, HY], [-HX, HY, -HX, -HY]];
export interface Thing { x: number; y: number; k: number }
const segD = (x: number, y: number, s: readonly number[]): number => { const ex = s[2] - s[0], ey = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * ex + (y - s[1]) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - s[0] - ex * t, y - s[1] - ey * t); };
const free = (x: number, y: number, m: number): boolean => Math.abs(x) < HX - m && Math.abs(y) < HY - m && !WALLS.some((s) => segD(x, y, s) < m) && Math.hypot(x, y) > CAGE + m;
/** Exhibits of the whole match and gold of one round: the same on every device. */
export function thingsFor(seed: number): Thing[] {
  const r = createRng((seed ^ 0x3b1d) >>> 0), out: Thing[] = [];
  for (let q = 0; q < 900 && out.length < 24; q++) { const x = (r.next() * 2 - 1) * (HX - 2), y = (r.next() * 2 - 1) * (HY - 2); if (free(x, y, 2.6) && Math.abs(Math.abs(x) - 12) > 4.5 && !(Math.abs(y) < 4 && Math.abs(Math.abs(x) - 23.5) < 5) && !(Math.abs(Math.abs(y) - 9.5) < 4 && Math.abs(x) < 6) && !out.some((t) => Math.hypot(t.x - x, t.y - y) < 5)) out.push({ x, y, k: out.length % KINDS.length }); }
  return out;
}
export const goldCount = (n: number): number => Math.min(24, 8 + n * 2);
export function goldFor(seed: number, round: number, n: number, things: Thing[]): Thing[] {
  const r = createRng((seed + 977 * (round + 1)) >>> 0), out: Thing[] = [];
  for (let q = 0; q < 900 && out.length < goldCount(n); q++) { const x = (r.next() * 2 - 1) * (HX - 2), y = (r.next() * 2 - 1) * (HY - 2); if (free(x, y, 1.9) && !things.some((t) => Math.hypot(t.x - x, t.y - y) < 3.2) && !out.some((t) => Math.hypot(t.x - x, t.y - y) < 4)) out.push({ x, y, k: out.length === 0 ? 1 : 0 }); }
  return out;
}
/** Walls for the bodies: frame, inner walls, exhibits and the cage as little boxes. */
export function segsFor(things: Thing[]): Seg[] {
  const out: Seg[] = [], add = (a: number, b: number, c: number, d: number) => out.push({ ax: a, ay: b, bx: c, by: d, mask: -1, rest: 0.1 });
  for (const s of [...FRAME, ...WALLS]) add(s[0], s[1], s[2], s[3]);
  for (const t of [...things.map((q) => ({ x: q.x, y: q.y, h: 0.75 })), { x: 0, y: 0, h: CAGE - 0.8 }]) { const h = t.h; add(t.x - h, t.y - h, t.x + h, t.y - h); add(t.x + h, t.y - h, t.x + h, t.y + h); add(t.x + h, t.y + h, t.x - h, t.y + h); add(t.x - h, t.y + h, t.x - h, t.y - h); }
  return out;
}
/** Where does a ray hit the first wall? Returns the distance, at most `max`. */
export function ray(x: number, y: number, dx: number, dy: number, max: number): number {
  let best = max;
  for (const L of [WALLS, FRAME]) for (const s of L) { const ex = s[2] - s[0], ey = s[3] - s[1], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue; const qx = s[0] - x, qy = s[1] - y, t = (qx * ey - qy * ex) / det, u = (qx * dy - qy * dx) / det; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; }
  return best;
}
export function lit(gx: number, gy: number, ang: number, x: number, y: number, diff: 1 | 2 | 3): boolean {
  const dx = x - gx, dy = y - gy, d = Math.hypot(dx, dy); if (d > RANGE[diff - 1]) return false; if (d < 1e-6) return true;
  let a = Math.atan2(dy, dx) - ang; a = Math.abs(a - Math.round(a / 6.28319) * 6.28319); return a <= CONE[diff - 1] + 0.7 / Math.max(2, d) && ray(gx, gy, dx / d, dy / d, d) >= d - 1e-6;
}
export const roundsFor = (n: number, dur: number): number => Math.max(1, Math.min(n <= 4 ? n : 5, Math.round(dur / 22)));

export class MuseumGame extends LaufGame {
  readonly things: Thing[]; readonly rounds: number; readonly guards: number[]; readonly len: number;
  gold: Thing[] = []; taken = 0; round = -1; phase = REVEAL; left = 0; ang = 0;
  readonly dis: number[]; readonly jail: number[]; readonly heat: number[]; readonly points: number[]; readonly loot: number[]; readonly catches: number[]; readonly freed: number[]; readonly fooled: number[];
  private field: (Int16Array | null)[]; private goal: number[]; private hideT: number[];
  constructor(ids: string[], dur: number, speed: 1 | 2 | 3, readonly seed: number, diff: 1 | 2 | 3 = 2) {
    super(ids, dur, speed, seed, diff, 0); const z = (v = 0) => ids.map(() => v);
    this.things = thingsFor(seed); this.w.segs = segsFor(this.things); this.rounds = roundsFor(this.n, dur); this.len = dur / this.rounds - INTRO_S - REVEAL_S;
    this.guards = this.rng.shuffle(ids.map((_, i) => i)).slice(0, this.rounds); this.dis = z(-1); this.jail = z(); this.heat = z(); this.points = z(); this.loot = z(); this.catches = z(); this.freed = z(); this.fooled = z(); this.field = ids.map(() => null); this.goal = z(-1); this.hideT = z(-9); this.nextRound();
  }
  get guard(): number { return this.guards[Math.max(0, Math.min(this.round, this.rounds - 1))]; }
  private nextRound(): void {
    this.round++; if (this.round >= this.rounds) { this.round = this.rounds - 1; this.over = true; return; }
    this.phase = INTRO; this.left = INTRO_S; this.gold = goldFor(this.seed, this.round, this.n, this.things); this.taken = 0; this.ang = -Math.PI / 2; let c = this.round;
    const spots = [[-29, -16], [29, 16], [29, -16], [-29, 16], [-22, -16], [22, 16], [22, -16], [-22, 16], [-29, 5], [29, -5], [29, 5], [-29, -5]];
    for (let i = 0; i < this.n; i++) { this.dis[i] = -1; this.jail[i] = 0; this.heat[i] = 0; this.stun[i] = 0; this.cd[i] = 0.3; this.goal[i] = -1; this.field[i] = null; if (i === this.guard) this.place(i, 0, 5.2); else { const [x, y] = this.clear(spots[c++ % 12][0], spots[(c - 1) % 12][1]); this.place(i, x, y); } }
  }
  private clear(x: number, y: number): [number, number] { for (let q = 0; q < 24; q++) { const px = x + Math.cos(q * 2.4) * q * 0.25, py = y + Math.sin(q * 2.4) * q * 0.25; if (free(px, py, BODY) && !this.things.some((t) => Math.hypot(t.x - px, t.y - py) < BODY + 1.2)) return [px, py]; } return [x, y]; }
  protected keep(): void { /* the walls are part of the physics */ }
  protected top(i: number): number { return this.phase !== PLAY ? 0 : i === this.guard ? MAXV * 0.94 : this.dis[i] >= 0 ? SLOW : MAXV; }
  protected act(i: number): void {
    if (this.phase !== PLAY || this.jail[i]) return;
    if (i !== this.guard) { this.cd[i] = 0.45; if (this.dis[i] >= 0) this.dis[i] = -1; else { const t = this.things.reduce((b, q) => (Math.hypot(q.x - this.w.x[i], q.y - this.w.y[i]) < Math.hypot(b.x - this.w.x[i], b.y - this.w.y[i]) ? q : b), this.things[0]); this.dis[i] = t ? t.k : 0; } return; }
    // grab whatever stands in front
    this.cd[i] = 0.9; const x = this.w.x[i], y = this.w.y[i], fx = Math.cos(this.ang), fy = Math.sin(this.ang); let best = GRAB, who = -1, thing = false;
    const near = (px: number, py: number): number => { const d = Math.hypot(px - x, py - y); return d < GRAB && ((px - x) * fx + (py - y) * fy) / (d || 1) > 0.45 && ray(x, y, (px - x) / (d || 1), (py - y) / (d || 1), d) >= d - 1e-6 ? d : 99; };
    for (let j = 0; j < this.n; j++) if (j !== i && !this.jail[j]) { const d = near(this.w.x[j], this.w.y[j]); if (d < best) { best = d; who = j; } }
    for (const t of this.things) { const d = near(t.x, t.y); if (d < best) { best = d; thing = true; } }
    if (thing) { this.stun[i] = [1, 1.5, 2][this.diff - 1]; this.fooled[i]++; } else if (who >= 0) this.arrest(who);
  }
  private arrest(j: number): void { this.jail[j] = 1; this.heat[j] = 0; this.dis[j] = -1; this.points[this.guard] += 3; this.catches[this.guard]++; this.place(j, ((j % 3) - 1) * 1.1, (Math.floor(j / 3) % 3 - 1) * 1.1); this.w.group[j] = 0; this.w.hits[j] = 0; this.stun[j] = 999; }
  private release(j: number, by: number): void { this.jail[j] = 0; this.stun[j] = 0; this.safe[j] = 2; this.w.group[j] = 1; this.w.hits[j] = 1; const a = (j * 6.28319) / this.n; this.place(j, Math.cos(a) * (CAGE + 1.6), Math.sin(a) * (CAGE + 1.6)); this.points[by] += 2; this.freed[by]++; }

  protected rules(dt: number): void {
    this.left -= dt; const g = this.guard, w = this.w;
    if (this.phase !== PLAY) { for (let i = 0; i < this.n; i++) { w.vx[i] = 0; w.vy[i] = 0; } if (this.left <= 0) { if (this.phase === INTRO) { this.phase = PLAY; this.left = this.len; } else { for (let i = 0; i < this.n; i++) { this.w.group[i] = 1; this.w.hits[i] = 1; } this.nextRound(); } } return; }
    const s = this.slots[g]; if (this.stun[g] <= 0 && Math.hypot(s.sx, s.sy) > 0.2) { let d = Math.atan2(s.sy, s.sx) - this.ang; d -= Math.round(d / 6.28319) * 6.28319; this.ang += Math.max(-7 * dt, Math.min(7 * dt, d)); }
    let loose = 0;
    for (let i = 0; i < this.n; i++) {
      if (i === g) continue; if (this.jail[i]) { w.vx[i] = 0; w.vy[i] = 0; continue; } loose++;
      const inLight = this.safe[i] <= 0 && lit(w.x[g], w.y[g], this.ang, w.x[i], w.y[i], this.diff), moving = Math.hypot(w.vx[i], w.vy[i]) > 1.2, f = !inLight ? -0.8 : this.dis[i] < 0 ? 1 : moving ? 0.6 : -0.8;
      this.heat[i] = Math.max(0, this.heat[i] + (f * dt) / SEE_S[this.diff - 1]); if (this.heat[i] >= 1) { this.arrest(i); loose--; continue; }
      if (this.dis[i] < 0) this.gold.forEach((c, k) => { if (!(this.taken & (1 << k)) && Math.hypot(c.x - w.x[i], c.y - w.y[i]) < BODY + 0.9) { this.taken |= 1 << k; const v = c.k ? 3 : 1; this.points[i] += v; this.loot[i] += v; } });
      if (this.dis[i] < 0 && Math.max(Math.abs(w.x[i]), Math.abs(w.y[i])) < CAGE + BODY + 0.1) for (let j = 0; j < this.n; j++) if (this.jail[j]) this.release(j, i);
    }
    const all = this.taken === (1 << this.gold.length) - 1;
    if (this.left <= 0 || loose === 0 || all) { if (loose === 0) this.points[g] += 3; this.phase = REVEAL; this.left = REVEAL_S; }
  }
  /** r round, p phase, l time left of the phase, u guard, a torch angle * 32, d disguises, j caught, m heat in %, c taken gold, s points */
  protected extra(): object { return { r: this.round, p: this.phase, l: Math.max(0, Math.round(this.left * 10)), u: this.guard, a: Math.round(this.ang * 32), d: this.dis, j: this.jail, m: this.heat.map((h) => Math.round(h * 100)), c: this.taken, s: this.points }; }

  // --- bots: distance field on a coarse grid (2 units), one per target
  private build(x: number, y: number): Int16Array {
    const W = 33, H = 20, f = new Int16Array(W * H).fill(-1), c = (v: number, h: number, m: number) => Math.max(0, Math.min(m - 1, Math.floor((v + h) / 2))), q = [c(y, HY, H) * W + c(x, HX, W)]; f[q[0]] = 0;
    for (let k = 0; k < q.length; k++) { const p = q[k], cx = p % W, cy = Math.floor(p / W), wx = cx * 2 - HX + 1, wy = cy * 2 - HY + 1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, o = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || f[o] >= 0) continue; const tx = wx + dx * 2, ty = wy + dy * 2; if (ray(wx, wy, dx, dy, 2.4) < 2.4 || Math.max(Math.abs(tx), Math.abs(ty)) < CAGE) continue; f[o] = f[p] + 1; q.push(o); } }
    return f;
  }
  private walk(i: number, x: number, y: number, key: number): void {
    if (this.goal[i] !== key || !this.field[i]) { this.goal[i] = key; this.field[i] = this.build(x, y); }
    const f = this.field[i]!, W = 33, px = this.w.x[i], py = this.w.y[i], cx = Math.max(0, Math.min(32, Math.floor((px + HX) / 2))), cy = Math.max(0, Math.min(19, Math.floor((py + HY) / 2))), here = f[cy * W + cx];
    let tx = x, ty = y; const d = Math.hypot(x - px, y - py);
    if (d > 2.6 && (d > 14 || ray(px, py, (x - px) / d, (y - py) / d, d) < d)) { let b = here < 0 ? 9999 : here; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx > 32 || ny > 19) continue; const v = f[ny * W + nx]; if (v >= 0 && v < b && (!dx || !dy)) { b = v; tx = nx * 2 - HX + 1; ty = ny * 2 - HY + 1; } } }
    let vx = tx - px, vy = ty - py; const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m;
    for (const t of this.things) { const ox = px - t.x, oy = py - t.y, q = Math.hypot(ox, oy); if (q < 3.4 && q > 0.1) { const k = (3.4 - q) * 0.55; vx += (ox / q) * k + (-oy / q) * 0.35; vy += (oy / q) * k + (ox / q) * 0.35; } }
    this.botX[i] = vx; this.botY[i] = vy;
  }
  protected think(i: number, diff: 1 | 2 | 3): void {
    const r = this.brng, w = this.w, g = this.guard; this.botX[i] = this.botY[i] = 0; if (this.phase !== PLAY || this.jail[i]) return;
    if (i === g) {
      let prey = -1, bd = 99; for (let j = 0; j < this.n; j++) if (j !== g && !this.jail[j] && this.dis[j] < 0 && lit(w.x[g], w.y[g], this.ang, w.x[j], w.y[j], this.diff)) { const d = Math.hypot(w.x[j] - w.x[g], w.y[j] - w.y[g]); if (d < bd) { bd = d; prey = j; } }
      if (prey >= 0) { this.botX[i] = w.x[prey] - w.x[g]; this.botY[i] = w.y[prey] - w.y[g]; return; }
      for (let j = 0; j < this.n; j++) if (this.dis[j] >= 0 && !this.jail[j] && lit(w.x[g], w.y[g], this.ang, w.x[j], w.y[j], this.diff)) { const d = Math.hypot(w.x[j] - w.x[g], w.y[j] - w.y[g]), sus = this.heat[j] > 0.05 || r.next() < 0.06 * diff; if (sus || this.hideT[g] > this.time) { this.hideT[g] = this.time + 1.2; this.botX[i] = w.x[j] - w.x[g]; this.botY[i] = w.y[j] - w.y[g]; if (d < GRAB - 0.6 && this.cd[g] <= 0) this.botA[i]++; return; } }
      if (this.goal[i] < 0 || r.next() < 0.03 || (this.field[i] && Math.hypot(w.x[i] - this.botTX, w.y[i] - this.botTY) < 3)) { const left = this.gold.filter((_, k) => !(this.taken & (1 << k))), t = left.length ? r.pick(left) : { x: 0, y: 6 }; this.botTX = t.x; this.botTY = t.y; this.goal[i] = -1; if (r.next() < 0.3 && this.cd[g] <= 0) this.botA[i]++; this.walk(i, t.x, t.y, Math.round(t.x * 100 + t.y)); this.botKey = Math.round(t.x * 100 + t.y); return; }
      this.walk(i, this.botTX, this.botTY, this.botKey); return;
    }
    const gx = w.x[i] - w.x[g], gy = w.y[i] - w.y[g], gd = Math.hypot(gx, gy); let off = Math.atan2(gy, gx) - this.ang; off = Math.abs(off - Math.round(off / 6.28319) * 6.28319); const near = gd < RANGE[this.diff - 1] + 4 && off < 1 && ray(w.x[g], w.y[g], gx / gd, gy / gd, gd) >= gd - 0.01;
    if (near && (diff < 3 || off < 0.75) && r.next() < [0.3, 0.7, 0.95][diff - 1]) this.hideT[i] = this.time + (diff === 3 ? 0.45 : 0.7 + r.next());
    const hide = this.time < this.hideT[i];
    if (hide && this.heat[i] > 0.35 && this.dis[i] < 0) { this.botX[i] = -gy; this.botY[i] = gx; return; }
    if (hide !== this.dis[i] >= 0) { if (this.cd[i] <= 0) this.botA[i]++; return; } if (hide) return;
    const free = this.jail.some(Boolean) && gd > 12 && (i + this.round) % 3 === 0; if (free) { this.walk(i, 0, 0, 9001); return; }
    let b = -1, bd = 1e9; this.gold.forEach((c, k) => { if (this.taken & (1 << k)) return; const d = Math.hypot(c.x - w.x[i], c.y - w.y[i]) + (Math.hypot(c.x - w.x[g], c.y - w.y[g]) < 9 ? 14 : 0) + ((k * 7 + i * 3) % 5) * (4 - diff); if (d < bd) { bd = d; b = k; } });
    if (b >= 0) this.walk(i, this.gold[b].x, this.gold[b].y, b); if (diff === 1) { this.botX[i] *= 0.6; this.botY[i] *= 0.6; }
  }
  private botTX = 0; private botTY = 0; private botKey = 0;
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.points[i]]))).map((p) => ({ ...p, label: `${p.score} ${p.score === 1 ? 'Punkt' : 'Punkte'}` })), top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], l = top(this.loot), c = top(this.catches), f = top(this.freed), q = top(this.fooled);
    if (l >= 0) hl.push({ title: 'Meisterdieb', playerId: this.ids[l], detail: `Gold im Wert von ${this.loot[l]}` });
    if (c >= 0) hl.push({ title: 'Strenger Wächter', playerId: this.ids[c], detail: `${this.catches[c]} erwischt` });
    if (f >= 0) hl.push({ title: 'Befreier', playerId: this.ids[f], detail: `${this.freed[f]} aus dem Käfig geholt` }); else if (q >= 0) hl.push({ title: 'Verhaftete eine Vase', playerId: this.ids[q], detail: `${this.fooled[q]}× danebengegriffen` });
    if (!hl.length && placements[0]) hl.push({ title: 'Auf leisen Pfoten', playerId: placements[0].playerId, detail: placements[0].label });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
