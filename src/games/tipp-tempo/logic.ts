// Tipp-Tempo: pure rules. Tap as often as you can; power-ups (Doppel-Tipp, Frost) appear for everybody at the
// same seeded moments and the earliest claim (shared-clock timestamp) wins. All functions take the shared clock
// `now` (ms) explicitly so the whole thing is unit-testable without timers.
import type { Rng } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

/** Human ceiling for taps per second; anything above is dropped by the host. */
export const MAX_TAPS_PER_SEC = 16;
/** How many taps a late/batched message may "catch up" at once (about one second of max-speed tapping). */
export const BURST_CREDIT = 16;
export const DOUBLE_MS = 3000;
export const FROST_MS = 2000;
/** How long a power-up icon stays on screen when nobody grabs it. */
export const PU_LIFE_MS = 3500;
/** By difficulty: how long an icon stays and how long frost lasts. */
export const LEVEL = { 1: { life: 4500, frost: 1200 }, 2: { life: PU_LIFE_MS, frost: FROST_MS }, 3: { life: 2200, frost: 3200 } } as const;
/** Nobody reacts faster than this to a freshly spawned icon. */
export const MIN_REACT_MS = 120;
/** After the first claim the host waits this long for earlier-stamped claims from other devices. */
export const CLAIM_WINDOW_MS = 450;
export const FUTURE_TOLERANCE_MS = 300;

export type PuType = 'x' | 'f'; // x = Doppel-Tipp, f = Frost

export interface PuSpawn { id: number; ty: PuType; x: number; y: number; atMs: number }

/** Seeded power-up schedule (offsets from game start). Identical on every device that uses the same seed. */
export function makeSchedule(rng: Rng, durationSec: number): PuSpawn[] {
  const out: PuSpawn[] = [];
  const gap = Math.max(4, durationSec / 4);
  let t = durationSec * 0.17;
  let id = 1;
  while (t < durationSec - PU_LIFE_MS / 1000 - 0.5) {
    out.push({ id: id++, ty: rng.next() < 0.5 ? 'x' : 'f', x: 0.15 + rng.next() * 0.7, y: 0.15 + rng.next() * 0.7, atMs: Math.round(t * 1000) });
    t += gap + (rng.next() - 0.5) * 2;
  }
  return out;
}

export interface TapMsg { n: number; t: number }
export interface ClaimMsg { g: number; t: number }

export function parseTap(input: unknown): TapMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { n, t } = input as Record<string, unknown>;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 100000) return null;
  return { n, t: typeof t === 'number' && Number.isFinite(t) ? t : 0 };
}
export function parseClaim(input: unknown): ClaimMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { g, t } = input as Record<string, unknown>;
  if (typeof g !== 'number' || !Number.isInteger(g) || g < 1 || g > 999) return null;
  if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  return { g, t };
}

export type TipEvent =
  | { k: 'pu'; id: number; ty: PuType; x: number; y: number; at: number; ex: number }
  | { k: 'got'; id: number; by: PlayerId; ty: PuType; to?: PlayerId; until: number }
  | { k: 'gone'; id: number };

interface PState {
  score: number; raw: number; credit: number; creditAt: number; frozenUntil: number; doubleUntil: number;
  bucket: number[]; frozenMs: number; pus: number; frostsHit: number; taps: number; rejected: number;
  // bot memory
  botN: number; botAt: number; botFrac: number; botPlan: Map<number, number>;
}
interface Open { spawn: PuSpawn; ex: number; claims: { by: PlayerId; t: number; arrived: number }[]; done: boolean }

export class TipGame {
  readonly ids: PlayerId[];
  readonly schedule: PuSpawn[];
  private st: Record<PlayerId, PState> = {};
  private open = new Map<number, Open>();
  private nextSpawn = 0;
  private startAt = 0;
  private started = false;
  private hostRng: Rng;
  private botRng: Rng;
  events: TipEvent[] = [];
  /** wall-clock-free memory of the last time update() ran */
  private lastNow = 0;

  constructor(ids: PlayerId[], _bots: PlayerId[], readonly durationSec: number, sharedRng: Rng, seed: number, readonly diff: 1 | 2 | 3 = 2) {
    this.ids = ids;
    this.schedule = makeSchedule(sharedRng, durationSec);
    this.hostRng = forkRng(seed, 'tipp-host');
    this.botRng = forkRng(seed, 'tipp-bots');
    for (const id of ids) {
      this.st[id] = {
        score: 0, raw: 0, credit: 2, creditAt: 0, frozenUntil: 0, doubleUntil: 0, bucket: [], frozenMs: 0, pus: 0, frostsHit: 0, taps: 0, rejected: 0,
        botN: 0, botAt: 0, botFrac: 0, botPlan: new Map(),
      };
    }
  }

