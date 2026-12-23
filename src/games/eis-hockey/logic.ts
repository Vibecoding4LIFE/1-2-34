// Eishockey rules (pure, deterministic). Two teams (lobby team field when teamMode and both sides are populated,
// otherwise alternating by seat), 1v1 up to 6v6 on a rink that grows with the player count.
//  - Joystick accelerates on slippery ice, shoot button hits the puck when it is within reach (cooldown 0.45 s).
//  - Goal: puck centre behind the goal line. 2.4 s celebration pause, then kick-off positions. First to 7 or time up;
//    a draw goes to a 10 s golden-goal overtime and may still end level.
//  - Result: winning team's players first (by own goals), then the losers; ties share a place. Score shown = goals.
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { Highlight, Ranking } from '../../core/types';
import { driveStick, World } from '../_arena/physics';
import { applyInput, newSlot, takeA, type InputSlot } from '../_arena/input';
import { qi, POS_Q, VEL_Q } from '../_arena/codec';
import { assignTeams, buildRink, goalAt, G_BALL, G_PLAYER, PAUSE, rinkFor, TeamMatch, type RinkSpec } from '../_arena/team-match';

export const R_PLAYER = 1.5;
export const R_PUCK = 1.2;
export const ACCEL = 42;
export const MAX_V = 14;
export const DAMP = 1.3;
export const PUCK_DAMP = 0.12;
export const SHOT_V = 40;
export const SHOT_CD = 0.45;
export const REACH = 1.7;
export const WAIT = 0.35;         // an aimed shot waits this long for the puck to come close
export const STRIDE = 6;        // x y vx vy flags cd

export function drive(w: World, i: number, sx: number, sy: number, dt: number): void { driveStick(w, i, sx, sy, dt, ACCEL, MAX_V); }

export function buildWorld(n: number, diff: 1 | 2 | 3 = 2): { w: World; rink: RinkSpec } {
  const rink = rinkFor(n, 'hockey', diff);
  const w = new World(n + 1);
  buildRink(w, rink, 0.9);
  return { w, rink };
}

interface Bot { next: number; sx: number; sy: number; a: number; jit: number }

export class HockeyGame {
  readonly n: number;
  readonly w: World;
  readonly rink: RinkSpec;
  readonly match: TeamMatch;
  readonly puck: number;
  readonly team: number[];
  slots: InputSlot[];
  cd: Float64Array; shotFlash: Float64Array;
  /** Seconds an early shot still waits for the puck. */
  private wait: number[];
  lastTouch = -1;
  fastest = 0; fastestBy = -1;      // fastest shot in u/s
  tick = 0;
  private bots: Bot[] = [];
  private brng: Rng;
  private still = 0;

  constructor(readonly ids: string[], teams: number[], durationSec: number, _speed: number, seed: number, diff: 1 | 2 | 3 = 2) {
    this.n = ids.length; this.team = teams;
    const b = buildWorld(this.n, diff); this.w = b.w; this.rink = b.rink;
    this.match = new TeamMatch(ids, teams, durationSec, 7);
    for (let i = 0; i < this.n; i++) this.w.add(0, 0, R_PLAYER, 3, DAMP, 0.6, G_PLAYER, G_PLAYER | G_BALL);
    this.puck = this.w.add(0, 0, R_PUCK, 0.6, PUCK_DAMP, 0.92, G_BALL, G_PLAYER);
    this.slots = ids.map(() => newSlot());
    this.cd = new Float64Array(this.n); this.shotFlash = new Float64Array(this.n);
    this.brng = forkRng(seed, 'bots'); this.wait = ids.map(() => 0);
    this.w.onContact = (a, b, sp) => { if (b === this.puck && a < this.n && sp > 0.5) this.lastTouch = a; else if (a === this.puck && b >= 0 && b < this.n && sp > 0.5) this.lastTouch = b; };
    this.kickoff();
  }

  get over(): boolean { return this.match.over; }
  idx(id: string): number { return this.ids.indexOf(id); }
  input(id: string, raw: unknown): boolean { const i = this.idx(id); return i < 0 ? false : applyInput(this.slots[i], raw); }

