// Daily challenge ("Spiel des Tages") and streak. The challenge is a pure function of the date, so every device
// shows the same one and no server is needed. Rewards are cosmetic only (core/cosmetics.ts).
import { createRng } from './rng';
import { loadJson, saveJson } from './storage';
import type { MatchRec } from './stats';

export type GoalKind = 'play' | 'top3' | 'win';
export interface Challenge { date: string; game: string; goal: GoalKind }

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function prevDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Same date and same game list -> same challenge. `gameIds` must be sorted (registry order is). */
export function dailyChallenge(date: string, gameIds: readonly string[]): Challenge {
  const ids = gameIds.length ? gameIds : ['zahlen-jagd'];
  const rng = createRng(hashStr(`1-2-34:${date}`));
  const game = ids[rng.int(0, ids.length - 1)];
  const goal = rng.pick<GoalKind>(['play', 'top3', 'top3', 'win']);
  return { date, game, goal };
}

/** Did this match fulfil the challenge? top3 needs >= 4 players, win needs >= 2. */
export function meetsChallenge(c: Challenge, m: MatchRec): boolean {
  return m.rounds.some((r) => {
    if (r.g !== c.game) return false;
    if (c.goal === 'play') return r.n >= 2;
    if (c.goal === 'win') return r.n >= 2 && r.place === 1;
    return r.n >= 4 && r.place <= 3;
  });
}

export interface DailyState { last: string; streak: number; best: number; done: number; days: string[] }
const KEY = 'daily';
const EMPTY: DailyState = { last: '', streak: 0, best: 0, done: 0, days: [] };
export const loadDaily = (): DailyState => ({ ...EMPTY, ...loadJson<Partial<DailyState>>(KEY, {}) });

/** Pure update after completing today's challenge. */
export function completeDay(st: DailyState, today: string): DailyState {
  if (st.last === today) return st;
  const streak = st.last === prevDay(today) ? st.streak + 1 : 1;
  return { last: today, streak, best: Math.max(st.best, streak), done: st.done + 1, days: [...st.days, today].slice(-60) };
}
/** Streak as shown today: broken if neither today nor yesterday was completed. */
export function currentStreak(st: DailyState, today: string): number {
  return st.last === today || st.last === prevDay(today) ? st.streak : 0;
}
export const isDoneToday = (st: DailyState, today: string): boolean => st.last === today;

/** Apply a finished match to the stored daily state; returns the new state and whether today's challenge was just completed. */
export function applyMatchToDaily(m: MatchRec, gameIds: readonly string[], now: Date = new Date()): { state: DailyState; completed: boolean; challenge: Challenge } {
  const today = dayKey(now);
  const challenge = dailyChallenge(today, gameIds);
  const st = loadDaily();
  if (st.last === today || !meetsChallenge(challenge, m)) return { state: st, completed: false, challenge };
  const next = completeDay(st, today);
  saveJson(KEY, next);
  return { state: next, completed: true, challenge };
}
