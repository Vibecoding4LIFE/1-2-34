// Kart-Sprint – host-authoritative top-down kart physics, track progress, items, bots and ranking. No DOM.
// The same `stepBody` is used by the client for light own-kart prediction.

import type { Rng } from '../../core/game-api';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { GRASS, buildTrack, locate, pointAt, type Loc, type Track } from './tracks';

export const KART_R = 22;
export const MAX_SPEED = 360;
export const ACCEL = 240;
export const BOOST_ACCEL = 720;
export const TURN = 2.3;
export const DRIFT_TURN = 2.7;
export const GRIP = 16;
export const DRIFT_GRIP = 2.3;
export const BOX_R = 36;
export const BANANA_R = 26;
export const BOX_RESPAWN = 5;
export const SPIN_T = 1.1;
export const SHIELD_T = 4;
export const TURBO_T = 1.7;
export const speedFactor = (speed: 1 | 2 | 3, diff: 1 | 2 | 3 = 2): number => [0, 0.93, 1, 1.07][speed] * [0, 0.9, 1, 1.1][diff];
/** How long a banana spins a kart, by difficulty. */
export const spinTime = (diff: 1 | 2 | 3): number => [0, 0.7, SPIN_T, 1.5][diff];
export const AFTER_FINISH = 15;     // seconds the others still get after the first kart finished
export type Item = 0 | 1 | 2 | 3;   // none, Turbo, Banane, Schild
export const ITEM_NAMES = ['', 'Turbo', 'Banane', 'Schild'];

const wrapPi = (a: number): number => { a %= 6.283185307179586; return a > Math.PI ? a - 6.283185307179586 : a < -Math.PI ? a + 6.283185307179586 : a; };

export interface Body { x: number; y: number; a: number; vx: number; vy: number; driftOn: boolean; driftDir: number; driftT: number; boostT: number; spin: number; seg: number; cap: number; lat: number;
  st: number;      // smoothed steering
  dk: number;      // drift blend 0..1: the kart glides into and out of a drift instead of switching
}
export interface StepEvents { driftStart?(): void; driftBoost?(level: number): void; wall?(speed: number): void }

export const newBody = (x: number, y: number, a: number, seg: number): Body => ({ x, y, a, vx: 0, vy: 0, driftOn: false, driftDir: 0, driftT: 0, boostT: 0, spin: 0, seg, cap: 1, lat: 0, st: 0, dk: 0 });
export const driftLevel = (t: number): number => (t >= 2 ? 3 : t >= 1.2 ? 2 : t >= 0.6 ? 1 : 0);

const loc0: Loc = { i: 0, t: 0, s: 0, lat: 0, dist: 0 };

