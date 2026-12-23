// One minigolf lane as physics: the host and every phone run the same class, the host's snapshots only correct the phone.
// Field 40 x 18. Walls are thin boxes, windmills and gates are moving segments, zones change the rolling.
import { World, type Seg } from '../_arena/physics';

export const FW = 40, FH = 18, R = 0.62, VMAX = 36, DAMP = 1.05, BRAKE = 2.4, H = 1 / 60;
export type Box = readonly [number, number, number, number]; // x, y, w, h
export interface Plan {
  name: string; tee: readonly [number, number]; hole: readonly [number, number];
  walls: readonly Box[]; sand?: readonly Box[]; ice?: readonly Box[]; water?: readonly Box[];
  boost?: readonly (readonly [number, number, number, number, number])[]; // x, y, w, h, angle
  bump?: readonly (readonly [number, number, number])[];                  // x, y, r
  mill?: readonly (readonly [number, number, number, number])[];          // x, y, length, turns per second * 2 pi
  gate?: readonly (readonly [number, number, number, number, number])[];  // x, y0, y1, length, speed: slides up and down
  pipe?: readonly (readonly [number, number, number, number, number])[];  // in x, y, out x, y, out angle
  way: readonly (readonly [number, number])[];                            // route for bots, ends at the hole
}
const v = (x: number, a: number, b: number): Box => [x - 0.35, a, 0.7, b - a], h = (y: number, a: number, b: number): Box => [a, y - 0.35, b - a, 0.7];
export const PLANS: readonly Plan[] = [
  { name: 'Der Aufwärmer', tee: [4, 9], hole: [35, 9], walls: [v(15, 0, 6), v(15, 12, 18), v(26, 5.5, 12.5)], sand: [[18, 1, 5, 5], [18, 12, 5, 5]], way: [[21, 9], [26, 3], [26, 15], [31, 4], [31, 14], [35, 9]] },
  { name: 'Die Schlange', tee: [4, 4], hole: [35.5, 14], walls: [v(12, 0, 12), v(22, 6, 18), v(31, 0, 11)], sand: [[24, 0.4, 4, 4]], boost: [[7, 13, 7, 3.4, 0]], way: [[8, 14.6], [17, 14.6], [17, 3], [26.5, 3], [26.5, 14.4], [35.5, 14]] },
  { name: 'Die Windmühle', tee: [4, 9], hole: [36, 9], walls: [v(20, 0, 5), v(20, 13, 18), v(29, 6.6, 11.4)], mill: [[20, 9, 3.4, 1.7]], sand: [[23, 0.4, 5, 3.4], [23, 14.2, 5, 3.4]], way: [[15, 6.3], [15, 11.7], [24.5, 6.3], [24.5, 11.7], [29, 4], [29, 14], [33, 5], [36, 9]] },
  { name: 'Der Teich', tee: [4, 9], hole: [36, 9], walls: [v(30, 0, 5.5), v(30, 12.5, 18)], water: [[13, 4.6, 11, 8.8]], boost: [[12, 0.8, 12, 3, 0], [12, 14.2, 12, 3, 0]], way: [[9, 2.3], [9, 15.7], [27, 2.3], [27, 15.7], [27, 9], [36, 9]] },
  { name: 'Der Flipper', tee: [4, 9], hole: [36, 9], walls: [], bump: [[13, 5, 1.5], [13, 13, 1.5], [19, 9, 1.7], [25, 4, 1.5], [25, 14, 1.5], [31, 6, 1.1], [31, 12, 1.1]], ice: [[16, 0.4, 6, 4], [16, 13.6, 6, 4]], way: [[15.6, 7], [15.6, 11], [22, 6.2], [22, 11.8], [28, 9], [36, 9]] },
  { name: 'Das Rohr', tee: [4, 4], hole: [34, 9], walls: [v(26, 0, 18), h(9, 0, 9), v(17, 5, 18)], pipe: [[21.5, 14.5, 28.5, 3.5, 0.9], [13, 15, 28.5, 14.5, -0.9]], sand: [[19, 1, 4, 4]], way: [[13, 4], [21.5, 4], [21.5, 14.5], [13, 15], [30.5, 9], [34, 9]] },
  { name: 'Die Eisbahn', tee: [4, 14], hole: [36, 4], walls: [v(11, 7, 18), v(19, 0, 11), v(27, 7, 18)], ice: [[11.6, 0.4, 7, 17.2], [19.6, 0.4, 7, 17.2]], bump: [[33, 13, 1.4]], way: [[4, 4], [15, 4], [15, 14.5], [23, 14.5], [23, 3.6], [36, 4]] },
  { name: 'Der Wahnsinn', tee: [3.5, 9], hole: [37, 9], walls: [v(11, 0, 4.6), v(11, 13.4, 18), v(32, 0, 5.5), v(32, 12.5, 18)], mill: [[11, 9, 2.7, 1.5], [26, 9, 2.8, -1.9]], gate: [[18.5, 1, 12.5, 4.5, 0.9], [32, 5.5, 10, 2.5, 1.1]], water: [[21, 0.4, 3, 3.6], [21, 14, 3, 3.6]], way: [[7, 6.2], [7, 11.8], [15, 6.2], [15, 11.8], [22, 9], [26, 3.4], [26, 14.6], [30, 9], [37, 9]] },
  { name: 'Das Tor', tee: [4, 9], hole: [35, 9], walls: [v(20, 0, 7), v(20, 11, 18)], boost: [[10, 7.3, 6, 3.4, 0]], sand: [[27, 0.4, 4, 5], [27, 12.6, 4, 5]], way: [[16, 9], [26, 9], [35, 9]] },
  { name: 'Die Insel', tee: [4, 9], hole: [33, 9], walls: [v(15, 5, 13)], water: [[25, 2.5, 14, 3], [25, 12.5, 14, 3], [36.5, 5.5, 2.5, 7]], way: [[15, 2.8], [15, 15.2], [21, 9], [33, 9]] },
  { name: 'Der Zickzack', tee: [4, 4], hole: [36, 14], walls: [v(10, 0, 11), v(17, 7, 18), v(24, 0, 11), v(31, 7, 18)], sand: [[18, 14, 5, 3.6]], ice: [[24.6, 0.4, 6, 6]], way: [[5, 14.5], [13.5, 14.5], [13.5, 3.5], [20.5, 3.5], [20.5, 13], [27.5, 14.5], [27.5, 3.5], [36, 3.5], [36, 14]] },
  { name: 'Die Schleuse', tee: [4, 9], hole: [36, 9], walls: [v(14, 0, 5), v(14, 13, 18), v(22, 0, 5), v(22, 13, 18), v(30, 0, 5), v(30, 13, 18)], gate: [[14, 5, 10.5, 2.5, 0.7], [22, 5, 10.5, 2.5, 0.95], [30, 5, 10.5, 2.5, 1.2]], way: [[10, 9], [18, 9], [26, 9], [36, 9]] },
  { name: 'Die zwei Mühlen', tee: [4, 9], hole: [36, 9], walls: [v(14, 11, 18), v(24, 0, 7)], mill: [[14, 6, 3.2, 1.4], [24, 12, 3.2, -1.6]], sand: [[29, 0.4, 5, 4], [29, 13.6, 5, 4]], way: [[14, 1.5], [14, 9.8], [19, 9], [24, 8.2], [24, 16.5], [29, 9], [36, 9]] },
  { name: 'Das Rohrlabyrinth', tee: [4, 9], hole: [36, 14], walls: [v(13, 0, 18), v(27, 0, 18)], pipe: [[9, 4, 17, 14, -0.5], [9, 14, 17, 4, 0.5], [23, 9, 31, 9, 0]], ice: [[14, 7, 7, 4]], way: [[9, 4], [9, 14], [20, 9], [23, 9], [31, 9], [36, 14]] },
  { name: 'Die Rennkurve', tee: [4, 3.5], hole: [36, 3.5], walls: [v(20, 0, 12.5)], boost: [[8, 13.4, 8, 3.8, 0]], bump: [[27, 12, 1.5], [33, 9, 1.3]], ice: [[16.4, 13, 7, 4.6]], way: [[5, 15], [24, 15.3], [23, 4], [36, 3.5]] },
  { name: 'Das große Finale', tee: [3.5, 9], hole: [37, 9], walls: [v(10, 0, 6.5), v(10, 11.5, 18), v(28, 0, 5.5), v(28, 12.5, 18), v(33, 6.5, 11.5)], mill: [[18, 9, 3.4, 1.8]], water: [[13, 0.4, 10, 2.2], [13, 15.4, 10, 2.2]], bump: [[24, 4.5, 1.2], [24, 13.5, 1.2]], gate: [[28, 5.5, 10, 2.5, 1]], way: [[13.5, 9], [18, 4.2], [18, 13.8], [24, 9], [30.3, 9], [33, 4], [33, 14], [37, 9]] },
];
/** Which lanes are played: an easy one first, a crazy one last, new ones every time in between. */
const EASY = [0, 8], CRAZY = [7, 15];
export function pickLanes(shuffle: <T>(a: T[]) => T[], count: number): number[] {
  const mid = shuffle(PLANS.map((_, i) => i).filter((i) => !EASY.includes(i) && !CRAZY.includes(i)));
  return count <= 1 ? [2] : [shuffle([...EASY])[0], ...mid.slice(0, count - 2), shuffle([...CRAZY])[0]];
}
const inside = (b: Box, x: number, y: number, m = 0): boolean => x > b[0] - m && x < b[0] + b[2] + m && y > b[1] - m && y < b[1] + b[3] + m;

