// Lauf-Dschungel – pure, deterministic runner rules. Everything runs on a fixed 60 Hz tick, so the host can replay a player's
// jump/slide actions and get exactly the distance the client saw. No DOM, no Math.sin.

import type { Rng } from '../../core/game-api';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const HZ = 60;
export const DT = 1 / HZ;
export const G = 22;
export const JUMP_V = 9.5;
export const DJUMP_V = 8.2;
export const SLIDE_T = 0.6;
export const STUMBLE_T = 1.2;
export const INVULN_T = 1.5;
export const HALF_W = 0.35;
export const STONE_H = 0.85;
export const FIRST_OBSTACLE = 24;
export const MIN_ACTION_GAP = 3;      // ticks between two actions (50 ms)
export const MAX_ACTIONS = 700;
export const FUTURE_TICKS = 30;       // an action may be stamped this far ahead of the host clock
export const COMMIT_LAG = 10;         // actions older than this many ticks (client flush delay) are final

export const TALL_H = 2.3;            // needs a double jump
export type ObType = 0 | 1 | 2 | 3;   // stone (jump), hanging log (slide), pit (jump), tall pillar (double jump)
export interface Obstacle { x: number; w: number; type: ObType }
export interface Cfg { v0: number; acc: number; vmax: number }

export const cfgFor = (speed: 1 | 2 | 3): Cfg => { const m = [0, 0.92, 1, 1.12][speed]; return { v0: 7 * m, acc: 0.08 * m, vmax: 12 * m }; };
export const baseSpeed = (c: Cfg, t: number): number => Math.min(c.vmax, c.v0 + c.acc * t);
/** Largest distance anybody can have covered after `t` seconds (no stumble, never slower than the base curve). */
export function maxDistance(c: Cfg, t: number): number {
  const tc = (c.vmax - c.v0) / c.acc;
  return t <= tc ? c.v0 * t + 0.5 * c.acc * t * t : c.v0 * tc + 0.5 * c.acc * tc * tc + c.vmax * (t - tc);
}

/** Identical level for everyone: obstacles along the track, spaced so a human can always react. */
export function makeObstacles(rng: Rng, difficulty: 1 | 2 | 3, cfg: Cfg, maxX = 1600): Obstacle[] {
  const out: Obstacle[] = [];
  const spread = [0, 0.8, 0.45, 0.3][difficulty], pairP = [0, 0.15, 0.3, 0.45][difficulty], tallP = [0, 0.08, 0.16, 0.22][difficulty];
  let x = FIRST_OBSTACLE;
  while (x < maxX) {
    const r = rng.next(), wr = rng.next(), gr = rng.next(), pr = rng.next();
    const type: ObType = r < tallP && x > 60 ? 3 : r < 0.42 ? 0 : r < 0.74 ? 1 : 2;
    const w = type === 0 ? 0.9 : type === 1 ? 1.0 : type === 3 ? 0.8 : 2.2 + wr * 1.2;
    out.push({ x, w, type });
    const v = Math.min(cfg.vmax, Math.sqrt(cfg.v0 * cfg.v0 + 2 * cfg.acc * x));
    const minGap = v * 0.87 + 2.5 + (type === 2 ? w * 0.5 : type === 3 ? v * 0.45 : 0);
    x += w + minGap + (pr < pairP ? 0 : gr * v * spread);
  }
  return out;
}

/** Distance to the obstacle at which a flawless runner acts at speed `v`. */
export const actDistance = (type: ObType, v: number): number => (type === 1 ? 0.3 * v - 0.5 : type === 3 ? 0.52 * v : 0.365 * v - 0.45);
/** Right moment for the second jump: near the top of the first one. */
export const wantsSecondJump = (s: Sim): boolean => s.y > 1.5 && s.vy < 2.4 && s.vy > -1 && !s.air2 && s.stumble <= 0;

