// Königsteich rules (pure, deterministic). Shove arena on a shrinking ice floe.
//  - Joystick = acceleration on slippery ice (low damping), button = dash (cooldown). A dashing body is heavier.
//  - Centre of a body beyond the floe edge = it falls (0.9 s sink, no control) and is out. Floe shrinks to ~20 %.
//  - Out players become ghosts ("Eisgeister"): free-floating, no collisions; their button blows a gust that shoves
//    nearby living players (cooldown 3.5 s). Ghosts cannot win.
//  - Score = survival time in 1/10 s. The last one standing gets +0.5 s; survivors when time is up get +0.5 s and +0.1 s
//    per knock-out (the last body that touched the faller within 3 s). Ties share a place.
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { World } from '../_arena/physics';
import { applyInput, newSlot, takeA, type InputSlot } from '../_arena/input';
import { dq, qi, POS_Q, VEL_Q } from '../_arena/codec';

export const R_BODY = 1.9;
export const ACCEL = 36;
export const MAX_V = 14;
export const DAMP = 1.05;
export const ICE = [1.8, DAMP, 0.65];               // damping by difficulty: easy grips, hard is slippery
export const FLOE = [1.15, 1, 0.88];                 // size of the floe by difficulty
export const DASH_V = 17;
export const DASH_T = 0.3;
export const DASH_CD = 2.4;
export const GHOST_CD = 3.5;
export const GHOST_RANGE = 6;
export const FALL_T = 0.9;
export const STRIDE = 6;   // x y vx vy state cd

export const ALIVE = 0, FALLING = 1, GHOST = 2, DASHING = 4;

export function floeRadius0(n: number): number { return 11 + 1.1 * n; }

/** Shared movement rule (host and client prediction): accelerate along the stick, keep dash speed, cap normal speed. */
export function driveBody(w: World, i: number, sx: number, sy: number, dt: number, accel = ACCEL, maxV = MAX_V): void {
  const m = Math.hypot(sx, sy);
  if (m < 0.05) return;
  const pv = Math.hypot(w.vx[i], w.vy[i]);
  w.vx[i] += sx * accel * dt; w.vy[i] += sy * accel * dt;
  const lim = Math.max(maxV, pv), nv = Math.hypot(w.vx[i], w.vy[i]);
  if (nv > lim) { const k = lim / nv; w.vx[i] *= k; w.vy[i] *= k; }
}

/** Unit dash direction: stick, else current motion, else towards the middle. */
export function dashDir(sx: number, sy: number, vx: number, vy: number, x: number, y: number): [number, number] {
  let dx = sx, dy = sy, m = Math.hypot(dx, dy);
  if (m < 0.25) { dx = vx; dy = vy; m = Math.hypot(dx, dy); }
  if (m < 0.5) { dx = -x; dy = -y; m = Math.hypot(dx, dy) || 1; }
  return [dx / m, dy / m];
}

interface Bot { next: number; sx: number; sy: number; a: number; tgt: number; jit: number }

export class KoenigGame {
  readonly n: number;
  readonly w: World;
  readonly R0: number;
  readonly dur: number;
  time = 0;
  tick = 0;
  over = false;
  state: Uint8Array;
  dashT: Float64Array; cd: Float64Array; fallT: Float64Array;
  outAt: Int32Array;           // survival in 1/10 s (set when falling begins), -1 while alive
  ko: Int32Array; nudges: Int32Array;
  lastTouch: Int32Array; touchT: Float64Array;
  slots: InputSlot[];
  maxHit = 0; maxHitBy = -1;   // fastest dash collision (for the highlight)
  private bots: Bot[];
  private rng: Rng;

  private readonly sp: number;

