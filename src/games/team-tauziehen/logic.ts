// Team-Tauziehen: pure rules. Two teams pull one rope. The host defines the beat grid on the shared clock (beat k at
// t0 + k * beatMs); every client sends CUMULATIVE tap batches { k:'t', c: total taps, t: [latest timestamps] }. The host
// grades each timestamp against the grid: on-beat taps pull (and build a combo), off-beat taps pull nothing and PENALISE
// the own team a little, so spamming loses against rhythm. "Power-Moments" are a seeded symbol sequence worth a big pull.
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const LEAD_MS = 2500;
export const PERFECT_MS = 90;
export const GOOD_MS = 170;
export const MIN_GAP_MS = 70;           // faster than ~14 taps/s is rejected
export const FUTURE_MS = 300;
export const STALE_MS = 3500;
export const MAX_BATCH = 16;
export const OFF_PENALTY = 0.12;        // pull units lost by the own team per off-beat tap
export const U = 0.026;                 // rope units per pull unit (whole team on beat -> one pull unit per beat)
export const PM_SYMBOLS = 4;
export const PM_BASE = 4;               // pull units of a completed Power-Moment (plus up to PM_SPEED for speed)
export const PM_SPEED = 3;
export const MIN_QTE_TAP_MS = 110;
export const END_HOLD_MS = 1600;

export const bpmFor = (speed: 1 | 2 | 3): number => [100, 112, 124][speed - 1];
export const beatMsFor = (speed: 1 | 2 | 3): number => 60000 / bpmFor(speed);
export const comboMult = (combo: number): number => 1 + Math.min(10, combo) * 0.1;

export type Grade = 'perfect' | 'good' | 'off';
/** Grades a tap timestamp. `lastBeat` = last beat index this player already scored (each beat counts once). */
export function gradeTap(t: number, t0: number, beatMs: number, lastBeat: number): { grade: Grade; beat: number; err: number } {
  const beat = Math.round((t - t0) / beatMs), err = t - (t0 + beat * beatMs), d = Math.abs(err);
  if (beat < 0 || beat <= lastBeat) return { grade: 'off', beat, err };
  if (d <= PERFECT_MS) return { grade: 'perfect', beat, err };
  if (d <= GOOD_MS) return { grade: 'good', beat, err };
  return { grade: 'off', beat, err };
}

export interface PmPlan { at: number; len: number; ms: number; seq: number[] }
/** Power-Moment schedule: identical on host and clients (seeded). Times are offsets from t0 in ms. */
export function pmPlan(seed: number, durationSec: number, difficulty: 1 | 2 | 3): PmPlan[] {
  const total = Math.max(0, durationSec * 1000 - LEAD_MS);
  const count = durationSec <= 15 ? 1 : Math.max(1, Math.floor(durationSec / 22));
  const rng = forkRng(seed, 'tug-pm');
  const out: PmPlan[] = [];
  const len = difficulty >= 3 ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const slot = total / (count + 1);
    const at = Math.round(slot * (i + 1) - 2000 + rng.int(-800, 800));
    out.push({ at: Math.max(durationSec <= 15 ? 2500 : 4000, at), len, ms: durationSec <= 15 ? 4500 : 5200, seq: distinctRun(rng, len) });
  }
  return out;
}

function distinctRun(rng: { int(a: number, b: number): number }, len: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < len; k++) { let v = rng.int(0, PM_SYMBOLS - 1); if (k > 0 && v === out[k - 1]) v = (v + 1 + rng.int(0, PM_SYMBOLS - 2)) % PM_SYMBOLS; out.push(v); }
  return out;
}

export function parseTaps(input: unknown): { c: number; t: number[] } | null {
  if (!input || typeof input !== 'object') return null;
  const { k, c, t } = input as Record<string, unknown>;
  if (k !== 't' || typeof c !== 'number' || !Number.isInteger(c) || c < 1 || c > 100000) return null;
  if (!Array.isArray(t) || t.length > MAX_BATCH) return null;
  for (const x of t) if (typeof x !== 'number' || !Number.isFinite(x)) return null;
  return { c, t: t as number[] };
}
export function parseQte(input: unknown): { q: number; s: number[]; t: number } | null {
  if (!input || typeof input !== 'object') return null;
  const { k, q, s, t } = input as Record<string, unknown>;
  if (k !== 'q' || typeof q !== 'number' || !Number.isInteger(q) || q < 0 || q > 20) return null;
  if (!Array.isArray(s) || s.length < 1 || s.length > 8) return null;
  for (const x of s) if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= PM_SYMBOLS) return null;
  if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  return { q, s: s as number[], t };
}

export function assign(players: { team?: 0 | 1 }[], teamMode: boolean): number[] {
  if (teamMode) {
    const c = [0, 0];
    for (const p of players) c[p.team === 1 ? 1 : 0]++;
    if (c[0] > 0 && c[1] > 0 && Math.abs(c[0] - c[1]) <= 2) return players.map((p) => (p.team === 1 ? 1 : 0));
  }
  return players.map((_, i) => i % 2);
}

