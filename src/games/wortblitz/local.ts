// Client-side helpers shared with the host (same seed + settings -> same letters).
import type { Rng } from '../../core/game-api';
import { cleanCustomWords, generateLetters } from './logic';
import { WORDS } from './words';

export { MIN_LEN, baseScore, canForm, normalizeWord, wordScore } from './logic';

export function setupWordsLocal(ctx: { rng: Rng; settings: { customWords?: string[] } }) {
  const custom = cleanCustomWords(ctx.settings?.customWords);
  const dict = custom.length ? new Set([...WORDS, ...custom]) : WORDS;
  const set = generateLetters(ctx.rng, dict, undefined, custom);
  return { dict, set, custom };
}
