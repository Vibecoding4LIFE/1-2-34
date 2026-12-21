// Kanonen-Duell: pure rules. Every player owns one tower on a RING (the world wraps around, so shots that leave on one
// side come back on the other). All players aim at the same time, then all shells fly at once; the host resolves the
// flight with a fixed 1/60 s step in the closed-form ballistic model below, clients only animate the same formulas.
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const ROWS = 6;            // blocks per tower
export const RH = 22;             // block height (world units)
export const HW = 20;             // tower half width
export const GRAVITY = 100;       // units / s²
export const VMAX = 255;          // muzzle speed at power 100 -> ~650 units range at 45° without wind
export const SPLASH = 10;         // a ground impact this close to a tower edge still shakes loose one block
export const SHELL_R = 3;
export const STEP = 1 / 60;
export const MAX_FLIGHT = 9;      // seconds
export const WIND_MAX = 35;       // units / s²
export const WIND_BY = [10, WIND_MAX, 52];   // strongest wind by difficulty
export const A_MIN = 5, A_MAX = 175, P_MIN = 10, P_MAX = 100;
export const LEAD_MS = 1200;
export const COOL_MS = 1500;
export const SLACK_MS = 1500;
export const AIM_GRACE_MS = 350;

export const ringLength = (n: number): number => Math.max(480, n * 100);
export const towerX = (i: number, n: number): number => (i * ringLength(n)) / n;
export const wrap = (d: number, C: number): number => { const m = ((d % C) + C) % C; return m > C / 2 ? m - C : m; };
export const windFor = (seed: number, round: number, diff: 1 | 2 | 3 = 2): number => Math.round((forkRng(seed, `wind${round}`).next() * 2 - 1) * WIND_BY[diff - 1]);
export const aimMsFor = (speed: 1 | 2 | 3, durationSec: number): number => (durationSec <= 15 ? 4200 : Math.round(7000 - (speed - 1) * 800));

export interface ShotParams { a: number; p: number }
export interface Muzzle { x: number; y: number }

/** Closed-form shell position at time t (seconds). y up, ground at 0. */
export function shellAt(m: Muzzle, s: ShotParams, wind: number, t: number): { x: number; y: number } {
  const v = (s.p / 100) * VMAX, r = (s.a * Math.PI) / 180;
  return { x: m.x + v * Math.cos(r) * t + 0.5 * wind * t * t, y: m.y + v * Math.sin(r) * t - 0.5 * GRAVITY * t * t };
}
/** Time at which a free shell (no towers) reaches the ground. */
export function groundTime(m: Muzzle, s: ShotParams): number {
  const vy = (s.p / 100) * VMAX * Math.sin((s.a * Math.PI) / 180);
  return (vy + Math.sqrt(vy * vy + 2 * GRAVITY * m.y)) / GRAVITY;
}
export const landingX = (m: Muzzle, s: ShotParams, wind: number): number => shellAt(m, s, wind, groundTime(m, s)).x;

export interface ShotIn { si: number; a: number; p: number }
export interface ShotOut { si: number; a: number; p: number; ms: number; hit: number; kill: boolean }