interface PS {
  count: number; lastT: number; lastBeat: number; combo: number; maxCombo: number; contrib: number;
  perfects: number; goods: number; offs: number; pm: number[]; pmFast: number; rejected: number;
  bot?: { nextBeat: number; jit?: number; qAt: number[] };
}

export class TugGame {
  readonly n: number;
  readonly team: number[];
  readonly teamSize = [0, 0];
  readonly beatMs: number;
  readonly plan: PmPlan[];
  rope = 0;                 // -1 = team 0 wins, +1 = team 1 wins
  private st: PS[];
  private started = false; private startAt = 0;
  t0 = 0;
  private overAt = 0;
  private botRng;

  constructor(readonly ids: PlayerId[], teams: number[], readonly durationSec: number, readonly speed: 1 | 2 | 3, readonly difficulty: 1 | 2 | 3, readonly seed: number) {
    this.n = ids.length; this.team = teams;
    for (const t of teams) this.teamSize[t]++;
    this.beatMs = beatMsFor(speed);
    this.plan = pmPlan(seed, durationSec, difficulty);
    this.st = ids.map(() => ({ count: 0, lastT: -1e12, lastBeat: -1, combo: 0, maxCombo: 0, contrib: 0, perfects: 0, goods: 0, offs: 0, pm: this.plan.map(() => 0), pmFast: Infinity, rejected: 0 }));
    this.botRng = forkRng(seed, 'tug-bots');
  }

  start(now: number): void { this.started = true; this.startAt = now; this.t0 = now + LEAD_MS; }
  stat(i: number): Readonly<PS> { return this.st[i]; }
  get endAt(): number { return this.startAt + this.durationSec * 1000; }
  isOver(now: number): boolean { return this.started && ((this.overAt > 0 && now >= this.overAt) || now >= this.endAt); }
  winner(): number { return Math.abs(this.rope) < 0.01 ? -1 : this.rope < 0 ? 0 : 1; }

  /** Team pull on the rope. `value` in pull units (may be negative for penalties). */
  private pull(i: number, value: number): void {
    const t = this.team[i], dir = t === 0 ? -1 : 1;
    // rubber band: the team that is behind pulls a bit harder
    const boost = value > 0 ? 1 + 0.4 * Math.max(0, -dir * this.rope) : 1;
    this.rope = Math.max(-1, Math.min(1, this.rope + dir * U * value * boost / this.teamSize[t]));
  }

  private checkEnd(now: number): void { if (Math.abs(this.rope) >= 1 && !this.overAt) this.overAt = now + END_HOLD_MS; }

  tap(i: number, msg: unknown, now: number): number {
    const m = parseTaps(msg); const s = this.st[i];
    if (!m || !s || !this.started || this.overAt) return 0;
    const fresh = m.c - s.count;
    if (fresh <= 0 || fresh > 60) return 0;
    s.count = m.c;
    const use = m.t.slice(Math.max(0, m.t.length - fresh));
    let ok = 0;
    for (const ts of use) {
      if (ts > now + FUTURE_MS) { s.rejected++; continue; }
      if (ts < now - STALE_MS || ts < this.t0 - 400) { s.rejected++; continue; }
      if (ts - s.lastT < MIN_GAP_MS) { s.rejected++; continue; }
      s.lastT = ts;
      const g = gradeTap(ts, this.t0, this.beatMs, s.lastBeat);
      if (g.grade === 'off') {
        s.offs++; s.combo = 0; s.contrib = Math.max(0, s.contrib - OFF_PENALTY);
        this.pull(i, -OFF_PENALTY);
      } else {
        s.lastBeat = g.beat; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
        if (g.grade === 'perfect') s.perfects++; else s.goods++;
        const v = (g.grade === 'perfect' ? 1 : 0.6) * comboMult(s.combo);
        s.contrib += v; this.pull(i, v);
      }
      ok++;
    }
    this.checkEnd(now);
    return ok;
  }

  qte(i: number, msg: unknown, now: number): boolean {
    const m = parseQte(msg); const s = this.st[i];
    if (!m || !s || !this.started || this.overAt) return false;
    const p = this.plan[m.q];
    if (!p || s.pm[m.q]) return false;
    const start = this.t0 + p.at, dt = m.t - start;
    if (now < start - 100 || now > start + p.ms + 500 || m.t > now + FUTURE_MS || dt < 0 || dt > p.ms + 300) return false;
    if (m.s.length !== p.seq.length || m.s.some((x, k) => x !== p.seq[k])) return false;
    if (dt < p.len * MIN_QTE_TAP_MS) return false;
    const speed = Math.max(0, 1 - dt / p.ms);
    const v = PM_BASE + PM_SPEED * speed;
    s.pm[m.q] = Math.round(dt) || 1; s.pmFast = Math.min(s.pmFast, dt); s.contrib += v;
    this.pull(i, v); this.checkEnd(now);
    return true;
  }

