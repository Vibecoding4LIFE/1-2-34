// Memory Blitz: pure rules. Simon-style growing sequence, the SAME for everybody. The host runs the level clock, sends the
// sequence at level start (clients only play it back) and verifies each player's CUMULATIVE input "level L, pads [...]".
// A mistake (or running out of time) only costs you the current level: you are back in for the next, longer one.
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const MAX_LEVEL = 40;
export const LEAD_MS = 1200;
export const GAP_MS = 1500;
/** Humans cannot tap pads faster than this (ms per pad); faster claims are rejected. */
export const MIN_TAP_MS = 80;
export const TIME_TOLERANCE_MS = 250;
export const LATENCY_GRACE_MS = 400;
/** A new level may start if its minimum duration still ends within this slack after the nominal duration. */
export const SLACK_MS = 3500;
export const MAX_SPEED_PTS = 60;

export type Phase = 'wait' | 'show' | 'input' | 'gap' | 'over';

/** Pads by difficulty: 4 pads on easy/normal, 6 on hard. */
export function padCount(difficulty: 1 | 2 | 3): 4 | 6 { return difficulty >= 3 ? 6 : 4; }

/** Pitch ratios (relative to the 660 Hz base of sfx 'countdown'): C5 D5 E5 G5 A5 C6. Four pads use C E G C. */
export const PITCHES_6 = [523, 587, 659, 784, 880, 1047].map((f) => f / 660);
export const PITCHES_4 = [523, 659, 784, 1047].map((f) => f / 660);
export const pitchesFor = (pads: 4 | 6): number[] => (pads === 6 ? PITCHES_6 : PITCHES_4);

export interface LevelPlan { stepMs: number; showMs: number; inputMs: number }
export function levelPlan(L: number, speed: 1 | 2 | 3, difficulty: 1 | 2 | 3 = 2): LevelPlan {
  const k = (1 + (speed - 1) * 0.25) * (difficulty === 1 ? 0.75 : 1);   // easy: the sequence is shown more slowly
  const stepMs = Math.round(Math.max(300, 540 - 10 * (L - 1)) / k);
  return { stepMs, showMs: 500 + L * stepMs, inputMs: Math.round((2200 + L * 800) / (1 + (speed - 1) * 0.12)) };
}

export function makeSequence(rng: Rng, pads: number, len = MAX_LEVEL): number[] {
  const out: number[] = [];
  for (let i = 0; i < len; i++) {
    // avoid three identical pads in a row so the sequence stays readable
    let p = rng.int(0, pads - 1);
    if (i >= 2 && out[i - 1] === p && out[i - 2] === p) p = (p + 1 + rng.int(0, pads - 2)) % pads;
    out.push(p);
  }
  return out;
}

export interface InputMsg { L: number; p: number[]; t: number }
export function parseInput(input: unknown, pads: number): InputMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { L, p, t } = input as Record<string, unknown>;
  if (typeof L !== 'number' || !Number.isInteger(L) || L < 1 || L > MAX_LEVEL) return null;
  if (!Array.isArray(p) || p.length > MAX_LEVEL) return null;
  for (const x of p) if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= pads) return null;
  if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  return { L, p: p as number[], t };
}

export type MemEvent =
  | { k: 'L'; L: number; pads: number; seq: number[]; at: number; st: number; ia: number; ie: number }
  | { k: 'E'; L: number; st: number[]; ms: number[] };

/** per level status of a player: 0 = still playing, 1 = repeated it, 2 = mistake / too slow */
interface PState { best: number; speed: number; done: number; fails: number; fastestPerPad: number; status: number; prog: number; doneMs: number; lastLen: number; botPlan?: { L: number; fail: number; react: number; per: number; sent: number } }

export class MemoryGame {
  readonly ids: PlayerId[];
  readonly pads: 4 | 6;
  readonly seq: number[];
  private st: Record<PlayerId, PState> = {};
  private startAt = 0;
  private started = false;
  phase: Phase = 'wait';
  level = 0;
  private lvIa = 0; private lvIe = 0; private gapEnd = 0;
  private plan: LevelPlan = { stepMs: 0, showMs: 0, inputMs: 0 };
  private readonly difficulty: 1 | 2 | 3;
  private doomed = false;
  private botRng: Rng;
  events: MemEvent[] = [];