/** Resolves a whole flight. `hp` is mutated (blocks removed). Returns one result per shot with its impact time. */
export function resolveFlight(shots: ShotIn[], hp: number[], wind: number): { out: ShotOut[]; dmg: number[]; kills: number[] } {
  const n = hp.length, C = ringLength(n);
  const mz = shots.map((s) => ({ x: towerX(s.si, n), y: hp[s.si] * RH + 8 }));
  const done = shots.map(() => false);
  const out: ShotOut[] = shots.map((s) => ({ si: s.si, a: s.a, p: s.p, ms: 0, hit: -1, kill: false }));
  const dmg = Array(n).fill(0), kills = Array(n).fill(0);
  const steps = Math.ceil(MAX_FLIGHT / STEP);
  let open = shots.length;
  for (let k = 1; k <= steps && open > 0; k++) {
    const t = k * STEP;
    for (let i = 0; i < shots.length; i++) {
      if (done[i]) continue;
      const s = shots[i], pos = shellAt(mz[i], s, wind, t);
      let hit = -1;
      if (t > 0.08) {
        for (let j = 0; j < n; j++) {
          if (j === s.si || hp[j] <= 0) continue;
          if (Math.abs(wrap(pos.x - towerX(j, n), C)) <= HW + SHELL_R && pos.y <= hp[j] * RH + SHELL_R && pos.y >= -SHELL_R) { hit = j; break; }
        }
      }
      if (hit < 0 && pos.y <= 0 && t > 0.08) {
        // ground impact: graze the nearest tower whose edge is within SPLASH
        let best = -1, bd = HW + SHELL_R + SPLASH;
        for (let j = 0; j < n; j++) {
          if (j === s.si || hp[j] <= 0) continue;
          const d = Math.abs(wrap(pos.x - towerX(j, n), C));
          if (d <= bd) { bd = d; best = j; }
        }
        hit = best; done[i] = true; open--; out[i].ms = Math.round(t * 1000);
        if (best >= 0) { hp[best]--; dmg[s.si]++; if (hp[best] <= 0) { kills[s.si]++; out[i].kill = true; } }
        out[i].hit = best;
        continue;
      }
      if (hit >= 0) {
        done[i] = true; open--; out[i].ms = Math.round(t * 1000); out[i].hit = hit;
        hp[hit]--; dmg[s.si]++;
        if (hp[hit] <= 0) { kills[s.si]++; out[i].kill = true; }
      }
    }
  }
  for (let i = 0; i < shots.length; i++) if (!done[i]) out[i].ms = Math.round(MAX_FLIGHT * 1000);
  return { out, dmg, kills };
}

export type Phase = 'wait' | 'aim' | 'fly' | 'cool' | 'over';

export interface ParsedAim { r: number; a: number; p: number; f: boolean }
export function parseAim(input: unknown): ParsedAim | null {
  if (!input || typeof input !== 'object') return null;
  const { r, a, p, f } = input as Record<string, unknown>;
  if (typeof r !== 'number' || !Number.isInteger(r) || r < 1 || r > 99) return null;
  if (typeof a !== 'number' || !Number.isInteger(a) || a < A_MIN || a > A_MAX) return null;
  if (typeof p !== 'number' || !Number.isInteger(p) || p < P_MIN || p > P_MAX) return null;
  return { r, a, p, f: f === 1 || f === true };
}

interface PS { dmg: number; kills: number; survived: number; aim: ShotParams | null; locked: boolean; hits: number; best: number; botPlan: { r: number; at: number; a: number; p: number; skip: boolean } | null }

export interface DuelSnapshot { r: number; ph: number; t: number; hp: number[]; sc: number[]; k: number[]; sh?: number[][]; w: number; m: number }

export class DuelGame {
  readonly n: number; readonly C: number;
  readonly hp: number[];
  phase: Phase = 'wait';
  round = 0;
  wind = 0;
  phaseAt = 0; aimEnd = 0; flyEnd = 0; coolEnd = 0;
  lastShots: ShotOut[] = [];
  private st: PS[];
  private botRng: Rng;
  private started = false;
  private aimMs: number;
  private minFlightMs = 2500;
  private endNominal = 0;
  stats = { rounds: 0 };

  constructor(readonly ids: PlayerId[], readonly durationSec: number, readonly speed: 1 | 2 | 3, readonly difficulty: 1 | 2 | 3, readonly seed: number) {
    this.n = ids.length; this.C = ringLength(this.n);
    this.hp = ids.map(() => ROWS);
    this.st = ids.map(() => ({ dmg: 0, kills: 0, survived: 0, aim: null, locked: false, hits: 0, best: 0, botPlan: null }));
    this.botRng = forkRng(seed, 'duel-bots');
    this.aimMs = Math.round(aimMsFor(speed, durationSec) * [1.2, 1, 0.8][difficulty - 1]);
  }

