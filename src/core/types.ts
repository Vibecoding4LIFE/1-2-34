// Shared data types for 1-2-34. These are the contracts between net, ui and games.
// Keep them serialisable (plain JSON) – everything here may travel over the network.

export type PlayerId = string;

export interface Profile {
  name: string;          // max 16 chars, filtered
  emoji: string;         // legacy avatar emoji (kept in step with `face`; old clients and text-only spots still show it)
  shape?: number;        // head-sticker shape 0..11 (see core/figure.ts); derived from `emoji` when absent
  face?: number;         // head-sticker face 0..35
  acc?: number;          // optional accessory 0..22 (absent = none)
  color: string;         // hex, one of AVATAR_COLORS
  hat?: string;          // cosmetic ids (see core/cosmetics.ts), purely visual
  glasses?: string;
  neck?: string;
  frame?: string;
  fx?: string;
  /** Anonymous per-device UUID (core/storage getDeviceId). Lets the host submit match results for everybody. Never set for bots. */
  deviceId?: string;
  /** Big-screen device: joins as a pure display (spectator), never counts as a player. */
  display?: boolean;
}

export interface Player extends Profile {
  id: PlayerId;
  joinedAt: number;      // ms epoch, used for host election (earliest connected = host)
  connected: boolean;
  ready: boolean;
  isBot: boolean;
  muted: boolean;        // host muted this player's emojis/stickers
  spectator: boolean;    // joined mid-game, plays from next round
  team?: 0 | 1;          // team mode
  pingMs?: number;       // last measured round trip
  link?: 'p2p' | 'relay';
}

export type Category = 'action' | 'race' | 'arena' | 'brain' | 'memory' | 'creative';
export type Format = 'ffa' | 'team' | 'duel' | '1vAll' | 'highscore';
export type GameOrder = 'random' | 'fixed' | 'custom';
export type WinCondition = { kind: 'rounds' } | { kind: 'firstTo'; points: number };
export type Duration = 'short' | 'normal' | 'long' | number; // number = seconds

export interface RoomSettings {
  rounds: number;                    // 3, 5, 10, 25 ... (25 = all games)
  duration: Duration;
  pointsPerPlace: number[];          // index 0 = 1st place
  finalDouble: boolean;              // final round counts double
  order: GameOrder;
  teamMode: boolean;                 // 2 teams vs. everyone for themselves
  difficulty: 1 | 2 | 3;             // easy / normal / hard (also bots)
  gameDifficulty: Record<string, 1 | 2 | 3>; // games with their own difficulty; all others use `difficulty`
  speed: 1 | 2 | 3;
  categories: Record<Category, boolean>;
  gameIds: string[];                 // explicit selection (order=custom/fixed), empty = all allowed
  excludedGameIds: string[];
  win: WinCondition;
  comebackBonus: boolean;            // last place gets bonus points
  skipIntros: boolean;
  lobbyName: string;
  password: string;                  // '' = none; only the hash travels (see room.ts)
  maxPlayers: number;                // 2..12
  hideCode: boolean;
  hostOnlyStart: boolean;
  allowSpectators: boolean;
  fillWithBots: number;              // number of bots to add
  customWords: string[];             // for drawing / word games
  customQuestions: { q: string; a: string[]; correct: number }[];
}

export type Phase =
  | 'lobby'
  | 'countdown'      // 3-2-1 before the match
  | 'intro'          // preview of the next game
  | 'playing'
  | 'results'        // results of one game
  | 'transition'     // short wait after a host change, then the round restarts
  | 'final';         // ceremony

export interface Placement {
  playerId: PlayerId;
  place: number;      // 1-based; ties share a place
  score: number;      // game-specific raw score (ranking, leaderboards)
  /** Optional human-readable score for the results screen (e.g. "Ziel: 24,9 s"), when `score` is an internal encoding. */
  label?: string;
  points?: number;    // match points awarded (filled by scoring.ts)
}

export interface Highlight {
  title: string;      // e.g. "Schnellster Finger"
  playerId: PlayerId;
  detail?: string;    // e.g. "212 ms"
}

export interface Ranking {
  placements: Placement[];
  highlights: Highlight[];
}

export interface RoundRecord {
  gameId: string;
  ranking: Ranking;
}

/** The authoritative room state. Owned by the host, mirrored to everyone. */
export interface RoomState {
  code: string;
  version: number;              // increments on every change (clients ignore older)
  hostId: PlayerId;
  players: Player[];
  settings: RoomSettings;
  phase: Phase;
  phaseEndsAt: number;          // shared clock ms (see net/clock.ts), 0 = no timer
  playlist: string[];           // game ids for this match
  round: number;                // index into playlist
  totals: Record<PlayerId, number>;  // match points
  history: RoundRecord[];
  seed: number;                 // seed for the current game
  matchId: string;
  /** Players the host removed for good. Travels with the state so a new host after a host change still denies them. */
  kicked: PlayerId[];
  /** While playing: match points each player would get for the current round if it ended now (live ranking). */
  live?: Record<PlayerId, number>;
}
