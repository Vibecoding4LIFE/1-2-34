// Quiz-Rakete: pure rules. The host owns the deck, the answer shuffle and the correct index. Clients only ever see
// the question text + the shuffled answers (sent at question start) and the correct index after the window closed.
//
// Secrecy design (documented choice): the host sends question TEXT with it; the client has no bank. Question order is
// drawn from a stream derived from ctx.rng (deterministic in tests) XOR a host-only secret, and the answers are
// shuffled with the same secret stream. A modified client that knows ctx.seed therefore cannot predict which bank
// entry comes next nor where its correct answer will sit.
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking, RoomSettings } from '../../core/types';
import { BANK, QUIZ_CATS, type QuizCat } from './questions';

export const MAX_ANSWERS = 4;
export const LEAD_MS = 1200;
/** Time between the question's end and the next question (reveal phase). */
export const REVEAL_MS = 2600;
export const BASE_CYCLE_S = 9.8;
/** Points: 1000 for an instant answer, 500 at the last moment. */
export const MAX_POINTS = 1000;
export const MIN_POINTS = 500;
/** Nobody reads and answers faster than this. */
export const MIN_REACT_MS = 350;
/** Network grace after the window closed. */
export const LATENCY_GRACE_MS = 450;

export interface Question { cat: QuizCat; q: string; a: string[]; correct: number }

export function sanitizeCustom(list: RoomSettings['customQuestions'] | undefined): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  for (const c of list ?? []) {
    if (!c || typeof c.q !== 'string' || !Array.isArray(c.a)) continue;
    const a = c.a.filter((x) => typeof x === 'string').map((x) => x.trim().slice(0, 60));
    const q = c.q.trim().slice(0, 160);
    if (!q || a.length < 2 || a.some((x) => !x)) continue;
    const correct = Number.isInteger(c.correct) ? c.correct : -1;
    if (correct < 0 || correct >= a.length || a.length > MAX_ANSWERS) continue;
    if (new Set(a.map((x) => x.toLowerCase())).size !== a.length) continue;
    const key = q.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ cat: 'allg', q, a, correct });
  }
  return out;
}

function shuffleAnswers(rng: Rng, answers: string[], correctIdx: number): { a: string[]; correct: number } {
  const idx = answers.map((_, i) => i);
  rng.shuffle(idx);
  return { a: idx.map((i) => answers[i]), correct: idx.indexOf(correctIdx) };
}

/** Easy questions come with three answers instead of four. Categories alternate so every round feels varied; custom questions come first (preferred). */
export function buildDeck(order: Rng, shuffle: Rng, count: number, custom: Question[] = [], diff: 1 | 2 | 3 = 2): Question[] {
  const deck: Question[] = [];
  const cu = [...custom]; order.shuffle(cu);
  for (const c of cu) { if (deck.length >= count) break; const s = shuffleAnswers(shuffle, c.a, c.correct); deck.push({ ...c, ...s }); }
  const cats = Object.keys(QUIZ_CATS) as QuizCat[];
  const pools = new Map<QuizCat, number[]>();
  for (const cat of cats) {
    const ids: number[] = [];
    BANK.forEach((b, i) => { if (b[0] === cat) ids.push(i); });
    pools.set(cat, order.shuffle(ids));
  }
  const catOrder = order.shuffle([...cats]);
  let k = 0, guard = 0;
  while (deck.length < count && guard++ < 5000) {
    const cat = catOrder[k++ % catOrder.length];
    const pool = pools.get(cat)!;
    const idx = pool.pop();
    if (idx === undefined) { if ([...pools.values()].every((p) => !p.length)) break; continue; }
    const b = BANK[idx];
    const s = shuffleAnswers(shuffle, diff === 1 ? [b[2], b[3], b[4]] : [b[2], b[3], b[4], b[5]], 0);
    deck.push({ cat, q: b[1], a: s.a, correct: s.correct });
  }
  return deck;
}

/** Number of questions for the round and the length of one cycle (question + reveal) in ms. */
export function planRound(durationSec: number, speed: 1 | 2 | 3, diff: 1 | 2 | 3 = 2): { n: number; cycleMs: number; windowMs: number } {
  const target = (BASE_CYCLE_S / (1 + (speed - 1) * 0.2)) * (diff === 3 ? 0.82 : 1);     // hard: less time per question
  const avail = Math.max(5, durationSec - LEAD_MS / 1000);
  const n = Math.max(1, Math.round(avail / target));
  const cycleMs = Math.floor((avail * 1000) / n);
  return { n, cycleMs, windowMs: cycleMs - REVEAL_MS };
}