/** One physics step. steer in -1..1; the kart accelerates automatically. */
export function stepBody(k: Body, tr: Track, steer: number, driftBtn: boolean, dt: number, ev?: StepEvents): void {
  if (k.spin > 0) { k.spin -= dt; k.a += 9 * dt; const f = Math.exp(-2.4 * dt); k.vx *= f; k.vy *= f; steer = 0; driftBtn = false; if (k.driftOn) { k.driftOn = false; } }
  const sp0 = k.vx * Math.cos(k.a) + k.vy * Math.sin(k.a);
  if (!k.driftOn && driftBtn && Math.abs(steer) > 0.2 && sp0 > 120) { k.driftOn = true; k.driftDir = steer > 0 ? 1 : -1; k.driftT = 0; ev?.driftStart?.(); }
  if (k.driftOn) {
    if (!driftBtn || sp0 < 80) {
      const lv = driftLevel(k.driftT);
      if (lv > 0) { k.boostT = Math.max(k.boostT, lv === 1 ? 0.55 : lv === 2 ? 0.95 : 1.4); ev?.driftBoost?.(lv); }
      k.driftOn = false; k.driftT = 0;
    } else k.driftT += dt * (0.7 + 0.3 * Math.abs(steer));
  }
  // heading
  k.st += (steer - k.st) * (1 - Math.exp(-11 * dt)); steer = k.st;
  k.dk += ((k.driftOn ? 1 : 0) - k.dk) * (1 - Math.exp(-(k.driftOn ? 7 : 4.5) * dt));
  const turnN = TURN * steer, turnD = DRIFT_TURN * (k.driftDir * 0.72 + steer * 0.55);
  const sp = Math.min(1, Math.abs(sp0) / 130);
  k.a += (turnN + (turnD - turnN) * k.dk) * sp * dt;
  const fx = Math.cos(k.a), fy = Math.sin(k.a), px = -fy, py = fx;
  let vf = k.vx * fx + k.vy * fy, vl = k.vx * px + k.vy * py;     // the old velocity seen from the new heading: the difference is the slide
  const onGrass = Math.abs(k.lat) > tr.hw;
  let tgt = MAX_SPEED * k.cap;
  if (k.boostT > 0) tgt *= 1.42;
  if (onGrass) tgt *= k.boostT > 0 ? 0.75 : 0.55;
  if (k.driftOn) tgt *= 0.97;
  if (vf < tgt) vf = Math.min(tgt, vf + (k.boostT > 0 ? BOOST_ACCEL : ACCEL) * dt); else vf = Math.max(tgt, vf - 280 * dt);
  vf *= 1 - 0.2 * Math.abs(steer) * dt * (k.driftOn ? 0.3 : 1);
  vl *= Math.exp(-GRIP * Math.pow(DRIFT_GRIP / GRIP, k.dk) * dt);
  if (k.boostT > 0) k.boostT -= dt;
  k.vx = fx * vf + px * vl; k.vy = fy * vf + py * vl;
  k.x += k.vx * dt; k.y += k.vy * dt;
  // track: lateral offset, hard barrier outside the grass strip
  const l = locate(tr, k.x, k.y, k.seg, loc0);
  k.seg = l.i; k.lat = l.lat;
  const lim = tr.hw + GRASS;
  if (Math.abs(l.lat) > lim) {
    const sg = l.lat > 0 ? 1 : -1, over = Math.abs(l.lat) - lim;
    const nx = (tr.nx[l.i] + (tr.nx[(l.i + 1) % tr.n] - tr.nx[l.i]) * l.t) * sg, ny = (tr.ny[l.i] + (tr.ny[(l.i + 1) % tr.n] - tr.ny[l.i]) * l.t) * sg;
    k.x -= nx * over; k.y -= ny * over; k.lat = sg * lim;
    const vn = k.vx * nx + k.vy * ny;
    if (vn > 0) { k.vx -= 1.35 * vn * nx; k.vy -= 1.35 * vn * ny; k.vx *= 0.85; k.vy *= 0.85; ev?.wall?.(vn); }
  }
}

/** Item boxes: seeded rows across the track, identical on host and clients. */
export function makeBoxes(tr: Track, rng: Rng): { x: number; y: number }[] {
  const rows = 4, off = 0.1 + rng.next() * 0.08, out: { x: number; y: number }[] = [];
  const patterns = [[-0.55, 0, 0.55], [-0.4, 0.4], [-0.6, -0.2, 0.2, 0.6], [0]];
  for (let r = 0; r < rows; r++) {
    const pat = rng.pick(patterns), s = tr.len * (off + r / rows);
    for (const lat of pat) { const p = pointAt(tr, s, lat * tr.hw); out.push({ x: p.x, y: p.y }); }
  }
  return out.slice(0, 12);
}

export interface KartInput { s: number; d: number; u: number }
export function parseInput(input: unknown): KartInput | null {
  if (typeof input !== 'object' || input === null) return null;
  const { s, d, u } = input as { s?: unknown; d?: unknown; u?: unknown };
  if (typeof s !== 'number' || !Number.isFinite(s) || typeof u !== 'number' || !Number.isFinite(u)) return null;
  return { s: Math.max(-4, Math.min(4, Math.round(s))), d: d ? 1 : 0, u: Math.max(0, Math.min(1e6, Math.floor(u))) };
}

export interface Kart extends Body {
  id: PlayerId; idx: number; isBot: boolean;
  steer: number; drift: boolean; seenU: number; useQ: number;
  item: Item; shield: number; inv: number;
  d: number; prevS: number; lap: number; lapStart: number; bestLap: number; finished: number; stuckT: number; stuckD: number;
  boosts: number; bananaHits: number; hitsTaken: number;
  // bot
  botLine: number; botHold: number; botU: number; botDrift: boolean; botDiff: 1 | 2 | 3; botInit: boolean;
}
interface Banana { x: number; y: number; arm: number; owner: number }

export class KartRace {
  readonly tr: Track;
  readonly karts: Kart[] = [];
  readonly boxes: { x: number; y: number }[];
  readonly boxT: number[];
  bananas: Banana[] = [];
  tick = 0;
  rt = 0;                // race time (s) since the lights went out
  cd: number;            // countdown left (s)
  firstFinish = -1;
  private order: number[] = [];
  private loc: Loc = { i: 0, t: 0, s: 0, lat: 0, dist: 0 };

