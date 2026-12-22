// Tiny deterministic 2D physics for arena games: circles vs circles, circles vs line segments.
// Fixed-step, no allocations in step(), same inputs -> same state. Units are free ("u"), y points down.
// Collision filtering: every body has a `group` bit and a `hits` mask; every segment has a `mask`.
//   body-body collide iff (hits[a] & group[b]) && (hits[b] & group[a]);  body-segment iff (seg.mask & group[body]).

export interface Seg { ax: number; ay: number; bx: number; by: number; mask: number; rest: number }

export const FIXED_STEP = 1 / 60;

export class World {
  n = 0;
  readonly cap: number;
  x: Float64Array; y: Float64Array; vx: Float64Array; vy: Float64Array;
  r: Float64Array; im: Float64Array;       // radius, inverse mass (0 = immovable)
  damp: Float64Array;                       // linear damping per second (ice = low)
  rest: Float64Array;                       // body restitution
  group: Int32Array; hits: Int32Array;
  active: Uint8Array;                       // 0 = skipped completely
  segs: Seg[] = [];
  /** Tangential velocity lost per second while touching a wall. */
  wallFriction = 0;
  /** Called on every contact: b = -1 for a wall. `speed` = closing speed. Optional, keep it cheap. */
  onContact: ((a: number, b: number, speed: number) => void) | null = null;
  private acc = 0;

  /** Time that has passed since the last fixed step (0 … FIXED_STEP): draw at x + vx * lag, or fast screens show a stutter. */
  get lag(): number { return this.acc; }

  constructor(cap: number) {
    this.cap = cap;
    const f = () => new Float64Array(cap);
    this.x = f(); this.y = f(); this.vx = f(); this.vy = f(); this.r = f(); this.im = f(); this.damp = f(); this.rest = f();
    this.group = new Int32Array(cap); this.hits = new Int32Array(cap); this.active = new Uint8Array(cap);
  }

  add(x: number, y: number, r: number, mass: number, damp = 0, rest = 0.8, group = 1, hits = -1): number {
    if (this.n >= this.cap) throw new Error('World full');
    const i = this.n++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = 0; this.vy[i] = 0; this.r[i] = r;
    this.im[i] = mass > 0 ? 1 / mass : 0; this.damp[i] = damp; this.rest[i] = rest; this.group[i] = group; this.hits[i] = hits; this.active[i] = 1;
    return i;
  }
  addSeg(ax: number, ay: number, bx: number, by: number, mask = -1, rest = 0.8): void { this.segs.push({ ax, ay, bx, by, mask, rest }); }
  setMass(i: number, mass: number): void { this.im[i] = mass > 0 ? 1 / mass : 0; }
  /** Instant velocity change (impulse j / mass). */
  push(i: number, dvx: number, dvy: number): void { this.vx[i] += dvx; this.vy[i] += dvy; }
  speed(i: number): number { return Math.hypot(this.vx[i], this.vy[i]); }

  /** Advance by dt seconds using fixed sub-steps of FIXED_STEP (accumulated). Deterministic for a given dt sequence. */
  advance(dt: number): void {
    this.acc += dt;
    while (this.acc >= FIXED_STEP - 1e-9) { this.step(FIXED_STEP); this.acc -= FIXED_STEP; }
    if (this.acc < 0) this.acc = 0;
  }

