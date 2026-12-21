// Papierflieger – pure, deterministic glider rules on a fixed 60 Hz tick. The host replays every player's press/release
// list with the same code and gets exactly the flight the client saw. No DOM, no Math.sin (results must match on all phones).
import type { Rng } from '../../core/game-api';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const HZ = 60, DT = 1 / HZ;
export const TOP = 12;                 // ceiling in units; the ground is 0
export const V_MIN = 3, V_MAX = 19;
export const START_Y = 7, START_V = 11;
export const FIRST_ITEM = 26;
export const STAR_R = 1.15, RING_H = 1.75, STORM_R = 1.35;
export const STUN_T = 0.7, INVULN_T = 1.6, BOOST_T = 1.1;
export const LEVEL_TICKS = 90;
export const BOUNCE_V = 3.5, GUST_T = 0.65; // touching the meadow costs speed, a gust gives height back: nobody gets stuck down there
export const MIN_GAP = 3;              // ticks between two changes (50 ms)
export const MAX_ACTIONS = 900;
export const FUTURE_TICKS = 30, COMMIT_LAG = 10;

/** 0 star, 1 ring (boost), 2 storm cloud, 3 updraft (column, `w` wide). */
export type Kind = 0 | 1 | 2 | 3;
export interface Item { k: Kind; x: number; y: number; w: number }
export interface Cfg { cruise: number }
export const cfgFor = (speed: 1 | 2 | 3): Cfg => ({ cruise: [0, 8.6, 9.6, 10.8][speed] });

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** The same course for everyone, sorted by x. Storm clouds always leave a gap of at least 4.5 units above or below. */
export function makeCourse(rng: Rng, difficulty: 1 | 2 | 3, maxX = 1300): Item[] {
  const out: Item[] = [], storms = [0, 0.26, 0.42, 0.56][difficulty];
  let x = FIRST_ITEM, y = START_Y, lastStorm = false;
  while (x < maxX) {
    const r = rng.next(), a = rng.next(), b = rng.next();
    if (r < storms && !lastStorm) {
      const cy = 2.6 + a * 6.8; out.push({ k: 2, x, y: cy, w: STORM_R });
      const free = cy > TOP / 2 ? cy - 4.2 : cy + 4.2;                    // a star shows the open way
      out.push({ k: 0, x: x + 0.1, y: free, w: STAR_R }); y = free; x += 10 + b * 5; lastStorm = true;
    } else if (r < storms + 0.16) { out.push({ k: 3, x, y: 0, w: 5 + b * 2 }); x += 10 + b * 4; lastStorm = false; }
    else if (r < storms + 0.32) { y = clamp(y + (a - 0.5) * 7, 2.6, 9.4); out.push({ k: 1, x, y, w: RING_H }); x += 10 + b * 6; lastStorm = false; }
    else {                                                                  // five stars on an arc
      const up = a < 0.5 ? 1 : -1, y0 = clamp(y, 3.5, 8.5);
      for (let i = 0; i < 5; i++) out.push({ k: 0, x: x + i * 2.4, y: y0 + up * (1 - ((i - 2) * (i - 2)) / 4) * 2, w: STAR_R });
      y = y0; x += 17 + b * 5; lastStorm = false;
    }
  }
  return out.sort((p, q) => p.x - q.x);
}

/** `hold`: 1 pressed, 0 let go, -1 not touched yet (the plane glides level for the first moments). */
export interface Sim { tick: number; x: number; y: number; vx: number; vy: number; nose: number; hold: number; stun: number; inv: number; boost: number; gust: number; oi: number; got: number; stars: number; rings: number; hits: number; bumps: number }
export const newSim = (): Sim => ({ tick: 0, x: 0, y: START_Y, vx: START_V, vy: 0, nose: 0, hold: -1, stun: 0, inv: 0, boost: 0, gust: 0, oi: 0, got: 0, stars: 0, rings: 0, hits: 0, bumps: 0 });

export const EV_STAR = 1, EV_RING = 2, EV_STORM = 4, EV_GROUND = 8, EV_LIFT = 16;

