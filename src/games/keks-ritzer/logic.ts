// Keks-Ritzer rules (pure). Everybody scratches the same cookies on the own phone. The phone judges line and speed
// (Ritzer, no lag), the host only accepts progress that is possible in the time gone by.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { plan, SAMPLES, SHAPES } from './shapes';

export const TOL = [0.2, 0.155, 0.12], SPEED = [1.25, 1.1, 1], LIVES = 3, BONUS = [40, 25, 15], PAUSE_S = 1.1;
/** Needle on one cookie: `p` = samples scratched, `heat` rises when you are too fast (1 = crack). */
export class Ritzer {
  p = 0; x: number; y: number; heat = 0; cracks = 0; rest = 0; broken = false; done = false;
  constructor(readonly shape: number, readonly diff: Lvl) { const q = SHAPES[shape].pts; this.x = q[0]; this.y = q[1]; }
  private crack(): 'crack' | 'broken' { this.cracks++; this.heat = 0; this.rest = 0.45; const q = SHAPES[this.shape].pts; this.x = q[this.p * 2]; this.y = q[this.p * 2 + 1]; if (this.cracks >= LIVES) { this.broken = true; return 'broken'; } return 'crack'; }
  cool(dt: number): void { this.rest = Math.max(0, this.rest - dt); this.heat = Math.max(0, this.heat - dt * 1.3); }
  /** Move the needle by (dx, dy) within dt seconds. */
  move(dx: number, dy: number, dt: number): '' | 'crack' | 'broken' | 'done' {
    if (this.broken || this.done || this.rest > 0) return ''; const q = SHAPES[this.shape].pts, d = Math.hypot(dx, dy), v = d / Math.max(dt, 0.008) / SPEED[this.diff - 1]; if (v > 1) this.heat += Math.min(0.5, (v - 1) * dt * 2.2);
    const m = Math.max(1, Math.ceil(d / 0.02)); for (let s = 0; s < m; s++) { this.x += dx / m; this.y += dy / m; let b = this.p, bd = 9; for (let i = Math.max(0, this.p - 3); i <= Math.min(SAMPLES, this.p + 5); i++) { const e = Math.hypot(q[i * 2] - this.x, q[i * 2 + 1] - this.y); if (e < bd - 1e-9) { bd = e; b = i; } } if (b > this.p) this.p = b; if (bd > TOL[this.diff - 1]) return this.crack(); if (this.p >= SAMPLES) { this.done = true; return 'done'; } }
    return this.heat >= 1 ? this.crack() : '';
  }
}
export class KeksGame implements BlattLogic {
  readonly n: number; readonly plan: number[]; time = 0; over = false; readonly k: number[]; readonly p: number[]; readonly c: number[]; readonly broken: number[]; readonly bonus: number[]; readonly clean: number[]; readonly at: number[]; readonly firsts: number[]; private done: number[]; private rng: Rng; private hits: number[];
  constructor(readonly ids: string[], readonly dur: number, readonly speed: Lvl, seed: number, readonly diff: Lvl) { this.n = ids.length; const z = () => ids.map(() => 0); this.k = z(); this.p = z(); this.c = z(); this.broken = z(); this.bonus = z(); this.clean = z(); this.at = z(); this.firsts = z(); this.hits = z(); const r = forkRng(seed, 'kekse'); this.plan = plan((a) => r.shuffle(a)); this.done = this.plan.map(() => 0); this.rng = forkRng(seed, 'bots'); }
  /** Fastest possible progress in samples per second (with some air for network jitter). */
  private rate(i: number): number { return ((SPEED[this.diff - 1] * 2.1) / SHAPES[this.plan[Math.min(this.k[i], this.plan.length - 1)]].len) * SAMPLES; }
  private budget: number[] = [];
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { k?: unknown; p?: unknown; c?: unknown; b?: unknown }; if (i < 0 || this.k[i] >= this.plan.length || m.k !== this.k[i] || !Number.isInteger(m.p) || !Number.isInteger(m.c)) return;
    if (m.b === this.broken[i] + 1) { this.broken[i]++; this.p[i] = 0; this.c[i] = 0; return; } if (typeof m.b === 'number' && m.b !== this.broken[i]) return;
    const p = Math.max(0, Math.min(SAMPLES, m.p as number)), max = (this.time - this.at[i]) * this.rate(i) + 12; if (p > max) return; this.c[i] = Math.max(0, Math.min(LIVES - 1, m.c as number)); this.p[i] = Math.max(this.p[i], p);
    if (this.p[i] >= SAMPLES) { const k = this.k[i], place = this.done[k]++; if (place === 0) this.firsts[i]++; this.bonus[i] += BONUS[place] ?? 5; if (!this.c[i]) { this.clean[i]++; this.bonus[i] += 10; } this.k[i]++; this.p[i] = 0; this.c[i] = 0; this.broken[i] = 0; this.at[i] = this.time; }
  }
  update(dt: number): void { this.time += dt; if (this.time >= this.dur || this.k.every((k) => k >= this.plan.length)) this.over = true; }
  score(i: number): number { return this.k[i] * 100 + Math.round((this.p[i] / SAMPLES) * 100) + this.bonus[i]; }
  snapshot(): unknown { return { t: Math.max(0, Math.ceil(this.dur - this.time)), e: this.ids.flatMap((_, i) => [this.k[i], this.p[i], this.c[i], this.broken[i], this.score(i)]) }; }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.rng; if (i < 0 || this.k[i] >= this.plan.length || this.time - this.at[i] < PAUSE_S) return null; this.budget[i] = (this.budget[i] ?? 0) + 1; if (this.budget[i] % 6) return null;
    const v = [0.42, 0.62, 0.85][d - 1] * (0.6 + 0.7 * r.next()) * ((SPEED[this.diff - 1] / SHAPES[this.plan[this.k[i]]].len) * SAMPLES) * 0.2; if (r.next() < [0.035, 0.018, 0.007][d - 1]) { if (++this.hits[i] % LIVES === 0) return { k: this.k[i], p: 0, c: 0, b: this.broken[i] + 1 }; return { k: this.k[i], p: this.p[i], c: this.c[i] + 1, b: this.broken[i] }; }
    return { k: this.k[i], p: Math.min(SAMPLES, Math.round(this.p[i] + v)), c: this.c[i], b: this.broken[i] };
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.score(i)]))).map((p) => { const k = this.k[this.ids.indexOf(p.playerId)]; return { ...p, label: `${k} ${k === 1 ? 'Keks' : 'Kekse'} · ${p.score} Punkte` }; }), top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], c = top(this.clean), f = top(this.firsts);
    if (c >= 0) hl.push({ title: 'Ruhige Hand', playerId: this.ids[c], detail: `${this.clean[c]}× ohne einen Riss` }); if (f >= 0) hl.push({ title: 'Flinke Nadel', playerId: this.ids[f], detail: `${this.firsts[f]}× zuerst fertig` }); if (!hl.length && placements[0]) hl.push({ title: 'Krümelmeister', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
