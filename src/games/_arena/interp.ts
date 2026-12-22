// Client-side snapshot interpolation. Entities are flat records of `stride` numbers: [x, y, vx, vy, ...extras].
// Rendering runs `delay` ms behind the newest snapshot, blends the two snapshots around that time and extrapolates
// with the velocity (capped) when snapshots are late. Host time comes from the snapshot's tick counter (1/30 s).

export const TICK_MS = 1000 / 30;

export class InterpBuffer {
  readonly stride: number;
  readonly count: number;
  private ts = [0, 0, 0];          // host time (ms) of the 3 newest snapshots, oldest first
  private data: Float64Array[];
  private have = 0;
  private offset = 0;              // estimate of (local arrival time - host time), biased to the fastest packets
  private gap = 100;               // EMA of the host-time distance between snapshots
  private gotOffset = false;
  readonly out: Float64Array;
  /** Fields (index >= 4) that are angles in radians (shortest-path blend). Other extras are copied from the newer snapshot. */
  angle: number[] = [];
  /** Extras blended linearly (e.g. a shrinking radius). */
  lerp: number[] = [];
  maxExtrap = 250;
  /** Jump that is left after a late snapshot; it fades out instead of being shown at once. */
  private err: Float64Array; private starved = false; private fresh = false; private lastMs = 0;

  constructor(count: number, stride: number) {
    this.count = count; this.stride = stride;
    this.data = [0, 1, 2].map(() => new Float64Array(count * stride));
    this.out = new Float64Array(count * stride); this.err = new Float64Array(count * 2);
  }

  /** `ent` is read immediately (copied). `tick` = host tick counter, `nowMs` = performance.now(). */
  push(tick: number, ent: ArrayLike<number>, nowMs: number): void {
    const hostMs = tick * TICK_MS;
    if (this.have > 0 && hostMs <= this.ts[2]) return;       // old or duplicate (unreliable transport may reorder)
    const sample = nowMs - hostMs;
    if (!this.gotOffset) { this.offset = sample; this.gotOffset = true; }
    else if (sample < this.offset) this.offset = sample;
    else this.offset += (sample - this.offset) * 0.04;
    if (this.have > 0) this.gap += (Math.min(1500, hostMs - this.ts[2]) - this.gap) * 0.2;
    const old = this.data[0];
    this.data[0] = this.data[1]; this.data[1] = this.data[2]; this.data[2] = old;
    this.ts[0] = this.ts[1]; this.ts[1] = this.ts[2]; this.ts[2] = hostMs;
    const n = Math.min(old.length, ent.length);
    for (let i = 0; i < n; i++) old[i] = ent[i];
    this.have = Math.min(3, this.have + 1); this.fresh = true;
  }

  get ready(): boolean { return this.have > 0; }
  /** Current render delay in ms: ~1.5 snapshot intervals, between 100 and 700 ms. */
  get delay(): number { return Math.max(100, Math.min(700, this.gap * 1.5 + 25)); }
  /** Latest authoritative snapshot data (not interpolated). */
  get latest(): Float64Array { return this.data[2]; }
  get latestHostMs(): number { return this.ts[2]; }
  /** How old the latest snapshot is in ms of local clock. */
  age(nowMs: number): number { return nowMs - this.offset - this.ts[2]; }

  /** Fill `out` for the local time `nowMs`. Returns false while there is no data. */
  sample(nowMs: number): boolean {
    if (!this.have) return false;
    const out = this.out, s = this.stride, err = this.err, dt = Math.max(0, Math.min(0.1, (nowMs - this.lastMs) / 1000)), late = this.starved && this.fresh && this.lastMs > 0;
    if (late) for (let i = 0, o = 0; i < this.count; i++, o += s) { err[i * 2] = out[o] + out[o + 2] * dt; err[i * 2 + 1] = out[o + 1] + out[o + 3] * dt; }
    this.fill(nowMs); this.lastMs = nowMs; this.fresh = false; const k = Math.exp(-dt * 11);
    for (let i = 0, o = 0; i < this.count; i++, o += s) {
      const a = i * 2; if (late) { err[a] -= out[o]; err[a + 1] -= out[o + 1]; if (err[a] * err[a] + err[a + 1] * err[a + 1] > 16) err[a] = err[a + 1] = 0; } else { err[a] *= k; err[a + 1] *= k; }
      out[o] += err[a]; out[o + 1] += err[a + 1];
    }
    return true;
  }
  private fill(nowMs: number): boolean {
    const t = nowMs - this.offset - this.delay;
    const out = this.out, s = this.stride, len = this.count * s;
    const iN = 2;
    if (this.have === 1) { out.set(this.data[iN]); return true; }
    // find bracketing pair among the (up to 3) snapshots
    let a = iN - 1, b = iN;
    if (this.have === 3 && t < this.ts[1]) { a = 0; b = 1; }
    const A = this.data[a], B = this.data[b];
    const ta = this.ts[a], tb = this.ts[b];
    this.starved = t >= tb;
    if (t >= tb) {
      // starved: extrapolate from the newest snapshot
      const dt = Math.min(this.maxExtrap, t - tb) / 1000;
      for (let o = 0; o < len; o += s) {
        for (let k = 0; k < s; k++) out[o + k] = B[o + k];
        out[o] = B[o] + B[o + 2] * dt; out[o + 1] = B[o + 1] + B[o + 3] * dt;
      }
      return true;
    }
    const f = t <= ta ? 0 : (t - ta) / (tb - ta), sec = (tb - ta) / 1000;
    // curve through both snapshots that also has their speeds, so a path bends softly instead of in corners
    const f2 = f * f, f3 = f2 * f, h1 = f3 - 2 * f2 + f, h2 = f3 - f2, h3 = 3 * f2 - 2 * f3;
    for (let o = 0; o < len; o += s) {
      const dx = B[o] - A[o], dy = B[o + 1] - A[o + 1], ax = A[o + 2] * sec, ay = A[o + 3] * sec, bx = B[o + 2] * sec, by = B[o + 3] * sec, d2 = dx * dx + dy * dy, a2 = ax * ax + ay * ay, b2 = bx * bx + by * by;
      // only while speed and way fit together: bounces, teleports and things without a speed stay on the straight line
      if (d2 > 1e-6 && ax * dx + ay * dy > 0 && bx * dx + by * dy > 0 && a2 > d2 * 0.2 && a2 < d2 * 4 && b2 > d2 * 0.2 && b2 < d2 * 4) { out[o] = A[o] + dx * h3 + ax * h1 + bx * h2; out[o + 1] = A[o + 1] + dy * h3 + ay * h1 + by * h2; }
      else { out[o] = A[o] + dx * f; out[o + 1] = A[o + 1] + dy * f; }
      out[o + 2] = A[o + 2] + (B[o + 2] - A[o + 2]) * f; out[o + 3] = A[o + 3] + (B[o + 3] - A[o + 3]) * f;
      for (let k = 4; k < s; k++) out[o + k] = B[o + k];
      for (let q = 0; q < this.lerp.length; q++) { const k = this.lerp[q]; out[o + k] = A[o + k] + (B[o + k] - A[o + k]) * f; }
      for (let q = 0; q < this.angle.length; q++) {
        const k = this.angle[q];
        let d = B[o + k] - A[o + k];
        d -= Math.round(d / 6.283185307179586) * 6.283185307179586;
        out[o + k] = A[o + k] + d * f;
      }
    }
    return true;
  }
}
