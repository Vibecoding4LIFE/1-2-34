// Farbinsel rules (pure, deterministic). Seven folded islands with colour + sign. A flag calls one: all others sink.
//  - RUN (look around) -> CALL (run!) -> SINK (stay on the island, pushing allowed) -> RUN ... the calls get shorter.
//  - Kinds of call: one island, two islands, "NOT this one" and "only the sign" (without its colour).
//  - In the water = -1 heart, back on an island in the next round. No hearts: ghost that can blow others away.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { DOWN, GHOST, LaufGame, OK, tempo } from '../_arena/lauf';

export const RUN = 0, CALL = 1, SINK = 2, HEARTS = [4, 3, 2], CALL_S = [3.6, 3, 2.5], SINK_S = 1.8, RUN_S = 1.1;
export const ONE = 0, TWO = 1, NOT = 2, SIGN = 3;
const S3 = Math.sqrt(3);
export const hexA = (n: number): number => 4.5 + n * 0.11;
/** Centres of the seven islands: four above, three below. */
export const CENTERS: readonly (readonly [number, number])[] = [[-1.5, -0.5], [-0.5, -0.5], [0.5, -0.5], [1.5, -0.5], [-1, 0.5], [0, 0.5], [1, 0.5]];
export const centre = (k: number, a: number): [number, number] => [CENTERS[k][0] * S3 * a, CENTERS[k][1] * 1.5 * a];
export const inHex = (dx: number, dy: number, a: number): boolean => Math.abs(dx) <= (S3 / 2) * a && Math.abs(dy) <= a - Math.abs(dx) / S3;
export function nearest(x: number, y: number, a: number): number { let b = 0, bd = 1e9; for (let k = 0; k < 7; k++) { const [cx, cy] = centre(k, a), d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; b = k; } } return b; }
/** Keep a point on the island group: pulled towards the nearest centre until it is inside. */
export function keepOn(x: number, y: number, a: number): [number, number] { const k = nearest(x, y, a), [cx, cy] = centre(k, a); let dx = x - cx, dy = y - cy; if (inHex(dx, dy, a)) return [x, y]; const f = Math.min((S3 / 2) * a / Math.max(1e-6, Math.abs(dx)), a / Math.max(1e-6, Math.abs(dy) + Math.abs(dx) / S3)); dx *= f; dy *= f; return [cx + dx, cy + dy]; }

export class InselGame extends LaufGame {
  readonly a: number; phase = RUN; left = 1.8; round = 0; kind = ONE; safeMask = 0; scale = 1; readonly pushes: number[];
  /** colour (= sign) on each island */
  colors: number[] = [0, 1, 2, 3, 4, 5, 6];
  private botGo: number[]; private botTo: number[]; private botR = -1;
  constructor(ids: string[], dur: number, speed: 1 | 2 | 3, seed: number, diff: 1 | 2 | 3 = 2) {
    super(ids, dur, speed, seed, diff, HEARTS[diff - 1]); this.a = hexA(this.n); this.pushes = ids.map(() => 0); this.botGo = ids.map(() => 0); this.botTo = ids.map(() => 0); this.colors = this.rng.shuffle(this.colors);
    for (let i = 0; i < this.n; i++) { const [x, y] = centre(i % 7, this.a); this.place(i, x + (i >= 7 ? 2 : 0), y); }
  }
  protected keep(i: number): void { const w = this.w; if (this.state[i] === DOWN) return; if (this.state[i] === GHOST) { const X = 3.9 * this.a, Y = 2 * this.a; w.x[i] = Math.max(-X, Math.min(X, w.x[i])); w.y[i] = Math.max(-Y, Math.min(Y, w.y[i])); return; } const [x, y] = keepOn(w.x[i], w.y[i], this.a); w.x[i] = x; w.y[i] = y; }
  protected act(i: number): void { this.pushes[i] += this.shove(i); }
  protected ghostAct(i: number): void { this.pushes[i] += this.shove(i, 15); this.cd[i] = 3; }

