// Münzenfang rules (pure, deterministic). Top-down arena with walls; coins appear at seeded positions.
//  - Small coin = 1, big coin = 5 (spawns near whoever is last: catch-up), magnet = 6 s of pulling + auto-collecting coins in range.
//  - Bodies block each other. Dash (cooldown 3 s): the first body hit during the 0.35 s dash loses up to 3 coins,
//    they drop around it (pick-up delay 0.6 s for everybody). The victim is immune for 1.5 s (no chain stealing).
//  - Crown (one on the map, from second 5): whoever wears it gets +1 every 1.5 s. A dash takes it over, so everybody hunts the wearer.
//  - Gold rain every ~15 s: ten coins fall around one spot (announced by `r` in the snapshot).
//  - Most coins wins; ties share a place. The host decides every pick-up.
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { addPolyline, driveStick, World } from '../_arena/physics';
import { applyInput, newSlot, takeA, type InputSlot } from '../_arena/input';
import { qi, POS_Q, VEL_Q } from '../_arena/codec';

export const R_BODY = 1.5;
export const ACCEL = 55;
export const MAX_V = 13;
export const DAMP = 3.2;
export const DASH_V = 17;
export const DASH_T = 0.35;
export const DASH_CD = 3;
export const IMMUNE_T = 1.5;
export const MAGNET_T = 6;
export const MAGNET_R = 9;
export const STEAL = 3;
/** By difficulty: coins lost per hit, how long coins lie around, how many lie at once. */
export const LEVEL = { 1: { steal: 2, life: 1.3, many: 1.3 }, 2: { steal: STEAL, life: 1, many: 1 }, 3: { steal: 5, life: 0.6, many: 0.7 } } as const;
export const STRIDE = 7;        // x y vx vy coins flags cd
export const F_MAGNET = 1, F_IMMUNE = 2, F_DASH = 4, F_CROWN = 8;
export const COIN_SMALL = 0, COIN_BIG = 1, COIN_MAGNET = 2, COIN_CROWN = 3;
export const CROWN_AT = 5, CROWN_S = 1.5, RAIN_N = 10;
export const COIN_R = [0.8, 1.3, 1.1, 1.4];
export const VALUE = [1, 5, 0, 0];
export const CAP = 48;

export function arenaHalf(n: number): { hx: number; hy: number } {
  const hy = (12.4 + 0.85 * Math.max(2, n)) * 0.88;
  return { hx: Math.round(hy * 2.3), hy: Math.round(hy) };
}

export function buildWalls(w: World, hx: number, hy: number): void {
  addPolyline(w, [-hx, -hy, hx, -hy, hx, hy, -hx, hy], true, -1, 0.5);
}

export function drive(w: World, i: number, sx: number, sy: number, dt: number): void { driveStick(w, i, sx, sy, dt, ACCEL, MAX_V); }

interface Bot { next: number; sx: number; sy: number; a: number; tgt: number; jit: number }

export class MuenzenGame {
  readonly n: number;
  readonly w: World;
  readonly hx: number; readonly hy: number;
  readonly dur: number;
  time = 0; tick = 0; over = false;
  coins: Int32Array;               // per player
  steals: Int32Array;              // coins made to drop by this player
  magnetCoins: Int32Array;         // coins collected while the magnet was on
  dashT: Float64Array; cd: Float64Array; immune: Float64Array; magnet: Float64Array;
  slots: InputSlot[];
  // coin pool
  cid: Int32Array; cx: Float64Array; cy: Float64Array; ctype: Uint8Array; calive: Uint8Array; cpick: Float64Array; cexp: Float64Array;
  crown = -1;                      // wearer, -1 = lies on the map or has not appeared yet
  crownCoins: Int32Array;
  rain = { x: 0, y: 0, until: 0 };
  private finalRain = false;                                       // one more, bigger rain in the last seconds
  private crownT = 0; private crownOut = false; private rainAt: number;
  private nextId = 1;
  private spawnAt = 0.8; private bigAt: number; private magAt: number;
  private crng: Rng; private brng: Rng;
  private bots: Bot[] = [];
  private readonly maxCoins: number;
  private readonly rate: number;