  start(now: number): void {
    this.started = true; this.startAt = now; this.lastNow = now;
    for (const s of Object.values(this.st)) s.creditAt = now;
  }

  get running(): boolean { return this.started; }
  elapsedMs(now: number): number { return now - this.startAt; }
  isOver(now: number): boolean { return this.started && now - this.startAt >= this.durationSec * 1000; }
  scoreOf(id: PlayerId): number { return this.st[id]?.score ?? 0; }
  isFrozen(id: PlayerId, now: number): boolean { return (this.st[id]?.frozenUntil ?? 0) > now; }
  isDouble(id: PlayerId, now: number): boolean { return (this.st[id]?.doubleUntil ?? 0) > now; }
  stats(id: PlayerId): Readonly<PState> { return this.st[id]; }

  /** Cumulative tap count from a client. Returns the points that were credited. */
  tap(id: PlayerId, msg: unknown, now: number): number {
    const s = this.st[id];
    const m = parseTap(msg);
    if (!s || !m || !this.started || this.isOver(now)) return 0;
    if (m.n <= s.raw) return 0;                      // duplicate / out-of-order / not growing
    const delta = m.n - s.raw;
    s.raw = m.n;
    s.credit = Math.min(BURST_CREDIT, s.credit + (MAX_TAPS_PER_SEC * (now - s.creditAt)) / 1000);
    s.creditAt = now;
    if (s.frozenUntil > now) { s.rejected += delta; return 0; }
    const ok = Math.min(delta, Math.floor(s.credit));
    s.credit -= ok;
    s.rejected += delta - ok;
    if (ok <= 0) return 0;
    const gain = ok * (s.doubleUntil > now ? 2 : 1);
    s.score += gain; s.taps += ok;
    const sec = Math.min(Math.floor((now - this.startAt) / 1000), 999);
    s.bucket[sec] = (s.bucket[sec] ?? 0) + ok;
    return gain;
  }

  /** A client says "I tapped power-up g at shared time t". The earliest t wins once the claim window is over. */
  claim(id: PlayerId, msg: unknown, now: number): boolean {
    const m = parseClaim(msg);
    const o = m && this.open.get(m.g);
    if (!m || !o || o.done || !this.st[id]) return false;
    if (o.claims.some((c) => c.by === id)) return false;
    if (m.t > now + FUTURE_TOLERANCE_MS) return false;
    const at = this.startAt + o.spawn.atMs;
    if (m.t < at + MIN_REACT_MS || m.t > o.ex + 400) return false;
    o.claims.push({ by: id, t: m.t, arrived: now });
    return true;
  }

  /** Advance the schedule and resolve claims. Call every tick with the shared clock. */
  update(now: number): void {
    if (!this.started) return;
    for (const id of this.ids) {
      const s = this.st[id];
      if (s.frozenUntil > this.lastNow) s.frozenMs += Math.min(now, s.frozenUntil) - this.lastNow;
    }
    this.lastNow = now;
    while (this.nextSpawn < this.schedule.length && now >= this.startAt + this.schedule[this.nextSpawn].atMs) {
      const sp = this.schedule[this.nextSpawn++];
      const at = this.startAt + sp.atMs;
      const o: Open = { spawn: sp, ex: at + LEVEL[this.diff].life, claims: [], done: false };
      this.open.set(sp.id, o);
      this.events.push({ k: 'pu', id: sp.id, ty: sp.ty, x: Math.round(sp.x * 1000) / 1000, y: Math.round(sp.y * 1000) / 1000, at, ex: o.ex });
    }
    for (const o of this.open.values()) {
      if (o.done) continue;
      const first = o.claims.length ? Math.min(...o.claims.map((c) => c.arrived)) : Infinity;
      if (o.claims.length && now >= Math.min(first + CLAIM_WINDOW_MS, o.ex + CLAIM_WINDOW_MS + 400)) this.resolve(o, now);
      else if (!o.claims.length && now >= o.ex + 400) { o.done = true; this.events.push({ k: 'gone', id: o.spawn.id }); }
    }
  }