  start(now: number): void {
    this.started = true; this.endNominal = now + this.durationSec * 1000;
    this.phase = 'wait'; this.phaseAt = now; this.coolEnd = now + LEAD_MS;
  }
  alive(i: number): boolean { return this.hp[i] > 0; }
  aliveCount(): number { return this.hp.filter((h) => h > 0).length; }
  scoreOf(i: number): number { const s = this.st[i]; return s.dmg * 100 + s.survived * 20 + this.hp[i] * 10; }
  stat(i: number): Readonly<PS> { return this.st[i]; }
  isOver(now: number): boolean { return this.phase === 'over' && now >= this.coolEnd; }
  /** Seconds the round needs beyond the nominal duration. */
  extraSec(now: number): number {
    if (this.phase === 'over' || this.phase === 'wait') return 0;
    const end = this.phase === 'aim' ? this.aimEnd + this.minFlightMs + COOL_MS : this.phase === 'fly' ? this.flyEnd + COOL_MS : this.coolEnd;
    void now;
    return Math.max(0, (end - this.endNominal) / 1000);
  }

  input(i: number, msg: unknown, now: number): boolean {
    const m = parseAim(msg); const s = this.st[i];
    if (!m || !s || !this.started || this.phase !== 'aim' || m.r !== this.round || !this.alive(i) || s.locked) return false;
    if (now > this.aimEnd + AIM_GRACE_MS) return false;
    s.aim = { a: m.a, p: m.p };
    if (m.f) s.locked = true;
    return true;
  }

  update(now: number): void {
    if (!this.started) return;
    if (this.phase === 'wait' && now >= this.coolEnd) this.nextRound(now);
    else if (this.phase === 'aim') {
      const open = this.ids.every((_, i) => !this.alive(i) || this.st[i].locked);
      if (now >= this.aimEnd || (open && now >= this.phaseAt + 1500)) this.fire(now);
    } else if (this.phase === 'fly' && now >= this.flyEnd) {
      this.phase = 'cool'; this.coolEnd = now + COOL_MS; this.phaseAt = now;
    } else if (this.phase === 'cool' && now >= this.coolEnd) this.nextRound(now);
  }

  private nextRound(now: number): void {
    const need = this.aimMs + this.minFlightMs + COOL_MS;
    if (this.aliveCount() <= 1 || (this.round > 0 && now + need > this.endNominal + SLACK_MS)) { this.phase = 'over'; this.coolEnd = now + 200; return; }
    this.round++; this.stats.rounds++;
    this.wind = windFor(this.seed, this.round, this.difficulty);
    this.phase = 'aim'; this.phaseAt = now; this.aimEnd = now + this.aimMs;
    for (const s of this.st) { s.aim = null; s.locked = false; }
  }

  private fire(now: number): void {
    const shots: ShotIn[] = [];
    this.ids.forEach((_, i) => { const s = this.st[i]; if (this.alive(i) && s.aim) shots.push({ si: i, a: s.aim.a, p: s.aim.p }); });
    for (let i = 0; i < this.n; i++) if (this.alive(i)) this.st[i].survived++;
    const before = this.hp.slice();
    const { out, dmg, kills } = resolveFlight(shots, this.hp, this.wind);
    this.lastShots = out;
    out.forEach((o) => { if (o.hit >= 0) { this.st[o.si].hits++; } });
    for (let i = 0; i < this.n; i++) { this.st[i].dmg += dmg[i]; this.st[i].kills += kills[i]; this.st[i].best = Math.max(this.st[i].best, dmg[i]); }
    void before;
    if (!out.length) { this.phase = 'cool'; this.coolEnd = now + COOL_MS; this.phaseAt = now; return; }
    const longest = Math.max(...out.map((o) => o.ms));
    this.phase = 'fly'; this.phaseAt = now; this.flyEnd = now + longest + 700;
    this.minFlightMs = Math.max(2500, longest);
  }

  snapshot(): DuelSnapshot {
    const ph = this.phase === 'wait' ? 0 : this.phase === 'aim' ? 1 : this.phase === 'fly' ? 2 : this.phase === 'cool' ? 3 : 4;
    const snap: DuelSnapshot = { r: this.round, ph, t: this.phaseAt, hp: this.hp.slice(), sc: this.ids.map((_, i) => this.scoreOf(i)), k: this.st.map((s) => (s.locked ? 1 : 0)), w: this.wind, m: this.phase === 'aim' ? this.aimEnd - this.phaseAt : 0 };
    if (this.phase === 'fly' || this.phase === 'cool') snap.sh = this.lastShots.map((o) => [o.si, o.a, o.p, o.ms, o.hit]);
    return snap;
  }