  constructor(readonly ids: string[], durationSec: number, speed: number, seed: number, readonly diff: 1 | 2 | 3 = 2) {
    this.n = ids.length; this.dur = durationSec;
    const { hx, hy } = arenaHalf(this.n); this.hx = hx; this.hy = hy;
    this.w = new World(this.n); buildWalls(this.w, hx, hy);
    this.crng = forkRng(seed, 'coins'); this.brng = forkRng(seed, 'bots');
    this.coins = new Int32Array(this.n); this.steals = new Int32Array(this.n); this.magnetCoins = new Int32Array(this.n); this.crownCoins = new Int32Array(this.n);
    this.dashT = new Float64Array(this.n); this.cd = new Float64Array(this.n); this.immune = new Float64Array(this.n); this.magnet = new Float64Array(this.n);
    this.slots = ids.map(() => newSlot());
    this.cid = new Int32Array(CAP); this.cx = new Float64Array(CAP); this.cy = new Float64Array(CAP);
    this.ctype = new Uint8Array(CAP); this.calive = new Uint8Array(CAP); this.cpick = new Float64Array(CAP); this.cexp = new Float64Array(CAP);
    this.rate = speed >= 3 ? 0.75 : speed <= 1 ? 1.2 : 1;
    this.maxCoins = Math.round((8 + 1.2 * this.n) * LEVEL[diff].many);
    this.bigAt = 7 * this.rate; this.magAt = 12 * this.rate; this.rainAt = 11 * this.rate;
    const a0 = this.crng.next() * 6.283;
    for (let i = 0; i < this.n; i++) {
      const a = a0 + (i / this.n) * 6.2832;
      this.w.add(Math.cos(a) * hx * 0.6, Math.sin(a) * hy * 0.6, R_BODY, 1, DAMP, 0.5, 1, 1);
      this.cd[i] = 0.5;
    }
    for (let k = 0; k < Math.min(6, this.maxCoins); k++) this.spawn(COIN_SMALL);
  }

  idx(id: string): number { return this.ids.indexOf(id); }
  input(id: string, raw: unknown): boolean { const i = this.idx(id); return i < 0 ? false : applyInput(this.slots[i], raw); }
  coinCount(): number { let c = 0; for (let k = 0; k < CAP; k++) c += this.calive[k]; return c; }

  private freeSlot(): number { for (let k = 0; k < CAP; k++) if (!this.calive[k]) return k; return -1; }

  put(type: number, x: number, y: number, pickDelay: number, life: number): number {
    const k = this.freeSlot();
    if (k < 0) return -1;
    this.cid[k] = this.nextId++; this.cx[k] = x; this.cy[k] = y; this.ctype[k] = type; this.calive[k] = 1;
    this.cpick[k] = this.time + pickDelay; this.cexp[k] = life > 0 ? this.time + life : 0;
    return k;
  }

  /** Seeded spawn. Big coins prefer the neighbourhood of the player in last place. */
  spawn(type: number): void {
    const m = 3.5, r = this.crng;
    let bx = 0, by = 0, best = 1e9;
    let tgt = -1;
    if (type === COIN_BIG) { let lo = 1e9; for (let i = 0; i < this.n; i++) if (this.coins[i] < lo) { lo = this.coins[i]; tgt = i; } }
    for (let tries = 0; tries < 3; tries++) {
      const x = (r.next() * 2 - 1) * (this.hx - m), y = (r.next() * 2 - 1) * (this.hy - m);
      const d = tgt >= 0 ? Math.hypot(x - this.w.x[tgt], y - this.w.y[tgt]) : 0;
      if (tries === 0 || d < best) { best = d; bx = x; by = y; }
      if (tgt < 0) break;
    }
    this.put(type, bx, by, 0, (type === COIN_SMALL ? 14 : type === COIN_BIG ? 9 : 11) * LEVEL[this.diff].life);
  }