  constructor(readonly ids: PlayerId[], bots: boolean[], readonly trackIdx: number, readonly laps: number, readonly durationSec: number, boxRng: Rng, private itemRng: Rng, private botRng: Rng, countdown: number, private speedMul = 1, private spinT = SPIN_T) {
    this.tr = buildTrack(trackIdx);
    this.boxes = makeBoxes(this.tr, boxRng); this.boxT = this.boxes.map(() => 0);
    this.cd = countdown;
    const tr = this.tr, seg = tr.len / tr.n;
    ids.forEach((id, i) => {
      const row = i >> 1, col = i & 1, s = tr.len - 80 - row * 62 + (col ? 0 : 0), p = pointAt(tr, s, (col ? 0.42 : -0.42) * tr.hw);
      const b = newBody(p.x, p.y, p.a, Math.floor(s / seg) % tr.n); b.cap = this.speedMul;
      this.karts.push({ ...b, id, idx: i, isBot: bots[i], steer: 0, drift: false, seenU: 0, useQ: 0, item: 0, shield: 0, inv: 0, d: s - tr.len, prevS: s, lap: 0, lapStart: 0, bestLap: 0, finished: 0, stuckT: 0, stuckD: s - tr.len, boosts: 0, bananaHits: 0, hitsTaken: 0, botLine: 0, botHold: 0, botU: 0, botDrift: false, botDiff: 2, botInit: false });
    });
  }

  // ------------------------------------------------------------------ input
  setInput(idx: number, inp: KartInput): void {
    const k = this.karts[idx]; if (!k || k.finished) return;
    k.steer = inp.s / 4; k.drift = inp.d === 1;
    if (inp.u > k.seenU) { k.useQ = Math.min(2, k.useQ + 1); k.seenU = inp.u; }
  }

  get started(): boolean { return this.cd <= 0; }
  get over(): boolean {
    if (!this.started) return false;
    return this.karts.every((k) => k.finished) || this.rt >= this.durationSec || (this.firstFinish >= 0 && this.rt >= this.firstFinish + AFTER_FINISH);
  }

  // ------------------------------------------------------------------ step
  update(dt: number): void {
    this.tick++;
    if (this.cd > 0) { this.cd -= dt; if (this.cd > 0) return; }
    this.rt += dt;
    const tr = this.tr;
    for (const k of this.karts) {
      let steer = k.steer, drift = k.drift;
      if (k.finished) { const a = this.autoPilot(k, 2); steer = a.s / 4; drift = false; k.cap = 0.85 * this.speedMul; }
      if (k.useQ > 0) { k.useQ--; this.useItem(k); }
      if (k.shield > 0) k.shield -= dt;
      if (k.inv > 0) k.inv -= dt;
      stepBody(k, tr, steer, drift, dt, { driftBoost: () => { k.boosts++; } });
      // progress
      const l = locate(tr, k.x, k.y, k.seg, this.loc);
      let ds = l.s - k.prevS; if (ds > tr.len / 2) ds -= tr.len; else if (ds < -tr.len / 2) ds += tr.len;
      k.d += ds; k.prevS = l.s;
      const lapNow = Math.floor(k.d / tr.len);
      if (lapNow > k.lap && lapNow >= 1) {
        const t = this.rt - k.lapStart;
        if (lapNow <= this.laps) k.bestLap = k.bestLap ? Math.min(k.bestLap, t) : t;
        k.lap = lapNow; k.lapStart = this.rt;
      }
      if (!k.finished && k.d >= this.laps * tr.len) { k.finished = Math.max(1, Math.round(this.rt * 1000)); if (this.firstFinish < 0) this.firstFinish = this.rt; k.item = 0; k.drift = false; }
      // stuck: no progress for a while -> put back on the track
      if (k.d - k.stuckD > 40) { k.stuckD = k.d; k.stuckT = 0; } else { k.stuckT += dt; if (k.stuckT > 3.2) this.reset(k); }
    }
    this.collide();
    this.items(dt);
    if (this.tick % 6 === 0) this.ranks();
  }

  private reset(k: Kart): void {
    const p = pointAt(this.tr, k.prevS, 0);
    k.x = p.x; k.y = p.y; k.a = p.a; k.vx = k.vy = 0; k.spin = 0; k.driftOn = false; k.st = k.dk = 0; k.boostT = 0; k.inv = 1.2; k.stuckT = 0; k.stuckD = k.d; k.lat = 0;
  }

