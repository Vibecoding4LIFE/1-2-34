// Shared helpers for the team games (Eis-Hockey, Auto-Fussball): team split, rink walls with goals, ranking.
import { rankByScore } from '../../core/ranking';
import type { Placement } from '../../core/types';
import { World } from './physics';

export const G_PLAYER = 1;   // collision group bits
export const G_BALL = 2;
export const TEAM_COLORS = ['#7DBDF0', '#F58E84'];
export const TEAM_NAMES = ['Blau', 'Rot'];

/** Team per player index. Uses the lobby's team field only when teamMode is on and both teams are populated, otherwise
 *  alternates by seat so the sides are always balanced. */
export function assignTeams(players: { team?: 0 | 1 }[], teamMode: boolean): number[] {
  if (teamMode) {
    const c = [0, 0];
    for (const p of players) c[p.team === 1 ? 1 : 0]++;
    if (c[0] > 0 && c[1] > 0 && Math.abs(c[0] - c[1]) <= 2) return players.map((p) => (p.team === 1 ? 1 : 0));
  }
  return players.map((_, i) => i % 2);
}

export interface RinkSpec { L: number; H: number; goalW: number; pocket: number; chamfer: number }

/** Rink size: half length L (x), half width H (y). Team 0 defends x = -L, team 1 defends x = +L. */
export const GOAL_SIZE = [1.25, 1, 0.78];          // goal width by difficulty
export function rinkFor(n: number, kind: 'hockey' | 'football', diff: 1 | 2 | 3 = 2): RinkSpec {
  const per = Math.max(1, Math.ceil(n / 2));          // players per team
  const k = Math.min(1, (per - 1) / 5);               // 0 (1v1) .. 1 (6v6)
  const L = (kind === 'hockey' ? 24 : 20) + k * 18;
  const H = 13 + k * 9;
  return { L, H, goalW: ((kind === 'hockey' ? 8.5 : 10) + k * 3) * GOAL_SIZE[diff - 1], pocket: 4, chamfer: 4.5 + k * 1.5 };
}

/** Adds boundary + goal pocket segments. The goal mouth is blocked for players only (group G_PLAYER). */
export function buildRink(w: World, s: RinkSpec, rest = 0.9): void {
  const { L, H, goalW: gw, pocket: P, chamfer: c } = s;
  const h = gw / 2;
  // top / bottom
  w.addSeg(-L + c, -H, L - c, -H, -1, rest);
  w.addSeg(-L + c, H, L - c, H, -1, rest);
  for (const sx of [-1, 1]) {
    // corners
    w.addSeg(sx * (L - c), -H, sx * L, -H + c, -1, rest);
    w.addSeg(sx * (L - c), H, sx * L, H - c, -1, rest);
    // end wall pieces beside the goal
    w.addSeg(sx * L, -H + c, sx * L, -h, -1, rest);
    w.addSeg(sx * L, h, sx * L, H - c, -1, rest);
    // pocket
    w.addSeg(sx * L, -h, sx * (L + P), -h, -1, 0.3);
    w.addSeg(sx * L, h, sx * (L + P), h, -1, 0.3);
    w.addSeg(sx * (L + P), -h, sx * (L + P), h, -1, 0.3);
    // goal mouth: players may not enter
    w.addSeg(sx * L, -h, sx * L, h, G_PLAYER, 0.2);
  }
}

/** Which team scored? 0 or 1, or -1. The puck centre must be past the goal line inside the mouth. */
export function goalAt(x: number, y: number, s: RinkSpec): number {
  if (Math.abs(y) >= s.goalW / 2) return -1;
  if (x > s.L + 0.5) return 0;      // right goal belongs to team 1 -> team 0 scored
  if (x < -s.L - 0.5) return 1;
  return -1;
}

export interface TeamResult { placements: Placement[]; winner: number }

/** Winning team's players first (by goals), then the losers; ties share a place. Draw: both teams rank by goals only. */
export function rankTeamPlayers(ids: string[], team: number[], goals: number[], teamScore: number[]): TeamResult {
  const winner = teamScore[0] === teamScore[1] ? -1 : teamScore[0] > teamScore[1] ? 0 : 1;
  const keys: Record<string, number> = {};
  const raw: Record<string, number> = {};
  ids.forEach((id, i) => {
    keys[id] = (winner < 0 ? 1 : team[i] === winner ? 2 : 0) * 1000 + goals[i];
    raw[id] = goals[i];
  });
  const pl = rankByScore(keys).map((p) => ({ ...p, score: raw[p.playerId] }));
  return { placements: pl, winner };
}