  constructor(ids: PlayerId[], readonly durationSec: number, readonly speed: 1 | 2 | 3, difficulty: 1 | 2 | 3, sharedRng: Rng, seed: number, secret: number) {
    this.ids = ids;
    this.pads = padCount(difficulty); this.difficulty = difficulty;
    // sequence stream: shared rng mixed with the host-only secret, so clients cannot read ahead
    this.seq = makeSequence(createRng((sharedRng.int(0, 0x7fffffff) ^ secret) >>> 0), this.pads);
    this.botRng = forkRng(seed, 'memory-bots');
    for (const id of ids) this.st[id] = { best: 0, speed: 0, done: 0, fails: 0, fastestPerPad: Infinity, status: 0, prog: 0, doneMs: 0, lastLen: 0 };
  }

  start(now: number): void { this.started = true; this.startAt = now; this.phase = 'wait'; }
  stats(id: PlayerId): Readonly<PState> { return this.st[id]; }
  scoreOf(id: PlayerId): number { const s = this.st[id]; return s ? s.best * 1000 + Math.min(999, s.speed) : 0; }
  inputOpen(now: number): boolean { return this.phase === 'input' && now >= this.lvIa && now <= this.lvIe + LATENCY_GRACE_MS; }
  inputStart(): number { return this.lvIa; }
  isOver(now: number): boolean { return this.phase === 'over' && now >= this.gapEnd; }

  /** Cumulative input: the whole list of pads tapped so far in level L. */
  input(id: PlayerId, msg: unknown, now: number): boolean {
    const s = this.st[id];
    const m = parseInput(msg, this.pads);
    if (!s || !m || !this.started || m.L !== this.level || !this.inputOpen(now)) return false;
    if (s.status !== 0) return false;
    if (m.p.length > this.level) return false;                          // more taps than the sequence has
    if (m.p.length * MIN_TAP_MS > now - this.lvIa + TIME_TOLERANCE_MS) return false;   // impossibly fast
    if (m.p.length <= s.prog) return false;                             // nothing new (cumulative: lists only grow)
    for (let i = 0; i < m.p.length; i++) {
      if (m.p[i] !== this.seq[i]) { this.fail(s); return true; }
    }
    s.prog = m.p.length; s.lastLen = m.p.length;
    if (s.prog === this.level) {
      s.status = 1;
      const t = Math.min(now, Math.max(this.lvIa + s.prog * MIN_TAP_MS, m.t));
      s.doneMs = Math.max(1, t - this.lvIa);
    }
    return true;
  }

  private fail(s: PState): void { s.status = 2; s.fails++; }

  update(now: number): void {
    if (!this.started || this.phase === 'over' && now >= this.gapEnd) return;
    if (this.phase === 'wait' && now >= this.startAt + LEAD_MS) this.begin(1, now);
    if (this.phase === 'show' && now >= this.lvIa) this.phase = 'input';
    if (this.phase === 'input') {
      const resolved = this.ids.every((id) => this.st[id].status !== 0);
      if (resolved || now >= this.lvIe + LATENCY_GRACE_MS) this.finishLevel(now);
    }
    if (this.phase === 'gap' && now >= this.gapEnd) {
      const next = this.level + 1;
      if (this.doomed || next > MAX_LEVEL) { this.phase = 'over'; return; }
      const p = levelPlan(next, this.speed, this.difficulty);
      if (now + p.showMs + 2500 > this.startAt + this.durationSec * 1000 + SLACK_MS) { this.phase = 'over'; return; }
      this.begin(next, now);
    }
  }

  private begin(L: number, now: number): void {
    this.level = L; this.plan = levelPlan(L, this.speed, this.difficulty);
    this.lvIa = now + this.plan.showMs; this.lvIe = this.lvIa + this.plan.inputMs;
    this.phase = 'show';
    for (const id of this.ids) { const s = this.st[id]; s.status = 0; s.prog = 0; s.doneMs = 0; }
    this.events.push({ k: 'L', L, pads: this.pads, seq: this.seq.slice(0, L), at: now, st: this.plan.stepMs, ia: this.lvIa, ie: this.lvIe });
  }

