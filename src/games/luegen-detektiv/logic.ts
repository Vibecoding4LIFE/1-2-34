// Lügen-Detektiv rules (pure): round plan, secret truth, votes, scoring, bots.
import type { Rng } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { STATEMENTS, type Statement } from './statements';

export { rankByScore };

/** Preset reactions for the narrator (no free text). */
export const REACTIONS: readonly { e: string; t: string }[] = [
  { e: '😇', t: 'Ehrenwort!' },
  { e: '😏', t: 'Ganz sicher…' },
  { e: '🤝', t: 'Glaub mir!' },
  { e: '🙄', t: 'Echt jetzt?' },
  { e: '😎', t: 'Easy.' },
  { e: '😅', t: 'Hmm, ich glaub schon' },
  { e: '🤐', t: 'Kein Kommentar' },
  { e: '🤥', t: 'Ich lüge nie!' },
];

export const VOTER_BASE = 100;
export const VOTER_SPEED_BONUS = 50;
export const NARRATOR_PER_FOOLED = 60;
export const MAX_REACTION_CHANGES = 8;

export interface Timing { read: number; vote: number; reveal: number }

/** A wrong vote costs this much on hard. */
export const WRONG_COST = 50;

/** Easy: more time to think inside the same round length. Hard: a short vote. */
export function timingFor(durationSec: number, speed: 1 | 2 | 3, diff: 1 | 2 | 3 = 2): Timing {
  if (durationSec < 30) return { read: 1.5, vote: diff === 3 ? 3.5 : 5, reveal: 2.5 };
  const k = [1, 0.8, 0.65][speed - 1];
  const [read, vote, reveal] = diff === 1 ? [2, 16, 4] : diff === 3 ? [3, 8, 5] : [3, 14, 5];
  return { read: Math.round(read * k * 10) / 10, vote: Math.round(vote * k * 10) / 10, reveal: Math.round(reveal * k * 10) / 10 };
}
export const roundLen = (t: Timing) => t.read + t.vote + t.reveal;

/** Number of rounds that fit; never more than one narrator turn per player. */
export function roundsFor(nPlayers: number, durationSec: number, speed: 1 | 2 | 3): number {
  const t = timingFor(durationSec, speed);
  return Math.max(1, Math.min(nPlayers, Math.floor(durationSec / roundLen(t))));
}

/** Balanced truth sequence: about half lies, never more than 3 equal in a row. `rand` must be unpredictable (host secret). */
export function truthSequence(rounds: number, rng: Rng): boolean[] {
  const out: boolean[] = [];
  const trues = Math.floor(rounds / 2) + (rounds % 2 === 1 && rng.next() < 0.5 ? 1 : 0);
  const pool = Array.from({ length: rounds }, (_, i) => i < trues);
  for (let attempt = 0; attempt < 50; attempt++) {
    rng.shuffle(pool);
    let ok = true;
    for (let i = 3; i < rounds; i++) if (pool[i] === pool[i - 1] && pool[i] === pool[i - 2] && pool[i] === pool[i - 3]) ok = false;
    if (ok) break;
  }
  out.push(...pool);
  return out;
}

export type Phase = 'read' | 'vote' | 'reveal' | 'done';

export interface RoundLog { narrator: PlayerId; truth: boolean; fooled: number; voters: number; correct: PlayerId[]; wrong: PlayerId[]; fastest?: { id: PlayerId; ms: number } }

export class LuegenGame {
  readonly ids: PlayerId[];
  readonly rounds: number;
  readonly timing: Timing;
  readonly narrators: PlayerId[];
  readonly picks: Statement[];
  readonly truths: boolean[];
  readonly scores: Record<PlayerId, number> = {};
  readonly log: RoundLog[] = [];
  readonly correctVotes: Record<PlayerId, number> = {};
  round = 0;
  phase: Phase = 'read';
  t = 0;                                  // seconds elapsed in the phase
  votes = new Map<PlayerId, { a: boolean; at: number }>();
  reaction = -1;
  reactionChanges = 0;
  private lastReveal: { ok: PlayerId[]; no: PlayerId[]; gain: Record<PlayerId, number> } = { ok: [], no: [], gain: {} };
  private botRng: Rng;
  private botPlan = new Map<PlayerId, { at: number; v: boolean; r: number }>();
  elapsed = 0;