export interface Sim { pace: number; tick: number; x: number; y: number; vy: number; slide: number; stumble: number; inv: number; crashes: number; air2: boolean; oi: number; jumps: number; slides: number }
export const newSim = (): Sim => ({ pace: 1, tick: 0, x: 0, y: 0, vy: 0, slide: 0, stumble: 0, inv: 0, crashes: 0, air2: false, oi: 0, jumps: 0, slides: 0 });
export const cloneSim = (s: Sim): Sim => ({ ...s });
export const simSpeed = (s: Sim, c: Cfg): number => baseSpeed(c, s.tick * DT) * s.pace * (s.stumble > 0 ? 0.2 + 0.8 * (1 - s.stumble / STUMBLE_T) : 1);

export const ACT_JUMP = 1, ACT_SLIDE = 2;

/** Advance one tick. `act` = 0 none, 1 jump, 2 slide. Returns true when the runner crashed on this tick. */
export function stepSim(s: Sim, obs: Obstacle[], c: Cfg, act: number): boolean {
  if (act === ACT_JUMP) {
    if (s.y <= 0 && s.vy <= 0) { s.vy = JUMP_V; s.y = 1e-6; s.air2 = false; s.jumps++; }
    else if (!s.air2) { s.vy = DJUMP_V; s.air2 = true; s.jumps++; }
  } else if (act === ACT_SLIDE) { s.slide = SLIDE_T; s.slides++; if (s.y > 0) s.vy = Math.min(s.vy, -14); }
  s.x += simSpeed(s, c) * DT;
  if (s.y > 0 || s.vy > 0) {
    s.vy -= G * DT; s.y += s.vy * DT;
    if (s.y <= 0) { s.y = 0; s.vy = 0; s.air2 = false; }
  }
  if (s.pace < 1) s.pace = Math.min(1, s.pace + 0.05 * DT);
  if (s.slide > 0) s.slide -= DT;
  if (s.stumble > 0) s.stumble -= DT;
  if (s.inv > 0) s.inv -= DT;
  while (s.oi < obs.length && obs[s.oi].x + obs[s.oi].w + 1 < s.x) s.oi++;
  let crashed = false;
  if (s.inv <= 0) {
    for (let i = s.oi; i < obs.length && obs[i].x - 1 < s.x; i++) {
      const o = obs[i];
      let hit = false;
      if (o.type === 0) hit = s.x > o.x - HALF_W && s.x < o.x + o.w + HALF_W && s.y < STONE_H;
      else if (o.type === 1) hit = s.x > o.x - HALF_W && s.x < o.x + o.w + HALF_W && !(s.slide > 0 && s.y < 0.2);
      else if (o.type === 3) hit = s.x > o.x - HALF_W && s.x < o.x + o.w + HALF_W && s.y < TALL_H;
      else hit = s.x > o.x + 0.2 && s.x < o.x + o.w - 0.2 && s.y < 0.3;
      if (hit) { crashed = true; break; }
    }
    if (crashed) { s.stumble = STUMBLE_T; s.inv = INVULN_T; s.crashes++; s.pace = Math.max(0.55, s.pace - 0.15); s.slide = 0; if (s.y > 0.3) s.vy = Math.min(s.vy, 0); }
  }
  s.tick++;
  return crashed;
}

/** Actions are `tick * 4 + kind`. Returns the list or null when malformed/too fast/not ordered. */
export function parseActions(a: unknown): number[] | null {
  if (!Array.isArray(a) || a.length > MAX_ACTIONS) return null;
  let prev = -1000;
  for (const v of a) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 4 * 60 * 3600) return null;
    const k = v & 3, tick = v >> 2;
    if (k !== ACT_JUMP && k !== ACT_SLIDE) return null;
    if (tick - prev < MIN_ACTION_GAP) return null;
    prev = tick;
  }
  return a as number[];
}

