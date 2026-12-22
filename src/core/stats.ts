// Local, per-device statistics. Everything lives in localStorage ("stats" = last matches, "ach" = unlocked badges).
// Pure functions (recordFromState, computeStats, achievements) are unit-tested; load/save wrap storage.
import { loadJson, saveJson } from './storage';
import type { PlayerId, RoomState } from './types';
import { roundCount } from '../games/ampel-reflex/logic';
import { resolveDuration } from './defaults';
import { getGame } from './registry';

export const MAX_MATCHES = 300;
export const DETAIL_MATCHES = 20;
export const ALL_GAMES = 25;

export interface RoundRec {
  g: string;        // game id
  place: number;    // my place in this game (ties share)
  score: number;
  pts: number;      // match points I got
  n: number;        // players in this game
  win?: string;     // name of the (first) winner, for the "who won what" table
  /** ampel-reflex only: number of reaction rounds, to turn the summed ms score into an average. */
  rr?: number;
}
export interface SeriesRec { name: string; emoji: string; color: string; me: boolean; pts: number[] }
export interface MatchRec {
  id: string;
  at: number;             // ms epoch when the match ended
  sec: number;            // play time estimate
  players: number;        // participants incl. bots
  humans: number;
  place: number;          // my final place (ties share)
  total: number;
  team: boolean;
  comeback: boolean;      // won after being in the lower half at the midpoint
  neverLast: boolean;     // never last in a game (needs >= 3 players and >= 3 games)
  rounds: RoundRec[];
  series?: SeriesRec[];   // cumulative points after every round (kept for the newest DETAIL_MATCHES only)
}

export interface RecordOpts { me: PlayerId; now?: number; isHidden?: (id: string) => boolean; durationOf?: (id: string, s: RoomState) => number }

const defHidden = (id: string): boolean => getGame(id)?.meta.hidden === true;
const defDuration = (id: string, s: RoomState): number => {
  const m = getGame(id)?.meta;
  return m ? resolveDuration(s.settings.duration, m.durationSec) : 45;
};

/** Condense a finished match into a MatchRec for `me`; null if I did not play or nothing countable was played. */
export function recordFromState(s: RoomState, o: RecordOpts): MatchRec | null {
  const hidden = o.isHidden ?? defHidden;
  const dur = o.durationOf ?? defDuration;
  if (!s.matchId || s.matchId.startsWith('debug')) return null;
  const meP = s.players.find((p) => p.id === o.me);
  if (!meP || meP.display || s.totals[o.me] == null) return null;
  const history = s.history.filter((r) => !hidden(r.gameId));
  if (history.length === 0) return null;
  const ids = s.players.filter((p) => !p.display && s.totals[p.id] != null).map((p) => p.id);
  const totalOf = (id: PlayerId) => s.totals[id] ?? 0;
  const myTotal = totalOf(o.me);
  const place = 1 + ids.filter((id) => totalOf(id) > myTotal).length;

  const running: Record<PlayerId, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const series: SeriesRec[] = ids.map((id) => {
    const p = s.players.find((x) => x.id === id)!;
    return { name: p.name, emoji: p.emoji, color: p.color, me: id === o.me, pts: [] };
  });
  const rounds: RoundRec[] = [];
  let lastCount = 0;
  let midRank = 0;
  const mid = Math.ceil(history.length / 2);
  history.forEach((rec, ri) => {
    for (const pl of rec.ranking.placements) if (running[pl.playerId] != null) running[pl.playerId] += pl.points ?? 0;
    ids.forEach((id, i) => series[i].pts.push(running[id]));
    if (ri + 1 === mid) midRank = 1 + ids.filter((id) => running[id] > running[o.me]).length;
    const mine = rec.ranking.placements.find((p) => p.playerId === o.me);
    if (!mine) return;
    const worst = Math.max(...rec.ranking.placements.map((p) => p.place));
    if (rec.ranking.placements.length >= 3 && mine.place === worst && worst > 1) lastCount++;
    const win = rec.ranking.placements.find((p) => p.place === 1);
    const r: RoundRec = { g: rec.gameId, place: mine.place, score: mine.score, pts: mine.points ?? 0, n: rec.ranking.placements.length, win: s.players.find((p) => p.id === win?.playerId)?.name };
    if (rec.gameId === 'ampel-reflex') r.rr = roundCount(dur(rec.gameId, s));
    rounds.push(r);
  });
  if (rounds.length === 0) return null;
  const sec = Math.round(history.reduce((a, r) => a + dur(r.gameId, s) + 20, 15));
  return {
    id: s.matchId, at: o.now ?? Date.now(), sec, players: ids.length, humans: s.players.filter((p) => !p.isBot && !p.display && s.totals[p.id] != null).length,
    place, total: myTotal, team: s.settings.teamMode, series,
    comeback: place === 1 && ids.length >= 3 && history.length >= 3 && midRank > Math.ceil(ids.length / 2),
    neverLast: ids.length >= 3 && history.length >= 3 && lastCount === 0,
    rounds,
  };
}

