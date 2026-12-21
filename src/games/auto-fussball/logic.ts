// Auto-Fußball rules (pure, deterministic). Two teams (lobby team field in teamMode, else alternating by seat).
//  - Car steering: the joystick direction is the target heading; the car turns towards it and accelerates by itself
//    while the stick is held (stick released = brake). Sideways grip is strong, so cars drift only a little.
//  - Boost button: +speed for 0.9 s, cooldown 4 s. Cars push the big ball; goals, 2.4 s celebration, kick-off reset.
//  - First to 5 goals or time up; draw -> 10 s golden goal, may end level. Ranking like Eis-Hockey (winners first).
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { Highlight, Ranking } from '../../core/types';
import { World } from '../_arena/physics';
import { applyInput, newSlot, takeA, type InputSlot } from '../_arena/input';
import { qi, qAngle, dqAngle, POS_Q, VEL_Q } from '../_arena/codec';
import { assignTeams, buildRink, goalAt, G_BALL, G_PLAYER, PAUSE, rinkFor, TeamMatch, type RinkSpec } from '../_arena/team-match';

export const R_CAR = 2;
export const R_BALL = 2.2;
export const TURN = 4.6;          // rad/s
export const ACCEL = 30;
export const MAX_V = 16;
export const BOOST_V = 25;
export const BOOST_ACCEL = 45;
export const BOOST_T = 0.9;
export const BOOST_CD = 4;
export const GRIP = 6;
export const CAR_DAMP = 0.5;
export const BALL_DAMP = 0.35;
export const STRIDE = 7;          // x y vx vy heading flags cd

const wrap = (a: number): number => a - Math.round(a / 6.283185307179586) * 6.283185307179586;

/** New heading after steering towards the stick direction (unchanged when the stick is idle). */
export function steer(h: number, sx: number, sy: number, dt: number): number {
  if (sx * sx + sy * sy < 0.04) return h;
  const d = wrap(Math.atan2(sy, sx) - h), m = TURN * dt;
  return h + (d > m ? m : d < -m ? -m : d);
}

/** Shared car physics step (host + client prediction): grip, auto throttle, boost. Returns nothing; heading is managed by the caller. */
export function driveCar(w: World, i: number, h: number, sx: number, sy: number, boosting: boolean, dt: number): void {
  const fx = Math.cos(h), fy = Math.sin(h);
  const mag = Math.min(1, Math.hypot(sx, sy));
  // kill sideways velocity (grip) – the car "drives" along its heading
  const vf = w.vx[i] * fx + w.vy[i] * fy, vs = -w.vx[i] * fy + w.vy[i] * fx;
  const k = Math.min(1, GRIP * dt), ns = vs * (1 - k);
  let nf = vf;
  const cap = boosting ? BOOST_V : MAX_V;
  if (mag > 0.2 || boosting) { if (nf < cap) nf = Math.min(cap, nf + (ACCEL * Math.max(mag, boosting ? 1 : 0) + (boosting ? BOOST_ACCEL : 0)) * dt); }
  else nf *= 1 - Math.min(1, 1.8 * dt);
  w.vx[i] = fx * nf - fy * ns; w.vy[i] = fy * nf + fx * ns;
}

export function buildWorld(n: number, diff: 1 | 2 | 3 = 2): { w: World; rink: RinkSpec } {
  const rink = rinkFor(n, 'football', diff);
  const w = new World(n + 1);
  buildRink(w, rink, 0.8);
  w.wallFriction = 0.3;
  return { w, rink };
}

interface Bot { next: number; sx: number; sy: number; a: number }

export class FussballGame {
  readonly n: number;
  readonly w: World;
  readonly rink: RinkSpec;
  readonly match: TeamMatch;
  readonly ball: number;
  readonly team: number[];
  heading: Float64Array;
  slots: InputSlot[];
  cd: Float64Array; boost: Float64Array;
  lastTouch = -1;
  fastest = 0; fastestBy = -1;
  tick = 0;
  private bots: Bot[] = [];
  private brng: Rng;
  private still = 0; private ax = 0; private ay = 0;

