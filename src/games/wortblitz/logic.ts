// Wortblitz rules (pure, no DOM): letter-set generation, word validation, scoring, bots.
import type { Rng } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { LEMMA_LIST, WORDS } from './words';

export { rankByScore };

export const MIN_LEN = 3;
/** Shortest word and how many words the letters must allow, by difficulty. */
export const minLen = (diff: 1 | 2 | 3): number => (diff === 3 ? 4 : MIN_LEN);
export const MAX_WORDS_PER_PLAYER = 150;
export const MIN_POSSIBLE = 15;
const VOWELS = 'AEIOUÄÖÜ';

/** Uppercase, ß -> SS, keep only A-Z and ÄÖÜ. */
export function normalizeWord(s: unknown): string {
  if (typeof s !== 'string') return '';
  return s.slice(0, 40).toUpperCase().replace(/ß/g, 'SS').replace(/[^A-ZÄÖÜ]/g, '');
}

/** Host custom words, cleaned: 3-9 letters. */
export function cleanCustomWords(list: readonly string[] | undefined): string[] {
  if (!Array.isArray(list)) return [];
  const out = new Set<string>();
  for (const w of list) { const n = normalizeWord(w); if (n.length >= MIN_LEN && n.length <= 9) out.add(n); }
  return [...out];
}

export function canForm(word: string, letters: readonly string[]): boolean {
  if (word.length > letters.length) return false;
  const pool = letters.slice();
  for (const ch of word) {
    const i = pool.indexOf(ch);
    if (i < 0) return false;
    pool[i] = '';
  }
  return true;
}

export function possibleWords(letters: readonly string[], dict: ReadonlySet<string> = WORDS): string[] {
  const out: string[] = [];
  for (const w of dict) if (w.length <= letters.length && canForm(w, letters)) out.push(w);
  return out;
}

const LETTER_WEIGHTS: [string, number][] = [
  ['E', 17], ['N', 10], ['I', 7], ['S', 7], ['R', 7], ['A', 6.5], ['T', 6], ['D', 5], ['H', 4], ['U', 4], ['L', 3.4], ['C', 3], ['G', 3],
  ['M', 2.5], ['O', 2.5], ['B', 1.9], ['W', 1.5], ['F', 1.7], ['K', 1.2], ['Z', 1.1], ['P', 0.8], ['V', 0.5], ['Ä', 0.5], ['Ü', 0.6], ['Ö', 0.3], ['J', 0.2],
];
const WEIGHT_SUM = LETTER_WEIGHTS.reduce((a, [, w]) => a + w, 0);
function randomLetter(rng: Rng): string {
  let x = rng.next() * WEIGHT_SUM;
  for (const [l, w] of LETTER_WEIGHTS) { x -= w; if (x < 0) return l; }
  return 'E';
}
const vowelCount = (ls: readonly string[]) => ls.reduce((n, c) => n + (VOWELS.includes(c) ? 1 : 0), 0);

export interface LetterSet { letters: string[]; seedWord: string; possible: number }

/**
 * Same rng => same set on every device. Picks a 7-9 letter seed word, tops up to 9-10 letters, keeps 3-5 vowels and
 * guarantees >= MIN_POSSIBLE playable words (retries; the seed word itself always counts).
 */
export function generateLetters(rng: Rng, dict: ReadonlySet<string> = WORDS, seeds: readonly string[] = LEMMA_LIST, custom: readonly string[] = [], wanted = MIN_POSSIBLE): LetterSet {
  const pool = seeds.filter((s) => s.length >= 7 && s.length <= 9);
  const customSeeds = custom.filter((s) => s.length >= 7 && s.length <= 9);
  let best: LetterSet | null = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const seedWord = customSeeds.length && rng.next() < 0.5 ? rng.pick(customSeeds) : rng.pick(pool);
    const total = Math.max(seedWord.length, rng.int(9, 10));
    const letters = seedWord.split('');
    let guard = 0;
    while (letters.length < total && guard++ < 50) letters.push(randomLetter(rng));
    const v = vowelCount(letters);
    if (v < 3 || v > 5) continue;
    rng.shuffle(letters);
    const possible = possibleWords(letters, dict).length;
    const cand = { letters, seedWord, possible };
    if (!best || possible > best.possible) best = cand;
    if (possible >= wanted) return cand;
  }
  if (best) return best;
  const w = pool[0];
  const letters = w.split('');
  return { letters, seedWord: w, possible: possibleWords(letters, dict).length };
}

const BASE_POINTS: Record<number, number> = { 3: 1, 4: 2, 5: 4, 6: 6, 7: 9, 8: 13, 9: 18, 10: 25 };
export function baseScore(len: number): number { return len < MIN_LEN ? 0 : BASE_POINTS[Math.min(10, len)] ?? 25; }
/** Points of one word when `k` players found it: unique = full, two = half, three or more = a quarter (at least 1). */
export function wordScore(len: number, k: number): number {
  const b = baseScore(len);
  if (b === 0) return 0;
  if (k <= 1) return b;
  return Math.max(1, Math.round(b / (k === 2 ? 2 : 4)));
}

