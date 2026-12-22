import type { Category, RoomSettings } from './types';

export const ALL_CATEGORIES: Category[] = ['action', 'race', 'arena', 'brain', 'memory', 'creative'];

export const AVATAR_COLORS = ['#f285a8', '#ffb46e', '#a8e6bc', '#b79bea', '#a6daf7', '#ffd95e', '#ee7168', '#5cc5b8', '#7b97ee', '#a9cc5c', '#c69676', '#97a0bd']; // twelve paper colours, one for everybody in a full room
const OLD_COLORS = ['#f4a9bd', '#f5b77e', '#8ed3b0', '#b7a5e3', '#b5d4ee', '#fce07a']; // palette before the redesign, still found in saved profiles
/** The colour in today's palette (old saved colours map onto the matching new one). */
export function currentColor(c: string): string { const l = c.toLowerCase(), i = OLD_COLORS.indexOf(l); return i < 0 ? l : AVATAR_COLORS[i]; }
export const AVATAR_EMOJIS = ['😎', '🤖', '🐸', '🦊', '🐼', '🐙', '🦄', '👽', '🐯', '🐧', '🍕', '🌶️', '🦖', '👻', '🐵', '🐝', '🦁', '🐨', '🍩', '⚡'];

export const DEFAULT_SETTINGS: RoomSettings = {
  rounds: 5,
  duration: 'normal',
  pointsPerPlace: [10, 7, 5, 4, 3, 2, 1, 1, 1, 1, 1, 1],
  finalDouble: true,
  order: 'random',
  teamMode: false,
  difficulty: 2,
  gameDifficulty: {},
  speed: 2,
  categories: { action: true, race: true, arena: true, brain: true, memory: true, creative: true },
  gameIds: [],
  excludedGameIds: [],
  win: { kind: 'rounds' },
  comebackBonus: true,
  skipIntros: false,
  lobbyName: '',
  password: '',
  maxPlayers: 12,
  hideCode: false,
  hostOnlyStart: false,
  allowSpectators: true,
  fillWithBots: 0,
  customWords: [],
  customQuestions: [],
};

/** duration setting -> seconds for a game with default length `base` */
export function resolveDuration(d: RoomSettings['duration'], base: number): number {
  if (typeof d === 'number') return d;
  return Math.round(base * (d === 'short' ? 0.66 : d === 'long' ? 1.5 : 1));
}

/** Difficulty of one game: its own setting, otherwise the one for all games. Host and clients must both use this. */
export function difficultyFor(s: Partial<Pick<RoomSettings, 'difficulty' | 'gameDifficulty'>>, gameId: string): 1 | 2 | 3 {
  const own = s.gameDifficulty;
  return (own && Object.hasOwn(own, gameId) ? own[gameId] : s.difficulty) ?? 2;
}