  constructor(readonly ids: string[], durationSec: number, speed: number, seed: number, diff: 1 | 2 | 3 = 2) {
    this.sp = speed >= 3 ? 1.2 : speed <= 1 ? 0.9 : 1;
    this.n = ids.length;
    this.dur = durationSec;
    this.w = new World(this.n);
    this.R0 = floeRadius0(this.n) * FLOE[diff - 1];
    const rng = forkRng(seed, 'koenigsteich');
    const a0 = rng.next() * 6.283;
    this.state = new Uint8Array(this.n); this.dashT = new Float64Array(this.n); this.cd = new Float64Array(this.n); this.fallT = new Float64Array(this.n);
    this.outAt = new Int32Array(this.n).fill(-1); this.ko = new Int32Array(this.n); this.nudges = new Int32Array(this.n);
    this.lastTouch = new Int32Array(this.n).fill(-1); this.touchT = new Float64Array(this.n);
    this.slots = ids.map(() => newSlot());
    for (let i = 0; i < this.n; i++) {
      const a = a0 + (i / this.n) * 6.2832;
      this.w.add(Math.cos(a) * this.R0 * 0.62, Math.sin(a) * this.R0 * 0.62, R_BODY, 1, ICE[diff - 1], 0.85, 1, 1);
      this.cd[i] = 0.6;
    }
    this.w.onContact = (a, b, sp) => this.contact(a, b, sp);
    this.rng = forkRng(seed, 'bots');
    this.bots = ids.map(() => ({ next: 0, sx: 0, sy: 0, a: 0, tgt: -1, jit: 0 }));
  }

  idx(id: string): number { return this.ids.indexOf(id); }

  radius(t = this.time): number {
    const f = Math.min(1, Math.max(0, (t * this.sp - 0.1 * this.dur) / (0.8 * this.dur)));
    return Math.max(4.2, this.R0 * (1 - 0.8 * f));
  }
  aliveCount(): number { let c = 0; for (let i = 0; i < this.n; i++) if (this.state[i] === ALIVE) c++; return c; }

  input(id: string, raw: unknown): boolean {
    const i = this.idx(id);
    if (i < 0) return false;
    return applyInput(this.slots[i], raw);
  }

  private contact(a: number, b: number, speed: number): void {
    if (b < 0 || this.state[a] !== ALIVE || this.state[b] !== ALIVE) return;
    this.lastTouch[a] = b; this.lastTouch[b] = a; this.touchT[a] = this.time; this.touchT[b] = this.time;
    if (speed > this.maxHit) { this.maxHit = speed; this.maxHitBy = this.dashT[a] > 0 ? a : this.dashT[b] > 0 ? b : this.maxHitBy; }
  }

  update(dt: number): void {
    if (this.over) return;
    const w = this.w;
    this.time += dt; this.tick++;
    const R = this.radius();
    for (let i = 0; i < this.n; i++) {
      const st = this.state[i], s = this.slots[i];
      this.cd[i] = Math.max(0, this.cd[i] - dt);
      if (st === ALIVE) {
        if (this.dashT[i] > 0) { this.dashT[i] -= dt; if (this.dashT[i] <= 0) w.setMass(i, 1); }
        if (takeA(s) && this.cd[i] <= 0) this.dash(i, s);
        driveBody(w, i, s.sx, s.sy, dt);
      } else if (st === GHOST) {
        driveBody(w, i, s.sx, s.sy, dt, 36, 13);
        if (takeA(s) && this.cd[i] <= 0) this.gust(i);
      } else { s.pa = 0; if (st === FALLING) this.fallT[i] += dt; }
    }
    w.advance(dt);
    const lim = this.R0 * 1.5;
    for (let i = 0; i < this.n; i++) {
      const st = this.state[i];
      if (st === ALIVE && Math.hypot(w.x[i], w.y[i]) > R) this.startFall(i);
      else if (st === FALLING && this.fallT[i] >= FALL_T) this.becomeGhost(i);
      else if (st === GHOST) { const d = Math.hypot(w.x[i], w.y[i]); if (d > lim) { w.x[i] *= lim / d; w.y[i] *= lim / d; } }
    }
    const alive = this.aliveCount();
    if ((this.n >= 2 && alive <= 1) || this.time >= this.dur) this.finish();
  }

  private dash(i: number, s: InputSlot): void {
    const w = this.w;
    const [ux, uy] = dashDir(s.sx, s.sy, w.vx[i], w.vy[i], w.x[i], w.y[i]);
    w.vx[i] += ux * DASH_V; w.vy[i] += uy * DASH_V;
    this.dashT[i] = DASH_T; this.cd[i] = DASH_CD; w.setMass(i, 2.4);
  }

  private gust(g: number): void {
    const w = this.w;
    this.cd[g] = GHOST_CD;
    for (let j = 0; j < this.n; j++) {
      if (this.state[j] !== ALIVE) continue;
      const dx = w.x[j] - w.x[g], dy = w.y[j] - w.y[g], d = Math.hypot(dx, dy);
      if (d > GHOST_RANGE || d < 1e-6) continue;
      const k = (9 * (1 - d / GHOST_RANGE * 0.5)) / d;
      w.vx[j] += dx * k; w.vy[j] += dy * k;
      this.lastTouch[j] = -1; this.nudges[g]++;
    }
  }