export type SubmitResult = 'ok' | 'short' | 'letters' | 'unknown' | 'dup' | 'limit' | 'closed' | 'player';

export class WortblitzGame {
  readonly ids: PlayerId[];
  readonly words = new Map<PlayerId, string[]>();
  readonly found = new Map<PlayerId, Set<string>>();
  readonly possible: string[];
  private botState = new Map<PlayerId, { next: number; used: Set<string> }>();
  private botRng: Rng;
  elapsed = 0;
  closed = false;

  constructor(ids: PlayerId[], readonly letters: string[], readonly dict: ReadonlySet<string>, readonly playSec: number, seed: number, readonly min = MIN_LEN) {
    this.ids = ids.slice();
    for (const id of ids) { this.words.set(id, []); this.found.set(id, new Set()); }
    this.possible = possibleWords(letters, dict).filter((w) => w.length >= min);
    this.botRng = forkRng(seed, 'wortblitz-bots');
  }

  submit(id: PlayerId, raw: unknown): SubmitResult {
    const list = this.words.get(id);
    if (!list) return 'player';
    if (this.closed) return 'closed';
    const w = normalizeWord(typeof raw === 'string' ? raw : (raw as { w?: unknown } | null)?.w);
    if (w.length < this.min) return 'short';
    if (!canForm(w, this.letters)) return 'letters';
    if (!this.dict.has(w)) return 'unknown';
    const set = this.found.get(id)!;
    if (set.has(w)) return 'dup';
    if (list.length >= MAX_WORDS_PER_PLAYER) return 'limit';
    set.add(w); list.push(w);
    return 'ok';
  }

  update(dt: number): void {
    this.elapsed += dt;
    if (this.elapsed >= this.playSec) this.closed = true;
  }

  /** How many players found each word. */
  counts(): Map<string, number> {
    const m = new Map<string, number>();
    for (const set of this.found.values()) for (const w of set) m.set(w, (m.get(w) ?? 0) + 1);
    return m;
  }

  scores(): Record<PlayerId, number> {
    const c = this.counts();
    const out: Record<PlayerId, number> = {};
    for (const id of this.ids) { let s = 0; for (const w of this.found.get(id)!) s += wordScore(w.length, c.get(w) ?? 1); out[id] = s; }
    return out;
  }

  /** Bot: finds words from the playable list at a pace and length preference by difficulty. */
  bot(id: PlayerId, d: 1 | 2 | 3): { w: string } | null {
    if (this.closed || !this.words.has(id)) return null;
    let st = this.botState.get(id);
    if (!st) { st = { next: 1.5 + this.botRng.next() * [6, 4, 2][d - 1], used: new Set() }; this.botState.set(id, st); }
    if (this.elapsed < st.next) return null;
    const [lo, hi] = [[4.5, 9], [2.6, 5.5], [1.1, 3]][d - 1];
    st.next = this.elapsed + lo + this.botRng.next() * (hi - lo);
    const maxLen = [5, 7, 10][d - 1];
    const cand = this.possible.filter((w) => !st!.used.has(w) && w.length <= maxLen);
    if (!cand.length) return null;
    let w = this.botRng.pick(cand);
    if (d === 3) for (let i = 0; i < 2; i++) { const o = this.botRng.pick(cand); if (o.length > w.length) w = o; }
    if (d === 1) for (let i = 0; i < 2; i++) { const o = this.botRng.pick(cand); if (o.length < w.length) w = o; }
    st.used.add(w);
    return { w };
  }

  result(names: (id: PlayerId) => string = (i) => i): Ranking {
    void names;
    const scores = this.scores();
    const placements = rankByScore(scores, true);
    const counts = this.counts();
    const hl: Highlight[] = [];
    let longest: { id: PlayerId; w: string } | null = null;
    for (const id of this.ids) for (const w of this.found.get(id)!) if (!longest || w.length > longest.w.length) longest = { id, w };
    if (longest) hl.push({ title: 'Wortkönig', playerId: longest.id, detail: `${longest.w} (${longest.w.length} Buchstaben)` });
    const uniq = (id: PlayerId) => [...this.found.get(id)!].filter((w) => counts.get(w) === 1).length;
    const topU = [...this.ids].sort((a, b) => uniq(b) - uniq(a))[0];
    if (topU && uniq(topU) > 0 && this.ids.length > 1) hl.push({ title: 'Geheimtipp', playerId: topU, detail: `${uniq(topU)} Wörter nur du` });
    const most = [...this.ids].sort((a, b) => this.found.get(b)!.size - this.found.get(a)!.size)[0];
    if (most && this.found.get(most)!.size > 0) hl.push({ title: 'Wortschatz', playerId: most, detail: `${this.found.get(most)!.size} Wörter` });
    return { placements, highlights: hl.slice(0, 3) };
  }

  /** Reveal data: per player the words found (client recomputes counts and points). */
  reveal(): string[][] { return this.ids.map((id) => this.words.get(id)!.slice()); }
}