export const PLAY = 0, PAUSE = 1, OVERTIME = 2;   // phase values in snapshots
export const PAUSE_T = 2.4;
export const OT_T = 10;

/** Scoreboard, goal pause, golden-goal overtime and ranking shared by both team games. */
export class TeamMatch {
  readonly score = [0, 0];
  readonly goals: Int32Array;
  readonly team: number[];
  phase = PLAY;
  pauseT = 0;
  time = 0;          // play time (does not run during goal pauses)
  over = false;
  lastScorer = -1;   // player index, -1 = none / own goal
  lastTeam = -1;
  goalSeq = 0;       // increments with every goal (snapshots carry it so clients can celebrate exactly once)
  sinceKickoff = 0;
  fastestGoal = 99; fastestGoalBy = -1;
  private dur: number;
  private cap: number;
  private overtime = false;
  private pendingOver = false;
  private pausedTotal = 0;   // goal-pause seconds (game time stands still, wall time runs)

  constructor(readonly ids: string[], team: number[], durationSec: number, goalCap = 7) {
    this.team = team; this.dur = durationSec; this.cap = goalCap;
    this.goals = new Int32Array(ids.length);
  }

  get playing(): boolean { return this.phase !== PAUSE && !this.over; }

  /** Call every tick; returns true when the pause just ended (caller resets positions). */
  tick(dt: number): boolean {
    if (this.over) return false;
    if (this.phase === PAUSE) {
      this.pauseT -= dt;
      this.pausedTotal += dt;
      if (this.pauseT <= 0 && this.pendingOver) { this.over = true; return false; }
      if (this.pauseT <= 0) { this.phase = this.overtime ? OVERTIME : PLAY; this.sinceKickoff = 0; return true; }
      return false;
    }
    this.time += dt; this.sinceKickoff += dt;
    const limit = this.dur + (this.overtime ? OT_T : 0);
    if (this.time >= limit) {
      if (this.score[0] === this.score[1] && !this.overtime) { this.overtime = true; this.phase = OVERTIME; }
      else this.over = true;
    }
    return false;
  }

  /** A goal by `scoringTeam`; `scorer` is the last toucher (index) if on that team, else -1 (own goal). */
  goal(scoringTeam: number, scorer: number): void {
    this.score[scoringTeam]++;
    this.lastTeam = scoringTeam;
    this.lastScorer = scorer >= 0 && this.team[scorer] === scoringTeam ? scorer : -1;
    if (this.lastScorer >= 0) {
      this.goals[this.lastScorer]++;
      if (this.sinceKickoff < this.fastestGoal) { this.fastestGoal = this.sinceKickoff; this.fastestGoalBy = this.lastScorer; }
    }
    this.goalSeq++;
    this.phase = PAUSE; this.pauseT = PAUSE_T;
    if (this.overtime || this.score[scoringTeam] >= this.cap) this.pendingOver = true;
  }

  /** Seconds left of regular time (overtime counts down its own 10 s). */
  timeLeft(): number { return Math.max(0, Math.ceil(this.dur + (this.overtime ? OT_T : 0) - this.time)); }
  isOvertime(): boolean { return this.overtime; }

  /** Wall-clock seconds needed beyond the nominal duration: goal pauses so far, the running pause,
   *  and golden-goal overtime (also reserved while the score is level near the end). */
  extraTimeSec(): number {
    const level = this.score[0] === this.score[1];
    const ot = this.overtime || (level && this.time > this.dur - 1) ? OT_T : 0;
    return this.pausedTotal + (this.phase === PAUSE ? Math.max(0, this.pauseT) : 0) + ot + 0.5;
  }

  /** Header ints for snapshots: score0, score1, phase, goalSeq, lastScorer+1, lastTeam+1 */
  head(): number[] { return [this.score[0], this.score[1], this.phase, this.goalSeq, this.lastScorer + 1, this.lastTeam + 1]; }

  result(): TeamResult { return rankTeamPlayers(this.ids, this.team, Array.from(this.goals), this.score); }
}
