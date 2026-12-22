// Falsche Türen rules (pure, deterministic). Everybody runs to the right through walls full of doors; many are only painted.
//  - A real door bursts open for everyone, a painted one throws you back (stun) and stays marked as painted.
//  - Now and then light shines through the gap of a real door of the next closed wall: who looks closely saves a bump.
//  - Button = push others (into the wrong door). Finish order, otherwise the way so far.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { BODY, LaufGame, tempo } from '../_arena/lauf';

export const GAP_X = 17, FIRST = 15, PEEK_EVERY = [1.4, 2.4, 4], PEEK_S = 0.5, BONK_S = [0.55, 0.75, 1];
export const doorsFor = (n: number): number => (n > 6 ? 5 : 4);
export const halfH = (n: number): number => doorsFor(n) * 2.9;
export const wallsFor = (dur: number): number => Math.max(5, Math.round(dur * 0.3));
export const wallX = (k: number): number => FIRST + k * GAP_X;
export const laneH = 5.8, OPEN_HALF = 2.2;

export class TuerenGame extends LaufGame {
  readonly D: number; readonly HH: number; readonly W: number; readonly end: number;
  readonly real: number[] = []; readonly open: number[] = []; readonly bad: number[] = [];
  readonly pass: number[]; readonly bonks: number[]; readonly firsts: number[]; readonly fin: number[];
  peek = -1; private peekT = 2; private seenPeek: number[]; private botW: number[]; private botD: number[];
  constructor(ids: string[], dur: number, speed: 1 | 2 | 3, seed: number, diff: 1 | 2 | 3 = 2) {
    super(ids, dur, speed, seed, diff, 0); const z = (v = 0) => ids.map(() => v);
    this.D = doorsFor(this.n); this.HH = halfH(this.n); this.W = wallsFor(dur * tempo(speed)); this.end = wallX(this.W) + 2; this.pass = z(); this.bonks = z(); this.firsts = z(); this.fin = z(-1); this.botW = z(-1); this.botD = z(); this.seenPeek = ids.map(() => -1);
    for (let k = 0; k < this.W; k++) { const c = diff === 3 || k > this.W * 0.55 ? 1 : 2, order = this.rng.shuffle(Array.from({ length: this.D }, (_, i) => i)); this.real.push(order.slice(0, c).reduce((m, d) => m | (1 << d), 0)); this.open.push(0); this.bad.push(diff === 1 ? 1 << order[c] : 0); }
    for (let i = 0; i < this.n; i++) { const c = Math.ceil(this.n / 2); this.place(i, i < c ? 1.8 : 5.2, ((i % c) - (c - 1) / 2) * Math.min(3.6, (2 * this.HH - 4) / Math.max(1, c - 1))); this.safe[i] = 0; }
  }
  doorY(d: number): number { return -this.HH + laneH * (d + 0.5); }
  protected keep(i: number): void {
    const w = this.w, H = this.HH - BODY * 0.8; w.y[i] = Math.max(-H, Math.min(H, w.y[i])); const min = this.pass[i] ? (this.fin[i] >= 0 ? this.end + 1 : wallX(this.pass[i] - 1)) : BODY; if (w.x[i] < min) { w.x[i] = min; w.vx[i] = Math.max(0, w.vx[i]); }
    if (this.fin[i] >= 0) { if (w.x[i] > this.end + 12) w.x[i] = this.end + 12; return; }
    const k = this.pass[i]; if (k >= this.W) return; const wx = wallX(k); if (w.x[i] + BODY * 0.8 <= wx) return;
    const d = Math.max(0, Math.min(this.D - 1, Math.floor((w.y[i] + this.HH) / laneH))), dy = w.y[i] - this.doorY(d), bit = 1 << d, fits = OPEN_HALF - BODY * 0.7;
    if (this.open[k] & bit || (this.real[k] & bit && Math.abs(dy) < OPEN_HALF)) {
      if (!(this.open[k] & bit)) { this.open[k] |= bit; this.firsts[i]++; w.vx[i] *= 0.6; }
      if (Math.abs(dy) > OPEN_HALF) { w.x[i] = wx - BODY * 0.8; w.vx[i] = 0; w.vy[i] -= Math.sign(dy) * 1.5; return; } // the post guides you in
      if (Math.abs(dy) > fits) w.y[i] = this.doorY(d) + Math.sign(dy) * fits;
      if (w.x[i] > wx) this.pass[i]++;
      return;
    }
    w.x[i] = wx - BODY * 0.8;
    if (Math.abs(dy) < OPEN_HALF && this.stun[i] <= 0 && w.vx[i] > 2.5) { w.vx[i] = -15; w.vy[i] *= 0.3; this.stun[i] = BONK_S[this.diff - 1]; this.bonks[i]++; this.bad[k] |= bit; } else w.vx[i] = Math.min(0, w.vx[i]);
  }
  protected act(i: number): void { this.shove(i, 23); }
  protected rules(dt: number): void {
    this.peekT -= dt;
    if (this.peekT <= 0) { if (this.peek >= 0) { this.peek = -1; this.peekT = PEEK_EVERY[this.diff - 1]; } else { const k = this.open.findIndex((o) => !o), c = k < 0 ? [] : Array.from({ length: this.D }, (_, d) => d).filter((d) => this.real[k] & (1 << d)); if (c.length) this.peek = k * 8 + this.rng.pick(c); this.peekT = PEEK_S; } }
    for (let i = 0; i < this.n; i++) if (this.fin[i] < 0 && this.w.x[i] >= this.end) this.fin[i] = this.time;
    if (this.fin.every((f) => f >= 0)) this.over = true;
  }
  /** o open doors, b known painted doors, q shining door (wall * 8 + door), d finished */
  protected extra(): object { return { o: this.open, b: this.bad, q: this.peek, d: this.fin.map((f) => (f >= 0 ? 1 : 0)) }; }