export function pointsFor(ansMs: number, windowMs: number): number {
  const f = Math.min(1, Math.max(0, ansMs / windowMs));
  return Math.round(MAX_POINTS - (MAX_POINTS - MIN_POINTS) * f);
}

export interface AnswerMsg { q: number; a: number; t: number }
export function parseAnswer(input: unknown): AnswerMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { q, a, t } = input as Record<string, unknown>;
  if (typeof q !== 'number' || !Number.isInteger(q) || q < 0 || q > 99) return null;
  if (typeof a !== 'number' || !Number.isInteger(a) || a < 0 || a >= MAX_ANSWERS) return null;
  if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  return { q, a, t };
}

export type QuizEvent =
  | { k: 'q'; i: number; n: number; c: QuizCat; q: string; a: string[]; at: number; w: number }
  | { k: 'r'; i: number; c: number; g: number[]; v: number[]; ms: number[] };

interface PState { score: number; right: number; wrong: number; fastest: number; streak: number; best: number; botPlan?: { q: number; at: number; a: number } }
interface Slot { choice: number; ms: number; gain: number }

export class QuizGame {
  readonly ids: PlayerId[];
  readonly deck: Question[];
  readonly n: number; readonly cycleMs: number; readonly windowMs: number;
  private st: Record<PlayerId, PState> = {};
  private answers: Record<PlayerId, Slot>[] = [];
  private startAt = 0;
  private started = false;
  private shown = -1;       // last question announced
  private revealed = -1;    // last question revealed
  private botRng: Rng;
  events: QuizEvent[] = [];

  constructor(ids: PlayerId[], durationSec: number, speed: 1 | 2 | 3, sharedRng: Rng, seed: number, secret: number, custom: Question[] = [], diff: 1 | 2 | 3 = 2) {
    this.ids = ids;
    const plan = planRound(durationSec, speed, diff);
    this.n = plan.n; this.cycleMs = plan.cycleMs; this.windowMs = plan.windowMs;
    // order stream: base from the shared rng, mixed with the host-only secret (see header comment)
    const order = createRng(((sharedRng.int(0, 0x7fffffff) ^ secret) >>> 0));
    const shuf = forkRng((seed ^ secret) >>> 0, 'quiz-answers');
    this.deck = buildDeck(order, shuf, this.n, custom, diff);
    this.botRng = forkRng(seed, 'quiz-bots');
    for (const id of ids) this.st[id] = { score: 0, right: 0, wrong: 0, fastest: Infinity, streak: 0, best: 0 };
    this.answers = this.deck.map(() => ({}));
  }

  start(now: number): void { this.started = true; this.startAt = now; }
  qStart(i: number): number { return this.startAt + LEAD_MS + i * this.cycleMs; }
  /** Index of the question whose window is open, or -1. */
  openIndex(now: number): number {
    if (!this.started) return -1;
    const i = Math.floor((now - this.startAt - LEAD_MS) / this.cycleMs);
    if (i < 0 || i >= this.deck.length) return -1;
    return now < this.qStart(i) + this.windowMs ? i : -1;
  }
  isOver(now: number): boolean { return this.started && now >= this.startAt + LEAD_MS + this.deck.length * this.cycleMs; }
  scoreOf(id: PlayerId): number { return this.st[id]?.score ?? 0; }
  stats(id: PlayerId): Readonly<PState> { return this.st[id]; }

  /** Validate and record the first answer of a player for the currently open question. */
  answer(id: PlayerId, msg: unknown, now: number): boolean {
    const m = parseAnswer(msg);
    const s = this.st[id];
    if (!m || !s || !this.started) return false;
    const i = Math.floor((now - this.startAt - LEAD_MS) / this.cycleMs);
    if (m.q !== i || i < 0 || i >= this.deck.length) return false;
    const q = this.deck[i];
    if (m.a >= q.a.length) return false;
    const qAt = this.qStart(i);
    if (now > qAt + this.windowMs + LATENCY_GRACE_MS) return false;       // too late
    if (this.answers[i][id]) return false;                                  // only the first answer counts
    // trust the client's stamp only inside [qAt + human minimum, arrival]
    const t = Math.min(now, Math.max(qAt + MIN_REACT_MS, m.t));
    const ms = Math.min(this.windowMs, Math.max(0, t - qAt));
    const gain = m.a === q.correct ? pointsFor(ms, this.windowMs) : 0;
    this.answers[i][id] = { choice: m.a, ms, gain };
    return true;
  }