  private call(): void {
    const r = this.rng, t = Math.max(1.25, (CALL_S[this.diff - 1] * Math.pow(0.9, this.round)) / tempo(this.speed)), late = this.round + (this.diff - 2) * 2;
    this.kind = late >= 2 && r.next() < 0.5 ? r.pick(late >= 4 ? [TWO, NOT, SIGN, SIGN] : [TWO, NOT]) : ONE;
    // only islands everybody can still reach
    const al = this.alive(), far = (k: number) => { const [cx, cy] = centre(k, this.a); let m = 0; for (const i of al) m = Math.max(m, Math.hypot(this.w.x[i] - cx, this.w.y[i] - cy)); return m - this.a * 0.8; };
    const all = [0, 1, 2, 3, 4, 5, 6], ok = all.filter((k) => far(k) <= (t - 0.45) * 10), one = ok.length ? r.pick(ok) : all.reduce((b, k) => (far(k) < far(b) ? k : b), 0);
    this.safeMask = 1 << one; if (this.kind === TWO) this.safeMask |= 1 << r.pick(all.filter((k) => k !== one));
    if (this.kind === NOT) this.safeMask = 127 & ~(1 << nearest(this.w.x[r.pick(al)], this.w.y[r.pick(al)], this.a));
    const need = Math.sqrt((al.length * 7 * 1.7) / 2.6) / this.a; this.scale = this.kind === NOT ? 1 : Math.min(1, Math.max(need, 1 - 0.07 * this.round, 0.55));
    this.phase = CALL; this.left = t;
  }
  protected rules(dt: number): void {
    this.left -= dt; const a = this.a;
    if (this.left <= 0) {
      if (this.phase === RUN) this.call(); else if (this.phase === CALL) { this.phase = SINK; this.left = SINK_S; }
      else { this.phase = RUN; this.left = Math.max(0.6, RUN_S - this.round * 0.06); this.round++; this.safeMask = 0; if (this.round % 2 === 0 || this.diff === 3) this.colors = this.rng.shuffle(this.colors); for (let i = 0; i < this.n; i++) if (this.state[i] === DOWN) this.back(i); }
    }
    for (let i = 0; i < this.n; i++) {
      if (this.phase === SINK && this.state[i] === OK && this.left < SINK_S - 0.15) {
        const k = nearest(this.w.x[i], this.w.y[i], a), [cx, cy] = centre(k, a);
        if (!(this.safeMask & (1 << k)) || !inHex(this.w.x[i] - cx, this.w.y[i] - cy, a * this.scale + 0.35)) { this.state[i] = DOWN; this.downT[i] = 0; this.w.group[i] = 0; this.w.hits[i] = 0; this.w.vx[i] = 0; this.w.vy[i] = 0; this.hurt(i); }
      }
      if (this.state[i] === DOWN && this.hearts[i] <= 0 && this.downT[i] > 1) this.toGhost(i);
    }
    if (this.n > 1 && this.hearts.filter((h) => h > 0).length <= 1) this.over = true;
  }
  private back(i: number): void { if (this.hearts[i] <= 0) return; const [x, y] = centre(this.rng.int(0, 6), this.a); this.place(i, x + this.rng.next() - 0.5, y + this.rng.next() - 0.5); this.state[i] = OK; this.safe[i] = 1.2; this.w.group[i] = 1; this.w.hits[i] = 1; }
  /** p phase, l time left * 10, q kind, m safe islands, c colours, z size of the safe island in %, r round */
  protected extra(): object { return { p: this.phase, l: Math.round(this.left * 100), q: this.kind, m: this.phase === RUN ? 0 : this.safeMask, c: this.colors, z: Math.round(this.scale * 100), r: this.round }; }

  protected think(i: number, diff: 1 | 2 | 3): void {
    const r = this.brng, w = this.w, a = this.a;
    if (this.botR !== this.round * 3 + this.phase) { this.botR = this.round * 3 + this.phase; for (let j = 0; j < this.n; j++) { this.botGo[j] = this.time + [0.7, 0.45, 0.25][diff - 1] * (0.6 + r.next() * 0.9); const ok = [0, 1, 2, 3, 4, 5, 6].filter((k) => this.safeMask & (1 << k)); this.botTo[j] = this.phase === RUN ? r.int(0, 6) : diff === 1 && r.next() < 0.16 ? r.int(0, 6) : ok.reduce((b, k) => { const d = (q: number) => { const [x, y] = centre(q, a); return Math.hypot(x - w.x[j], y - w.y[j]); }; return d(k) < d(b) ? k : b; }, ok[0] ?? 0); } }
    const near = this.alive().some((j) => j !== i && this.state[j] === OK && Math.hypot(w.x[j] - w.x[i], w.y[j] - w.y[i]) < 3.8);
    if (near && this.phase !== RUN && this.cd[i] <= 0 && r.next() < [0.05, 0.14, 0.24][diff - 1]) this.botA[i]++;
    if (this.state[i] === GHOST) { const t = this.alive()[0]; if (t !== undefined) this.goTo(i, w.x[t], w.y[t], 4); return; }
    if (this.time < this.botGo[i]) return;
    const [x, y] = centre(this.botTo[i], a); this.goTo(i, x + Math.cos(i * 2.4) * a * 0.22, y + Math.sin(i * 2.4) * a * 0.22, 1.5);
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.lasted(i)]))).map((p) => ({ ...p, label: this.lastedLabel(this.idx(p.playerId)) }));
    const top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], k = top(this.kills), p = top(this.pushes), w = placements[0];
    if (k >= 0) hl.push({ title: 'Inselkönig', playerId: this.ids[k], detail: `${this.kills[k]}× jemanden ins Wasser geschubst` });
    if (p >= 0 && p !== k) hl.push({ title: 'Ellenbogen', playerId: this.ids[p], detail: `${this.pushes[p]} Schubser` });
    if (hl.length < 1 && w) hl.push({ title: 'Trockene Füße', playerId: w.playerId, detail: w.label ?? '' });
    return { placements, highlights: hl };
  }
}