  protected think(i: number, diff: 1 | 2 | 3): void {
    const r = this.brng, k = this.pass[i], w = this.w;
    if (this.peek >= 0 && this.peek !== this.seenPeek[i]) { this.seenPeek[i] = this.peek; if (this.peek >> 3 === k && r.next() < [0.1, 0.45, 0.85][diff - 1]) { this.botW[i] = k; this.botD[i] = this.peek & 7; } }
    if (this.fin[i] >= 0) { this.botX[i] = this.botY[i] = 0; return; } if (k >= this.W) { this.botX[i] = 1; this.botY[i] = 0; return; }
    const bit = 1 << this.botD[i], all = Array.from({ length: this.D }, (_, d) => d), near = (a: number[]) => a.reduce((b, d) => (Math.abs(this.doorY(d) - w.y[i]) < Math.abs(this.doorY(b) - w.y[i]) ? d : b), a[0]);
    if (this.open[k] && !(this.open[k] & bit)) { this.botD[i] = near(all.filter((d) => this.open[k] & (1 << d))); this.botW[i] = k; }
    else if (this.botW[i] !== k || (this.bad[k] & bit && r.next() < [0.5, 0.9, 1][diff - 1])) { this.botW[i] = k; const free = all.filter((d) => !(this.bad[k] & (1 << d))); this.botD[i] = r.next() < 0.5 ? near(free) : r.pick(free); }
    const y = this.doorY(this.botD[i]), dx = wallX(k) - w.x[i], dy = y - w.y[i], far = dx - 2.2 > Math.abs(dy) * 1.1;
    this.botX[i] = Math.abs(dy) < 1.1 || far ? 1 : 0.05; this.botY[i] = Math.max(-1, Math.min(1, dy / 1.2)); if (diff === 1) this.botX[i] *= 0.8;
    if (this.cd[i] <= 0 && r.next() < 0.03 * diff && w.x.some((x, j) => j !== i && Math.hypot(x - w.x[i], w.y[j] - w.y[i]) < 3.6)) this.botA[i]++;
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.fin[i] >= 0 ? 1e6 - Math.round(this.fin[i] * 10) : Math.round(this.w.x[i] * 2)])))
      .map((p) => { const i = this.idx(p.playerId); return { ...p, label: this.fin[i] >= 0 ? `Im Ziel nach ${this.fin[i].toFixed(1).replace('.', ',')} s` : `${this.pass[i]} von ${this.W} Wänden` }; });
    const top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], b = top(this.bonks), f = top(this.firsts);
    if (b >= 0) hl.push({ title: 'Größte Beule', playerId: this.ids[b], detail: `${this.bonks[b]}× gegen die Wand` });
    if (f >= 0) hl.push({ title: 'Türöffner', playerId: this.ids[f], detail: `${this.firsts[f]} Türen aufgestoßen` });
    return { placements, highlights: hl };
  }
}