  update(now: number): void {
    if (!this.started) return;
    for (let i = this.shown + 1; i < this.deck.length && now >= this.qStart(i); i++) {
      const q = this.deck[i];
      this.events.push({ k: 'q', i, n: this.deck.length, c: q.cat, q: q.q, a: q.a, at: this.qStart(i), w: this.windowMs });
      this.shown = i;
    }
    for (let i = this.revealed + 1; i < this.deck.length && now >= this.qStart(i) + this.windowMs + LATENCY_GRACE_MS; i++) {
      this.reveal(i);
      this.revealed = i;
    }
  }

  private reveal(i: number): void {
    const q = this.deck[i];
    const g: number[] = [], v = [0, 0, 0, 0], ms: number[] = [];
    for (const id of this.ids) {
      const a = this.answers[i][id], s = this.st[id];
      if (!a) { g.push(-1); ms.push(0); s.streak = 0; continue; }
      v[a.choice]++;
      g.push(a.gain); ms.push(a.ms);
      if (a.gain > 0) { s.score += a.gain; s.right++; s.streak++; s.best = Math.max(s.best, s.streak); s.fastest = Math.min(s.fastest, a.ms); }
      else { s.wrong++; s.streak = 0; }
    }
    this.events.push({ k: 'r', i, c: q.correct, g, v: v.slice(0, q.a.length), ms });
  }

  drainEvents(): QuizEvent[] { const e = this.events; this.events = []; return e; }

  snapshot(now: number): { i: number; s: number[]; d: number[] } {
    const i = this.openIndex(now);
    const d: number[] = [];
    if (i >= 0) this.ids.forEach((id, k) => { if (this.answers[i][id]) d.push(k); });
    return { i, s: this.ids.map((id) => this.st[id].score), d };
  }

  // ------------------------------------------------------------------ bots
  static readonly BOT_ACCURACY: Record<1 | 2 | 3, number> = { 1: 0.45, 2: 0.7, 3: 0.9 };
  static readonly BOT_MEAN_MS: Record<1 | 2 | 3, number> = { 1: 4600, 2: 3000, 3: 1900 };

  bot(id: PlayerId, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[id];
    const i = this.openIndex(now);
    if (!s || i < 0) return null;
    if (this.answers[i][id]) return null;
    if (!s.botPlan || s.botPlan.q !== i) {
      const q = this.deck[i];
      const know = this.botRng.next() < QuizGame.BOT_ACCURACY[difficulty];
      const wrongs = q.a.map((_, k) => k).filter((k) => k !== q.correct);
      const a = know ? q.correct : this.botRng.pick(wrongs);
      const wait = (this.botRng.next() + this.botRng.next() + this.botRng.next()) / 3 * 2 * QuizGame.BOT_MEAN_MS[difficulty];
      const skip = difficulty === 1 && this.botRng.next() < 0.08;
      s.botPlan = { q: i, a, at: skip ? Infinity : this.qStart(i) + Math.min(this.windowMs - 400, Math.max(MIN_REACT_MS + 250, wait)) };
    }
    if (now < s.botPlan.at) return null;
    return { q: i, a: s.botPlan.a, t: s.botPlan.at } as AnswerMsg;
  }

  // ------------------------------------------------------------------ result
  result(): Ranking {
    const scores: Record<PlayerId, number> = {};
    for (const id of this.ids) scores[id] = this.st[id].score;
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    const fast = [...this.ids].sort((a, b) => this.st[a].fastest - this.st[b].fastest)[0];
    if (fast && Number.isFinite(this.st[fast].fastest)) hl.push({ title: 'Blitz-Kopf', playerId: fast, detail: `${(this.st[fast].fastest / 1000).toFixed(1).replace('.', ',')} s` });
    const smart = [...this.ids].sort((a, b) => this.st[b].right - this.st[a].right || this.st[b].best - this.st[a].best)[0];
    if (smart && this.st[smart].right > 0) hl.push({ title: this.st[smart].right === this.deck.length ? 'Alles gewusst' : 'Wissens-Rakete', playerId: smart, detail: `${this.st[smart].right} von ${this.deck.length} richtig` });
    const streak = [...this.ids].sort((a, b) => this.st[b].best - this.st[a].best)[0];
    if (streak && this.st[streak].best >= 3 && streak !== smart) hl.push({ title: 'Serien-Starter', playerId: streak, detail: `${this.st[streak].best} richtige in Folge` });
    if (!hl.length && placements[0]) hl.push({ title: 'Höchster Flug', playerId: placements[0].playerId, detail: `${placements[0].score} Punkte` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}

export { rankByScore };