  private collide(): void {
    const ks = this.karts, R2 = KART_R * 2;
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) > R2 || Math.abs(dy) > R2) continue;
      const d = Math.hypot(dx, dy);
      if (d >= R2 || d < 1e-3) continue;
      const nx = dx / d, ny = dy / d, ov = (R2 - d) / 2;
      a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing > 0) { const imp = 0.7 * closing; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; }
    }
  }

  private items(dt: number): void {
    for (let b = 0; b < this.boxes.length; b++) {
      if (this.boxT[b] > 0) { this.boxT[b] -= dt; continue; }
      const bx = this.boxes[b];
      for (const k of this.karts) {
        if (k.finished || Math.abs(k.x - bx.x) > BOX_R + KART_R || Math.abs(k.y - bx.y) > BOX_R + KART_R) continue;
        if (Math.hypot(k.x - bx.x, k.y - bx.y) < BOX_R + KART_R * 0.6) {
          this.boxT[b] = BOX_RESPAWN;
          if (k.item === 0) k.item = this.roll(k);
          break;
        }
      }
    }
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const ba = this.bananas[i]; ba.arm -= dt;
      for (const k of this.karts) {
        if (k.spin > 0 || k.inv > 0 || (ba.arm > 0 && k.idx === ba.owner) || Math.abs(k.x - ba.x) > BANANA_R + KART_R || Math.abs(k.y - ba.y) > BANANA_R + KART_R) continue;
        if (Math.hypot(k.x - ba.x, k.y - ba.y) < BANANA_R + KART_R * 0.5) {
          this.bananas.splice(i, 1);
          if (k.shield > 0) { k.shield = 0; k.inv = 0.5; }
          else { k.spin = this.spinT; k.inv = this.spinT + 0.9; k.hitsTaken++; k.driftOn = false; if (ba.owner !== k.idx && this.karts[ba.owner]) this.karts[ba.owner].bananaHits++; }
          break;
        }
      }
    }
  }

  /** Catch-up: the further behind, the more Turbo; the leader mostly gets Banane/Schild. */
  private roll(k: Kart): Item {
    const rank = this.order.indexOf(k.idx), n = this.karts.length, f = n > 1 ? Math.max(0, rank) / (n - 1) : 0.5;
    const wT = 16 + 46 * f, wB = 46 - 18 * f, wS = 38 - 10 * f, r = this.itemRng.next() * (wT + wB + wS);
    return r < wT ? 1 : r < wT + wB ? 2 : 3;
  }

  private useItem(k: Kart): void {
    if (k.item === 1) k.boostT = Math.max(k.boostT, TURBO_T);
    else if (k.item === 2) {
      const f = [Math.cos(k.a), Math.sin(k.a)];
      this.bananas.push({ x: k.x - f[0] * 48, y: k.y - f[1] * 48, arm: 0.7, owner: k.idx });
      if (this.bananas.length > 16) this.bananas.shift();
    } else if (k.item === 3) k.shield = SHIELD_T;
    k.item = 0;
  }

  // ------------------------------------------------------------------ ranking helpers
  /** Ranks (0 = first): finishers by time, then everybody else by progress. */
  ranks(): number[] {
    const ord = this.karts.map((k) => k.idx).sort((a, b) => {
      const ka = this.karts[a], kb = this.karts[b];
      if (ka.finished && kb.finished) return ka.finished - kb.finished;
      if (ka.finished) return -1; if (kb.finished) return 1;
      return kb.d - ka.d;
    });
    this.order = ord;
    const r = new Array<number>(ord.length);
    ord.forEach((idx, p) => { r[idx] = p; });
    return r;
  }

  // ------------------------------------------------------------------ bots
  /** Pure-pursuit driver. Difficulty changes speed cap, steering noise, drift use and item skills. */
  autoPilot(k: Kart, diff: 1 | 2 | 3): KartInput {
    const tr = this.tr, v = Math.hypot(k.vx, k.vy);
    const look = 80 + v * 0.42, p = pointAt(tr, k.prevS + look, k.botLine * tr.hw);
    const diffA = wrapPi(Math.atan2(p.y - k.y, p.x - k.x) - k.a);
    const noise = [0, 0.32, 0.14, 0.05][diff];
    let steer = Math.max(-1, Math.min(1, diffA * 2.1 + (this.botRng.next() - 0.5) * noise));
    if (k.spin > 0) steer = 0;
    // drifting through sharp bends (level 2+ bots)
    const a1 = pointAt(tr, k.prevS + 60).a, a2 = pointAt(tr, k.prevS + 60 + 150 + v * 0.2).a, bend = wrapPi(a2 - a1);
    if (diff >= 3) {
      if (!k.botDrift && Math.abs(bend) > 1.0 && v > 240 && Math.abs(steer) > 0.35 && Math.sign(steer) === Math.sign(bend)) k.botDrift = true;
      else if (k.botDrift && (Math.abs(bend) < 0.4 || v < 150 || k.spin > 0)) k.botDrift = false;
    } else k.botDrift = false;
    // items
    if (k.item) {
      k.botHold += 1 / 30;
      let use = false;
      if (k.item === 1) use = k.boostT <= 0 && Math.abs(bend) < 0.5 && k.botHold > 0.6;
      else if (k.item === 3) use = this.bananas.some((b) => Math.hypot(b.x - k.x, b.y - k.y) < 220) || k.botHold > 5;
      else use = k.botHold > 1.5 && (this.karts.some((o) => o !== k && Math.hypot(o.x - k.x, o.y - k.y) < 260 && (o.x - k.x) * Math.cos(k.a) + (o.y - k.y) * Math.sin(k.a) < -30) || k.botHold > 6);
      if (use) { k.botU++; k.botHold = 0; }
    } else k.botHold = 0;
    return { s: Math.round(steer * 4), d: k.botDrift ? 1 : 0, u: k.botU };
  }

  bot(id: PlayerId, diff: 1 | 2 | 3): KartInput | null {
    const k = this.karts.find((q) => q.id === id);
    if (!k || k.finished || !this.started) return null;
    if (k.botDiff !== diff || !k.botInit) { k.botInit = true; k.botDiff = diff; k.cap = this.speedMul * [0, 0.8, 0.9, 0.97][diff] * (0.96 + this.botRng.next() * 0.06); k.botLine = (this.botRng.next() - 0.5) * 0.5; }
    const lapLine = this.tick % 400 === 0; if (lapLine) k.botLine = (this.botRng.next() - 0.5) * 0.5;
    return this.autoPilot(k, diff);
  }

  // ------------------------------------------------------------------ output
  snapshot(): { k: number; g: number; t: number; c: number[][]; b: number[]; o: number; r: number[] } {
    const r = this.ranks();
    const c = this.karts.map((k) => {
      const f = (k.driftOn ? 1 : 0) | (k.boostT > 0 ? 2 : 0) | (k.shield > 0 ? 4 : 0) | (k.spin > 0 ? 8 : 0) | (k.finished ? 16 : 0) | (k.item << 5) | (k.driftOn ? driftLevel(k.driftT) << 7 : 0);
      return [Math.round(k.x), Math.round(k.y), Math.round((((k.a % 6.283185307179586) + 6.283185307179586) % 6.283185307179586) * 100), Math.round(Math.hypot(k.vx, k.vy)), f, Math.round(k.d)];
    });
    const b: number[] = []; for (const ba of this.bananas) b.push(Math.round(ba.x), Math.round(ba.y));
    let o = 0; this.boxT.forEach((t, i) => { if (t <= 0) o |= 1 << i; });
    return { k: this.tick, g: Math.max(0, Math.round(this.cd * 10)), t: Math.round(this.rt * 10), c, b, o, r };
  }

  result(): Ranking {
    const len = this.tr.len * this.laps, scores: Record<PlayerId, number> = {};
    for (const k of this.karts) scores[k.id] = k.finished ? 1000 + Math.max(0, Math.round((this.durationSec * 1000 - k.finished) / 10)) : Math.round(999 * Math.max(0, Math.min(1, k.d / len)));
    // finishers are ordered by their time (score already encodes it); everybody else by progress
    const byId = new Map(this.karts.map((k) => [k.id, k]));
    const placements = rankByScore(scores, true).map((p) => {
      const k = byId.get(p.playerId);
      return { ...p, label: !k ? undefined : k.finished ? `Ziel: ${(k.finished / 1000).toFixed(1).replace('.', ',')} s` : `${Math.round(100 * Math.max(0, Math.min(1, k.d / len)))} % Strecke` };
    });
    const hl: Highlight[] = [];
    const fast = this.karts.filter((k) => k.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0];
    if (fast) hl.push({ title: 'Schnellste Runde', playerId: fast.id, detail: `${fast.bestLap.toFixed(1).replace('.', ',')} s` });
    const drift = [...this.karts].sort((a, b) => b.boosts - a.boosts)[0];
    if (drift && drift.boosts >= 3) hl.push({ title: 'Drift-König', playerId: drift.id, detail: `${drift.boosts} Mini-Boosts` });
    const ban = [...this.karts].sort((a, b) => b.bananaHits - a.bananaHits)[0];
    if (ban && ban.bananaHits >= 1) hl.push({ title: 'Bananen-Schreck', playerId: ban.id, detail: `${ban.bananaHits} Treffer` });
    if (!hl.length && placements[0]) hl.push({ title: 'Pole-Position', playerId: placements[0].playerId, detail: this.tr.def.name });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
