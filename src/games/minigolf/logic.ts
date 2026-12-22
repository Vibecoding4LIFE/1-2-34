// Minigolf für alle rules (pure, deterministic): everybody plays at the same time, balls bump into each other.
//  - A new shot is allowed as soon as the own ball is nearly still. Water brings the ball back to the last shot.
//  - Points per lane by order of arrival (6, 5, 4, 3, 2, 1, 1 ...), +3 for a hole-in-one, +1 for two strokes.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { Bahn, pickLanes, powerFor } from './bahn';

export const INTRO = 0, PLAY = 1, SHOW = 2, INTRO_S = 1.6, SHOW_S = 2.6, STILL = 1.6, WET_S = 0.7, LAST_S = 9, HOLE_R = [1.15, 0.98, 0.85];
export const lanesFor = (dur: number): number => Math.max(2, Math.min(7, Math.round(dur / 22)));
export class GolfGame implements BlattLogic {
  readonly n: number; readonly lanes: number[]; readonly laneT: number; bahn!: Bahn; lane = -1; phase = SHOW; left = 0; time = 0; tick = 0; over = false;
  readonly pts: number[]; readonly gain: number[]; readonly strokes: number[]; readonly order: number[] = []; readonly wet: number[]; readonly ack: number[]; readonly aces: number[]; readonly total: number[]; readonly splash: number[]; readonly wins: number[]; private lastX: number[]; private lastY: number[]; private botAt: number[]; private rng: Rng;
  constructor(readonly ids: string[], readonly dur: number, speed: Lvl, seed: number, readonly diff: Lvl) {
    this.n = ids.length; const z = () => ids.map(() => 0); this.pts = z(); this.gain = z(); this.strokes = z(); this.wet = z(); this.ack = z(); this.aces = z(); this.total = z(); this.splash = z(); this.wins = z(); this.lastX = z(); this.lastY = z(); this.botAt = z(); this.rng = forkRng(seed, 'bots');
    const r = forkRng(seed, 'lanes'); this.lanes = pickLanes((a) => r.shuffle(a), lanesFor(dur)); this.laneT = (dur / this.lanes.length - INTRO_S - SHOW_S) * [1.05, 1, 0.92][speed - 1]; this.next();
  }
  private next(): void {
    this.lane++; if (this.lane >= this.lanes.length) { this.lane = this.lanes.length - 1; this.over = true; return; }
    this.bahn = new Bahn(this.lanes[this.lane], this.n, HOLE_R[this.diff - 1]); this.phase = INTRO; this.left = INTRO_S; this.order.length = 0; const w = this.bahn.w;
    for (let i = 0; i < this.n; i++) { this.gain[i] = 0; this.strokes[i] = 0; this.wet[i] = 0; this.lastX[i] = w.x[i]; this.lastY[i] = w.y[i]; this.botAt[i] = this.time + INTRO_S + 0.2 + this.rng.next() * 0.8; }
    this.bahn.onHole = (i) => { this.bahn.off(i); this.order.push(i); const g = Math.max(1, 7 - this.order.length) + (this.strokes[i] === 1 ? 3 : this.strokes[i] === 2 ? 1 : 0); if (this.strokes[i] === 1) this.aces[i]++; if (this.order.length === 1) { this.wins[i]++; this.left = Math.min(this.left, LAST_S); } this.gain[i] = g; this.pts[i] += g; };
    this.bahn.onWater = (i) => { this.bahn.off(i); this.wet[i] = WET_S; this.splash[i]++; };
  }
  canShoot(i: number): boolean { return this.phase === PLAY && this.bahn.live[i] && this.bahn.w.speed(i) < STILL; }
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { a?: unknown; p?: unknown; n?: unknown }; if (i < 0 || typeof m.a !== 'number' || typeof m.p !== 'number' || !Number.isFinite(m.a) || !Number.isFinite(m.p)) return; if (typeof m.n === 'number') this.ack[i] = m.n;
    if (!this.canShoot(i)) return; const p = Math.max(0.04, Math.min(1, m.p / 100)); this.strokes[i]++; this.total[i]++; this.lastX[i] = this.bahn.w.x[i]; this.lastY[i] = this.bahn.w.y[i]; this.bahn.shoot(i, m.a / 1000, p);
  }
  update(dt: number): void {
    if (this.over) return; this.time += dt; this.tick++; this.left -= dt; this.bahn.advance(dt);
    for (let i = 0; i < this.n; i++) if (this.wet[i] > 0) { this.wet[i] -= dt; if (this.wet[i] <= 0) this.bahn.on(i, this.lastX[i], this.lastY[i]); }
    if (this.phase === INTRO && this.left <= 0) { this.phase = PLAY; this.left = this.laneT; } else if (this.phase === PLAY && (this.left <= 0 || this.order.length === this.n)) { this.phase = SHOW; this.left = SHOW_S; } else if (this.phase === SHOW && this.left <= 0) this.next();
  }
  extra(): number { return 4; }
  /** l lane, p phase, u time left, m lane clock, b per ball [x, y, vx, vy, 0 in | 1 rolling | 2 wet, strokes, ack], o order, g gained */
  snapshot(): unknown { const w = this.bahn.w; return { l: this.lane, p: this.phase, u: Math.max(0, Math.round(this.left * 10)), m: Math.round(this.bahn.t * 100), b: this.ids.flatMap((_, i) => [Math.round(w.x[i] * 50), Math.round(w.y[i] * 50), Math.round(w.vx[i] * 20), Math.round(w.vy[i] * 20), this.bahn.live[i] ? 1 : this.wet[i] > 0 ? 2 : 0, this.strokes[i], this.ack[i]]), o: this.order, s: this.pts }; }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.rng; if (i < 0 || !this.canShoot(i) || this.time < this.botAt[i]) return null; this.botAt[i] = this.time + [1.5, 1, 0.6][d - 1] * (0.7 + 0.7 * r.next());
    const b = this.bahn, w = b.w, x = w.x[i], y = w.y[i], way = b.plan.way; let t = way[0], last = false, best = -1; for (let k = way.length - 1; k >= 0; k--) if (b.clear(x, y, way[k][0], way[k][1]) && Math.hypot(way[k][0] - x, way[k][1] - y) > 1) { const c = k; if (best < 0 || (c === best - 1 && r.next() < 0.5 && best < way.length - 1)) { best = c; t = way[k]; last = k === way.length - 1; } }
    const pipe = b.plan.pipe?.some((q) => q[0] === t[0] && q[1] === t[1]), dist = Math.hypot(t[0] - x, t[1] - y), e = [0.16, 0.075, 0.035][d - 1], a = Math.atan2(t[1] - y, t[0] - x) + (r.next() + r.next() - 1) * e; let p = powerFor(dist, last ? 5 : pipe ? 7 : 1) * (1 + (r.next() - 0.5) * e * 4); if (b.onIce(i)) p *= 0.66; if (best < 0) p = 0.4;
    return { a: Math.round((best < 0 ? r.next() * 6.28 : a) * 1000), p: Math.round(Math.max(0.05, Math.min(1, p)) * 100) };
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => ({ ...p, label: `${p.score} ${p.score === 1 ? 'Punkt' : 'Punkte'}` })), top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], a = top(this.aces), s = top(this.splash), w = top(this.wins);
    if (a >= 0) hl.push({ title: 'Ass!', playerId: this.ids[a], detail: `${this.aces[a]}× mit einem Schlag` }); if (w >= 0) hl.push({ title: 'Bahnkönig', playerId: this.ids[w], detail: `${this.wins[w]}× zuerst im Loch` }); if (s >= 0) hl.push({ title: 'Wasserratte', playerId: this.ids[s], detail: `${this.splash[s]}× im Teich` });
    if (!hl.length && placements[0]) hl.push({ title: 'Ruhige Hand', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