  constructor(readonly ids: string[], teams: number[], durationSec: number, _speed: number, seed: number, diff: 1 | 2 | 3 = 2) {
    this.n = ids.length; this.team = teams;
    const b = buildWorld(this.n, diff); this.w = b.w; this.rink = b.rink;
    this.match = new TeamMatch(ids, teams, durationSec, 5);
    for (let i = 0; i < this.n; i++) this.w.add(0, 0, R_CAR, 4, CAR_DAMP, 0.4, G_PLAYER, G_PLAYER | G_BALL);
    this.ball = this.w.add(0, 0, R_BALL, 2, BALL_DAMP, 0.85, G_BALL, G_PLAYER);
    this.heading = new Float64Array(this.n);
    this.slots = ids.map(() => newSlot());
    this.cd = new Float64Array(this.n); this.boost = new Float64Array(this.n);
    this.brng = forkRng(seed, 'bots');
    this.w.onContact = (a, b, sp) => {
      if (sp < 0.5) return;
      let c = -1;
      if (b === this.ball && a < this.n) c = a; else if (a === this.ball && b >= 0 && b < this.n) c = b;
      if (c >= 0) { this.lastTouch = c; const v = Math.hypot(this.w.vx[this.ball], this.w.vy[this.ball]); if (v > this.fastest) { this.fastest = v; this.fastestBy = c; } }
    };
    this.kickoff();
  }

  get over(): boolean { return this.match.over; }
  idx(id: string): number { return this.ids.indexOf(id); }
  input(id: string, raw: unknown): boolean { const i = this.idx(id); return i < 0 ? false : applyInput(this.slots[i], raw); }

  kickoff(): void {
    const w = this.w, r = this.rink;
    const cnt = [0, 0], tot = [0, 0];
    for (let i = 0; i < this.n; i++) tot[this.team[i]]++;
    for (let i = 0; i < this.n; i++) {
      const t = this.team[i], k = cnt[t]++, per = tot[t];
      const col = k % 2, row = Math.floor(k / 2), rows = Math.ceil(per / 2);
      const x = (t === 0 ? -1 : 1) * r.L * (col === 0 && per > 2 ? 0.72 : 0.45);
      const y = rows <= 1 ? (per > 1 ? (col ? 1 : -1) * r.H * 0.3 : 0) : ((row + 0.5) / rows * 2 - 1) * r.H * 0.75;
      w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0; this.heading[i] = t === 0 ? 0 : Math.PI;
    }
    w.x[this.ball] = 0; w.y[this.ball] = 0; w.vx[this.ball] = w.vy[this.ball] = 0;
    this.lastTouch = -1;
  }

  update(dt: number): void {
    if (this.match.over) return;
    this.tick++;
    const w = this.w, m = this.match, b = this.ball;
    for (let i = 0; i < this.n; i++) { this.cd[i] = Math.max(0, this.cd[i] - dt); this.boost[i] = Math.max(0, this.boost[i] - dt); }
    if (m.phase === PAUSE) {
      for (let i = 0; i < this.n; i++) this.slots[i].pa = 0;
      w.advance(dt);
      if (m.tick(dt)) this.kickoff();
      return;
    }
    for (let i = 0; i < this.n; i++) {
      const s = this.slots[i];
      if (takeA(s) && this.cd[i] <= 0) { this.boost[i] = BOOST_T; this.cd[i] = BOOST_CD; }
      this.heading[i] = steer(this.heading[i], s.sx, s.sy, dt);
      driveCar(w, i, this.heading[i], s.sx, s.sy, this.boost[i] > 0, dt);
    }
    w.advance(dt);
    const g = goalAt(w.x[b], w.y[b], this.rink);
    if (g >= 0) { m.goal(g, this.lastTouch); return; }
    // ball wedged between cars and the boards (it has hardly moved for a while): it hops back towards the middle
    if (Math.hypot(w.x[b] - this.ax, w.y[b] - this.ay) > 3) { this.ax = w.x[b]; this.ay = w.y[b]; this.still = 0; }
    else if ((this.still += dt) > 3) { const l = Math.hypot(w.x[b], w.y[b]); if (l > 6) { w.vx[b] = (-w.x[b] / l) * 24; w.vy[b] = (-w.y[b] / l) * 24; } this.still = 0; }
    m.tick(dt);
  }

  result(): Ranking {
    const r = this.match.result();
    const hl: Highlight[] = [];
    const g = this.match.goals;
    let top = -1;
    for (let i = 0; i < this.n; i++) if (g[i] > 0 && (top < 0 || g[i] > g[top])) top = i;
    if (top >= 0) hl.push({ title: 'Torjäger', playerId: this.ids[top], detail: `${g[top]} ${g[top] === 1 ? 'Tor' : 'Tore'}` });
    if (this.fastestBy >= 0) hl.push({ title: 'Kanonenschuss', playerId: this.ids[this.fastestBy], detail: `${Math.round(this.fastest * 3.6)} km/h` });
    if (this.match.fastestGoalBy >= 0 && this.match.fastestGoal < 90) hl.push({ title: 'Blitztor', playerId: this.ids[this.match.fastestGoalBy], detail: `${this.match.fastestGoal.toFixed(1)} s nach Anpfiff` });
    return { placements: r.placements, highlights: hl.slice(0, 3) };
  }