export interface Report { a: number[]; k: number }
export function parseReport(input: unknown): Report | null {
  if (typeof input !== 'object' || input === null) return null;
  const { a, k } = input as { a?: unknown; k?: unknown };
  const acts = parseActions(a);
  if (!acts || typeof k !== 'number' || !Number.isFinite(k) || k < 0) return null;
  return { a: acts, k: Math.floor(k) };
}

/** Full replay (tests / reference): run `ticks` ticks applying the actions. */
export function replay(acts: number[], obs: Obstacle[], c: Cfg, ticks: number): Sim {
  const s = newSim(); let i = 0;
  while (s.tick < ticks) {
    let act = 0;
    while (i < acts.length && acts[i] >> 2 < s.tick) i++;
    if (i < acts.length && acts[i] >> 2 === s.tick) act = acts[i++] & 3;
    stepSim(s, obs, c, act);
  }
  return s;
}

const gauss = (rng: Rng): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng.next()))) * Math.cos(6.283185307179586 * rng.next());

interface Slot { sim: Sim; acts: number[]; committed: number; ai: number; lastK: number }
interface Bot { sim: Sim; acts: number[]; plan: { oi: number; d: number; skip: boolean } | null; sent: number; lastSent: number }

export class RunGame {
  readonly slots: Record<PlayerId, Slot> = {};
  private bots: Record<PlayerId, Bot> = {};
  readonly endTick: number;
  constructor(readonly ids: PlayerId[], readonly durationSec: number, readonly obs: Obstacle[], readonly cfg: Cfg, private botRng: Rng) {
    this.endTick = Math.round(durationSec * HZ);
    for (const id of ids) this.slots[id] = { sim: newSim(), acts: [], committed: 0, ai: 0, lastK: 0 };
  }

  /** Move the authoritative sim of `id` forward to `tick`, applying the accepted actions. */
  private advance(sl: Slot, tick: number): void {
    const to = Math.min(tick, this.endTick);
    while (sl.sim.tick < to) {
      let act = 0;
      while (sl.ai < sl.acts.length && sl.acts[sl.ai] >> 2 < sl.sim.tick) sl.ai++;
      if (sl.ai < sl.acts.length && sl.acts[sl.ai] >> 2 === sl.sim.tick) act = sl.acts[sl.ai++] & 3;
      stepSim(sl.sim, this.obs, this.cfg, act);
    }
  }

  /** Cumulative action list + the client's tick. Actions must be new (not before the committed tick), ordered, and not from the future. */
  apply(id: PlayerId, input: unknown, hostTick: number): void {
    const sl = this.slots[id], r = parseReport(input);
    if (!sl || !r) return;
    // the stored prefix may not change
    for (let i = 0; i < Math.min(sl.acts.length, r.a.length); i++) if (sl.acts[i] !== r.a[i]) return;
    const maxTick = Math.min(hostTick + FUTURE_TICKS, this.endTick);
    for (let i = sl.acts.length; i < r.a.length; i++) {
      const tick = r.a[i] >> 2;
      if (tick > maxTick || tick < sl.sim.tick) break;           // future, or before what is already final
      sl.acts.push(r.a[i]);
    }
    const k = Math.min(r.k, maxTick);
    sl.lastK = Math.max(sl.lastK, k);
    this.advance(sl, sl.lastK - COMMIT_LAG);
  }

  /** Position shown to the others: committed state projected to the host clock (never beyond the speed curve). */
  shownX(id: PlayerId, hostTick: number): number {
    const sl = this.slots[id];
    const ahead = Math.max(0, Math.min(60, hostTick - sl.sim.tick));
    return Math.min(sl.sim.x + simSpeed(sl.sim, this.cfg) * ahead * DT, maxDistance(this.cfg, hostTick * DT + 1.5));
  }

  snapshot(hostTick: number): { x: number[]; s: number } {
    let s = 0;
    this.ids.forEach((id, i) => { if (this.slots[id].sim.stumble > 0) s |= 1 << i; });
    return { x: this.ids.map((id) => Math.round(this.shownX(id, hostTick) * 10)), s };
  }