  /**
   * @param order    seeded rng for narrator order and statement picks (host only)
   * @param secret   unpredictable rng for truth values
   */
  constructor(ids: PlayerId[], readonly durationSec: number, speed: 1 | 2 | 3, order: Rng, secret: Rng, seed: number, statements: readonly Statement[] = STATEMENTS, readonly diff: 1 | 2 | 3 = 2) {
    this.ids = ids.slice();
    for (const id of ids) { this.scores[id] = 0; this.correctVotes[id] = 0; }
    this.timing = timingFor(durationSec, speed, diff);
    this.rounds = roundsFor(ids.length, durationSec, speed);
    this.narrators = order.shuffle(ids.slice()).slice(0, this.rounds);
    const idx = order.shuffle(statements.map((_, i) => i));
    this.picks = idx.slice(0, this.rounds).map((i) => statements[i]);
    this.truths = truthSequence(this.rounds, secret);
    this.botRng = forkRng(seed, 'luegen-bots');
  }

  get narrator(): PlayerId { return this.narrators[Math.min(this.round, this.rounds - 1)]; }
  get truth(): boolean { return this.truths[Math.min(this.round, this.rounds - 1)]; }
  /** The statement text everybody sees. */
  get shown(): string { const s = this.picks[Math.min(this.round, this.rounds - 1)]; return this.truth ? s[0] : s[1]; }
  get trueText(): string { return this.picks[Math.min(this.round, this.rounds - 1)][0]; }
  get voters(): PlayerId[] { return this.ids.filter((i) => i !== this.narrator); }
  get over(): boolean { return this.phase === 'done'; }
  get phaseLen(): number { return this.phase === 'read' ? this.timing.read : this.phase === 'vote' ? this.timing.vote : this.phase === 'reveal' ? this.timing.reveal : 0; }

  vote(id: PlayerId, input: unknown): boolean {
    const i = input as { r?: unknown; a?: unknown } | null;
    if (this.phase !== 'vote' || !this.ids.includes(id) || id === this.narrator || this.votes.has(id)) return false;
    if (!i || i.r !== this.round || (i.a !== 0 && i.a !== 1 && i.a !== true && i.a !== false)) return false;
    this.votes.set(id, { a: i.a === 1 || i.a === true, at: this.t });
    if (this.votes.size >= this.voters.length) this.toReveal();
    return true;
  }

  react(id: PlayerId, input: unknown): boolean {
    const i = input as { r?: unknown; i?: unknown } | null;
    if ((this.phase !== 'read' && this.phase !== 'vote') || id !== this.narrator || !i || i.r !== this.round) return false;
    if (typeof i.i !== 'number' || !Number.isInteger(i.i) || i.i < 0 || i.i >= REACTIONS.length) return false;
    if (this.reactionChanges >= MAX_REACTION_CHANGES) return false;
    this.reactionChanges++; this.reaction = i.i;
    return true;
  }

  update(dt: number): void {
    if (this.phase === 'done') return;
    this.elapsed += dt;
    this.t += dt;
    if (this.phase === 'read' && this.t >= this.timing.read) { this.phase = 'vote'; this.t = 0; }
    else if (this.phase === 'vote' && (this.t >= this.timing.vote || this.voters.length === 0)) this.toReveal();
    else if (this.phase === 'reveal' && this.t >= this.timing.reveal) this.nextRound();
  }

