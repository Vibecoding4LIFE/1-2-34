// Schätz-Duell: pure rules. The host holds the answer; clients only get the question + unit and the answer at the reveal.
// Scoring is by RELATIVE error (log ratio): off by factor 3 or more = 0, exact = 1000, plus a bonus for the closest guess.
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { ESTIMATES } from './questions';

export const LEAD_MS = 1200;
export const BASE_CYCLE_S = 17.5;
export const MAX_REVEAL_MS = 6200;
export const LATENCY_GRACE_MS = 450;
export const MAX_GUESS = 999_999_999_999;
export const MAX_DIGITS = 12;
/** Guess this many times off (either direction) = no accuracy points. */
export const ZERO_AT_FACTOR = 3;
export const ZERO_AT = [4, ZERO_AT_FACTOR, 2];     // the same by difficulty
export const CLOSEST_BONUS = 250;

export interface Estimate { q: string; a: number; u: string }

export function buildDeck(order: Rng, count: number, bank: readonly (readonly [string, number, string])[] = ESTIMATES): Estimate[] {
  const idx = order.shuffle(bank.map((_, i) => i));
  return idx.slice(0, Math.min(count, bank.length)).map((i) => ({ q: bank[i][0], a: bank[i][1], u: bank[i][2] }));
}

export function planRound(durationSec: number, speed: 1 | 2 | 3, diff: 1 | 2 | 3 = 2): { n: number; cycleMs: number; revealMs: number; windowMs: number } {
  const target = (BASE_CYCLE_S / (1 + (speed - 1) * 0.2)) * (diff === 3 ? 0.85 : 1);
  const avail = Math.max(5, durationSec - LEAD_MS / 1000);
  const n = Math.max(1, Math.round(avail / target));
  const cycleMs = Math.floor((avail * 1000) / n);
  const revealMs = Math.min(MAX_REVEAL_MS, Math.floor(cycleMs * 0.38));
  return { n, cycleMs, revealMs, windowMs: cycleMs - revealMs };
}

/** Accuracy points 0..1000 from the log ratio between guess and truth. */
export function accuracy(guess: number, truth: number, diff: 1 | 2 | 3 = 2): number {
  if (!(guess > 0) || !(truth > 0)) return 0;
  const err = Math.abs(Math.log(guess / truth));
  return Math.round(1000 * Math.max(0, 1 - err / Math.log(ZERO_AT[diff - 1])));
}

export interface GuessMsg { q: number; g: number }
export function parseGuess(input: unknown): GuessMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { q, g } = input as Record<string, unknown>;
  if (typeof q !== 'number' || !Number.isInteger(q) || q < 0 || q > 99) return null;
  if (typeof g !== 'number' || !Number.isInteger(g) || g < 0 || g > MAX_GUESS) return null;
  return { q, g };
}

export type DuelEvent =
  | { k: 'q'; i: number; n: number; q: string; u: string; at: number; w: number; rv: number }
  | { k: 'r'; i: number; a: number; g: number[]; p: number[]; best: number[] };

interface PState { score: number; guesses: number; sumAcc: number; bestAcc: number; wins: number; exact: number; botPlan?: { q: number; at: number; g: number } }

export class DuelGame {
  readonly ids: PlayerId[];
  readonly deck: Estimate[];
  readonly n: number; readonly cycleMs: number; readonly windowMs: number; readonly revealMs: number;
  private st: Record<PlayerId, PState> = {};
  private guess: Record<PlayerId, number>[] = [];
  private startAt = 0;
  private started = false;
  private shown = -1;
  private revealed = -1;
  private botRng: Rng;
  events: DuelEvent[] = [];

  constructor(ids: PlayerId[], durationSec: number, speed: 1 | 2 | 3, sharedRng: Rng, seed: number, secret: number, readonly diff: 1 | 2 | 3 = 2) {
    this.ids = ids;
    const p = planRound(durationSec, speed, diff);
    this.n = p.n; this.cycleMs = p.cycleMs; this.windowMs = p.windowMs; this.revealMs = p.revealMs;
    // order from the shared rng mixed with a host-only secret: clients cannot look the next answer up
    this.deck = buildDeck(createRng((sharedRng.int(0, 0x7fffffff) ^ secret) >>> 0), p.n);
    this.botRng = forkRng(seed, 'duel-bots');
    for (const id of ids) this.st[id] = { score: 0, guesses: 0, sumAcc: 0, bestAcc: 0, wins: 0, exact: 0 };
    this.guess = this.deck.map(() => ({}));
  }

  start(now: number): void { this.started = true; this.startAt = now; }
  qStart(i: number): number { return this.startAt + LEAD_MS + i * this.cycleMs; }
  openIndex(now: number): number {
    if (!this.started) return -1;
    const i = Math.floor((now - this.startAt - LEAD_MS) / this.cycleMs);
    if (i < 0 || i >= this.deck.length) return -1;
    return now < this.qStart(i) + this.windowMs ? i : -1;
  }
  isOver(now: number): boolean { return this.started && now >= this.startAt + LEAD_MS + this.deck.length * this.cycleMs; }
  scoreOf(id: PlayerId): number { return this.st[id]?.score ?? 0; }
  stats(id: PlayerId): Readonly<PState> { return this.st[id]; }