  snapshot(): { k: number; t: number; h: number[]; e: number[] } {
    const n = this.n, e = new Array<number>((n + 1) * STRIDE);
    for (let i = 0, o = 0; i <= n; i++, o += STRIDE) {
      e[o] = qi(this.w.x[i], POS_Q); e[o + 1] = qi(this.w.y[i], POS_Q); e[o + 2] = qi(this.w.vx[i], VEL_Q); e[o + 3] = qi(this.w.vy[i], VEL_Q);
      e[o + 4] = i < n ? qAngle(this.heading[i]) : 0;
      e[o + 5] = i < n && this.boost[i] > 0 ? 1 : 0;
      e[o + 6] = i < n ? Math.ceil(this.cd[i] * 10) : 0;
    }
    return { k: this.tick, t: this.match.timeLeft(), h: this.match.head(), e };
  }
  headingOf(snapE: number[], i: number): number { return dqAngle(snapE[i * STRIDE + 4]); }

  // ------------------------------------------------------------ bots
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.idx(id);
    if (i < 0 || this.match.over) return null;
    const b = this.bots[i] ?? (this.bots[i] = { next: 0, sx: 0, sy: 0, a: 0 });
    if (this.match.phase === PAUSE) { return { x: 0, y: 0 }; }
    if (this.match.time >= b.next) {
      b.next = this.match.time + (diff === 1 ? 0.4 : diff === 2 ? 0.22 : 0.1);
      this.think(i, b, diff);
    }
    return b.a > 0 ? { x: b.sx, y: b.sy, a: b.a } : { x: b.sx, y: b.sy };
  }

  private think(i: number, b: Bot, diff: 1 | 2 | 3): void {
    const w = this.w, ball = this.ball, r = this.rink, t = this.team[i];
    const dir = t === 0 ? 1 : -1, goalX = dir * r.L;
    const bx = w.x[ball], by = w.y[ball], x = w.x[i], y = w.y[i];
    const myD = Math.hypot(bx - x, by - y);
    let rank = 0, mates = 0;
    for (let j = 0; j < this.n; j++) { if (j === i || this.team[j] !== t) continue; mates++; if (Math.hypot(bx - w.x[j], by - w.y[j]) < myD - 0.01) rank++; }
    const noise = (this.brng.next() - 0.5) * (diff === 1 ? 0.9 : diff === 2 ? 0.35 : 0.1);
    let tx: number, ty: number;
    if (rank === 0 || (mates > 2 && rank === 1 && diff === 3 && myD < 18)) {
      // push direction: at the goal, but along the boards when the ball lies against them (nobody fits behind it there)
      const onSide = Math.abs(by) > r.H - 4.5, onEnd = (goalX - bx) * dir < 5 && Math.abs(by) > r.goalW / 2;
      const gx = onEnd ? 0 : goalX - bx, gy = onEnd ? -by : onSide ? 0 : -by * 0.8, gl = Math.hypot(gx, gy) || 1;
      const ux = gx / gl, uy = gy / gl;
      const behind = (x - bx) * ux + (y - by) * uy < -1;
      if (behind || myD < 4.6) { tx = bx; ty = by; }
      else { tx = Math.max(-r.L + 3, Math.min(r.L - 3, bx - ux * 6)); ty = Math.max(-r.H + 3, Math.min(r.H - 3, by - uy * 6)); }
    } else {
      const ownX = -dir * r.L;
      // everybody else keeps a place of their own: the last one guards the goal, the others spread out in lanes behind the ball
      if (rank >= mates) { tx = ownX + dir * r.L * 0.25; ty = by * 0.4; }
      else { const lane = mates > 1 ? ((rank - 0.5) / (mates - 1)) * 2 - 1 : 0; tx = ownX + (bx - ownX) * (rank % 2 ? 0.7 : 0.45); ty = lane * r.H * 0.75; }
    }
    const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1;
    const c = Math.cos(noise), s = Math.sin(noise);
    const k = l < 2 && rank !== 0 ? 0 : 1;
    b.sx = Math.round(((dx / l) * c - (dy / l) * s) * k * 16); b.sy = Math.round(((dx / l) * s + (dy / l) * c) * k * 16);
    // boost when far from the target and roughly facing it
    const face = Math.abs(wrap(Math.atan2(dy, dx) - this.heading[i]));
    if (this.cd[i] <= 0 && l > 16 && face < 0.35 && this.brng.next() < (diff === 1 ? 0.05 : diff === 2 ? 0.25 : 0.6)) b.a++;
  }
}

export { assignTeams };
