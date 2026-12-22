// Shared rules for the "run around together" games (Laser-Tanz, Farbinsel, Falsche Türen): paper figures walk on firm
// ground, bump into each other, have hearts and one action button. Whoever is out keeps playing as a paper ghost.
// Pure and deterministic; every game adds its own floor rules in rules() and its own extras in extra().
import type { GameModule, GameMeta, HostCtx, HostGame, Rng, ClientGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { forkRng } from '../../core/rng';
import { dq, POS_Q, qi, VEL_Q } from './codec';
import { applyInput, newSlot, takeA, type InputSlot } from './input';
import { driveStick, World } from './physics';

export const BODY = 1.5, ACC = 80, MAXV = 11.5, DAMP = 5.5, GHOST_V = 14;
export const OK = 0, DOWN = 1, GHOST = 2, F_STUN = 4, F_SAFE = 8, F_AIR = 16;
export const LAUF_STRIDE = 6; // x y vx vy state cooldown
export const SHOVE_R = 4.8, SHOVE_CD = 1.6;
export const tempo = (speed: 1 | 2 | 3): number => [0.88, 1, 1.14][speed - 1];

export interface LaufSnap { k: number; t: number; e: number[]; h: number[] }

export abstract class LaufGame {
  readonly n: number; readonly w: World; readonly slots: InputSlot[];
  readonly state: number[]; readonly stun: number[]; readonly safe: number[]; readonly air: number[]; readonly cd: number[];
  readonly hearts: number[]; readonly outAt: number[]; readonly downT: number[]; readonly kills: number[];
  readonly lastTouch: number[]; readonly touchT: number[];
  time = 0; tick = 0; over = false;
  protected rng: Rng; protected brng: Rng;
  protected botAt: number[]; protected botX: number[]; protected botY: number[]; protected botA: number[];

  constructor(readonly ids: string[], readonly dur: number, readonly speed: 1 | 2 | 3, seed: number, readonly diff: 1 | 2 | 3, hearts: number) {
    this.n = ids.length; const z = (v = 0) => new Array<number>(this.n).fill(v);
    this.w = new World(this.n); this.slots = ids.map(() => newSlot());
    this.state = z(OK); this.stun = z(); this.safe = z(1); this.air = z(); this.cd = z(); this.hearts = z(hearts); this.outAt = z(-1); this.downT = z(); this.kills = z();
    this.lastTouch = z(-1); this.touchT = z(-9); this.botAt = z(); this.botX = z(); this.botY = z(); this.botA = z();
    this.rng = forkRng(seed, 'rules'); this.brng = forkRng(seed, 'bots');
    for (let i = 0; i < this.n; i++) this.w.add(0, 0, BODY, 1, DAMP, 0.4, 1, 1);
    this.w.onContact = (a, b) => { if (b >= 0) { this.touch(a, b); this.touch(b, a); } };
  }
  protected touch(victim: number, by: number): void { this.lastTouch[victim] = by; this.touchT[victim] = this.time; }
  place(i: number, x: number, y: number): void { this.w.x[i] = x; this.w.y[i] = y; this.w.vx[i] = 0; this.w.vy[i] = 0; }
  idx(id: string): number { return this.ids.indexOf(id); }
  input(id: string, raw: unknown): void { const i = this.idx(id); if (i >= 0 && !this.over) applyInput(this.slots[i], raw); }
  alive(): number[] { const a: number[] = []; for (let i = 0; i < this.n; i++) if (this.state[i] !== GHOST) a.push(i); return a; }

  protected abstract rules(dt: number): void;
  /** Keep a body on the playing field (also used by the prediction on the phone). */
  protected abstract keep(i: number): void;
  protected abstract act(i: number): void;
  /** Top speed on foot. */
  protected top(_i: number): number { return MAXV; }
  protected ghostAct(_i: number): void { /* optional */ }
  protected abstract extra(): object;
  protected abstract think(i: number, diff: 1 | 2 | 3): void;
  abstract result(): Ranking;

  update(dt: number): void {
    if (this.over) return;
    this.time += dt; this.tick++;
    const w = this.w;
    for (let i = 0; i < this.n; i++) {
      const s = this.slots[i], st = this.state[i];
      this.cd[i] = Math.max(0, this.cd[i] - dt); this.stun[i] = Math.max(0, this.stun[i] - dt); this.safe[i] = Math.max(0, this.safe[i] - dt); this.air[i] = Math.max(0, this.air[i] - dt);
      if (st === DOWN) { this.downT[i] += dt; s.pa = 0; continue; }
      if (this.stun[i] > 0) { s.pa = 0; continue; }
      driveStick(w, i, s.sx, s.sy, dt, ACC, st === GHOST ? GHOST_V : this.top(i));
      if (takeA(s) && this.cd[i] <= 0) { if (st === GHOST) this.ghostAct(i); else this.act(i); }
    }
    w.advance(dt);
    for (let i = 0; i < this.n; i++) this.keep(i);
    this.rules(dt);
    if (this.time >= this.dur) this.over = true;
  }

  /** Push everybody nearby away. Returns how many were hit. */
  protected shove(i: number, power = 21, range = SHOVE_R): number {
    const w = this.w; let c = 0; this.cd[i] = SHOVE_CD;
    for (let j = 0; j < this.n; j++) {
      if (j === i || this.state[j] !== OK || this.safe[j] > 0) continue;
      const dx = w.x[j] - w.x[i], dy = w.y[j] - w.y[i], d = Math.hypot(dx, dy); if (d > range || d < 1e-6) continue;
      const k = (power * (1 - d / (range * 2.4))) / d; w.vx[j] += dx * k; w.vy[j] += dy * k; this.stun[j] = Math.max(this.stun[j], 0.2); this.touch(j, i); c++;
    }
    return c;
  }
  /** Take one heart. True when the player is out for good. */
  protected hurt(i: number): boolean {
    this.hearts[i]--;
    const by = this.lastTouch[i]; if (by >= 0 && by !== i && this.time - this.touchT[i] < 1.6) this.kills[by]++;
    if (this.hearts[i] > 0) return false;
    this.outAt[i] = this.time; return true;
  }
  protected toGhost(i: number): void { this.state[i] = GHOST; this.w.group[i] = 0; this.w.hits[i] = 0; this.stun[i] = 0; this.air[i] = 0; this.cd[i] = 1.5; this.slots[i].pa = 0; }

  /** Survival games: hearts left at the end first, then who lasted longest. */
  protected lasted(i: number): number { return this.outAt[i] >= 0 ? Math.round(this.outAt[i] * 10) : Math.round(this.dur * 10) + 10 + this.hearts[i]; }
  protected lastedLabel(i: number): string { const h = this.hearts[i]; return this.outAt[i] >= 0 ? `${Math.round(this.outAt[i])} Sekunden durchgehalten` : `Überlebt mit ${h} ${h === 1 ? 'Herz' : 'Herzen'}`; }

  snapshot(): LaufSnap {
    const e: number[] = [], w = this.w;
    for (let i = 0; i < this.n; i++) e.push(qi(w.x[i], POS_Q), qi(w.y[i], POS_Q), qi(w.vx[i], VEL_Q), qi(w.vy[i], VEL_Q),
      this.state[i] | (this.stun[i] > 0.25 ? F_STUN : 0) | (this.safe[i] > 0 ? F_SAFE : 0) | (this.air[i] > 0 ? F_AIR : 0), Math.ceil(this.cd[i] * 10));
    return { k: this.tick, t: Math.max(0, Math.ceil(this.dur - this.time)), e, h: this.hearts.slice(), ...this.extra() };
  }

  /** Bots think a few times per second and steer towards the point set by think(). */
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.idx(id); if (i < 0 || this.over || this.state[i] === DOWN) return null;
    if (this.time < this.botAt[i]) return null;
    this.botAt[i] = this.time + [0.3, 0.17, 0.1][diff - 1] * (0.8 + this.brng.next() * 0.4);
    this.think(i, diff);
    const m = Math.hypot(this.botX[i], this.botY[i]) || 1, k = Math.min(1, m) / m;
    const o = { x: Math.round(this.botX[i] * k * 16), y: Math.round(this.botY[i] * k * 16) };
    return this.botA[i] > 0 ? { ...o, a: this.botA[i] } : o;
  }
  /** Steer to a point, slow down when close. */
  protected goTo(i: number, x: number, y: number, soft = 1.2): void { this.botX[i] = (x - this.w.x[i]) / soft; this.botY[i] = (y - this.w.y[i]) / soft; }
}

export class LaufHost implements HostGame {
  game!: LaufGame; private running = false;
  constructor(private readonly make: (ctx: HostCtx) => LaufGame) {}
  init(ctx: HostCtx): void { this.game = this.make(ctx); }
  start(): void { this.running = true; }
  input(id: PlayerId, raw: unknown): void { if (this.running) this.game.input(id, raw); }
  update(dt: number): void { if (this.running) this.game.update(dt); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(id: PlayerId, d: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(id, d) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
}
export const laufModule = (meta: GameMeta, make: (ctx: HostCtx, ids: string[]) => LaufGame, client: () => ClientGame): GameModule =>
  ({ meta, createHost: () => new LaufHost((c) => make(c, c.players.map((p) => p.id))), createClient: client });
export const decode = (e: number[], into: Float64Array, n: number): void => {
  for (let i = 0, o = 0; i < n; i++, o += LAUF_STRIDE) { into[o] = dq(e[o], POS_Q); into[o + 1] = dq(e[o + 1], POS_Q); into[o + 2] = dq(e[o + 2], VEL_Q); into[o + 3] = dq(e[o + 3], VEL_Q); into[o + 4] = e[o + 4]; into[o + 5] = e[o + 5] / 10; }
};