  private toReveal(): void {
    if (this.phase !== 'vote') return;
    const truth = this.truth;
    const ok: PlayerId[] = [], no: PlayerId[] = [], gain: Record<PlayerId, number> = {};
    let fooled = 0; let fastest: { id: PlayerId; ms: number } | undefined;
    for (const [id, v] of this.votes) {
      if (v.a === truth) {
        ok.push(id);
        const g = VOTER_BASE + Math.round(VOTER_SPEED_BONUS * Math.max(0, 1 - v.at / this.timing.vote));
        this.scores[id] += g; gain[id] = g; this.correctVotes[id]++;
        if (!fastest || v.at < fastest.ms / 1000) fastest = { id, ms: Math.round(v.at * 1000) };
      } else {
        no.push(id); fooled++;
        if (this.diff === 3) { const c = Math.min(WRONG_COST, this.scores[id]); this.scores[id] -= c; if (c) gain[id] = -c; }
      }
    }
    const nar = this.narrator;
    const ng = fooled * NARRATOR_PER_FOOLED;
    this.scores[nar] += ng; gain[nar] = ng;
    this.lastReveal = { ok, no, gain };
    this.log.push({ narrator: nar, truth, fooled, voters: this.voters.length, correct: ok, wrong: no, fastest });
    this.phase = 'reveal'; this.t = 0;
  }

  private nextRound(): void {
    if (this.round + 1 >= this.rounds) { this.phase = 'done'; return; }
    this.round++; this.phase = 'read'; this.t = 0; this.votes = new Map(); this.reaction = -1; this.reactionChanges = 0; this.botPlan.clear();
  }

  revealInfo() { return this.lastReveal; }

  /** Bots: voters vote (noisy, knowing the truth), narrators pick a random reaction. */
  bot(id: PlayerId, d: 1 | 2 | 3): { k: 'v'; r: number; a: 0 | 1 } | { k: 'rx'; r: number; i: number } | null {
    if (this.phase === 'done' || !this.ids.includes(id)) return null;
    if (id === this.narrator) {
      if (this.phase === 'reveal') return null;
      let p = this.botPlan.get(id);
      if (!p) { p = { at: 0.4 + this.botRng.next() * 1.8, v: true, r: this.botRng.int(0, REACTIONS.length - 1) }; this.botPlan.set(id, p); }
      if (this.reaction < 0 && this.elapsedInRound() >= p.at) return { k: 'rx', r: this.round, i: p.r };
      return null;
    }
    if (this.phase !== 'vote' || this.votes.has(id)) return null;
    let p = this.botPlan.get(id);
    if (!p) {
      const acc = [0.56, 0.68, 0.8][d - 1];
      const correct = this.botRng.next() < acc;
      const span = this.timing.vote * [0.75, 0.6, 0.45][d - 1];
      p = { at: 1 + this.botRng.next() * Math.max(0.5, span - 1), v: correct ? this.truth : !this.truth, r: 0 };
      this.botPlan.set(id, p);
    }
    if (this.t < p.at) return null;
    return { k: 'v', r: this.round, a: p.v ? 1 : 0 };
  }

  private elapsedInRound(): number { return this.phase === 'read' ? this.t : this.timing.read + this.t; }

  result(): Ranking {
    const placements = rankByScore(this.scores, true);
    const hl: Highlight[] = [];
    const best = [...this.log].sort((a, b) => b.fooled - a.fooled)[0];
    if (best && best.fooled > 0) hl.push({ title: 'Meister-Lügner', playerId: best.narrator, detail: `${best.fooled} von ${best.voters} getäuscht${best.truth ? ' – mit der Wahrheit!' : ''}` });
    const det = [...this.ids].sort((a, b) => this.correctVotes[b] - this.correctVotes[a])[0];
    if (det && this.correctVotes[det] > 0) hl.push({ title: 'Detektiv', playerId: det, detail: `${this.correctVotes[det]} Mal richtig` });
    const fast = this.log.map((l) => l.fastest).filter((x): x is { id: PlayerId; ms: number } => !!x).sort((a, b) => a.ms - b.ms)[0];
    if (fast) hl.push({ title: 'Schnellster Verdacht', playerId: fast.id, detail: `${(fast.ms / 1000).toFixed(1).replace('.', ',')} s` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