  private startFall(i: number): void {
    const w = this.w;
    this.state[i] = FALLING; this.fallT[i] = 0; this.dashT[i] = 0; w.setMass(i, 1);
    w.group[i] = 0; w.hits[i] = 0;
    this.outAt[i] = Math.round(this.time * 10);
    const c = this.lastTouch[i];
    if (c >= 0 && c !== i && this.time - this.touchT[i] < 3 && this.state[c] === ALIVE) this.ko[c]++;
  }

  private becomeGhost(i: number): void {
    const w = this.w;
    this.state[i] = GHOST; this.cd[i] = 1.5; this.slots[i].pa = 0;
    const d = Math.hypot(w.x[i], w.y[i]) || 1;
    const R = Math.max(this.radius() + 3.5, d);
    w.x[i] *= R / d; w.y[i] *= R / d; w.vx[i] *= 0.2; w.vy[i] *= 0.2;
  }

  private finish(): void {
    if (this.over) return;
    this.over = true;
  }

  /** Score in 1/10 s survived (+0.5 s and +0.1 s per KO for those still alive at the end). */
  scoreOf(i: number): number {
    if (this.outAt[i] >= 0) return this.outAt[i];
    return Math.round(this.time * 10) + 5 + this.ko[i];
  }

  result(): Ranking {
    const scores: Record<string, number> = {};
    this.ids.forEach((id, i) => { scores[id] = this.scoreOf(i); });
    const placements = rankByScore(scores);
    const hl: Highlight[] = [];
    let bk = -1;
    for (let i = 0; i < this.n; i++) if (this.ko[i] > 0 && (bk < 0 || this.ko[i] > this.ko[bk])) bk = i;
    if (bk >= 0) hl.push({ title: 'Eisbrecher – meiste Rauswürfe', playerId: this.ids[bk], detail: `${this.ko[bk]}×` });
    if (this.maxHitBy >= 0 && this.maxHit > 6) hl.push({ title: 'Härtester Rempler', playerId: this.ids[this.maxHitBy], detail: `${Math.round(this.maxHit * 3.6)} km/h` });
    let bg = -1;
    for (let i = 0; i < this.n; i++) if (this.nudges[i] > 0 && (bg < 0 || this.nudges[i] > this.nudges[bg])) bg = i;
    if (bg >= 0) hl.push({ title: 'Spuk vom Eis – Geisterschubser', playerId: this.ids[bg], detail: `${this.nudges[bg]} Schubser` });
    const top = placements[0];
    if (hl.length < 3 && top && top.place === 1) hl.push({ title: 'Letzte Scholle – König/in des Teichs', playerId: top.playerId, detail: `${(top.score / 10).toFixed(1)} s` });
    return { placements, highlights: hl.slice(0, 3) };
  }

  // ------------------------------------------------------------ snapshot
  /** { k tick, t seconds left, r floe radius*16, e flat [x*16 y*16 vx*4 vy*4 state cd*10]*n } */
  snapshot(): { k: number; t: number; r: number; e: number[] } {
    const e = new Array<number>(this.n * STRIDE);
    for (let i = 0, o = 0; i < this.n; i++, o += STRIDE) {
      e[o] = qi(this.w.x[i], POS_Q); e[o + 1] = qi(this.w.y[i], POS_Q);
      e[o + 2] = qi(this.w.vx[i], VEL_Q); e[o + 3] = qi(this.w.vy[i], VEL_Q);
      e[o + 4] = this.state[i] | (this.dashT[i] > 0 ? DASHING : 0);
      e[o + 5] = Math.ceil(this.cd[i] * 10);
    }
    return { k: this.tick, t: Math.max(0, Math.ceil(this.dur - this.time)), r: qi(this.radius(), POS_Q), e };
  }

