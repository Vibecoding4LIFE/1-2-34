// Völkerball rules (pure, deterministic). Two halves, paper balls. Pick up by walking over, button = throw.
//  - Without a ball the button is a catch: a ball that arrives in that moment is yours and the thrower changes sides.
//  - Whoever is hit changes sides. A set ends when one half is empty (+3 for
//    everybody who started there and still stands there), then new teams. Everybody collects own points.
//  - The golden ball counts double. Balls that are held too long fly by themselves.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { BODY, DOWN, LaufGame, OK } from '../_arena/lauf';

export const FX = 27, FY = 13.5, BALL = 0.75, THROW = [20, 23, 26], CATCH_S = [0.6, 0.46, 0.34], CATCH_CD = 1.1, HOLD_MAX = 5, HIT_P = 2, CATCH_P = 3;
export interface Ball { x: number; y: number; vx: number; vy: number; by: number; hold: number; fly: number; age: number; team: number }
export const ballsFor = (n: number): number => Math.min(8, 3 + Math.floor(n / 2));

export class VoelkerGame extends LaufGame {
  readonly team: number[]; readonly balls: Ball[] = []; readonly points: number[]; readonly hits: number[]; readonly caught: number[]; readonly got: number[]; readonly catching: number[]; readonly face: number[]; swaps = 0; end = -1; sets = 0; private home: number[] = []; private botT: number[];
  constructor(ids: string[], dur: number, speed: 1 | 2 | 3, seed: number, diff: 1 | 2 | 3 = 2) {
    super(ids, dur, speed, seed, diff, 0); const z = (v = 0) => ids.map(() => v); this.team = z(); this.points = z(); this.hits = z(); this.caught = z(); this.got = z(); this.catching = z(); this.face = z(); this.botT = z(-1);
    this.newSet();
  }
  private newSet(): void {
    this.rng.shuffle(this.ids.map((_, i) => i)).forEach((p, k) => (this.team[p] = k & 1)); this.home = this.team.slice(); this.end = -1; this.balls.length = 0;
    const c = [0, 0]; for (let i = 0; i < this.n; i++) { this.state[i] = OK; this.w.group[i] = 1; this.w.hits[i] = 1; this.stun[i] = 0; this.catching[i] = 0; this.safe[i] = 1.2; const t = this.team[i], k = c[t]++, m = Math.ceil(this.n / 2); this.place(i, (t ? 1 : -1) * (12 + (k % 2) * 6), m > 1 ? (k / (m - 1) - 0.5) * 18 : 0); this.face[i] = t ? Math.PI : 0; }
    const m = ballsFor(this.n); for (let k = 0; k < m; k++) this.balls.push({ x: (k & 1 ? 1 : -1) * 5, y: (k / (m - 1) - 0.5) * 21, vx: 0, vy: 0, by: -1, hold: -1, fly: 0, age: 0, team: 0 });
  }
  held(i: number): number { return this.balls.findIndex((b) => b.hold === i); }
  protected keep(i: number): void { const w = this.w, r = BODY; if (this.state[i] === DOWN) return; const lo = this.team[i] ? r : -FX + r, hi = this.team[i] ? FX - r : -r; w.x[i] = Math.max(lo, Math.min(hi, w.x[i])); w.y[i] = Math.max(-FY + r, Math.min(FY - r, w.y[i])); }
  protected act(i: number): void {
    const h = this.held(i); if (h < 0) { this.catching[i] = CATCH_S[this.diff - 1]; this.cd[i] = CATCH_CD; return; }
    this.cd[i] = 0.45; this.fire(i, h);
  }
  /** Throw where the stick points; close to an opponent the throw is helped along, without stick the nearest one is aimed at. */
  private fire(i: number, h: number): void {
    const w = this.w, s = this.slots[i], b = this.balls[h], sp = THROW[this.speed - 1]; let a = this.team[i] ? Math.PI : 0, best = 1e9; const aimed = !!(s.ux || s.uy), stick = aimed || Math.hypot(s.sx, s.sy) > 0.3, sa = aimed ? Math.atan2(s.uy, s.ux) : Math.atan2(s.sy, s.sx); if (stick && Math.cos(sa) * (this.team[i] ? -1 : 1) > 0) a = sa; const base = a, free = stick && Math.cos(sa) * (this.team[i] ? -1 : 1) > 0;
    for (let j = 0; j < this.n; j++) { if (this.team[j] === this.team[i] || this.state[j] !== OK) continue; const d = Math.hypot(w.x[j] - w.x[i], w.y[j] - w.y[i]), t = (d / sp) * 0.7, q = Math.atan2(w.y[j] + w.vy[j] * t - w.y[i], w.x[j] + w.vx[j] * t - w.x[i]); let o = q - base; o = Math.abs(o - Math.round(o / 6.28319) * 6.28319); const c = free ? (o < (aimed ? 0.2 : 0.42) ? o * 30 + d * 0.2 : 1e9) : d; if (c < best) { best = c; a = q; } }
    b.hold = -1; b.fly = 1; b.by = i; b.age = 0; b.team = this.team[i]; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.x = w.x[i] + Math.cos(a) * 1.2; b.y = w.y[i] + Math.sin(a) * 1.2; this.face[i] = a;
  }
  private swap(i: number): void { this.team[i] ^= 1; this.state[i] = DOWN; this.downT[i] = 0; this.w.group[i] = 0; this.w.hits[i] = 0; this.w.vx[i] = 0; this.w.vy[i] = 0; this.catching[i] = 0; this.swaps++; const h = this.held(i); if (h >= 0) { this.balls[h].hold = -1; this.balls[h].age = 0; } }
  protected rules(dt: number): void {
    const w = this.w;
    for (let i = 0; i < this.n; i++) {
      this.catching[i] = Math.max(0, this.catching[i] - dt); const s = this.slots[i]; if (Math.hypot(s.sx, s.sy) > 0.25) this.face[i] = Math.atan2(s.sy, s.sx);
      if (this.state[i] === DOWN && this.downT[i] > 0.75) { this.state[i] = OK; this.w.group[i] = 1; this.w.hits[i] = 1; this.safe[i] = 1.6; this.stun[i] = 0; this.place(i, (this.team[i] ? 1 : -1) * (FX - 4), Math.max(-FY + 3, Math.min(FY - 3, w.y[i]))); }
    }
    this.balls.forEach((b, k) => {
      b.age += dt;
      if (b.hold >= 0) { const i = b.hold, a = this.face[i]; b.x = w.x[i] + Math.cos(a) * 1.5; b.y = w.y[i] + Math.sin(a) * 1.1; if (b.age > HOLD_MAX) { this.slots[i].ux = this.slots[i].uy = 0; this.fire(i, k); } return; }
      const f = b.fly ? 0 : 2.2 * dt; b.vx *= 1 - f; b.vy *= 1 - f; b.x += b.vx * dt; b.y += b.vy * dt;
      if (Math.abs(b.y) > FY - BALL) { b.y = Math.sign(b.y) * (FY - BALL); b.vy *= -0.6; if (b.fly) { b.fly = 0; b.vx *= 0.7; } } if (Math.abs(b.x) > FX - BALL) { b.x = Math.sign(b.x) * (FX - BALL); b.vx *= -0.45; b.fly = 0; }
      if (!b.fly && Math.abs(b.x) < 1 && Math.hypot(b.vx, b.vy) < 1.5) b.vx += (b.x < 0 ? -1 : 1) * 4;     // never rests on the line
      for (let i = 0; i < this.n; i++) {
        if (this.state[i] !== OK || i === b.by && b.age < 0.3) continue; const d = Math.hypot(w.x[i] - b.x, w.y[i] - b.y);
        if (b.fly) {
          if (b.team === this.team[i]) continue; const reach = this.catching[i] > 0 ? BODY + BALL + 0.7 : BODY * 0.85 + BALL; if (d > reach || this.safe[i] > 0) continue; const gold = k === 0 ? 2 : 1, th = b.by;
          if (this.catching[i] > 0 && this.held(i) < 0) { this.points[i] += CATCH_P * gold; this.caught[i]++; b.fly = 0; b.hold = i; b.age = 0; b.vx = b.vy = 0; this.catching[i] = 0; this.cd[i] = 0.2; if (th >= 0 && this.state[th] === OK && this.team[th] !== this.team[i]) this.swap(th); return; }
          this.points[th] += HIT_P * gold; this.hits[th]++; this.got[i]++; b.fly = 0; b.vx *= -0.25; b.vy *= 0.3; this.swap(i); return;
        }
        if (d < BODY + BALL + 0.15 && this.held(i) < 0 && b.age > 0.15) { b.hold = i; b.age = 0; b.by = i; b.vx = b.vy = 0; return; }
      }
    });
    const c = [0, 0]; for (let i = 0; i < this.n; i++) c[this.team[i]]++; if (this.end < 0 && (!c[0] || !c[1])) { this.end = this.time + 1.8; this.sets++; const side = c[0] ? 0 : 1; for (let i = 0; i < this.n; i++) if (this.home[i] === side) this.points[i] += 3; }
    if (this.end >= 0 && this.time >= this.end) { if (this.dur - this.time < 5) this.over = true; else this.newSet(); }
  }
  /** m teams, b balls [x, y, vx, vy, holder or -1, flying], q catching, s points, z finished */
  protected extra(): object { return { m: this.team, b: this.balls.map((b) => [Math.round(b.x * 8), Math.round(b.y * 8), Math.round(b.vx * 2), Math.round(b.vy * 2), b.hold, b.fly]), q: this.catching.map((c) => (c > 0 ? 1 : 0)), s: this.points, f: this.face.map((a) => Math.round(a * 16)), z: this.end >= 0 ? 1 : 0, o: this.sets }; }