  update(dt: number): void {
    if (this.over) return;
    const w = this.w;
    this.time += dt; this.tick++;
    for (let i = 0; i < this.n; i++) {
      const s = this.slots[i];
      this.cd[i] = Math.max(0, this.cd[i] - dt); this.immune[i] = Math.max(0, this.immune[i] - dt); this.magnet[i] = Math.max(0, this.magnet[i] - dt);
      if (this.dashT[i] > 0) this.dashT[i] -= dt;
      if (takeA(s) && this.cd[i] <= 0) {
        let dx = s.sx, dy = s.sy, m = Math.hypot(dx, dy);
        if (m < 0.25) { dx = w.vx[i]; dy = w.vy[i]; m = Math.hypot(dx, dy); }
        if (m < 0.5) { dx = -w.x[i]; dy = -w.y[i]; m = Math.hypot(dx, dy) || 1; }
        w.vx[i] += (dx / m) * DASH_V; w.vy[i] += (dy / m) * DASH_V;
        this.dashT[i] = DASH_T; this.cd[i] = DASH_CD;
      }
      drive(w, i, s.sx, s.sy, dt);
    }
    w.advance(dt);
    this.dashHits();
    this.pickups(dt);
    this.spawns();
    if (this.crown >= 0) { this.crownT += dt; if (this.crownT >= CROWN_S) { this.crownT -= CROWN_S; this.coins[this.crown]++; this.crownCoins[this.crown]++; } }
    if (this.time >= this.dur) this.over = true;
  }

  private dashHits(): void {
    const w = this.w;
    for (let i = 0; i < this.n; i++) {
      if (this.dashT[i] <= 0) continue;
      for (let j = 0; j < this.n; j++) {
        if (j === i || this.immune[j] > 0) continue;
        const d = Math.hypot(w.x[j] - w.x[i], w.y[j] - w.y[i]);
        if (d > R_BODY * 2 + 0.25) continue;
        this.dashT[i] = 0;
        this.immune[j] = IMMUNE_T;
        if (this.crown === j) { this.crown = i; this.crownT = 0; this.immune[i] = Math.max(this.immune[i], 1); }
        const lose = Math.min(LEVEL[this.diff].steal, this.coins[j]);
        this.coins[j] -= lose; this.steals[i] += lose;
        const a0 = this.crng.next() * 6.283;
        for (let k = 0; k < lose; k++) {
          const a = a0 + (k / Math.max(1, lose)) * 6.2832;
          const x = Math.max(-this.hx + 1.5, Math.min(this.hx - 1.5, w.x[j] + Math.cos(a) * 3.2)), y = Math.max(-this.hy + 1.5, Math.min(this.hy - 1.5, w.y[j] + Math.sin(a) * 3.2));
          this.put(COIN_SMALL, x, y, 0.6, 12);
        }
        break;
      }
    }
  }

  private pickups(dt: number): void {
    const w = this.w;
    for (let k = 0; k < CAP; k++) {
      if (!this.calive[k]) continue;
      if (this.cexp[k] > 0 && this.time >= this.cexp[k]) { this.calive[k] = 0; continue; }
      if (this.time < this.cpick[k]) continue;
      const cr = COIN_R[this.ctype[k]];
      let got = -1;
      for (let i = 0; i < this.n; i++) {
        let d = Math.hypot(w.x[i] - this.cx[k], w.y[i] - this.cy[k]);
        if (this.magnet[i] > 0 && this.ctype[k] < COIN_MAGNET && d < MAGNET_R) {
          // pull the coin towards the magnet holder, 'got' when it arrives
          const v = Math.min(d, 16 * dt) / (d || 1);
          this.cx[k] += (w.x[i] - this.cx[k]) * v; this.cy[k] += (w.y[i] - this.cy[k]) * v;
          d = Math.hypot(w.x[i] - this.cx[k], w.y[i] - this.cy[k]);
        }
        if (d < R_BODY + cr) { got = i; break; }
      }
      if (got < 0) continue;
      this.calive[k] = 0;
      const t = this.ctype[k];
      if (t === COIN_MAGNET) this.magnet[got] = MAGNET_T;
      else if (t === COIN_CROWN) { this.crown = got; this.crownT = 0; }
      else { this.coins[got] += VALUE[t]; if (this.magnet[got] > 0) this.magnetCoins[got] += VALUE[t]; }
    }
  }

