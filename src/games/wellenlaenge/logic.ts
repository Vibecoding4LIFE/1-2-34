// Auf einer Wellenlänge rules (pure). One player alone sees a target on a scale and says one word, the others set a pointer.
//  Points: 5 / 3 / 2 / 1 by distance, the one with the word gets what the others got on average (rounded up), 6 if all hit.
//  The target comes from a secret seed and is mailed only to the one who gives the word.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { createRng, forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { SCALES } from './scales';

export const CLUE = 0, GUESS = 1, SHOW = 2, CLUE_S = 22, GUESS_S = 20, SHOW_S = 6;
/** Half widths of the rings on the scale. */
export const BANDS: Record<Lvl, readonly number[]> = { 1: [5, 11, 18, 26], 2: [4, 9, 15, 22], 3: [3, 7, 12, 18] }, GIVE = [5, 3, 2, 1];
export const pointsFor = (d: number, diff: Lvl): number => { const k = BANDS[diff].findIndex((b) => d <= b); return k < 0 ? 0 : GIVE[k]; };
export const roundsFor = (n: number, dur: number): number => Math.max(1, Math.min(n, 6, Math.floor(dur / 34)));
export class WelleGame implements BlattLogic {
  readonly n: number; readonly rounds: number; readonly givers: number[]; readonly scales: number[]; readonly targets: number[]; round = 0; phase = CLUE; t = 0; over = false; word = ''; mail: { to: string | null; msg: unknown }[] = [];
  readonly pos: number[]; readonly lock: boolean[]; readonly pts: number[]; readonly gain: number[]; readonly bull: number[]; readonly gave: number[]; private rng: Rng; private botAt: number[] = []; private readonly slow: number; private wordPos = -1;
  constructor(readonly ids: string[], readonly dur: number, speed: Lvl, seed: number, readonly diff: Lvl, secret: number) {
    this.n = ids.length; const z = (v = 0) => ids.map(() => v), o = forkRng(seed, 'welle'), s = createRng(secret >>> 0); this.rounds = roundsFor(this.n, dur); this.givers = o.shuffle(ids.map((_, i) => i)).slice(0, this.rounds); this.scales = o.shuffle(SCALES.map((_, i) => i)).slice(0, this.rounds); this.targets = this.scales.map(() => s.int(6, 94)); this.slow = [1.15, 1, 0.85][speed - 1] * Math.min(1, dur / this.rounds / (CLUE_S + GUESS_S + SHOW_S)); this.pos = z(50); this.lock = ids.map(() => false); this.pts = z(); this.gain = z(); this.bull = z(); this.gave = z(); this.rng = forkRng(seed ^ secret, 'bots'); this.tell();
  }
  get giver(): number { return this.givers[this.round]; } get target(): number { return this.targets[this.round]; }
  /** Two example words close to the target, for whoever has no idea. */
  ideas(): string[] { return SCALES[this.scales[this.round]].w.slice().sort((a, b) => Math.abs(a[1] - this.target) - Math.abs(b[1] - this.target)).slice(0, 2).map((q) => q[0]); }
  private tell(): void { this.mail.push({ to: this.ids[this.giver], msg: { r: this.round, z: this.target, i: this.ideas() } }); }
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { r?: unknown; x?: unknown; l?: unknown; go?: unknown; w?: unknown; q?: unknown }; if (i < 0 || m.r !== this.round) return; if (m.q && i === this.giver) { this.tell(); return; }
    if (i === this.giver) { if (this.phase !== CLUE) return; if (typeof m.w === 'number') { const w = this.ideas()[m.w]; if (!w) return; this.word = w; this.wordPos = SCALES[this.scales[this.round]].w.find((q) => q[0] === w)![1]; this.toGuess(); } else if (m.go) this.toGuess(); return; }
    if (this.phase === SHOW || this.lock[i]) return; if (typeof m.x === 'number' && Number.isFinite(m.x)) this.pos[i] = Math.max(0, Math.min(100, Math.round(m.x * 10) / 10)); if (m.l && this.phase === GUESS) { this.lock[i] = true; if (this.lock.every((l, k) => l || k === this.giver)) this.reveal(); }
  }
  private toGuess(): void { this.phase = GUESS; this.t = 0; this.botAt = []; }
  private reveal(): void {
    this.phase = SHOW; this.t = 0; let sum = 0, all = true; const g = this.giver; for (let i = 0; i < this.n; i++) { if (i === g) continue; const p = pointsFor(Math.abs(this.pos[i] - this.target), this.diff); this.gain[i] = p; sum += p; if (p === 5) this.bull[i]++; if (p < 5) all = false; } const c = this.n - 1; this.gain[g] = all ? 6 : Math.ceil(sum / c); this.gave[g] += sum / c; for (let i = 0; i < this.n; i++) this.pts[i] += this.gain[i];
  }
  get len(): number { return (this.phase === CLUE ? CLUE_S : this.phase === GUESS ? GUESS_S : SHOW_S) * (this.phase === SHOW ? Math.min(1, this.slow) : this.slow); }
  update(dt: number): void { this.t += dt; if (this.t < this.len) return; if (this.phase === CLUE) this.toGuess(); else if (this.phase === GUESS) this.reveal(); else { if (this.round + 1 >= this.rounds) { this.over = true; return; } this.round++; this.phase = CLUE; this.t = 0; this.word = ''; this.wordPos = -1; this.pos.fill(50); this.lock.fill(false); this.gain.fill(0); this.botAt = []; this.tell(); } }
  extra(): number { return 5; }
  /** Pointers and the target are only in the snapshot when everybody may see them. */
  snapshot(): unknown { const s = this.phase === SHOW; return { r: this.round, p: this.phase, u: Math.max(0, Math.round((this.len - this.t) * 10)), v: this.giver, c: this.scales[this.round], w: this.word, l: this.lock.map((l) => (l ? 1 : 0)), ...(s ? { z: this.target, x: this.pos } : {}), g: this.gain, s: this.pts }; }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.rng; if (i < 0 || this.phase === SHOW) return null; if (this.botAt[i] === undefined) this.botAt[i] = (this.phase === CLUE ? 2.5 : 3) + r.next() * 5; if (this.t < this.botAt[i]) return null;
    if (i === this.giver) return this.phase === CLUE ? { r: this.round, w: r.next() < 0.8 ? 0 : 1 } : null; if (this.phase !== GUESS || this.lock[i]) return null; const base = this.wordPos >= 0 ? this.wordPos : this.target; return { r: this.round, x: base + (r.next() + r.next() - 1) * [34, 20, 9][d - 1], l: 1 };
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => ({ ...p, label: `${p.score} ${p.score === 1 ? 'Punkt' : 'Punkte'}` })), hl: Highlight[] = [], b = this.bull.indexOf(Math.max(...this.bull)), g = this.gave.indexOf(Math.max(...this.gave)); if (this.bull[b] > 0) hl.push({ title: 'Gedankenleser', playerId: this.ids[b], detail: `${this.bull[b]}× genau in die Mitte` }); if (this.gave[g] > 0) hl.push({ title: 'Das beste Wort', playerId: this.ids[g], detail: `im Schnitt ${this.gave[g].toFixed(1).replace('.', ',')} Punkte für die anderen` }); if (!hl.length && placements[0]) hl.push({ title: 'Eigene Welle', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