  // ---- bots: own sim, reaction noise per difficulty; reports go through the same validation as human input
  botReport(id: PlayerId, difficulty: 1 | 2 | 3, hostTick: number): Report | null {
    const b = (this.bots[id] ??= { sim: newSim(), acts: [], plan: null, sent: 0, lastSent: 0 });
    const s = b.sim, c = this.cfg;
    const sigma = [0, 1.0, 0.5, 0.16][difficulty], miss = [0, 0.4, 0.14, 0.02][difficulty];
    let guard = 0;
    while (s.tick < hostTick && s.tick < this.endTick && guard++ < 6) {
      let act = 0;
      while (s.oi < this.obs.length && this.obs[s.oi].x + this.obs[s.oi].w + 0.5 < s.x) s.oi++;
      const o = this.obs[s.oi];
      if (o) {
        const v = simSpeed(s, c);
        if (!b.plan || b.plan.oi !== s.oi) {
          const ideal = actDistance(o.type, v);
          b.plan = { oi: s.oi, d: Math.max(0.4, ideal + gauss(this.botRng) * sigma), skip: this.botRng.next() < miss };
        }
        if (o.type === 3 && b.plan.skip && wantsSecondJump(s)) act = ACT_JUMP;
        else if (!b.plan.skip && o.x - s.x <= b.plan.d && o.x - s.x > -0.2 && s.stumble <= 0) {
          act = o.type === 1 ? ACT_SLIDE : ACT_JUMP;
          const last = b.acts.length ? b.acts[b.acts.length - 1] >> 2 : -10;
          if (s.tick - last < MIN_ACTION_GAP) act = 0; else b.plan.skip = true;
        }
      }
      if (act) b.acts.push(s.tick * 4 + act);
      stepSim(s, this.obs, c, act);
    }
    if (b.acts.length === b.sent && hostTick - b.lastSent < 15) return null;
    b.sent = b.acts.length; b.lastSent = hostTick;
    return { a: b.acts, k: s.tick };
  }

  /** Authoritative end state: replay every accepted action to the end of the round. */
  finish(): void { for (const id of this.ids) this.advance(this.slots[id], this.endTick); }

  /** Final state of every player computed on copies: no game state changes (safe to call during play). */
  private finalSims(): Record<PlayerId, Sim> {
    const out: Record<PlayerId, Sim> = {};
    for (const id of this.ids) {
      const sl = this.slots[id], sim = { ...sl.sim }; let ai = sl.ai;
      while (sim.tick < this.endTick) {
        let act = 0;
        while (ai < sl.acts.length && sl.acts[ai] >> 2 < sim.tick) ai++;
        if (ai < sl.acts.length && sl.acts[ai] >> 2 === sim.tick) act = sl.acts[ai++] & 3;
        stepSim(sim, this.obs, this.cfg, act);
      }
      out[id] = sim;
    }
    return out;
  }

  result(): Ranking {
    const sims = this.finalSims();
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = Math.floor(sims[id].x);
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    const top = placements[0];
    if (top) hl.push({ title: 'Weitester Lauf', playerId: top.playerId, detail: `${top.score} m` });
    const clean = this.ids.filter((id) => sims[id].x > 150).sort((a, b) => sims[a].crashes - sims[b].crashes || sims[b].x - sims[a].x)[0];
    if (clean && this.ids.length > 1) hl.push({ title: sims[clean].crashes === 0 ? 'Ohne Stolperer' : 'Wenigste Stolperer', playerId: clean, detail: `${sims[clean].crashes}× gestolpert` });
    const clumsy = [...this.ids].sort((a, b) => sims[b].crashes - sims[a].crashes)[0];
    if (clumsy && sims[clumsy].crashes >= 3 && clumsy !== clean && this.ids.length > 1) hl.push({ title: 'Stolper-König', playerId: clumsy, detail: `${sims[clumsy].crashes}× gestolpert` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
