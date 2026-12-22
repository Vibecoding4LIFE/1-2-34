// Blinde 7 Sekunden rules (pure). A clock starts, soon a sheet folds over it, everybody presses at the wanted time.
//  Points: 100 minus 1 per 12 ms (hard 9, easy 16) beside it, +30 for the best, +20 within five hundredths.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';

export const READY = 0, RUN = 1, SHOW = 2, READY_S = 2.2, SHOW_S = 4.2, LATE_S = 3;
export const NONE = 0, FALSE_BEAT = 1, PARADE = 2, LEAVES = 3;
export interface Runde { goal: number; hide: number; trick: number }
/** Always starts with the famous seven, later other times and tricks. */
export function plan(seed: number, dur: number, diff: Lvl): Runde[] {
  const r = forkRng(seed, 'uhr'), out: Runde[] = [{ goal: 7, hide: [4, 3, 2][diff - 1], trick: NONE }], tricks = r.shuffle([FALSE_BEAT, PARADE, LEAVES]); let left = dur - (READY_S + SHOW_S + 7 + 1.2);
  for (let k = 0; k < 6; k++) { const goal = [5, 9, 4, 6, 8, 10][(r.int(0, 5) + k) % 6] + (diff === 3 && k > 0 ? 0.5 : 0), need = READY_S + SHOW_S + goal + 1.2; if (need > left + 1) break; left -= need; out.push({ goal, hide: Math.max(1, [3, 2, 1.5][diff - 1]), trick: tricks[k % 3] }); } return out;
}
export const pointsFor = (err: number, diff: Lvl): number => Math.max(0, 100 - Math.round(err / [16, 12, 9][diff - 1])) + (err <= 50 ? 20 : 0);
export class SiebenGame implements BlattLogic {
  readonly rounds: Runde[]; round = 0; phase = READY; t = 0; time = 0; over = false; start = 0; readonly press: number[]; readonly pts: number[]; readonly gain: number[]; readonly best: number[]; readonly wins: number[]; readonly sum: number[]; private rng: Rng; private botT: number[] = [];
  constructor(readonly ids: string[], readonly dur: number, _speed: Lvl, seed: number, readonly diff: Lvl, private readonly now: () => number) { const z = (v = 0) => ids.map(() => v); this.rounds = plan(seed, dur, diff); this.press = z(-1); this.pts = z(); this.gain = z(); this.best = z(9999); this.wins = z(); this.sum = z(); this.rng = forkRng(seed, 'bots'); this.start = now() + READY_S * 1000; }
  get cur(): Runde { return this.rounds[Math.min(this.round, this.rounds.length - 1)]; }
  /** t = milliseconds the phone measured itself; it must fit to the moment the message arrives. */
  input(id: string, raw: unknown): void { const i = this.ids.indexOf(id), m = raw as { r?: unknown; t?: unknown }; if (i < 0 || this.phase !== RUN || m.r !== this.round || this.press[i] >= 0 || typeof m.t !== 'number' || !Number.isFinite(m.t)) return; const h = this.t * 1000; if (m.t < 200 || m.t > h + 400 || m.t < h - 1600) return; this.press[i] = Math.round(m.t); }
  update(dt: number): void {
    this.time += dt; this.t += dt; const g = this.cur.goal;
    if (this.phase === READY && this.t >= READY_S) { this.phase = RUN; this.t -= READY_S; this.botT = []; }
    else if (this.phase === RUN && (this.t > g + LATE_S || (this.t > 0.5 && this.press.every((p) => p >= 0)))) {
      this.phase = SHOW; this.t = 0; const err = this.press.map((p) => (p < 0 ? 1e6 : Math.abs(p - g * 1000))), m = Math.min(...err);
      err.forEach((e, i) => { const p = pointsFor(e, this.diff) + (e === m && e < 1e6 ? 30 : 0); this.gain[i] = p; this.pts[i] += p; if (e < this.best[i]) this.best[i] = e; if (e === m && e < 1e6) this.wins[i]++; this.sum[i] += Math.min(e, 3000); });
    } else if (this.phase === SHOW && this.t >= SHOW_S) { if (this.round + 1 >= this.rounds.length) { this.over = true; return; } this.round++; this.phase = READY; this.t = 0; this.press.fill(-1); this.gain.fill(0); this.start = this.now() + READY_S * 1000; }
  }
  extra(): number { return 6; }
  /** While the clock runs only "has pressed" is told, the times come at the end. */
  snapshot(): unknown { const s = this.phase === SHOW; return { r: this.round, p: this.phase, t: Math.round(this.t * 100), z: Math.round(this.start), e: this.press.map((p) => (s ? p : p >= 0 ? 0 : -1)), g: this.gain, s: this.pts }; }
  bot(id: string, d: Lvl): unknown | null { const i = this.ids.indexOf(id); if (i < 0 || this.phase !== RUN || this.press[i] >= 0) return null; if (this.botT[i] === undefined) this.botT[i] = this.cur.goal + (this.rng.next() + this.rng.next() - 1) * [1.6, 0.8, 0.35][d - 1]; return this.t >= this.botT[i] ? { r: this.round, t: this.botT[i] * 1000 } : null; }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => ({ ...p, label: `${p.score} Punkte` })), hl: Highlight[] = [], b = this.best.indexOf(Math.min(...this.best)), w = this.wins.indexOf(Math.max(...this.wins)); if (this.best[b] < 9999) hl.push({ title: 'Innere Uhr', playerId: this.ids[b], detail: `nur ${(this.best[b] / 1000).toFixed(2).replace('.', ',')} s daneben` }); if (this.wins[w] > 1) hl.push({ title: 'Zeitmeister', playerId: this.ids[w], detail: `${this.wins[w]}× am nächsten dran` }); if (!hl.length && placements[0]) hl.push({ title: 'Zeitlos', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