  /** Everybody to their half, puck to the middle. */
  kickoff(): void {
    const w = this.w, r = this.rink;
    const cnt = [0, 0], tot = [0, 0];
    for (let i = 0; i < this.n; i++) tot[this.team[i]]++;
    for (let i = 0; i < this.n; i++) {
      const t = this.team[i], k = cnt[t]++, per = tot[t];
      const col = k % 2, row = Math.floor(k / 2), rows = Math.ceil(per / 2);
      const x = (t === 0 ? -1 : 1) * r.L * (col === 0 && per > 2 ? 0.7 : 0.42);
      const y = rows <= 1 ? (per > 1 ? (col ? 1 : -1) * r.H * 0.3 : 0) : ((row + 0.5) / rows * 2 - 1) * r.H * 0.75;
      w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0;
    }
    w.x[this.puck] = 0; w.y[this.puck] = 0; w.vx[this.puck] = w.vy[this.puck] = 0;
    this.lastTouch = -1; this.still = 0;
  }

  update(dt: number): void {
    if (this.match.over) return;
    this.tick++;
    const w = this.w, m = this.match, p = this.puck;
    for (let i = 0; i < this.n; i++) { this.cd[i] = Math.max(0, this.cd[i] - dt); this.shotFlash[i] = Math.max(0, this.shotFlash[i] - dt); }
    if (m.phase === PAUSE) {
      for (let i = 0; i < this.n; i++) { this.slots[i].pa = 0; this.wait[i] = 0; }
      w.advance(dt);              // puck rolls into the net, bodies drift
      if (m.tick(dt)) this.kickoff();
      return;
    }
    for (let i = 0; i < this.n; i++) {
      const s = this.slots[i];
      drive(w, i, s.sx, s.sy, dt);
      if (takeA(s)) this.wait[i] = Math.max(dt, s.ux || s.uy ? WAIT : dt);
      if (this.wait[i] > 0) { this.wait[i] -= dt; if (this.cd[i] <= 0 && this.shoot(i, s)) this.wait[i] = 0; }
    }
    w.advance(dt);
    const g = goalAt(w.x[p], w.y[p], this.rink);
    if (g >= 0) { m.goal(g, this.lastTouch); w.vx[p] *= 0.3; w.vy[p] *= 0.3; return; }
    if (Math.hypot(w.vx[p], w.vy[p]) < 0.25) { this.still += dt; if (this.still > 5) { w.vx[p] = (w.x[p] > 0 ? -1 : 1) * 3; w.vy[p] = (w.y[p] > 0 ? -1 : 1) * 2; this.still = 0; } } else this.still = 0;
    m.tick(dt);
  }

  private shoot(i: number, s: InputSlot): boolean {
    const w = this.w, p = this.puck;
    const dx = w.x[p] - w.x[i], dy = w.y[p] - w.y[i], d = Math.hypot(dx, dy);
    if (d > R_PLAYER + R_PUCK + REACH) return false;
    let ux = dx / (d || 1), uy = dy / (d || 1);
    const sm = Math.hypot(s.sx, s.sy);
    if (s.ux || s.uy) { ux = s.ux; uy = s.uy; }        // aimed: exactly where the right stick pointed
    else if (sm > 0.3) { ux = s.sx / sm * 0.75 + ux * 0.25; uy = s.sy / sm * 0.75 + uy * 0.25; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; }
    w.vx[p] = ux * SHOT_V + w.vx[i] * 0.3; w.vy[p] = uy * SHOT_V + w.vy[i] * 0.3;
    w.vx[i] -= ux * 2; w.vy[i] -= uy * 2;
    this.cd[i] = SHOT_CD; this.shotFlash[i] = 0.2; this.lastTouch = i;
    const sp = Math.hypot(w.vx[p], w.vy[p]);
    if (sp > this.fastest) { this.fastest = sp; this.fastestBy = i; }
    return true;
  }

  result(): Ranking {
    const r = this.match.result();
    const hl: Highlight[] = [];
    const g = this.match.goals;
    let top = -1;
    for (let i = 0; i < this.n; i++) if (g[i] > 0 && (top < 0 || g[i] > g[top])) top = i;
    if (top >= 0) hl.push({ title: 'Torjäger', playerId: this.ids[top], detail: `${g[top]} ${g[top] === 1 ? 'Tor' : 'Tore'}` });
    if (this.fastestBy >= 0) hl.push({ title: 'Raketenschuss', playerId: this.ids[this.fastestBy], detail: `${Math.round(this.fastest * 3.6)} km/h` });
    if (this.match.fastestGoalBy >= 0 && this.match.fastestGoal < 90) hl.push({ title: 'Blitztor', playerId: this.ids[this.match.fastestGoalBy], detail: `${this.match.fastestGoal.toFixed(1)} s nach Anpfiff` });
    return { placements: r.placements, highlights: hl.slice(0, 3) };
  }