/** Advance one tick, returns what happened (EV_* bits). Holding lifts the nose: height for speed. Letting go dives: speed for height. */
export function stepSim(s: Sim, items: Item[], c: Cfg): number {
  let ev = 0;
  const pull = s.stun > 0 ? -0.6 : s.hold > 0 ? 1 : s.hold < 0 && s.tick < LEVEL_TICKS ? 0 : -1;
  s.nose += clamp(pull - s.nose, -4.2 * DT, 4.2 * DT);
  const lift = clamp((s.vx - 4) / 6, 0, 1);                                // too slow: the paper stalls and sinks
  let vyT = s.nose > 0 ? s.nose * 6.6 * lift - (1 - lift) * 3.5 : s.nose * 6.2;
  if (s.gust > 0) { vyT = Math.max(vyT, 0) + 6; s.gust -= DT; }
  // look at everything near the nose; `got` remembers which of the next 30 items are used up
  while (s.oi < items.length && items[s.oi].x + 8 < s.x) { s.oi++; s.got >>>= 1; }
  for (let i = s.oi, n = 0; i < items.length && n < 30 && items[i].x - 2 < s.x; i++, n++) {
    const it = items[i], dx = s.x - it.x, dy = s.y - it.y;
    if (it.k === 3) { if (dx > 0 && dx < it.w) { vyT += 6.5; s.vx += 2.2 * DT; ev |= EV_LIFT; } continue; }
    if (s.got & (1 << n)) continue;
    if (it.k === 0) { if (dx * dx + dy * dy < STAR_R * STAR_R) { s.got |= 1 << n; s.stars++; s.vx += 0.7; ev |= EV_STAR; } }
    else if (it.k === 1) { if (dx > 0 && dx < 0.8 && dy < RING_H && dy > -RING_H) { s.got |= 1 << n; s.rings++; s.vx += 4; s.boost = BOOST_T; ev |= EV_RING; } }
    else if (s.inv <= 0 && dx * dx + dy * dy < (STORM_R + 0.35) * (STORM_R + 0.35)) { s.got |= 1 << n; s.hits++; s.vx *= 0.45; s.stun = STUN_T; s.inv = INVULN_T; s.boost = 0; ev |= EV_STORM; }
  }
  s.vx += (s.nose > 0 ? -s.nose * 4.6 : -s.nose * 4.2) * DT;
  s.vx += (c.cruise - s.vx) * (s.boost > 0 ? 0.12 : s.vx < c.cruise * 0.7 ? 0.6 : 0.42) * DT;
  s.vx = clamp(s.vx, V_MIN, V_MAX);
  s.vy += (vyT - s.vy) * 6 * DT;
  s.x += s.vx * DT; s.y += s.vy * DT;
  if (s.y > TOP) { s.y = TOP; if (s.vy > 0) s.vy = 0; s.nose = Math.min(s.nose, 0); }
  if (s.y < 0) { s.y = 0; s.vy = 6; s.nose = 0.6; s.gust = GUST_T; s.vx = BOUNCE_V; s.bumps++; ev |= EV_GROUND; }
  if (s.stun > 0) s.stun -= DT;
  if (s.inv > 0) s.inv -= DT;
  if (s.boost > 0) s.boost -= DT;
  s.tick++;
  return ev;
}

/** Changes are `tick * 2 + hold`: strictly alternating (press, release, …) and at least MIN_GAP ticks apart. Null when malformed. */
export function parseActions(a: unknown): number[] | null {
  if (!Array.isArray(a) || a.length > MAX_ACTIONS) return null;
  let prev = -1000;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 2 * HZ * 3600) return null;
    if ((v & 1) !== (i & 1 ? 0 : 1) || (v >> 1) - prev < MIN_GAP) return null;
    prev = v >> 1;
  }
  return a as number[];
}
export interface Report { a: number[]; k: number }
export function parseReport(input: unknown): Report | null {
  if (typeof input !== 'object' || input === null) return null;
  const { a, k } = input as { a?: unknown; k?: unknown }, acts = parseActions(a);
  return acts && typeof k === 'number' && Number.isFinite(k) && k >= 0 ? { a: acts, k: Math.floor(k) } : null;
}

/** Runs `s` up to `ticks`, applying the changes from index `ai`. Returns the next index. */
export function run(s: Sim, acts: number[], ai: number, items: Item[], c: Cfg, ticks: number): number {
  while (s.tick < ticks) {
    while (ai < acts.length && acts[ai] >> 1 <= s.tick) s.hold = acts[ai++] & 1;
    stepSim(s, items, c);
  }
  return ai;
}

const gauss = (rng: Rng): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng.next()))) * Math.cos(6.283185307179586 * rng.next());

/** Where a pilot wants to be: round the next storm cloud, otherwise through the next ring or star. */
export function aim(s: Sim, items: Item[], look: number): { i: number; y: number } {
  let goal = -1, gy = 6.4;
  for (let i = s.oi, n = 0; i < items.length && n < 30 && items[i].x < s.x + look; i++, n++) {
    const it = items[i]; if (it.x < s.x || s.got & (1 << n)) continue;
    if (it.k === 2) { const up = it.y < 4.4 ? true : it.y > 7.6 ? false : s.y > it.y; return { i, y: up ? Math.min(TOP - 0.5, it.y + 3) : Math.max(1.2, it.y - 3) }; }
    if (goal < 0 && it.k !== 3) { goal = i; gy = it.y; }
  }
  return { i: goal, y: gy };
}

interface Slot { sim: Sim; acts: number[]; ai: number; lastK: number }
interface Bot { sim: Sim; acts: number[]; goal: number; off: number; next: number; sent: number; lastSent: number }