  // ------------------------------------------------------------------ bots
  static readonly SIGMA_A = { 1: 10, 2: 5, 3: 2 } as const;
  static readonly SIGMA_P = { 1: 0.2, 2: 0.09, 3: 0.035 } as const;

  private gauss(): number { return (this.botRng.next() + this.botRng.next() + this.botRng.next() - 1.5) * 2; }

  /** Best (angle, power) for a bot at tower i to land on x: scans power and angle on the closed form. */
  solve(i: number, tx: number): ShotParams {
    const m: Muzzle = { x: towerX(i, this.n), y: this.hp[i] * RH + 8 };
    let best: ShotParams = { a: 45, p: 70 }, be = Infinity;
    for (let p = 40; p <= P_MAX; p += 4) for (let a = A_MIN; a <= A_MAX; a += 2) {
      const e = Math.abs(wrap(landingX(m, { a, p }, this.wind) - tx, this.C)) + (a > 80 && a < 100 ? 4 : 0);
      if (e < be - 0.01 || (Math.abs(e - be) <= 0.01 && this.botRng.next() < 0.3)) { be = e; best = { a, p }; }
    }
    return best;
  }

  bot(i: number, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[i];
    if (!s || this.phase !== 'aim' || !this.alive(i) || s.locked) return null;
    if (!s.botPlan || s.botPlan.r !== this.round) {
      const foes: number[] = [];
      for (let j = 0; j < this.n; j++) if (j !== i && this.alive(j)) foes.push(j);
      let tgt = foes[this.botRng.int(0, foes.length - 1)];
      if (difficulty >= 3 && foes.length) tgt = foes.slice().sort((a, b) => this.scoreOf(b) - this.scoreOf(a) || this.hp[a] - this.hp[b])[0];
      const base = foes.length ? this.solve(i, towerX(tgt, this.n)) : { a: 45, p: 70 };
      const a = Math.round(Math.min(A_MAX, Math.max(A_MIN, base.a + this.gauss() * DuelGame.SIGMA_A[difficulty])));
      const p = Math.round(Math.min(P_MAX, Math.max(P_MIN, base.p * (1 + this.gauss() * DuelGame.SIGMA_P[difficulty]))));
      const delay = [0.55, 0.4, 0.28][difficulty - 1] * this.aimMs + this.botRng.next() * 0.25 * this.aimMs;
      s.botPlan = { r: this.round, at: this.phaseAt + delay, a, p, skip: difficulty === 1 && this.botRng.next() < 0.12 };
    }
    const b = s.botPlan;
    if (now < b.at) return null;
    if (b.skip) { b.at = Infinity; return null; }
    b.at = Infinity; // one shot per round
    return { r: this.round, a: b.a, p: b.p, f: 1 };
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    this.ids.forEach((id, i) => { scores[id] = this.scoreOf(i); });
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    const idx = (f: (i: number) => number): number => { let b = 0; for (let i = 1; i < this.n; i++) if (f(i) > f(b)) b = i; return b; };
    const topD = idx((i) => this.st[i].dmg);
    if (this.st[topD].dmg > 0) hl.push({ title: 'Scharfschütze', playerId: this.ids[topD], detail: `${this.st[topD].dmg} Treffer` });
    const topK = idx((i) => this.st[i].kills);
    if (this.st[topK].kills > 0) hl.push({ title: 'Turmbrecher', playerId: this.ids[topK], detail: this.st[topK].kills === 1 ? 'Ein Turm gefällt' : `${this.st[topK].kills} Türme gefällt` });
    const topB = idx((i) => this.st[i].best);
    if (this.st[topB].best >= 2 && hl.length < 3) hl.push({ title: 'Salvenkönig', playerId: this.ids[topB], detail: `${this.st[topB].best} Treffer in einer Runde` });
    const surv = idx((i) => this.hp[i] * 10 + this.st[i].survived);
    if (hl.length < 3 && this.hp[surv] > 0 && this.hp[surv] < ROWS) hl.push({ title: 'Zäher Turm', playerId: this.ids[surv], detail: `noch ${this.hp[surv]} von ${ROWS} Blöcken` });
    if (!hl.length && placements[0]) hl.push({ title: 'Alles daneben', playerId: placements[0].playerId, detail: 'Pulverdampf, aber kein Treffer' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}

export { createRng, rankByScore };