// ------------------------------------------------------------------ storage

const KEY = 'stats';
export const loadMatches = (): MatchRec[] => loadJson<MatchRec[]>(KEY, []).filter((m) => m && Array.isArray(m.rounds));

/** Append (same id replaces), cap the list and drop chart details of old matches. */
export function addMatch(list: MatchRec[], m: MatchRec): MatchRec[] {
  const out = [...list.filter((x) => x.id !== m.id), m].sort((a, b) => a.at - b.at).slice(-MAX_MATCHES);
  return out.map((x, i) => (i < out.length - DETAIL_MATCHES && x.series ? { ...x, series: undefined } : x));
}
export function saveMatch(m: MatchRec): MatchRec[] {
  const out = addMatch(loadMatches(), m);
  saveJson(KEY, out);
  return out;
}

// ------------------------------------------------------------------ aggregates

export interface GameStat { g: string; played: number; avgPlace: number; wins: number; best: number }
export interface Stats {
  played: number; wins: number; winRate: number;
  favGame: string | null; bestGame: string | null;
  avgReaction: number | null;        // ms per round (ampel-reflex)
  bestStreak: number; curStreak: number;
  totalPoints: number; playSec: number;
  perGame: Record<string, GameStat>;
  distinctGames: number;
}

/** `current`: ids that can still be played. Removed games keep counting for wins and points, but are no favourite or best game. */
export function computeStats(matches: MatchRec[], current?: readonly string[]): Stats {
  const sorted = [...matches].sort((a, b) => a.at - b.at);
  const perGame: Record<string, GameStat> = {};
  let wins = 0, streak = 0, bestStreak = 0, pts = 0, sec = 0, rSum = 0, rN = 0;
  for (const m of sorted) {
    const won = m.place === 1;
    if (won) { wins++; streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
    pts += m.total; sec += m.sec;
    for (const r of m.rounds) {
      const g = (perGame[r.g] ??= { g: r.g, played: 0, avgPlace: 0, wins: 0, best: 99 });
      g.avgPlace = (g.avgPlace * g.played + r.place) / (g.played + 1);
      g.played++;
      if (r.place === 1) g.wins++;
      g.best = Math.min(g.best, r.place);
      if (r.g === 'ampel-reflex' && r.rr && r.score > 0) { rSum += r.score / r.rr; rN++; }
    }
  }
  const games = Object.values(perGame).filter((g) => !current || current.includes(g.g));
  const fav = [...games].sort((a, b) => b.played - a.played || a.avgPlace - b.avgPlace)[0];
  const best = [...games].filter((g) => g.played >= 2).sort((a, b) => a.avgPlace - b.avgPlace || b.played - a.played)[0] ?? [...games].sort((a, b) => a.avgPlace - b.avgPlace)[0];
  return {
    played: sorted.length, wins, winRate: sorted.length ? wins / sorted.length : 0,
    favGame: fav?.g ?? null, bestGame: best?.g ?? null,
    avgReaction: rN ? Math.round(rSum / rN) : null,
    bestStreak, curStreak: streak, totalPoints: pts, playSec: sec, perGame, distinctGames: games.length,
  };
}

// ------------------------------------------------------------------ achievements

export interface AchCtx { matches: MatchRec[]; stats: Stats; dailyDone: number; dailyBestStreak: number; totalGames: number }
export interface AchDef {
  id: string; emoji: string; name: string; nameEn: string; desc: string; descEn: string;
  /** current / goal; unlocked when current >= goal */
  progress(c: AchCtx): [number, number];
}

const countGameWins = (c: AchCtx, g: string) => c.matches.reduce((a, m) => a + m.rounds.filter((r) => r.g === g && r.place === 1 && r.n >= 2).length, 0);
const bestReaction = (c: AchCtx) => {
  let best = Infinity;
  for (const m of c.matches) for (const r of m.rounds) if (r.g === 'ampel-reflex' && r.rr && r.score > 0 && r.n >= 2) best = Math.min(best, r.score / r.rr);
  return best;
};

export const ACHIEVEMENTS: AchDef[] = [
  { id: 'first', emoji: '🎈', name: 'Erste Partie', nameEn: 'First match', desc: 'Spiele deine erste Partie zu Ende.', descEn: 'Finish your first match.', progress: (c) => [c.stats.played, 1] },
  { id: 'ten', emoji: '🔟', name: '10 Partien', nameEn: '10 matches', desc: 'Beende 10 Partien.', descEn: 'Finish 10 matches.', progress: (c) => [c.stats.played, 10] },
  { id: 'fifty', emoji: '🏟️', name: 'Stammgast', nameEn: 'Regular', desc: 'Beende 50 Partien.', descEn: 'Finish 50 matches.', progress: (c) => [c.stats.played, 50] },
  { id: 'firstwin', emoji: '🥇', name: 'Erster Sieg', nameEn: 'First win', desc: 'Gewinne eine Partie.', descEn: 'Win a match.', progress: (c) => [c.stats.wins, 1] },
  { id: 'winstreak', emoji: '🔥', name: 'Siegesserie', nameEn: 'Hot streak', desc: 'Gewinne 3 Partien hintereinander.', descEn: 'Win 3 matches in a row.', progress: (c) => [c.stats.bestStreak, 3] },
  { id: 'blitz', emoji: '⚡', name: 'Blitzfinger', nameEn: 'Lightning finger', desc: 'Erreiche bei Ampelreflex im Schnitt unter 300 ms.', descEn: 'Average under 300 ms in Ampelreflex.', progress: (c) => { const b = bestReaction(c); return [b < 300 ? 1 : 0, 1]; } },
  { id: 'comeback', emoji: '🚀', name: 'Comebackkönig', nameEn: 'Comeback king', desc: 'Gewinne eine Partie, nachdem du zur Halbzeit hinten lagst.', descEn: 'Win a match after trailing at the halfway point.', progress: (c) => [c.matches.filter((m) => m.comeback).length, 1] },
  { id: 'all25', emoji: '🎯', name: 'Alle Spiele gespielt', nameEn: 'All games played', desc: 'Spiele jedes Minispiel mindestens einmal.', descEn: 'Play every mini-game at least once.', progress: (c) => [c.stats.distinctGames, c.totalGames] },
  { id: 'neverlast', emoji: '🛡️', name: 'Nie Letzter', nameEn: 'Never last', desc: 'Beende 3 Partien, ohne in einem Spiel Letzter zu sein.', descEn: 'Finish 3 matches without ever coming last in a game.', progress: (c) => [c.matches.filter((m) => m.neverLast).length, 3] },
  { id: 'team', emoji: '🤝', name: 'Teamplayer', nameEn: 'Team player', desc: 'Spiele 3 Partien im Teammodus.', descEn: 'Play 3 matches in team mode.', progress: (c) => [c.matches.filter((m) => m.team).length, 3] },
  { id: 'words', emoji: '🔤', name: 'Wortakrobat', nameEn: 'Word acrobat', desc: 'Gewinne Wortblitz 3 Mal.', descEn: 'Win Wortblitz 3 times.', progress: (c) => [countGameWins(c, 'wortblitz'), 3] },
  { id: 'numbers', emoji: '🔢', name: 'Zahlenzauberer', nameEn: 'Number wizard', desc: 'Gewinne Zahlenjagd 3 Mal.', descEn: 'Win Zahlenjagd 3 times.', progress: (c) => [countGameWins(c, 'zahlen-jagd'), 3] },
  { id: 'crowd', emoji: '🎪', name: 'Volles Haus', nameEn: 'Full house', desc: 'Spiele eine Partie mit mindestens 6 Spielern.', descEn: 'Play a match with 6 or more players.', progress: (c) => [Math.max(0, ...c.matches.map((m) => m.players)), 6] },
  { id: 'points', emoji: '💰', name: 'Punktesammler', nameEn: 'Point collector', desc: 'Sammle insgesamt 500 Punkte.', descEn: 'Collect 500 points in total.', progress: (c) => [c.stats.totalPoints, 500] },
  { id: 'marathon', emoji: '⏱️', name: 'Dauerspieler', nameEn: 'Marathon', desc: 'Spiele insgesamt eine Stunde.', descEn: 'Play for one hour in total.', progress: (c) => [Math.round(c.stats.playSec / 60), 60] },
  { id: 'daily3', emoji: '📅', name: 'Täglich dabei', nameEn: 'Daily regular', desc: 'Schaffe die Tagesaufgabe 3 Tage in Folge.', descEn: 'Complete the daily challenge 3 days in a row.', progress: (c) => [c.dailyBestStreak, 3] },
  { id: 'daily7', emoji: '🗓️', name: 'Wochenheld', nameEn: 'Week hero', desc: 'Schaffe die Tagesaufgabe 7 Tage in Folge.', descEn: 'Complete the daily challenge 7 days in a row.', progress: (c) => [c.dailyBestStreak, 7] },
];

export function achievementProgress(def: AchDef, c: AchCtx): { value: number; goal: number; done: boolean } {
  const [v, goal] = def.progress(c);
  const value = Math.min(v, goal);
  return { value, goal, done: v >= goal && goal > 0 };
}

/** Ids that are reached now but not yet in `unlocked`. */
export function newlyUnlocked(c: AchCtx, unlocked: Record<string, number>): string[] {
  return ACHIEVEMENTS.filter((a) => !unlocked[a.id] && achievementProgress(a, c).done).map((a) => a.id);
}

const ACH_KEY = 'ach';
export const loadUnlocked = (): Record<string, number> => loadJson<Record<string, number>>(ACH_KEY, {});
export const saveUnlocked = (u: Record<string, number>): void => { saveJson(ACH_KEY, u); };