  input(i: number, msg: unknown, now: number): void {
    const k = (msg as { k?: unknown } | null)?.k;
    if (k === 't') this.tap(i, msg, now); else if (k === 'q') this.qte(i, msg, now);
  }

  update(now: number): void { void now; }

  snapshot(): { t0: number; r: number; c: number[]; k: number[]; q: number[] } {
    return {
      t0: this.t0, r: Math.round(this.rope * 1000), c: this.st.map((s) => Math.round(s.contrib * 10)), k: this.st.map((s) => s.combo),
      q: this.st.map((s) => s.pm.reduce((x, v) => x + (v ? 1 : 0), 0)),
    };
  }

  // ------------------------------------------------------------------ bots
  static readonly SD = { 1: 85, 2: 48, 3: 22 } as const;
  static readonly HIT = { 1: 0.7, 2: 0.88, 3: 0.97 } as const;
  static readonly QTE_OK = { 1: 0.55, 2: 0.82, 3: 0.96 } as const;

  bot(i: number, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[i];
    if (!s || !this.started || this.overAt || now < this.t0 - 200) return null;
    if (!s.bot) s.bot = { nextBeat: 0, qAt: this.plan.map(() => -1) };
    const b = s.bot;
    // power moments
    for (let q = 0; q < this.plan.length; q++) {
      const p = this.plan[q], start = this.t0 + p.at;
      if (b.qAt[q] === -1 && now >= start) b.qAt[q] = this.botRng.next() < TugGame.QTE_OK[difficulty] ? start + p.len * (260 + this.botRng.next() * 420) * (4 - difficulty) / 2.2 + 400 : -2;
      if (b.qAt[q] > 0 && now >= b.qAt[q]) { b.qAt[q] = -3; return { k: 'q', q, s: p.seq.slice(), t: Math.round(now) }; }
    }
    // beats: tap near each upcoming beat with gaussian-ish jitter (rolled once per beat)
    const ts: number[] = [];
    for (let guard = 0; guard < 3; guard++) {
      if (b.jit === undefined) b.jit = (this.botRng.next() + this.botRng.next() + this.botRng.next() - 1.5) * 2 * TugGame.SD[difficulty];
      const bt = this.t0 + b.nextBeat * this.beatMs;
      if (now < bt + b.jit) break;
      b.nextBeat++;
      if (this.botRng.next() < TugGame.HIT[difficulty]) ts.push(Math.round(bt + b.jit));
      else if (difficulty === 1 && this.botRng.next() < 0.5) ts.push(Math.round(bt + 260 + this.botRng.next() * 100)); // sloppy off-beat tap
      b.jit = undefined;
    }
    if (!ts.length) return null;
    return { k: 't', c: s.count + ts.length, t: ts.map((x) => Math.min(x, Math.round(now))) };
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const w = this.winner();
    const keys: Record<PlayerId, number> = {}, raw: Record<PlayerId, number> = {};
    this.ids.forEach((id, i) => { const c = Math.round(this.st[i].contrib * 10); raw[id] = c; keys[id] = (w < 0 ? 1 : this.team[i] === w ? 2 : 0) * 1e7 + c; });
    const placements = rankByScore(keys).map((p) => ({ ...p, score: raw[p.playerId], label: `${(raw[p.playerId] / 10).toFixed(1).replace('.', ',')} Zugkraft` }));
    const hl: Highlight[] = [];
    const best = (f: (i: number) => number): number => { let b = 0; for (let i = 1; i < this.n; i++) if (f(i) > f(b)) b = i; return b; };
    const acc = best((i) => (this.st[i].perfects * 3 + this.st[i].goods) / (1 + this.st[i].offs * 0.5 + 1));
    if (this.st[acc].perfects > 0) hl.push({ title: 'Taktgeber', playerId: this.ids[acc], detail: `${this.st[acc].perfects}x perfekt im Takt` });
    const top = best((i) => this.st[i].contrib);
    if (this.st[top].contrib > 0) hl.push({ title: 'Zugpferd', playerId: this.ids[top], detail: `${(this.st[top].contrib).toFixed(1).replace('.', ',')} Zugkraft` });
    const fast = best((i) => (Number.isFinite(this.st[i].pmFast) ? 100000 - this.st[i].pmFast : -1));
    if (Number.isFinite(this.st[fast].pmFast)) hl.push({ title: 'Power-Blitz', playerId: this.ids[fast], detail: `Power-Moment in ${(this.st[fast].pmFast / 1000).toFixed(1).replace('.', ',')} s` });
    const combo = best((i) => this.st[i].maxCombo);
    if (hl.length < 3 && this.st[combo].maxCombo >= 5) hl.push({ title: 'Kombo-König', playerId: this.ids[combo], detail: `${this.st[combo].maxCombo} Takte am Stück` });
    if (!hl.length && placements[0]) hl.push({ title: 'Wildes Gezerre', playerId: placements[0].playerId, detail: 'Hauptsache dabei' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