  protected think(i: number, diff: 1 | 2 | 3): void {
    const w = this.w, r = this.brng, x = w.x[i], y = w.y[i], side = this.team[i] ? 1 : -1; this.botX[i] = this.botY[i] = 0;
    // danger: a ball that will pass close by
    for (const b of this.balls) { if (!b.fly || b.team === this.team[i]) continue; const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, al = (x - b.x) * ux + (y - b.y) * uy, off = (x - b.x) * -uy + (y - b.y) * ux; if (al < 0 || al > sp * 0.8 || Math.abs(off) > 3) continue;
      if (this.held(i) < 0 && this.cd[i] <= 0 && al < sp * CATCH_S[this.diff - 1] * 0.8 && r.next() < [0.12, 0.34, 0.62][diff - 1]) { this.botA[i]++; return; } if (r.next() < [0.4, 0.8, 0.95][diff - 1]) { const q = off >= 0 ? 1 : -1; this.botX[i] = -uy * q; this.botY[i] = ux * q; return; } }
    const h = this.held(i);
    if (h >= 0) {
      if (this.botT[i] < 0) this.botT[i] = this.time + [1.2, 0.7, 0.4][diff - 1] * (0.6 + r.next()); let t = -1, bd = 1e9; for (let j = 0; j < this.n; j++) if (this.team[j] !== this.team[i] && this.state[j] === OK && this.safe[j] <= 0) { const d = Math.hypot(w.x[j] - x, w.y[j] - y); if (d < bd) { bd = d; t = j; } }
      if (t < 0) return; const a = Math.atan2(w.y[t] - y, w.x[t] - x) + (r.next() - 0.5) * [1, 0.6, 0.25][diff - 1]; this.botX[i] = Math.cos(a); this.botY[i] = Math.sin(a); if (this.time > this.botT[i]) { this.botA[i]++; this.botT[i] = -1; } return;
    }
    this.botT[i] = -1; let b = -1, bd = 1e9; this.balls.forEach((q, k) => { if (q.hold >= 0 || q.fly || q.x * side < 0) return; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; b = k; } });
    if (b >= 0 && r.next() < 0.93) this.goTo(i, this.balls[b].x, this.balls[b].y, 0.8); else this.goTo(i, side * (14 + 6 * Math.sin(this.time * 0.7 + i)), Math.sin(this.time * 0.9 + i * 2) * 10, 3); if (diff === 1) { this.botX[i] *= 0.7; this.botY[i] *= 0.7; }
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.points[i]]))).map((p) => ({ ...p, label: `${p.score} ${p.score === 1 ? 'Punkt' : 'Punkte'}` })), top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], h = top(this.hits), k = top(this.caught), g = top(this.got);
    if (h >= 0) hl.push({ title: 'Scharfschütze', playerId: this.ids[h], detail: `${this.hits[h]} Treffer` }); if (k >= 0) hl.push({ title: 'Sichere Hände', playerId: this.ids[k], detail: `${this.caught[k]} gefangen` }); if (g >= 0) hl.push({ title: 'Seitenwechsler', playerId: this.ids[g], detail: `${this.got[g]}× getroffen worden` });
    if (!hl.length && placements[0]) hl.push({ title: 'Ruhige Kugel', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
