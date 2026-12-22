// Straße frei! rules (pure, deterministic). One swipe = one step. The world is a row of lanes, everybody walks to the right:
//   GRASS with trees, ROAD with one kind of vehicle per lane, RIVER with logs that carry you, RAIL with a warned train.
// Vehicles are functions of the traffic clock `wc`, so phones draw them without network; the clock power-up slows wc.
//   Walking into a player shoves him one field on. Whoever is hit or left behind loses time and starts again on grass.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { createRng, forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';

export const ROWS = 8, GRASS = 0, ROAD = 1, RIVER = 2, RAIL = 3, STEP_S = 0.12, PAD = 4, HIT_S = 1.1, VIEW = 15;
export const AUTO = 0, LASTER = 1, BUS = 2, RENNER = 3, TRAKTOR = 4;
export const LEN = [1.45, 2.7, 2.4, 1.4, 1.5], VEL = [2.6, 2, 1.8, 5.2, 1.15];
export const STAR = 1, SHIELD = 2, WING = 3, CLOCK = 4, TRAIN = 13, WARN = 1.4;
export interface Lane { t: number; v: number; kind: number; len: number; gap: number; off: number; loop: number; block: number; item: number; row: number }
const mod = (a: number, b: number): number => ((a % b) + b) % b;
/** Lanes are drawn in groups; every group ends on grass. The same seed gives the same street everywhere. */
export class Street {
  private lanes: Lane[] = []; private rng: Rng;
  constructor(seed: number, private readonly diff: Lvl, private readonly speed: Lvl) { this.rng = createRng((seed ^ 0x51a7) >>> 0); for (let i = 0; i < 4; i++) this.grass(i < 3 ? 0 : 2); }
  get(l: number): Lane { while (this.lanes.length <= l) this.group(); return this.lanes[Math.max(0, l)]; }
  private item(road: boolean): [number, number] { const r = this.rng; if (r.next() > (road ? 0.34 : 0.3)) return [0, 0]; const q = r.next(); return [q < 0.55 ? STAR : q < 0.72 ? SHIELD : q < 0.87 ? WING : CLOCK, r.int(0, ROWS - 1)]; }
  private grass(trees: number): void { const r = this.rng; let b = 0; for (let k = 0; k < trees; k++) b |= 1 << r.int(0, ROWS - 1); let [item, row] = this.item(false); if (b & (1 << row)) item = 0; if (this.lanes.length < 4) item = 0; this.lanes.push({ t: GRASS, v: 0, kind: 0, len: 0, gap: 0, off: 0, loop: 1, block: b, item, row }); }
  private group(): void {
    const r = this.rng, far = Math.min(1, this.lanes.length / 70), d = [0.72, 0.95, 1.2][this.diff - 1] * [0.88, 1, 1.14][this.speed - 1] * (1 + far * 0.35), q = r.next(), dir = () => (r.next() < 0.5 ? -1 : 1);
    if (q < 0.6) {
      const c = 1 + r.int(0, this.diff === 1 ? 1 : 2) + (far > 0.5 ? 1 : 0); let s = dir();
      for (let i = 0; i < c; i++) { const kind = r.int(0, 4), len = LEN[kind], v = VEL[kind] * d * (0.9 + r.next() * 0.25), gap = len + Math.max(3.2, v * [1.9, 1.6, 1.35][this.diff - 1]) + r.next() * 2, m = Math.max(2, Math.floor((ROWS + 2 * PAD) / gap)), loop = Math.max(m * gap, ROWS + 2 * PAD), [item, row] = this.item(true); this.lanes.push({ t: ROAD, v: v * s, kind, len, gap: loop / m, off: r.next() * 20, loop, block: 0, item, row }); s = r.next() < 0.7 ? -s : s; }
    } else if (q < 0.85) {
      const c = 1 + r.int(0, this.diff - 1); let s = dir();
      for (let i = 0; i < c; i++) { const len = 2.6 + r.int(0, 2) * 0.5, v = (0.9 + r.next() * 0.6) * d, gap = len + 1.5 + r.next() * (0.5 + 0.4 * this.diff), m = Math.max(2, Math.ceil((ROWS + 2 * PAD) / gap)); this.lanes.push({ t: RIVER, v: v * s, kind: 0, len, gap, off: r.next() * 20, loop: m * gap, block: 0, item: 0, row: 0 }); s = -s; }
    } else this.lanes.push({ t: RAIL, v: 34 * dir(), kind: r.int(0, 2), len: TRAIN, gap: 0, off: r.next() * 6, loop: 6.5 - this.diff * 0.6, block: 0, item: 0, row: 0 });
    this.grass(r.int(1, 3)); if (r.next() < 0.3) this.grass(r.int(0, 2));
  }
  /** Middle positions (in rows) of everything that drives on lane l at traffic time wc. */
  cars(l: number, wc: number): number[] {
    const q = this.get(l); if (q.t === GRASS) return [];
    if (q.t === RAIL) { const u = mod(wc + q.off, q.loop) - WARN; if (u < 0) return []; const p = -TRAIN / 2 - 1 + u * Math.abs(q.v); return p > ROWS + TRAIN ? [] : [q.v > 0 ? p : ROWS - 1 - p]; }
    const out: number[] = []; for (let k = 0; k * q.gap < q.loop - q.len * 0.5; k++) { const p = mod(q.off + q.v * wc + k * q.gap, q.loop) - PAD; if (p > -PAD + 0.2 && p < ROWS + PAD - 0.4) out.push(p); } return out;
  }
  /** Is the train announced on this lane? */
  warned(l: number, wc: number): boolean { const q = this.get(l), u = mod(wc + q.off, q.loop); return q.t === RAIL && u < WARN + 0.55; }
  /** Would somebody standing at (l, y) be run over? */
  hit(l: number, y: number, wc: number, m = 0.26): boolean { const q = this.get(l); return (q.t === ROAD || q.t === RAIL) && this.cars(l, wc).some((p) => Math.abs(p - y) < q.len / 2 + m); }
  log(l: number, y: number, wc: number): boolean { const q = this.get(l); return this.cars(l, wc).some((p) => Math.abs(p - y) < q.len / 2 + 0.12); }
  solid(l: number, y: number): boolean { const q = this.get(l), r = Math.round(y); return l < 0 || r < 0 || r >= ROWS || (q.t === GRASS && (q.block & (1 << r)) !== 0); }
}
export const DX = [1, -1, 0, 0], DY = [0, 0, -1, 1];
export class StrasseGame implements BlattLogic {
  readonly n: number; readonly street: Street; time = 0; tick = 0; over = false; wc = 0; slow = 0; cam = -3;
  readonly lane: number[]; readonly y: number[]; readonly best: number[]; readonly stars: number[]; readonly down: number[]; readonly safe: number[]; readonly move: number[]; readonly shield: number[]; readonly ack: number[]; readonly crash: number[]; readonly shoves: number[]; readonly queue: number[][]; readonly by: number[]; readonly taken = new Set<number>();
  private rng: Rng; private botAt: number[]; private kills: number[];
  constructor(readonly ids: string[], readonly dur: number, readonly speed: Lvl, seed: number, readonly diff: Lvl) {
    this.n = ids.length; const z = (v = 0) => ids.map(() => v); this.street = new Street(seed, diff, speed); this.rng = forkRng(seed, 'bots');
    this.lane = z(); this.y = z(); this.best = z(); this.stars = z(); this.down = z(); this.safe = z(); this.move = z(); this.shield = z(); this.ack = z(); this.crash = z(); this.shoves = z(); this.by = z(-1); this.kills = z(); this.botAt = z(0.3); this.queue = ids.map(() => []);
    const o = forkRng(seed, 'start').shuffle(Array.from({ length: 16 }, (_, i) => i)); ids.forEach((_, i) => { this.lane[i] = 1 + (o[i] >> 3); this.y[i] = o[i] & 7; this.best[i] = this.lane[i]; });
  }
  score(i: number): number { return this.best[i] + this.stars[i] * 3; }
  input(id: string, raw: unknown): void { const i = this.ids.indexOf(id), m = raw as { s?: unknown; n?: unknown }; if (i < 0 || !Number.isInteger(m.s) || (m.s as number) < 0 || (m.s as number) > 3) return; if (typeof m.n === 'number' && Number.isInteger(m.n)) { if (m.n <= this.ack[i] + this.queue[i].length) return; } if (this.queue[i].length < 3) this.queue[i].push(m.s as number); else this.ack[i]++; }
  private at(l: number, y: number, not: number): number { for (let j = 0; j < this.n; j++) if (j !== not && this.down[j] <= 0 && this.lane[j] === l && Math.abs(this.y[j] - y) < 0.62) return j; return -1; }
  private go(i: number, d: number, pushed = false): boolean {
    const l = this.lane[i] + DX[d]; let y = this.y[i] + DY[d]; const t = this.street.get(Math.max(0, l)).t; if (t !== RIVER) y = Math.round(y);
    if (l < this.cam - 0.5 || y < -0.4 || y > ROWS - 0.6 || this.street.solid(l, y)) return false;
    const o = this.at(l, y, i); if (o >= 0) { if (pushed || !this.go(o, d, true)) return false; this.by[o] = i; this.shoves[i]++; }
    this.lane[i] = l; this.y[i] = y; this.move[i] = STEP_S; if (l > this.best[i]) this.best[i] = l; if (!pushed) this.by[i] = -1; return true;
  }
  private lose(i: number): void { this.crash[i]++; this.down[i] = HIT_S; this.queue[i].length = 0; const b = this.by[i]; if (b >= 0 && b !== i) this.kills[b]++; this.by[i] = -1; }
  private back(i: number): void {
    let l = Math.max(Math.ceil(this.cam) + 3, Math.min(this.lane[i], Math.floor(this.cam) + VIEW - 4)); const lo = Math.ceil(this.cam) + 2; let a = l; while (a > lo && this.street.get(a).t !== GRASS) a--; if (this.street.get(a).t !== GRASS) { a = l; while (this.street.get(a).t !== GRASS) a++; } l = a;
    const y0 = Math.max(0, Math.min(ROWS - 1, Math.round(this.y[i]))); let y = y0; for (let k = 0; k < 16; k++) { const q = y0 + ((k + 1) >> 1) * (k & 1 ? 1 : -1); if (q >= 0 && q < ROWS && !this.street.solid(l, q) && this.at(l, q, i) < 0) { y = q; break; } if (q >= 0 && q < ROWS && !this.street.solid(l, q)) y = q; }
    this.lane[i] = l; this.y[i] = y; this.safe[i] = 1.2; this.move[i] = 0;
  }
  update(dt: number): void {
    if (this.over) return; this.time += dt; this.tick++; this.slow = Math.max(0, this.slow - dt); this.wc += dt * (this.slow > 0 ? 0.3 : 1);
    const lead = Math.max(...this.lane), pace = [0.45, 0.62, 0.85][this.diff - 1]; if (this.time > 2.5) this.cam += Math.max(pace, (lead - this.cam - VIEW * 0.8) * 1.6) * dt;
    for (let i = 0; i < this.n; i++) {
      if (this.down[i] > 0) { this.down[i] -= dt; if (this.down[i] <= 0) this.back(i); continue; }
      this.safe[i] = Math.max(0, this.safe[i] - dt); if (this.move[i] > 0) { this.move[i] -= dt; if (this.move[i] > 0) continue; this.land(i); }
      if (this.queue[i].length) { const d = this.queue[i].shift()!; this.ack[i]++; if (this.go(i, d)) continue; }
      const l = this.lane[i], q = this.street.get(l);
      if (q.t === RIVER) { if (this.safe[i] <= 0 && !this.street.log(l, this.y[i], this.wc)) { this.lose(i); continue; } this.y[i] += q.v * dt * (this.slow > 0 ? 0.3 : 1); if (this.y[i] < -0.7 || this.y[i] > ROWS - 0.3) { this.lose(i); continue; } }
      else if (this.safe[i] <= 0 && this.street.hit(l, this.y[i], this.wc)) { if (this.shield[i]) { this.shield[i] = 0; this.safe[i] = 1.3; } else { this.lose(i); continue; } }
      if (l < this.cam - 0.3) this.lose(i);
    }
    if (this.time >= this.dur) this.over = true;
  }
  private land(i: number): void {
    const l = this.lane[i], q = this.street.get(l); if (!q.item || this.taken.has(l) || Math.abs(q.row - this.y[i]) > 0.5) return; this.taken.add(l);
    if (q.item === STAR) this.stars[i]++; else if (q.item === SHIELD) this.shield[i] = 1; else if (q.item === CLOCK) this.slow = 3.5; else { let t = l + 4; while (this.street.get(t).t !== GRASS) t++; this.lane[i] = t; this.y[i] = Math.round(this.y[i]); for (let k = 0; k < ROWS && (this.street.solid(t, this.y[i]) || this.at(t, this.y[i], i) >= 0); k++) this.y[i] = (this.y[i] + 1) % ROWS; this.best[i] = Math.max(this.best[i], t); this.move[i] = 0.45; this.safe[i] = 0.8; this.queue[i].length = 0; }
  }
  /** k tick, w traffic clock, r slowed, c camera, e per player [lane, y*16, state 0 ok 1 hit, ack, 1 safe | 2 shield, score], i taken lanes near the picture */
  snapshot(): unknown { return { k: this.tick, t: Math.max(0, Math.ceil(this.dur - this.time)), w: Math.round(this.wc * 100), r: this.slow > 0 ? 1 : 0, c: Math.round(this.cam * 20), e: this.ids.flatMap((_, i) => [this.lane[i], Math.round(this.y[i] * 16), this.down[i] > 0 ? 1 : 0, this.ack[i], (this.safe[i] > 0 ? 1 : 0) | (this.shield[i] ? 2 : 0), this.score(i)]), i: [...this.taken].filter((l) => l > this.cam - 2) }; }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.rng; if (i < 0 || this.down[i] > 0 || this.time < this.botAt[i] || this.queue[i].length || this.move[i] > 0) return null; this.botAt[i] = this.time + [0.72, 0.5, 0.34][d - 1] * (0.8 + 0.5 * r.next());
    const S = this.street, l = this.lane[i], y = this.y[i], rate = this.slow > 0 ? 0.3 : 1, q = S.get(l);
    const ok = (a: number, b: number): boolean => { const t = S.get(a); if (a < 0 || b < -0.2 || b > ROWS - 0.8 || S.solid(a, b)) return false; const hold = [0.3, 0.42, 0.55][d - 1]; for (let u = STEP_S + 0.03; u < hold; u += 0.07) { const w = this.wc + u * rate; if (t.t === RIVER) { if (!S.log(a, b + t.v * (u - STEP_S) * rate, w)) return false; } else if (S.hit(a, b, w, 0.34)) return false; } return t.t !== RAIL || !S.warned(a, this.wc + 0.2); };
    if (d < 3 && r.next() < [0.07, 0.02][d - 1]) return { s: 0 }; if (d === 1 && r.next() < 0.25) return null;
    if (ok(l + 1, q.t === RIVER && S.get(l + 1).t !== RIVER ? Math.round(y) : y)) return { s: 0 };
    const here = q.t === RIVER ? y > 0.6 && y < ROWS - 1.6 : ok(l, y); if (here && r.next() < 0.45 && !S.solid(l + 1, y)) return null;
    const side = r.next() < 0.5 ? 2 : 3; for (const s of q.t === RIVER ? (y > ROWS / 2 ? [2, 3] : [3, 2]) : [side, 5 - side]) if (ok(l, y + DY[s])) return { s }; return !here && ok(l - 1, y) ? { s: 1 } : null;
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.score(i)]))).map((p) => ({ ...p, label: `${p.score} Punkte` })), top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], s = top(this.stars), k = top(this.kills), c = top(this.crash);
    if (s >= 0) hl.push({ title: 'Sternensammler', playerId: this.ids[s], detail: `${this.stars[s]} ${this.stars[s] === 1 ? 'Stern' : 'Sterne'}` }); if (k >= 0) hl.push({ title: 'Schubser', playerId: this.ids[k], detail: `${this.kills[k]}× vor ein Auto geschoben` }); if (c >= 0) hl.push({ title: 'Plattfuß', playerId: this.ids[c], detail: `${this.crash[c]}× erwischt worden` });
    if (!hl.length && placements[0]) hl.push({ title: 'Ohne Kratzer', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