  private spawns(): void {
    if (!this.crownOut && this.time >= CROWN_AT) { this.crownOut = true; this.put(COIN_CROWN, 0, 0, 0, 0); }
    const last = !this.finalRain && this.dur > 20 && this.time >= this.dur - 7;
    if (last || this.time >= this.rainAt) {
      if (last) this.finalRain = true;
      this.rainAt = this.time + (13 + this.crng.next() * 4) * this.rate;
      const x = (this.crng.next() * 2 - 1) * (this.hx - 7), y = (this.crng.next() * 2 - 1) * (this.hy - 6);
      this.rain = { x, y, until: this.time + 2.2 };
      for (let k = 0; k < RAIN_N * (last ? 1.6 : 1); k++) { const a = this.crng.next() * 6.283, d = 1 + this.crng.next() * (last ? 6 : 4); this.put(COIN_SMALL, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.7 + k * 0.08, 10); }
    }
    if (this.time >= this.spawnAt) {
      this.spawnAt = this.time + 0.55 * this.rate;
      let small = 0; for (let k = 0; k < CAP; k++) if (this.calive[k] && this.ctype[k] === COIN_SMALL) small++;
      if (small < this.maxCoins) this.spawn(COIN_SMALL);
    }
    if (this.time >= this.bigAt) { this.bigAt = this.time + (9 + this.crng.next() * 4) * this.rate; this.spawn(COIN_BIG); }
    if (this.time >= this.magAt) {
      this.magAt = this.time + (14 + this.crng.next() * 5) * this.rate;
      let has = false; for (let k = 0; k < CAP; k++) if (this.calive[k] && this.ctype[k] === COIN_MAGNET) has = true;
      if (!has) this.spawn(COIN_MAGNET);
    }
  }

  result(): Ranking {
    const scores: Record<string, number> = {};
    this.ids.forEach((id, i) => { scores[id] = this.coins[i]; });
    const placements = rankByScore(scores);
    const hl: Highlight[] = [];
    const best = (a: Int32Array): number => { let b = -1; for (let i = 0; i < this.n; i++) if (a[i] > 0 && (b < 0 || a[i] > a[b])) b = i; return b; };
    const t = placements[0];
    if (t && t.score > 0) hl.push({ title: 'Goldfinger', playerId: t.playerId, detail: `${t.score} Münzen` });
    const th = best(this.steals);
    if (th >= 0) hl.push({ title: 'Meisterdieb', playerId: this.ids[th], detail: `${this.steals[th]} Münzen geklaut` });
    const cr = best(this.crownCoins);
    if (cr >= 0) hl.push({ title: 'Kronenträger', playerId: this.ids[cr], detail: `${this.crownCoins[cr]} Münzen mit der Krone` });
    const mg = best(this.magnetCoins);
    if (mg >= 0) hl.push({ title: 'Magnetmeister', playerId: this.ids[mg], detail: `${this.magnetCoins[mg]} per Magnet` });
    return { placements, highlights: hl.slice(0, 3) };
  }