  step(h: number): void {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      if (!this.active[i] || this.im[i] === 0) continue;
      const k = 1 / (1 + this.damp[i] * h);
      this.vx[i] *= k; this.vy[i] *= k;
      this.x[i] += this.vx[i] * h; this.y[i] += this.vy[i] * h;
    }
    for (let i = 0; i < n; i++) {
      if (!this.active[i]) continue;
      for (let j = i + 1; j < n; j++) {
        if (!this.active[j]) continue;
        if (!(this.hits[i] & this.group[j]) || !(this.hits[j] & this.group[i])) continue;
        this.circle(i, j);
      }
    }
    const segs = this.segs;
    for (let i = 0; i < n; i++) {
      if (!this.active[i] || this.im[i] === 0) continue;
      for (let s = 0; s < segs.length; s++) if (segs[s].mask & this.group[i]) this.wall(i, segs[s], h);
    }
  }

  private circle(i: number, j: number): void {
    let dx = this.x[j] - this.x[i], dy = this.y[j] - this.y[i];
    const rr = this.r[i] + this.r[j];
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    const imSum = this.im[i] + this.im[j];
    if (imSum === 0) return;
    let d = Math.sqrt(d2);
    if (d < 1e-9) { dx = 1; dy = 0; d = 1e-9; } else { dx /= d; dy /= d; }
    const pen = rr - d;
    const ci = this.im[i] / imSum, cj = this.im[j] / imSum;
    this.x[i] -= dx * pen * ci; this.y[i] -= dy * pen * ci;
    this.x[j] += dx * pen * cj; this.y[j] += dy * pen * cj;
    const rvx = this.vx[j] - this.vx[i], rvy = this.vy[j] - this.vy[i];
    const vn = rvx * dx + rvy * dy;
    if (vn >= 0) return;
    const e = Math.min(this.rest[i], this.rest[j]);
    const jn = (-(1 + e) * vn) / imSum;
    this.vx[i] -= jn * this.im[i] * dx; this.vy[i] -= jn * this.im[i] * dy;
    this.vx[j] += jn * this.im[j] * dx; this.vy[j] += jn * this.im[j] * dy;
    if (this.onContact) this.onContact(i, j, -vn);
  }

  private wall(i: number, s: Seg, h: number): void {
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    const l2 = ex * ex + ey * ey;
    let t = l2 > 0 ? ((this.x[i] - s.ax) * ex + (this.y[i] - s.ay) * ey) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = s.ax + ex * t, cy = s.ay + ey * t;
    let dx = this.x[i] - cx, dy = this.y[i] - cy;
    const r = this.r[i];
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return;
    let d = Math.sqrt(d2);
    if (d < 1e-9) { const l = Math.sqrt(l2) || 1; dx = -ey / l; dy = ex / l; d = 0; } else { dx /= d; dy /= d; }
    this.x[i] += dx * (r - d); this.y[i] += dy * (r - d);
    const vn = this.vx[i] * dx + this.vy[i] * dy;
    if (vn < 0) {
      const e = s.rest;
      const tx = this.vx[i] - vn * dx, ty = this.vy[i] - vn * dy;
      const f = Math.max(0, 1 - this.wallFriction * h);
      this.vx[i] = tx * f - e * vn * dx; this.vy[i] = ty * f - e * vn * dy;
      if (this.onContact) this.onContact(i, -1, -vn);
    }
  }

  /** Cheap fingerprint of the whole state (determinism tests). */
  hash(): number {
    let h = 0;
    for (let i = 0; i < this.n; i++) h = (h * 31 + this.x[i] * 1.7 + this.y[i] * 2.3 + this.vx[i] * 3.1 + this.vy[i] * 4.7) % 1e9;
    return h;
  }
}

/** Closed polygon / rounded rectangle wall helper: adds segments along the given points. */
export function addPolyline(w: World, pts: number[], close: boolean, mask = -1, rest = 0.8): void {
  const m = pts.length / 2;
  for (let k = 0; k < m - (close ? 0 : 1); k++) {
    const a = k * 2, b = ((k + 1) % m) * 2;
    w.addSeg(pts[a], pts[a + 1], pts[b], pts[b + 1], mask, rest);
  }
}

/** Single-body predictor: a private World with one body and the same (shared) segments as the host world. */
export class Predictor {
  readonly w: World;
  private tx = 0; private ty = 0; private tvx = 0; private tvy = 0; private has = false;
  constructor(segs: Seg[], r: number, mass: number, damp: number, rest: number, group: number, hits: number) {
    this.w = new World(1);
    this.w.segs = segs;
    this.w.add(0, 0, r, mass, damp, rest, group, hits);
  }
  get x(): number { return this.w.x[0] + this.w.vx[0] * this.w.lag; } get y(): number { return this.w.y[0] + this.w.vy[0] * this.w.lag; }
  get vx(): number { return this.w.vx[0]; } get vy(): number { return this.w.vy[0]; }
  /** Authoritative state (already extrapolated to "now" by the caller). The first call snaps, later calls blend in step(). */
  setTarget(x: number, y: number, vx: number, vy: number): void {
    this.tx = x; this.ty = y; this.tvx = vx; this.tvy = vy;
    if (!this.has) { this.has = true; this.snap(); }
  }
  snap(): void { const w = this.w; w.x[0] = this.tx; w.y[0] = this.ty; w.vx[0] = this.tvx; w.vy[0] = this.tvy; }
  /** `drive` applies the player's input to the body (acceleration etc.) before integration; error is blended away. */
  step(dt: number, drive: (w: World, dt: number) => void, blend = 6): void {
    if (!this.has) return;
    const w = this.w;
    drive(w, dt);
    w.advance(dt);
    const ex = this.tx - w.x[0], ey = this.ty - w.y[0];
    if (ex * ex + ey * ey > 36) { this.snap(); return; }
    const k = 1 - Math.exp(-dt * blend);
    w.x[0] += ex * k; w.y[0] += ey * k;
    w.vx[0] += (this.tvx - w.vx[0]) * k * 0.5; w.vy[0] += (this.tvy - w.vy[0]) * k * 0.5;
  }
}

/** Stick acceleration with a speed cap that never slows a body that is already faster (dash, shot recoil). */
export function driveStick(w: World, i: number, sx: number, sy: number, dt: number, accel: number, maxV: number): void {
  if (sx * sx + sy * sy < 0.0025) return;
  const pv = Math.hypot(w.vx[i], w.vy[i]);
  w.vx[i] += sx * accel * dt; w.vy[i] += sy * accel * dt;
  const lim = pv > maxV ? pv : maxV, nv = Math.hypot(w.vx[i], w.vy[i]);
  if (nv > lim) { const k = lim / nv; w.vx[i] *= k; w.vy[i] *= k; }
}