export class FlyGame {
  readonly slots: Record<PlayerId, Slot> = {};
  private bots: Record<PlayerId, Bot> = {};
  readonly endTick: number;
  constructor(readonly ids: PlayerId[], durationSec: number, readonly items: Item[], readonly cfg: Cfg, private botRng: Rng) {
    this.endTick = Math.round(durationSec * HZ);
    for (const id of ids) this.slots[id] = { sim: newSim(), acts: [], ai: 0, lastK: 0 };
  }
  private advance(sl: Slot, tick: number): void { sl.ai = run(sl.sim, sl.acts, sl.ai, this.items, this.cfg, Math.min(tick, this.endTick)); }

  /** Cumulative list + the client's tick. The stored part may not change; new changes may not lie in the past or the future. */
  apply(id: PlayerId, input: unknown, hostTick: number): void {
    const sl = this.slots[id], r = parseReport(input);
    if (!sl || !r) return;
    for (let i = 0; i < Math.min(sl.acts.length, r.a.length); i++) if (sl.acts[i] !== r.a[i]) return;
    const maxTick = Math.min(hostTick + FUTURE_TICKS, this.endTick);
    for (let i = sl.acts.length; i < r.a.length; i++) {
      const tick = r.a[i] >> 1;
      if (tick > maxTick || tick < sl.sim.tick) break;
      sl.acts.push(r.a[i]);
    }
    sl.lastK = Math.max(sl.lastK, Math.min(r.k, maxTick));
    this.advance(sl, sl.lastK - COMMIT_LAG);
  }

  /** x*10, y*10 and flags (1 stunned, 2 boosting) per player, moved forward to the host clock. */
  snapshot(hostTick: number): { p: number[] } {
    const p: number[] = [];
    for (const id of this.ids) {
      const s = this.slots[id].sim, ahead = clamp(Math.min(hostTick, this.endTick) - s.tick, 0, 45) * DT;
      p.push(Math.round((s.x + s.vx * ahead) * 10), Math.round(clamp(s.y + s.vy * Math.min(ahead, 0.25), 0, TOP) * 10), (s.stun > 0 ? 1 : 0) | (s.boost > 0 ? 2 : 0));
    }
    return { p };
  }

  /** Bots fly their own sim with aiming error and reaction time; their reports pass the same checks as human input. */
  botReport(id: PlayerId, difficulty: 1 | 2 | 3, hostTick: number): Report | null {
    const b = (this.bots[id] ??= { sim: newSim(), acts: [], goal: -2, off: 0, next: 0, sent: 0, lastSent: 0 }), s = b.sim;
    const sigma = [0, 2.6, 1.3, 0.35][difficulty], react = [0, 17, 10, 5][difficulty], look = [0, 9, 12, 15][difficulty];
    for (let guard = 0; s.tick < hostTick && s.tick < this.endTick && guard < 6; guard++) {
      if (s.tick >= b.next) {
        b.next = s.tick + react;
        const a = aim(s, this.items, look);
        if (a.i !== b.goal) { b.goal = a.i; b.off = gauss(this.botRng) * sigma; }
        const want = s.y + s.vy * 0.3 < clamp(a.y + b.off, 0.9, TOP - 0.6) && s.vx > 5.2 ? 1 : 0;
        if (want !== Math.max(0, s.hold) && b.acts.length < MAX_ACTIONS) { b.acts.push(s.tick * 2 + want); s.hold = want; }
      }
      stepSim(s, this.items, this.cfg);
    }
    if (b.acts.length === b.sent && hostTick - b.lastSent < 15) return null;
    b.sent = b.acts.length; b.lastSent = hostTick;
    return { a: b.acts.slice(), k: s.tick };
  }

  /** Final flight of everybody on copies, so the live ranking may ask during play. */
  private finals(): Record<PlayerId, Sim> {
    const out: Record<PlayerId, Sim> = {};
    for (const id of this.ids) { const sl = this.slots[id], s = { ...sl.sim }; run(s, sl.acts, sl.ai, this.items, this.cfg, this.endTick); out[id] = s; }
    return out;
  }
  result(): Ranking {
    const f = this.finals(), scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = Math.floor(f[id].x);
    const placements = rankByScore(scores, true).map((p) => ({ ...p, label: `${p.score} m` })), hl: Highlight[] = [];
    if (placements[0]) hl.push({ title: 'Weitester Flug', playerId: placements[0].playerId, detail: `${placements[0].score} m` });
    const by = (k: 'stars' | 'rings' | 'hits') => [...this.ids].sort((a, b) => f[b][k] - f[a][k])[0];
    const st = by('stars'), hi = by('hits');
    if (st && f[st].stars > 0) hl.push({ title: 'Sternensammler', playerId: st, detail: `${f[st].stars} Sterne` });
    if (hi && f[hi].hits >= 2) hl.push({ title: 'Gewitterflieger', playerId: hi, detail: `${f[hi].hits}× in der Wolke` });
    return { placements, highlights: hl };
  }
}