  private resolve(o: Open, now: number): void {
    o.done = true;
    const order = (id: PlayerId) => this.ids.indexOf(id);
    const win = [...o.claims].sort((a, b) => a.t - b.t || order(a.by) - order(b.by))[0];
    const w = this.st[win.by];
    w.pus++;
    if (o.spawn.ty === 'x') {
      w.doubleUntil = Math.max(w.doubleUntil, now) + DOUBLE_MS;
      this.events.push({ k: 'got', id: o.spawn.id, by: win.by, ty: 'x', until: w.doubleUntil });
    } else {
      const others = this.ids.filter((i) => i !== win.by && this.st[i].frozenUntil <= now);
      others.sort((a, b) => this.st[b].score - this.st[a].score || order(a) - order(b));
      const pool = others.slice(0, Math.max(1, Math.min(3, others.length)));
      const victim = pool.length ? this.hostRng.pick(pool) : undefined;
      if (victim) { this.st[victim].frozenUntil = now + LEVEL[this.diff].frost; this.st[victim].frostsHit++; }
      this.events.push({ k: 'got', id: o.spawn.id, by: win.by, ty: 'f', to: victim, until: now + LEVEL[this.diff].frost });
    }
  }

  drainEvents(): TipEvent[] { const e = this.events; this.events = []; return e; }

  /** Compact snapshot: scores in player order + indices of frozen / doubled players. */
  snapshot(now: number): { s: number[]; z: number[]; d: number[] } {
    const z: number[] = [], d: number[] = [];
    this.ids.forEach((id, i) => { if (this.isFrozen(id, now)) z.push(i); if (this.isDouble(id, now)) d.push(i); });
    return { s: this.ids.map((id) => this.st[id].score), z, d };
  }

  // ------------------------------------------------------------------ bots
  /** Bot tap speed (taps/s) by difficulty: beatable, competitive, strong. */
  static readonly BOT_RATE: Record<1 | 2 | 3, number> = { 1: 3.4, 2: 5.6, 3: 8.2 };
  static readonly BOT_REACT_MS: Record<1 | 2 | 3, number> = { 1: 1500, 2: 950, 3: 520 };

  bot(id: PlayerId, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[id];
    if (!s || !this.started || this.isOver(now)) return null;
    // power-up claims first: each bot decides once per icon whether and when it goes for it
    for (const o of this.open.values()) {
      if (o.done) continue;
      const at = this.startAt + o.spawn.atMs;
      if (now < at) continue;
      let plan = s.botPlan.get(o.spawn.id);
      if (plan === undefined) {
        const skip = this.botRng.next() < (difficulty === 1 ? 0.45 : difficulty === 2 ? 0.2 : 0.05);
        plan = skip ? -1 : at + TipGame.BOT_REACT_MS[difficulty] * (0.7 + this.botRng.next() * 0.9);
        s.botPlan.set(o.spawn.id, plan);
      }
      if (plan > 0 && now >= plan) { s.botPlan.set(o.spawn.id, -1); return { g: o.spawn.id, t: plan } as ClaimMsg; }
    }
    // tapping: rate wobbles every ~1.2 s like a real finger
    const dt = Math.max(0, now - (s.botAt || now));
    s.botAt = now;
    if (now - this.startAt < 400) return null;
    const wobble = 0.7 + ((Math.sin(now / 1100 + id.length * 1.7) + 1) / 2) * 0.6;
    s.botFrac += (TipGame.BOT_RATE[difficulty] * wobble * dt) / 1000;
    const whole = Math.floor(s.botFrac);
    if (whole <= 0) return null;
    s.botFrac -= whole; s.botN += whole;
    return { n: s.botN, t: now } as TapMsg;
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = this.st[id].score;
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    const peak = (id: PlayerId) => Math.max(0, ...this.st[id].bucket.map((x) => x ?? 0));
    const fast = [...this.ids].sort((a, b) => peak(b) - peak(a))[0];
    if (fast && peak(fast) >= 3) hl.push({ title: 'Schnellster Finger', playerId: fast, detail: `${peak(fast)} Taps in einer Sekunde` });
    const col = [...this.ids].sort((a, b) => this.st[b].pus - this.st[a].pus)[0];
    if (col && this.st[col].pus > 0) hl.push({ title: 'Power-Sammler', playerId: col, detail: `${this.st[col].pus} Power-Up${this.st[col].pus > 1 ? 's' : ''}` });
    const ice = [...this.ids].sort((a, b) => this.st[b].frostsHit - this.st[a].frostsHit)[0];
    if (ice && this.st[ice].frostsHit > 0) hl.push({ title: 'Eis-Opfer', playerId: ice, detail: `${this.st[ice].frostsHit}x eingefroren` });
    if (!hl.length && placements[0]) hl.push({ title: 'Meiste Taps', playerId: placements[0].playerId, detail: `${placements[0].score} Punkte` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}

export { rankByScore };