  /** Latest valid guess before the window closes wins (players may correct themselves). */
  guessIn(id: PlayerId, msg: unknown, now: number): boolean {
    const m = parseGuess(msg);
    if (!m || !this.st[id] || !this.started) return false;
    const i = Math.floor((now - this.startAt - LEAD_MS) / this.cycleMs);
    if (m.q !== i || i < 0 || i >= this.deck.length) return false;
    if (now > this.qStart(i) + this.windowMs + LATENCY_GRACE_MS) return false;
    this.guess[i][id] = m.g;
    return true;
  }

  update(now: number): void {
    if (!this.started) return;
    for (let i = this.shown + 1; i < this.deck.length && now >= this.qStart(i); i++) {
      const d = this.deck[i];
      this.events.push({ k: 'q', i, n: this.deck.length, q: d.q, u: d.u, at: this.qStart(i), w: this.windowMs, rv: this.revealMs });
      this.shown = i;
    }
    for (let i = this.revealed + 1; i < this.deck.length && now >= this.qStart(i) + this.windowMs + LATENCY_GRACE_MS; i++) {
      this.reveal(i); this.revealed = i;
    }
  }

  private reveal(i: number): void {
    const truth = this.deck[i].a;
    const g: number[] = [], p: number[] = [], acc: number[] = [];
    for (const id of this.ids) {
      const v = this.guess[i][id];
      if (v === undefined) { g.push(-1); acc.push(-1); continue; }
      g.push(v); acc.push(accuracy(v, truth, this.diff));
    }
    // closest = smallest log error; every player sharing the best distance gets the bonus (ties share)
    const dist = g.map((v) => (v < 0 ? Infinity : v === 0 ? 1e9 : Math.abs(Math.log(v / truth))));
    const bestD = Math.min(...dist);
    const best: number[] = [];
    this.ids.forEach((id, k) => {
      const s = this.st[id];
      if (g[k] < 0) { p.push(0); return; }
      const isBest = dist[k] === bestD && Number.isFinite(bestD);
      const pts = acc[k] + (isBest ? CLOSEST_BONUS : 0);
      s.score += pts; s.guesses++; s.sumAcc += acc[k]; s.bestAcc = Math.max(s.bestAcc, acc[k]);
      if (isBest) { s.wins++; best.push(k); }
      if (g[k] === truth) s.exact++;
      p.push(pts);
    });
    this.events.push({ k: 'r', i, a: truth, g, p, best });
  }

  drainEvents(): DuelEvent[] { const e = this.events; this.events = []; return e; }

  snapshot(now: number): { i: number; s: number[]; d: number[] } {
    const i = this.openIndex(now);
    const d: number[] = [];
    if (i >= 0) this.ids.forEach((id, k) => { if (this.guess[i][id] !== undefined) d.push(k); });
    return { i, s: this.ids.map((id) => this.st[id].score), d };
  }

  // ------------------------------------------------------------------ bots
  /** Standard deviation of the bot's log error (bigger = sloppier). */
  static readonly BOT_SD: Record<1 | 2 | 3, number> = { 1: 0.85, 2: 0.45, 3: 0.2 };

  bot(id: PlayerId, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[id];
    const i = this.openIndex(now);
    if (!s || i < 0 || this.guess[i][id] !== undefined) return null;
    if (!s.botPlan || s.botPlan.q !== i) {
      const truth = this.deck[i].a;
      const gauss = (this.botRng.next() + this.botRng.next() + this.botRng.next() + this.botRng.next() - 2) * 1.73;
      let g = truth * Math.exp(gauss * DuelGame.BOT_SD[difficulty]);
      const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, g))) - 1));  // humans round to 2 significant digits
      g = Math.max(1, Math.round(g / mag) * mag);
      const at = this.qStart(i) + Math.min(this.windowMs - 600, 2500 + this.botRng.next() * this.windowMs * 0.6);
      s.botPlan = { q: i, g: Math.round(g), at };
    }
    if (now < s.botPlan.at) return null;
    return { q: i, g: s.botPlan.g } as GuessMsg;
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = this.st[id].score;
    const placements = rankByScore(scores, true).map((p) => ({ ...p, label: `${p.score} Punkte` }));
    const hl: Highlight[] = [];
    const sniper = [...this.ids].sort((a, b) => this.st[b].bestAcc - this.st[a].bestAcc)[0];
    if (sniper && this.st[sniper].bestAcc >= 900) hl.push({ title: this.st[sniper].exact > 0 ? 'Volltreffer' : 'Scharfschütze', playerId: sniper, detail: this.st[sniper].exact > 0 ? 'genau getroffen' : `${(this.st[sniper].bestAcc / 10).toFixed(0)} % genau` });
    const winner = [...this.ids].sort((a, b) => this.st[b].wins - this.st[a].wins)[0];
    if (winner && this.st[winner].wins > 0) hl.push({ title: 'Nächster dran', playerId: winner, detail: `${this.st[winner].wins}x am nächsten dran` });
    const wild = [...this.ids].filter((id) => this.st[id].guesses > 0).sort((a, b) => this.st[a].sumAcc / this.st[a].guesses - this.st[b].sumAcc / this.st[b].guesses)[0];
    if (wild && this.ids.length > 1 && this.st[wild].sumAcc / this.st[wild].guesses < 250) hl.push({ title: 'Wilder Rater', playerId: wild, detail: 'weit daneben, aber mutig' });
    if (!hl.length && placements[0]) hl.push({ title: 'Beste Schätzung', playerId: placements[0].playerId, detail: `${placements[0].score} Punkte` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}

export { rankByScore };
