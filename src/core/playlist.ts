// Builds the list of game ids for one match from the room settings and the game registry.

import type { GameModule } from './game-api';
import { GAMES } from './registry';
import type { Rng } from './game-api';
import type { RoomSettings } from './types';

/** `rounds` values at or above this mean "play every eligible game once". */
export const ALL_GAMES_ROUNDS = 25;

/** "1-2-34 Showdown": the name-giving finale. */
export const FINALE_ID = 'showdown';
const FINALE_MIN_ROUNDS = 3;

/**
 * Rules:
 * - hidden (debug) games are only used when named explicitly in `settings.gameIds`;
 * - `gameIds` non-empty = explicit selection (category switches do not apply to it);
 *   otherwise every non-hidden game whose category is enabled is a candidate;
 * - `excludedGameIds` and the min/max player fit always apply;
 * - order 'random' shuffles, 'fixed' follows registry order, 'custom' follows the order of `gameIds`;
 * - no game repeats before all candidates were used once (the list is cycled in blocks);
 * - the finale game (FINALE_ID) is never played in between: if it is a candidate and the match has
 *   at least 3 rounds, it is the last game (the last round counts double via settings.finalDouble).
 */
export function buildPlaylist(
  settings: RoomSettings,
  playerCount: number,
  rng: Rng,
  games: readonly GameModule[] = GAMES,
): string[] {
  // Saved selections may name games that no longer exist; when none is left, everything counts as selected.
  const chosen = settings.gameIds.map((id) => games.find((g) => g.meta.id === id)).filter((g): g is GameModule => !!g);
  const explicit = chosen.length > 0;
  const base = explicit
    ? chosen
    : games.filter((g) => !g.meta.hidden && settings.categories[g.meta.category]);
  const pool = base.filter(
    (g) =>
      !settings.excludedGameIds.includes(g.meta.id) &&
      playerCount >= g.meta.minPlayers &&
      playerCount <= g.meta.maxPlayers,
  );
  if (pool.length === 0) return [];

  const finaleIn = pool.some((g) => g.meta.id === FINALE_ID);
  const ids = pool.map((g) => g.meta.id).filter((id) => id !== FINALE_ID || ids0Only(pool));
  const registryIndex = (id: string) => games.findIndex((g) => g.meta.id === id);
  if (settings.order === 'fixed') ids.sort((a, b) => registryIndex(a) - registryIndex(b));

  const total = settings.rounds >= ALL_GAMES_ROUNDS ? pool.length : Math.max(1, Math.floor(settings.rounds));
  const withFinale = finaleIn && ids.length > 0 && total >= FINALE_MIN_ROUNDS;
  const regular = withFinale ? total - 1 : total;
  const out: string[] = [];
  while (out.length < regular && ids.length > 0) {
    const block = settings.order === 'random' ? rng.shuffle([...ids]) : [...ids];
    // Avoid the same game twice in a row across a block boundary.
    if (block.length > 1 && out.length > 0 && block[0] === out[out.length - 1]) {
      [block[0], block[1]] = [block[1], block[0]];
    }
    out.push(...block);
  }
  const list = out.slice(0, regular);
  if (withFinale) list.push(FINALE_ID);
  else if (finaleIn && list.length < total) list.push(FINALE_ID); // short matches may still pick it
  return list;
}

/** The finale only counts as a regular game when it is the sole candidate. */
function ids0Only(pool: readonly GameModule[]): boolean {
  return pool.length === 1;
}