export class Bahn {
  readonly plan: Plan; readonly w: World; t = 0; readonly live: boolean[]; private acc = 0; private moving: { s: Seg; f: (t: number) => [number, number, number, number]; turn?: readonly [number, number, number, number] }[] = [];
  onBump: (i: number, x: number, y: number) => void = () => {}; onHit: (i: number, speed: number, other: number) => void = () => {}; onWater: (i: number) => void = () => {}; onHole: (i: number) => void = () => {}; onPipe: (i: number) => void = () => {};
  constructor(readonly id: number, readonly n: number, private readonly holeR = 0.95, still = false) {
    const p = this.plan = PLANS[id], w = this.w = new World(n + (p.bump?.length ?? 0)); this.live = new Array(n).fill(true); w.wallFriction = 0.6;
    for (let i = 0; i < n; i++) { const [x, y] = this.start(i); w.add(x, y, R, 1, DAMP, 0.86, 1, 1); }
    for (const b of p.bump ?? []) w.add(b[0], b[1], b[2], 0, 0, 0.9, 1, 1);
    const seg = (a: number, b: number, c: number, d: number, m = 0.78): Seg => { const s = { ax: a, ay: b, bx: c, by: d, mask: -1, rest: m }; w.segs.push(s); return s; };
    for (const b of [[0, 0, FW, FH] as Box, ...p.walls]) { const [x, y, c, d] = b; seg(x, y, x + c, y); seg(x + c, y, x + c, y + d); seg(x + c, y + d, x, y + d); seg(x, y + d, x, y); }
    if (!still) for (const m of p.mill ?? []) for (let k = 0; k < 4; k++) this.moving.push({ s: seg(m[0], m[1], m[0], m[1], 0.9), f: (t) => { const a = t * m[3] + (k * Math.PI) / 2; return [m[0], m[1], m[0] + Math.cos(a) * m[2], m[1] + Math.sin(a) * m[2]]; }, turn: m });
    if (!still) for (const q of p.gate ?? []) this.moving.push({ s: seg(q[0], q[1], q[0], q[1]), f: (t) => { const y = this.gateY(q, t); return [q[0], y, q[0], y + q[3]]; } });
    w.onContact = (a, b, speed) => {
      if (b >= n || a >= n) { const i = a < n ? a : b, j = a < n ? b : a, dx = w.x[i] - w.x[j], dy = w.y[i] - w.y[j], d = Math.hypot(dx, dy) || 1; w.vx[i] += (dx / d) * 9; w.vy[i] += (dy / d) * 9; this.onBump(i, w.x[j], w.y[j]); } else this.onHit(a, speed, b);
    };
    this.move();
  }
  gateY(q: readonly [number, number, number, number, number], t: number): number { const u = 0.5 - 0.5 * Math.cos(t * q[4] * 2); return q[1] + (q[2] - q[1]) * u; }
  start(i: number): [number, number] { const c = Math.ceil(this.n / 4), r = i % 4, k = Math.floor(i / 4), rows = Math.min(4, this.n); const [x, y] = this.plan.tee; return [x + (k - (c - 1) / 2) * 1.6, y + (r - (rows - 1) / 2) * 1.6]; }
  private move(): void { for (const m of this.moving) { const [a, b, c, d] = m.f(this.t); m.s.ax = a; m.s.ay = b; m.s.bx = c; m.s.by = d; } }
  off(i: number): void { this.live[i] = false; this.w.active[i] = 0; }
  on(i: number, x: number, y: number): void { this.live[i] = true; const w = this.w; w.active[i] = 1; w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0; }
  shoot(i: number, a: number, p: number): void { this.w.vx[i] = Math.cos(a) * p * VMAX; this.w.vy[i] = Math.sin(a) * p * VMAX; }
  advance(dt: number): void { this.acc += dt; while (this.acc >= H - 1e-9) { this.acc -= H; this.step(); } }
  step(): void {
    const w = this.w, p = this.plan; this.t += H; this.move();
    for (let i = 0; i < this.n; i++) {
      if (!this.live[i]) continue; const x = w.x[i], y = w.y[i], s = Math.hypot(w.vx[i], w.vy[i]), sand = p.sand?.some((b) => inside(b, x, y)), ice = p.ice?.some((b) => inside(b, x, y)); w.damp[i] = sand ? 5 : ice ? 0.55 : DAMP;
      if (s > 0) { const k = Math.max(0, s - (sand ? 7 : ice ? 1.5 : BRAKE) * H) / s; w.vx[i] *= k; w.vy[i] *= k; }
      for (const b of p.boost ?? []) if (inside(b as unknown as Box, x, y)) { w.vx[i] += Math.cos(b[4]) * 34 * H; w.vy[i] += Math.sin(b[4]) * 34 * H; }
      const dx = p.hole[0] - x, dy = p.hole[1] - y, d = Math.hypot(dx, dy); if (d < this.holeR * 1.9 && s < 9 && d > 0.01) { w.vx[i] += (dx / d) * 16 * H; w.vy[i] += (dy / d) * 16 * H; } if (d < this.holeR && s < 17) { this.onHole(i); continue; }
      if (p.water?.some((b) => inside(b, x, y, -0.25))) { this.onWater(i); continue; }
      for (const q of p.pipe ?? []) if (Math.hypot(q[0] - x, q[1] - y) < 1.15) { const o = Math.max(9, s * 0.8); w.x[i] = q[2]; w.y[i] = q[3]; w.vx[i] = Math.cos(q[4]) * o; w.vy[i] = Math.sin(q[4]) * o; this.onPipe(i); break; }
    }
    for (let i = 0; i < this.n; i++) { const s = Math.hypot(w.vx[i], w.vy[i]); if (s > VMAX) { w.vx[i] *= VMAX / s; w.vy[i] *= VMAX / s; } }
    w.step(H);
    for (let i = 0; i < this.n; i++) { w.x[i] = Math.max(R * 0.6, Math.min(FW - R * 0.6, w.x[i])); w.y[i] = Math.max(R * 0.6, Math.min(FH - R * 0.6, w.y[i])); }
    for (const m of this.moving) if (m.turn) for (let i = 0; i < this.n; i++) if (this.live[i]) { const rx = w.x[i] - m.turn[0], ry = w.y[i] - m.turn[1], ex = m.s.bx - m.s.ax, ey = m.s.by - m.s.ay, l = m.turn[2], a = (rx * ex + ry * ey) / l, q = Math.abs(rx * ey - ry * ex) / l; if (a > 0 && a < l + R * 0.5 && q < R + 0.12) { const o = m.turn[3], tx = -ry * o, ty = rx * o, now = (w.vx[i] * tx + w.vy[i] * ty) / (Math.hypot(tx, ty) || 1), need = Math.hypot(tx, ty); if (now < need && (ex * ry - ey * rx) * o > 0) { w.vx[i] += (tx / need) * (need - now); w.vy[i] += (ty / need) * (need - now); } } }
  }
  onIce(i: number): boolean { return !!this.plan.ice?.some((b) => inside(b, this.w.x[i], this.w.y[i])); }
  /** Nothing solid (or wet) between two points for a ball? Moving parts are ignored. */
  clear(ax: number, ay: number, bx: number, by: number): boolean {
    const p = this.plan, d = Math.hypot(bx - ax, by - ay), m = Math.ceil(d / 0.3); for (let k = 1; k <= m; k++) { const x = ax + ((bx - ax) * k) / m, y = ay + ((by - ay) * k) / m; if (p.walls.some((b) => inside(b, x, y, R + 0.05)) || p.water?.some((b) => inside(b, x, y, 0.1)) || p.bump?.some((b) => Math.hypot(b[0] - x, b[1] - y) < b[2] + R + 0.05) || p.mill?.some((b) => Math.hypot(b[0] - x, b[1] - y) < 1.6)) return false; } return true;
  }
}
/** Power (0..1) that rolls a ball `d` far on plain felt and arrives with speed `end`. */
export function powerFor(d: number, end = 0): number { let s = end, x = 0; while (x < d && s < VMAX) { s += (s * DAMP + BRAKE) * H; x += s * H; } return Math.min(1, s / VMAX); }