  private finishLevel(now: number): void {
    const st: number[] = [], ms: number[] = [];
    let anyDone = false;
    for (const id of this.ids) {
      const s = this.st[id];
      if (s.status === 0) { s.status = 2; s.fails++; }                  // out of time
      if (s.status === 1) {
        anyDone = true;
        s.best = Math.max(s.best, this.level); s.done++;
        s.speed += Math.round(MAX_SPEED_PTS * Math.max(0, 1 - s.doneMs / this.plan.inputMs));
        s.fastestPerPad = Math.min(s.fastestPerPad, s.doneMs / this.level);
      }
      st.push(s.status); ms.push(s.status === 1 ? s.doneMs : 0);
    }
    this.doomed = !anyDone;                                             // nobody got it: the round is over
    this.events.push({ k: 'E', L: this.level, st, ms });
    this.phase = 'gap'; this.gapEnd = now + GAP_MS;
    if (this.doomed) this.phase = 'gap';
  }

  drainEvents(): MemEvent[] { const e = this.events; this.events = []; return e; }

  snapshot(): { L: number; ph: number; a: number[]; s: number[] } {
    const ph = this.phase === 'show' ? 0 : this.phase === 'input' ? 1 : this.phase === 'gap' ? 2 : 3;
    return { L: this.level, ph, a: this.ids.map((id) => this.st[id].status), s: this.ids.map((id) => this.scoreOf(id)) };
  }

  // ------------------------------------------------------------------ bots
  static readonly BOT_SUCCESS = { 1: (L: number) => Math.max(0.1, 0.95 - 0.15 * (L - 1)), 2: (L: number) => Math.max(0.2, 0.98 - 0.075 * (L - 1)), 3: (L: number) => Math.max(0.3, 0.99 - 0.04 * (L - 1)) };
  static readonly BOT_PER_PAD_MS: Record<1 | 2 | 3, number> = { 1: 520, 2: 380, 3: 270 };

  bot(id: PlayerId, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[id];
    if (!s || !this.inputOpen(now) || s.status !== 0) return null;
    if (!s.botPlan || s.botPlan.L !== this.level) {
      const ok = this.botRng.next() < MemoryGame.BOT_SUCCESS[difficulty](this.level);
      s.botPlan = { L: this.level, fail: ok ? -1 : this.botRng.int(0, this.level - 1), react: 500 + this.botRng.next() * 700, per: MemoryGame.BOT_PER_PAD_MS[difficulty] * (0.8 + this.botRng.next() * 0.5), sent: 0 };
    }
    const b = s.botPlan;
    const k = Math.min(this.level, Math.floor((now - this.lvIa - b.react) / b.per) + 1);
    if (k <= b.sent || k < 1) return null;
    b.sent = k;
    const p = this.seq.slice(0, k);
    if (b.fail >= 0 && k > b.fail) p[b.fail] = (this.seq[b.fail] + 1 + this.botRng.int(0, this.pads - 2)) % this.pads;
    return { L: this.level, p, t: now } as InputMsg;
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = this.scoreOf(id);
    const placements = rankByScore(scores, true).map((pl) => (this.st[pl.playerId].best > 0 ? { ...pl, label: `Folge ${this.st[pl.playerId].best}` } : pl));
    const hl: Highlight[] = [];
    const top = [...this.ids].sort((a, b) => this.st[b].best - this.st[a].best)[0];
    if (top && this.st[top].best > 0) hl.push({ title: 'Elefantengedächtnis', playerId: top, detail: `Folge mit ${this.st[top].best} Feldern gemerkt` });
    const fast = [...this.ids].filter((id) => Number.isFinite(this.st[id].fastestPerPad)).sort((a, b) => this.st[a].fastestPerPad - this.st[b].fastestPerPad)[0];
    if (fast && this.ids.length > 1) hl.push({ title: 'Flinke Finger', playerId: fast, detail: `${(this.st[fast].fastestPerPad / 1000).toFixed(2).replace('.', ',')} s pro Feld` });
    const rebound = [...this.ids].filter((id) => this.st[id].fails > 0 && this.st[id].best > 0).sort((a, b) => this.st[b].best - this.st[a].best)[0];
    if (rebound && rebound !== top && hl.length < 3) hl.push({ title: 'Stehaufmännchen', playerId: rebound, detail: `${this.st[rebound].fails}x gepatzt und weitergemacht` });
    if (!hl.length && placements[0]) hl.push({ title: 'Mutiger Versuch', playerId: placements[0].playerId, detail: 'immerhin dabei gewesen' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}

export { rankByScore };