  // ------------------------------------------------------------ bots
  /** difficulty 1 = clumsy (stays near edge, rarely dashes), 3 = sharp. */
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.idx(id);
    if (i < 0 || this.over) return null;
    const b = this.bots[i], w = this.w, st = this.state[i];
    if (st === FALLING) return null;
    if (this.time >= b.next) {
      b.next = this.time + (diff === 1 ? 0.55 : diff === 2 ? 0.3 : 0.14);
      b.jit = (this.rng.next() - 0.5) * (diff === 1 ? 1.0 : diff === 2 ? 0.45 : 0.14);
      const R = this.radius();
      const px = w.x[i], py = w.y[i], d = Math.hypot(px, py);
      const mag = diff === 1 ? 0.6 : diff === 2 ? 0.85 : 1;
      let tx = 0, ty = 0, dash = false;
      if (st === GHOST) {
        const t = this.nearestAlive(i, false);
        if (t >= 0) { tx = w.x[t] - px; ty = w.y[t] - py; const dd = Math.hypot(tx, ty); if (dd < GHOST_RANGE * 0.8 && this.cd[i] <= 0 && this.rng.next() < 0.5 + 0.15 * diff) dash = true; }
        else { tx = -px; ty = -py; }
      } else {
        const speedOut = (w.vx[i] * px + w.vy[i] * py) / (d || 1);      // outward speed
        const safe = (diff === 1 ? 0.8 : diff === 2 ? 0.62 : 0.5) * R;
        if (d + Math.max(0, speedOut) * 0.45 > safe) { tx = -px - w.vx[i] * 0.05; ty = -py - w.vy[i] * 0.05; }   // back to the middle, slow down outward drift
        else {
          if (b.tgt < 0 || this.state[b.tgt] !== ALIVE || this.rng.next() < (diff === 1 ? 0.12 : 0.04)) b.tgt = this.pickTarget(i, diff);
          const t = b.tgt;
          if (t >= 0) {
            const ex = w.x[t], ey = w.y[t], ed = Math.hypot(ex, ey) || 1;
            // get behind the victim (on the centre side) so the push sends it outwards
            const ax = ex - (ex / ed) * 1.4, ay = ey - (ey / ed) * 1.4;
            tx = ax - px; ty = ay - py;
            const dd = Math.hypot(ex - px, ey - py);
            if (dd < 5 && this.cd[i] <= 0 && this.rng.next() < (diff === 1 ? 0.15 : diff === 2 ? 0.45 : 0.8)) { dash = true; tx = ex - px; ty = ey - py; }
          } else { tx = -px; ty = -py; }
        }
      }
      const l = Math.hypot(tx, ty) || 1;
      const c = Math.cos(b.jit), s = Math.sin(b.jit);
      const ux = (tx / l) * c - (ty / l) * s, uy = (tx / l) * s + (ty / l) * c;
      const [qx, qy] = [Math.round(ux * mag * 16), Math.round(uy * mag * 16)];
      b.sx = qx; b.sy = qy;
      if (dash) b.a++;
    }
    return b.a > 0 ? { x: b.sx, y: b.sy, a: b.a } : { x: b.sx, y: b.sy };
  }

  private nearestAlive(i: number, _any: boolean): number {
    let best = -1, bd = 1e9;
    for (let j = 0; j < this.n; j++) {
      if (j === i || this.state[j] !== ALIVE) continue;
      const d = Math.hypot(this.w.x[j] - this.w.x[i], this.w.y[j] - this.w.y[i]);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  }

  private pickTarget(i: number, diff: number): number {
    if (diff === 1) { const alive: number[] = []; for (let j = 0; j < this.n; j++) if (j !== i && this.state[j] === ALIVE) alive.push(j); return alive.length ? this.rng.pick(alive) : -1; }
    let best = -1, bs = 1e9;
    for (let j = 0; j < this.n; j++) {
      if (j === i || this.state[j] !== ALIVE) continue;
      const d = Math.hypot(this.w.x[j] - this.w.x[i], this.w.y[j] - this.w.y[i]);
      const edge = this.radius() - Math.hypot(this.w.x[j], this.w.y[j]);
      const sc = diff === 3 ? d + edge * 1.2 : d;   // sharp bots prefer victims near the edge
      if (sc < bs) { bs = sc; best = j; }
    }
    return best;
  }
}

/** Decode helper for tests and the client. */
export function decodeEntity(e: number[], i: number): { x: number; y: number; vx: number; vy: number; st: number; cd: number } {
  const o = i * STRIDE;
  return { x: dq(e[o], POS_Q), y: dq(e[o + 1], POS_Q), vx: dq(e[o + 2], VEL_Q), vy: dq(e[o + 3], VEL_Q), st: e[o + 4], cd: e[o + 5] / 10 };
}
