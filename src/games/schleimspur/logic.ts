// Schleimspur: pure, deterministic rules (no DOM) for a free-steering worm arena with up to 12 worms.
//
// RULES
//  * Square meadow, side = 44 + 4 * players units (1 unit = width of a worm): several screens large, the camera follows.
//  * Joystick: the head turns towards the stick with a limited turn rate; without input it keeps going straight.
//  * Boost (hold): BOOST times faster while the energy lasts; energy refills by itself and with every gem.
//  * Gems make the worm longer. Power-ups (POWER): turbo (free boost), magnet, ghost (pass through everything), feast.
//  * Your own body is harmless. The wall, another worm's body or a head-on crash is deadly. The body's owner gets +5.
//  * Crashed worms drop gems and return after 3 s with 2 s of ghost mode. Penalty -5 (the total never drops below 0).
//  * SCORE = whole seconds survived + 5 * gems + 5 * kills - 5 * deaths (>= 0).
//
// NETWORK MODEL: the head leaves a path node every NODE units, numbered from birth. Snapshots carry the head and the
// nodes of the last REDUNDANCY_S (survives lost packets), every KEYFRAME_S all nodes of the body. See `decode`.

import { createRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
export { rankByScore }; // shared helper (ties share a place)

export const NODE = 1;
export const START_LEN = 5;
export const GROW = 1.5;
export const MAX_LEN = 60;
export const RESPAWN_S = 3;
export const INVULN_S = 2;
export const REDUNDANCY_S = 0.5;
export const KEYFRAME_S = 2.5;
export const POINTS = { pickup: 5, kill: 5, death: 5 };
export const MAX_PICKUPS = 50;
export const TURN_RATE = 5.2;        // rad/s
export const BOOST = 1.75;
export const BOOST_USE = 0.45;       // energy per second (full tank = 1)
export const BOOST_FILL = 0.14;
export const BOOST_GEM = 0.12;
export const BOOST_MIN = 0.15;       // needed to start boosting again after running dry
export const HEAD_R = 0.45;          // forgiving: a little smaller than the drawn head
export const BODY_R = 0.45;
export const EAT_R = 1.25;
export const MAGNET_R = 5;
export const POWER = { turbo: 0, magnet: 1, ghost: 2, feast: 3 } as const;
export const POWER_S = [3.5, 7, 4, 0];
const Q = 4;                         // wire resolution of nodes: 1/4 unit
export const HQ = 20;                // wire resolution of heads: 1/20 unit

/** Gems kept on the map (what crashed worms drop comes on top). */
export const pickupCount = (players: number): number => 14 + 2 * players;
export const itemCount = (players: number): number => 4 + Math.ceil(players / 2);
export const arenaSize = (players: number): number => 44 + 4 * Math.max(1, players);
/** Units per second; `progress` 0..1 of the round (the game gets a bit faster). */
export const baseSpeed = (speed: 1 | 2 | 3, progress: number, diff: 1 | 2 | 3 = 2): number => [5.8, 7, 8.2][speed - 1] * [0.86, 1, 1.16][diff - 1] * (1 + 0.2 * Math.min(1, Math.max(0, progress)));
export const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
/** Turn `a` towards the stick direction; same rule on host and client. */
export function steer(a: number, sx: number, sy: number, dt: number): number {
  if (Math.hypot(sx, sy) < 0.25) return a;
  const d = wrap(Math.atan2(sy, sx) - a), m = TURN_RATE * dt;
  return wrap(a + Math.max(-m, Math.min(m, d)));
}

export interface Worm {
  id: PlayerId;
  alive: boolean;
  x: number; y: number; a: number;   // head
  sx: number; sy: number; hold: boolean; // input
  boosting: boolean; dry: boolean; energy: number;
  len: number;
  dist: number;                      // way travelled in this life (starts at START_LEN)
  nodes: number[];                   // x, y pairs, oldest first
  nTimes: number[];
  n0: number;                        // number of the first node kept; node k lies at distance k * NODE
  gen: number;
  invuln: number; turbo: number; magnet: number;
  respawnAt: number; bornAt: number;
  pickups: number; kills: number; deaths: number; surv: number; maxLen: number; bestLife: number;
}
export interface Input { x: number; y: number; b?: number }
interface BotMind { next: number; out: Input }

export class SchleimGame {
  readonly size: number;
  readonly worms: Worm[];
  readonly byId = new Map<PlayerId, Worm>();
  /** Cell index of every gem. */
  pickups: number[] = [];
  items: { c: number; k: number }[] = [];
  elapsed = 0;
  private rng: Rng;
  private botRng: Rng;
  private lastKey = -99;
  private minds: BotMind[];

  constructor(readonly ids: PlayerId[], readonly durationSec: number, readonly speed: 1 | 2 | 3, seed: number, readonly diff: 1 | 2 | 3 = 2) {
    this.size = arenaSize(ids.length);
    this.rng = createRng(seed >>> 0);
    this.botRng = createRng((seed ^ 0x51ed270b) >>> 0);
    this.minds = ids.map(() => ({ next: 0, out: { x: 0, y: 0 } }));
    this.worms = ids.map((id) => ({
      id, alive: false, x: 0, y: 0, a: 0, sx: 0, sy: 0, hold: false, boosting: false, dry: false, energy: 1, len: START_LEN, dist: 0, nodes: [], nTimes: [], n0: 0, gen: 0,
      invuln: 0, turbo: 0, magnet: 0, respawnAt: 0, bornAt: 0, pickups: 0, kills: 0, deaths: 0, surv: 0, maxLen: START_LEN, bestLife: 0,
    }));
    const c = (this.size - 1) / 2, rad = this.size * 0.34;
    this.worms.forEach((w, i) => {
      this.byId.set(w.id, w);
      const a = (i / ids.length) * Math.PI * 2 - Math.PI / 2;
      this.place(w, c + Math.cos(a) * rad, c + Math.sin(a) * rad, wrap(a + Math.PI), 1.5);
    });
    for (let i = 0; i < pickupCount(ids.length); i++) this.spawnPickup();
    for (let i = 0; i < itemCount(ids.length); i++) this.spawnItem();
  }

  get over(): boolean { return this.elapsed >= this.durationSec; }

  /** Put a worm on the map: head at x/y, body straight behind it. */
  place(w: Worm, x: number, y: number, a: number, invuln: number, len = START_LEN): void {
    Object.assign(w, { alive: true, x, y, a, len, invuln, turbo: 0, magnet: 0, energy: 1, boosting: false, dry: false, dist: Math.ceil(len) * NODE, n0: 0, nodes: [], nTimes: [], bornAt: this.elapsed });
    w.gen++;
    for (let k = Math.ceil(len); k >= 0; k--) { w.nodes.push(this.clamp(x - Math.cos(a) * k), this.clamp(y - Math.sin(a) * k)); w.nTimes.push(this.elapsed); }
  }
  private clamp(v: number): number { return Math.max(0, Math.min(this.size - 1, v)); }

  /** Input `{ x, y: -16..16, b: 0|1 }`. Returns false (and changes nothing) for junk. */
  input(id: PlayerId, raw: unknown): boolean {
    const w = this.byId.get(id);
    if (!w || this.over || typeof raw !== 'object' || raw === null) return false;
    const m = raw as { x?: unknown; y?: unknown; b?: unknown };
    if (!Number.isInteger(m.x) || !Number.isInteger(m.y)) return false;
    const x = Math.max(-16, Math.min(16, m.x as number)) / 16, y = Math.max(-16, Math.min(16, m.y as number)) / 16;
    w.sx = x; w.sy = y; w.hold = m.b === 1;
    return true;
  }

  update(dt: number): void {
    if (this.over) return;
    this.elapsed += dt;
    const base = baseSpeed(this.speed, this.elapsed / this.durationSec, this.diff);
    for (const w of this.worms) {
      if (!w.alive) { if (this.elapsed >= w.respawnAt) this.respawn(w); continue; }
      w.surv += dt;
      w.turbo = Math.max(0, w.turbo - dt); w.magnet = Math.max(0, w.magnet - dt); w.invuln = Math.max(0, w.invuln - dt);
      if (w.dry && (!w.hold || w.energy >= BOOST_MIN * 2)) w.dry = false;
      const paid = w.hold && !w.dry && w.turbo <= 0 && w.energy > (w.boosting ? 0 : BOOST_MIN);
      w.boosting = paid || w.turbo > 0;
      w.energy = Math.max(0, Math.min(1, w.energy + (paid ? -BOOST_USE : BOOST_FILL * [1.6, 1, 0.6][this.diff - 1]) * dt));
      if (paid && w.energy <= 0) w.dry = true;
      w.a = steer(w.a, w.sx, w.sy, dt);
      const step = base * (w.boosting ? BOOST : 1) * dt;
      w.x += Math.cos(w.a) * step; w.y += Math.sin(w.a) * step; w.dist += step;
      if (w.invuln > 0) { w.x = this.clamp(w.x); w.y = this.clamp(w.y); }
      while ((w.n0 + w.nTimes.length) * NODE <= w.dist) {
        const back = w.dist - (w.n0 + w.nTimes.length) * NODE;
        w.nodes.push(w.x - Math.cos(w.a) * back, w.y - Math.sin(w.a) * back); w.nTimes.push(this.elapsed);
      }
      while (w.nTimes.length > 2 && (w.n0 + 1) * NODE < w.dist - w.len) { w.nodes.splice(0, 2); w.nTimes.shift(); w.n0++; }
    }
    this.crashes();
    for (const w of this.worms) if (w.alive) this.collect(w);
  }

  /** Distance from a point to a worm's body; the part right behind the head counts as body too. */
  bodyDist(o: Worm, x: number, y: number, skip = 0): number {
    let best = 1e9, px = o.x, py = o.y, left = o.len;
    for (let k = o.nTimes.length - 1; k >= 0 && left > 0; k--) {
      let qx = o.nodes[k * 2], qy = o.nodes[k * 2 + 1];
      const l = Math.hypot(qx - px, qy - py);
      if (l < 1e-6) continue;
      if (l > left) { qx = px + (qx - px) * left / l; qy = py + (qy - py) * left / l; }
      if (o.len - left >= skip) {
        const dx = qx - px, dy = qy - py, t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(x - px - dx * t, y - py - dy * t); if (d < best) best = d;
      }
      left -= l; px = qx; py = qy;
    }
    return best;
  }

  private crashes(): void {
    const dead: { w: Worm; by: Worm | null }[] = [], edge = this.size - 0.5 - HEAD_R, ws = this.worms;
    for (const w of ws) {
      if (!w.alive || w.invuln > 0) continue;
      if (w.x < HEAD_R - 0.5 || w.y < HEAD_R - 0.5 || w.x > edge || w.y > edge) { dead.push({ w, by: null }); continue; }
      for (const o of ws) {
        if (o === w || !o.alive || o.invuln > 0) continue;
        const dx = o.x - w.x, dy = o.y - w.y, d = Math.hypot(dx, dy);
        if (d > o.len + 2) continue;
        // heads touching: whoever points at the other one crashes, both when they meet head-on
        if (d < HEAD_R * 2) { if (Math.cos(w.a) * dx + Math.sin(w.a) * dy > 0.35 * d) { dead.push({ w, by: Math.cos(o.a) * -dx + Math.sin(o.a) * -dy > 0.35 * d ? null : o }); break; } continue; }
        if (this.bodyDist(o, w.x, w.y) < HEAD_R + BODY_R - 0.1) { dead.push({ w, by: o }); break; }
      }
    }
    for (const d of dead) { if (d.by) d.by.kills++; this.kill(d.w); }
  }

  private collect(w: Worm): void {
    for (let q = this.pickups.length - 1; q >= 0; q--) {
      const p = this.pickups[q], d = Math.hypot((p % this.size) - w.x, Math.floor(p / this.size) - w.y);
      if (d > (w.magnet > 0 ? MAGNET_R : EAT_R)) continue;
      this.pickups.splice(q, 1); w.pickups++; w.energy = Math.min(1, w.energy + BOOST_GEM); this.grow(w, GROW);
      if (this.pickups.length < pickupCount(this.worms.length)) this.spawnPickup();
    }
    for (let q = this.items.length - 1; q >= 0; q--) {
      const { c, k } = this.items[q];
      if (Math.hypot((c % this.size) - w.x, Math.floor(c / this.size) - w.y) > EAT_R + 0.3) continue;
      this.items.splice(q, 1); this.spawnItem();
      if (k === POWER.turbo) { w.turbo = POWER_S[k]; w.energy = 1; }
      else if (k === POWER.magnet) w.magnet = POWER_S[k];
      else if (k === POWER.ghost) w.invuln = Math.max(w.invuln, POWER_S[k]);
      else { w.pickups += 3; this.grow(w, GROW * 2); }
    }
  }
  private grow(w: Worm, by: number): void { w.len = Math.min(MAX_LEN, w.len + by); w.maxLen = Math.max(w.maxLen, w.len); }

  private kill(w: Worm): void {
    w.alive = false; w.deaths++; w.respawnAt = this.elapsed + RESPAWN_S; w.boosting = false; w.invuln = w.turbo = w.magnet = 0;
    w.bestLife = Math.max(w.bestLife, this.elapsed - w.bornAt);
    const n = w.nTimes.length;
    for (let k = n - 2; k >= 0 && k > n - w.len && this.pickups.length < MAX_PICKUPS; k -= 3) {
      const c = Math.round(this.clamp(w.nodes[k * 2 + 1])) * this.size + Math.round(this.clamp(w.nodes[k * 2]));
      if (!this.pickups.includes(c)) this.pickups.push(c);
    }
    w.nodes = []; w.nTimes = [];
  }

  /** Free distance around a point (walls and living worms). */
  private room(x: number, y: number, not?: Worm): number {
    let d = Math.min(x, y, this.size - 1 - x, this.size - 1 - y);
    for (const o of this.worms) if (o !== not && o.alive) d = Math.min(d, this.bodyDist(o, x, y));
    return d;
  }
  private respawn(w: Worm): void {
    let bx = this.size / 2, by = bx, best = -1;
    for (let t = 0; t < 16 && best < 9; t++) { const x = this.rng.int(6, this.size - 7), y = this.rng.int(6, this.size - 7), r = this.room(x, y, w); if (r > best) { best = r; bx = x; by = y; } }
    this.place(w, bx, by, Math.atan2(this.size / 2 - by, this.size / 2 - bx), INVULN_S);
  }

  private freeCell(margin: number): number {
    for (let t = 0; t < 30; t++) {
      const x = this.rng.int(margin, this.size - 1 - margin), y = this.rng.int(margin, this.size - 1 - margin), c = y * this.size + x;
      if (!this.pickups.includes(c) && !this.items.some((i) => i.c === c) && this.room(x, y) > 1) return c;
    }
    return -1;
  }
  private spawnPickup(): void { const c = this.freeCell(2); if (c >= 0) this.pickups.push(c); }
  private spawnItem(): void { const c = this.freeCell(4); if (c >= 0) this.items.push({ c, k: this.rng.int(0, 3) }); }

  score(w: Worm): number { return Math.max(0, Math.floor(w.surv) + POINTS.pickup * w.pickups + POINTS.kill * w.kills - POINTS.death * w.deaths); }
  scores(): Record<PlayerId, number> { return Object.fromEntries(this.worms.map((w) => [w.id, this.score(w)])); }

  result(): Ranking {
    for (const w of this.worms) if (w.alive) w.bestLife = Math.max(w.bestLife, this.elapsed - w.bornAt);
    const placements = rankByScore(this.scores()), highlights: Highlight[] = [];
    const top = (f: (w: Worm) => number, min: number) => this.worms.reduce((b, w) => (f(w) > (b ? f(b) : min) ? w : b), null as Worm | null);
    const long = top((w) => w.maxLen, START_LEN), hunter = top((w) => w.kills, 0), sur = top((w) => w.bestLife, 0);
    if (long) highlights.push({ title: 'Längster Wurm', playerId: long.id, detail: `${Math.round(long.maxLen)} Felder lang` });
    if (hunter) highlights.push({ title: 'Fallensteller', playerId: hunter.id, detail: `${hunter.kills} Gegner erwischt` });
    if (sur) highlights.push({ title: 'Überlebenskünstler', playerId: sur.id, detail: `${Math.round(sur.bestLife)} s ohne Crash` });
    return { placements, highlights };
  }

  // ---------------------------------------------------------------- snapshots
  /**
   * Alive worm: [state, gen, x*HQ, y*HQ, angle 0..255, len*2, score, energy 0..9, way since the last node *10, number of the last node, last node, ...deltas backwards]
   *   state = 1 alive | 2 ghost | 4 boosting | 8 magnet | 16 turbo. Dead worm: [0, gen, score, respawnIn].
   *   A node is one integer (quarter units), a delta is (dx + 7) * 15 + dy + 7 in quarter units.
   */
  snapshot(): { t: number; k: number; u: number[]; i: number[]; s: number[][] } {
    const key = this.elapsed - this.lastKey >= KEYFRAME_S;
    if (key) this.lastKey = this.elapsed;
    const s = this.worms.map((w) => {
      if (!w.alive) return [0, w.gen, this.score(w), Math.max(0, Math.ceil(w.respawnAt - this.elapsed))];
      const n = w.nTimes.length, last = w.n0 + n - 1;
      const st = 1 | (w.invuln > 0 ? 2 : 0) | (w.boosting ? 4 : 0) | (w.magnet > 0 ? 8 : 0) | (w.turbo > 0 ? 16 : 0);
      const qx = (k: number) => Math.round((w.nodes[k * 2] + 1) * Q), qy = (k: number) => Math.round((w.nodes[k * 2 + 1] + 1) * Q);
      const out = [st, w.gen, Math.round(w.x * HQ), Math.round(w.y * HQ), Math.round(w.a / (Math.PI * 2) * 256) & 255, Math.round(w.len * 2), this.score(w), Math.round(w.energy * 9), Math.floor((w.dist - last * NODE) * 10), last, qy(n - 1) * 1000 + qx(n - 1)];
      for (let k = n - 2; k >= 0 && (key || this.elapsed - w.nTimes[k] <= REDUNDANCY_S); k--) out.push((qx(k) - qx(k + 1) + 7) * 15 + qy(k) - qy(k + 1) + 7);
      return out;
    });
    return { t: Math.max(0, Math.round((this.durationSec - this.elapsed) * 10) / 10), k: key ? 1 : 0, u: this.pickups.slice(), i: this.items.flatMap((it) => [it.c, it.k]), s };
  }

  // ---------------------------------------------------------------- bots
  /** Returns the same message a real client sends, or null while the bot has not looked again. */
  bot(id: PlayerId, difficulty: 1 | 2 | 3): Input | null {
    const i = this.ids.indexOf(id), w = this.worms[i], m = this.minds[i];
    if (!w || !w.alive || this.over || this.elapsed < m.next) return null;
    const r = this.botRng;
    m.next = this.elapsed + [0.42, 0.2, 0.1][difficulty - 1] * (0.8 + r.next() * 0.4);
    // goal: best gem or power-up nearby
    let goal = w.a, best = 0;
    const see = [10, 16, 24][difficulty - 1];
    const look = (c: number, val: number) => { const dx = (c % this.size) - w.x, dy = Math.floor(c / this.size) - w.y, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx); if (d > see) return; const v = val / (d + 3 + Math.abs(wrap(ang - w.a)) * 2); if (v > best) { best = v; goal = ang; } };
    for (const p of this.pickups) look(p, 1);
    for (const it of this.items) look(it.c, 1.6);
    if (best === 0) { const c = this.size / 2; goal = Math.atan2(c - w.y, c - w.x); }
    goal += (r.next() - 0.5) * [1.1, 0.3, 0.08][difficulty - 1];
    // danger: free way along several directions
    const far = [3.5, 6, 9][difficulty - 1], near = this.worms.filter((o) => o !== w && o.alive && o.invuln <= 0 && Math.hypot(o.x - w.x, o.y - w.y) < o.len + far + 2);
    const free = (a: number): number => {
      const cx = Math.cos(a), cy = Math.sin(a), hi = this.size - 1.4;
      for (let d = 1; d <= far; d += 1) {
        const x = w.x + cx * d, y = w.y + cy * d;
        if (x < 0.4 || y < 0.4 || x > hi || y > hi) return d - 1;
        for (const o of near) { if (this.bodyDist(o, x, y) < 1.35) return d - 1; const ox = o.x + Math.cos(o.a) * d * 0.9, oy = o.y + Math.sin(o.a) * d * 0.9; if (difficulty > 1 && d < 5 && Math.hypot(ox - x, oy - y) < 1.4) return d - 1; }
      }
      return far;
    };
    let pick = goal, ps = -1e9;
    if (w.invuln < 0.5) for (const off of [0, 0.35, -0.35, 0.8, -0.8, 1.4, -1.4, 2.2, -2.2]) { const a = goal + off, sc = free(a) * 1.2 - Math.abs(off) * 1.3 - Math.abs(wrap(a - w.a)) * 0.6; if (sc > ps) { ps = sc; pick = a; } }
    const boost = difficulty > 1 && w.energy > 0.55 && best > 0.12 && free(w.a) >= far && r.next() < (difficulty === 3 ? 0.5 : 0.25);
    m.out = { x: Math.round(Math.cos(pick) * 16), y: Math.round(Math.sin(pick) * 16), b: boost ? 1 : 0 };
    return m.out;
  }
}

// ---------------------------------------------------------------- client side (pure, shared with tests)
export interface WormView { gen: number; ghost: boolean; boosting: boolean; magnet: boolean; turbo: boolean; x: number; y: number; a: number; len: number; score: number; energy: number; dist: number; last: number; nodes: [number, number][] }
/** Decode one alive worm. `nodes[j]` is node number `last - j`. */
export function decode(a: number[]): WormView {
  const st = a[0]; let x = a[10] % 1000, y = Math.floor(a[10] / 1000);
  const nodes: [number, number][] = [[x / Q - 1, y / Q - 1]];
  for (let j = 11; j < a.length; j++) { x += Math.floor(a[j] / 15) - 7; y += (a[j] % 15) - 7; nodes.push([x / Q - 1, y / Q - 1]); }
  return { gen: a[1], ghost: !!(st & 2), boosting: !!(st & 4), magnet: !!(st & 8), turbo: !!(st & 16), x: a[2] / HQ, y: a[3] / HQ, a: wrap(a[4] / 256 * Math.PI * 2), len: a[5] / 2, score: a[6], energy: a[7] / 9, dist: a[9] * NODE + a[8] / 10, last: a[9], nodes };
}