  snapshot(): { k: number; t: number; e: number[]; c: number[]; r?: number[] } {
    const e = new Array<number>(this.n * STRIDE);
    for (let i = 0, o = 0; i < this.n; i++, o += STRIDE) {
      e[o] = qi(this.w.x[i], POS_Q); e[o + 1] = qi(this.w.y[i], POS_Q); e[o + 2] = qi(this.w.vx[i], VEL_Q); e[o + 3] = qi(this.w.vy[i], VEL_Q);
      e[o + 4] = this.coins[i];
      e[o + 5] = (this.magnet[i] > 0 ? F_MAGNET : 0) | (this.immune[i] > 0 ? F_IMMUNE : 0) | (this.dashT[i] > 0 ? F_DASH : 0) | (this.crown === i ? F_CROWN : 0);
      e[o + 6] = Math.ceil(this.cd[i] * 10);
    }
    const c: number[] = [];
    for (let k = 0; k < CAP; k++) if (this.calive[k]) c.push(this.cid[k] * 4 + this.ctype[k], Math.round(this.cx[k] * 4), Math.round(this.cy[k] * 4));
    return { k: this.tick, t: Math.max(0, Math.ceil(this.dur - this.time)), e, c, ...(this.time < this.rain.until ? { r: [Math.round(this.rain.x), Math.round(this.rain.y)] } : {}) };
  }

  // ------------------------------------------------------------ bots
  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.idx(id);
    if (i < 0 || this.over) return null;
    const b = this.bots[i] ?? (this.bots[i] = { next: 0, sx: 0, sy: 0, a: 0, tgt: -1, jit: 0 }), w = this.w;
    if (this.time >= b.next) {
      b.next = this.time + (diff === 1 ? 0.7 : diff === 2 ? 0.35 : 0.18);
      b.jit = (this.brng.next() - 0.5) * (diff === 1 ? 0.9 : diff === 2 ? 0.4 : 0.12);
      let tx = 0, ty = 0, dash = false;
      // best coin by value / distance (sharp bots weigh big coins and magnets higher; clumsy ones go for the nearest)
      let bk = -1, bs = -1;
      for (let k = 0; k < CAP; k++) {
        if (!this.calive[k]) continue;
        const d = Math.hypot(this.cx[k] - w.x[i], this.cy[k] - w.y[i]);
        const t = this.ctype[k];
        const val = diff === 1 ? 1 : t === COIN_BIG ? 5 : t === COIN_CROWN ? (diff === 3 ? 4 : 7) : t === COIN_MAGNET ? 2 : 1;
        const sc = val / (d + 4) + (diff === 1 ? this.brng.next() * 0.05 : 0);
        if (sc > bs) { bs = sc; bk = k; }
      }
      if (bk >= 0) { tx = this.cx[bk] - w.x[i]; ty = this.cy[bk] - w.y[i]; }
      if (diff >= 2 && this.cd[i] <= 0) {
        for (let j = 0; j < this.n; j++) {
          if (j === i || (this.crown !== j && this.coins[j] < (diff === 3 ? 3 : 5)) || this.immune[j] > 0) continue;
          const d = Math.hypot(w.x[j] - w.x[i], w.y[j] - w.y[i]);
          if (d < (diff === 3 ? 4 : 5) && this.brng.next() < (diff === 3 ? 0.7 : 0.3)) { tx = w.x[j] - w.x[i]; ty = w.y[j] - w.y[i]; dash = true; break; }
        }
      }
      // hunt the crown only while it is near: chasing it across the field costs more coins than it brings
      if (!dash && diff >= 2 && this.crown >= 0 && this.crown !== i && Math.hypot(w.x[this.crown] - w.x[i], w.y[this.crown] - w.y[i]) < 6 && bs < 0.14) { tx = w.x[this.crown] - w.x[i]; ty = w.y[this.crown] - w.y[i]; bk = 0; }
      const l = Math.hypot(tx, ty) || 1, c = Math.cos(b.jit), s = Math.sin(b.jit);
      const mag = diff === 1 ? 0.65 : diff === 2 ? 0.9 : 1;
      b.sx = Math.round(((tx / l) * c - (ty / l) * s) * mag * 16); b.sy = Math.round(((tx / l) * s + (ty / l) * c) * mag * 16);
      if (bk < 0 && !dash) { b.sx = 0; b.sy = 0; }
      if (dash) b.a++;
    }
    return b.a > 0 ? { x: b.sx, y: b.sy, a: b.a } : { x: b.sx, y: b.sy };
  }
}
