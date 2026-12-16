import type { Category, RoomSettings } from './types';

export const ALL_CATEGORIES: Category[] = ['action', 'race', 'arena', 'brain', 'memory', 'creative'];

export const AVATAR_COLORS = ['#f4a9bd', '#f5b77e', '#8ed3b0', '#b7a5e3', '#b5d4ee', '#fce07a']; // = the six origami skins of every animal
export const AVATAR_EMOJIS = ['😎', '🤖', '🐸', '🦊', '🐼', '🐙', '🦄', '👽', '🐯', '🐧', '🍕', '🌶️', '🦖', '👻', '🐵', '🐝', '🦁', '🐨', '🍩', '⚡'];

export const DEFAULT_SETTINGS: RoomSettings = {
  rounds: 5,
  duration: 'normal',
  pointsPerPlace: [10, 7, 5, 4, 3, 2, 1, 1, 1, 1, 1, 1],
  finalDouble: true,
  order: 'random',
  teamMode: false,
  difficulty: 2,
  speed: 2,
  categories: { action: true, race: true, arena: true, brain: true, memory: true, creative: true },
  gameIds: [],
  excludedGameIds: [],
  win: { kind: 'rounds' },
  comebackBonus: true,
  skipIntros: false,
  practice: true,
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
