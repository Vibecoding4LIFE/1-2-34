// Client-side helpers shared with the host (same seed + settings -> same letters).
import type { Rng } from '../../core/game-api';
import { cleanCustomWords, generateLetters } from './logic';
import { WORDS } from './words';

export { minLen, baseScore, canForm, normalizeWord, wordScore } from './logic';

/** Easy letter sets allow at least this many words. */
const EASY_POSSIBLE = 45;

export function setupWordsLocal(ctx: { rng: Rng; settings: { customWords?: string[] }; difficulty: 1 | 2 | 3 }) {
  const custom = cleanCustomWords(ctx.settings?.customWords);
  const dict = custom.length ? new Set([...WORDS, ...custom]) : WORDS;
  const set = generateLetters(ctx.rng, dict, undefined, custom, ctx.difficulty === 1 ? EASY_POSSIBLE : undefined);
  return { dict, set, custom };
}