  // ------------------------------------------------------------ snapshot
  snapshot(): { k: number; t: number; h: number[]; e: number[] } {
    const n = this.n, e = new Array<number>((n + 1) * STRIDE);
    for (let i = 0, o = 0; i <= n; i++, o += STRIDE) {
      e[o] = qi(this.w.x[i], POS_Q); e[o + 1] = qi(this.w.y[i], POS_Q); e[o + 2] = qi(this.w.vx[i], VEL_Q); e[o + 3] = qi(this.w.vy[i], VEL_Q);
      e[o + 4] = i < n ? (this.shotFlash[i] > 0 ? 1 : 0) : 0;
      e[o + 5] = i < n ? Math.ceil(this.cd[i] * 10) : 0;
    }
    return { k: this.tick, t: this.match.timeLeft(), h: this.match.head(), e };
  }

  // ------------------------------------------------------------ bots
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.idx(id);
    if (i < 0 || this.match.over) return null;
    const b = this.bots[i] ?? (this.bots[i] = { next: 0, sx: 0, sy: 0, a: 0, jit: 0 });
    if (this.match.phase === PAUSE) { b.sx = b.sy = 0; return { x: 0, y: 0 }; }
    if (this.match.time >= b.next || this.tick % 3 === 0 && diff === 3) {
      b.next = this.match.time + (diff === 1 ? 0.45 : diff === 2 ? 0.25 : 0.1);
      this.think(i, b, diff);
    }
    return b.a > 0 ? { x: b.sx, y: b.sy, a: b.a } : { x: b.sx, y: b.sy };
  }

  private think(i: number, b: Bot, diff: 1 | 2 | 3): void {
    const w = this.w, p = this.puck, r = this.rink;
    const t = this.team[i];
    const dir = t === 0 ? 1 : -1;                        // attack direction along x
    const goalX = dir * r.L;
    const px = w.x[p], py = w.y[p], x = w.x[i], y = w.y[i];
    // rank teammates by distance to the puck: nearest attacks, the rest defend / support
    const myD = Math.hypot(px - x, py - y);
    let rank = 0, mates = 0;
    for (let j = 0; j < this.n; j++) { if (j === i || this.team[j] !== t) continue; mates++; if (Math.hypot(px - w.x[j], py - w.y[j]) < myD - 0.01) rank++; }
    const noise = (diff === 1 ? 0.5 : diff === 2 ? 0.2 : 0.06);
    const jit = (this.brng.next() - 0.5) * noise;
    const mag = diff === 1 ? 0.6 : diff === 2 ? 0.85 : 1;
    let tx: number, ty: number, shoot = false, aimX = 0, aimY = 0;
    if (rank === 0 || (mates > 2 && rank === 1 && diff === 3 && myD < 14)) {
      // get behind the puck, then hit it towards the goal
      const gx = goalX - px, gy = ((this.brng.next() - 0.5) * r.goalW * 0.6) - py, gl = Math.hypot(gx, gy) || 1;
      const bx = px - (gx / gl) * 2.4, by = py - (gy / gl) * 2.4;
      const behind = (x - px) * (gx / gl) + (y - py) * (gy / gl) < -0.5;
      if (behind && myD < 6) { tx = px; ty = py; }
      else { tx = bx; ty = by; }
      if (myD < R_PLAYER + R_PUCK + REACH - 0.15 && behind) {
        shoot = true; aimX = gx / gl; aimY = gy / gl;
      }
      if (shoot && this.cd[i] <= 0 && this.brng.next() < (diff === 1 ? 0.3 : diff === 2 ? 0.7 : 0.95)) b.a++;
      else shoot = false;
    } else {
      // defend: stand between the puck and our own goal; the last man guards the line
      const ownX = -dir * r.L, depth = rank >= mates ? 0.16 : 0.45;
      tx = ownX + dir * r.L * depth * 2 + (px - ownX) * 0.15 * (diff === 1 ? 0.5 : 1);
      ty = py * (rank >= mates ? 0.45 : 0.7);
      tx = Math.max(-r.L + 3, Math.min(r.L - 3, tx));
    }
    let dx: number, dy: number;
    if (shoot) { dx = aimX; dy = aimY; } else { dx = tx - x; dy = ty - y; }
    const l = Math.hypot(dx, dy);
    if (l < 1.2 && !shoot) { dx = 0; dy = 0; } else if (l > 0) { dx /= l; dy /= l; }
    const c = Math.cos(jit), s = Math.sin(jit);
    const k = shoot ? 1 : Math.min(1, l / 4) * mag;
    b.sx = Math.round((dx * c - dy * s) * k * 16); b.sy = Math.round((dx * s + dy * c) * k * 16);
  }
}

export { assignTeams };
