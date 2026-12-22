// Was faltet sich da? rules (pure). A folded picture opens step by step, four names to choose from, one try per picture.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { THINGS } from './things';

export const OPEN = 0, SHOW = 1, LEAD = 1.2, SHOW_S = 2.8, STEPS = 4;
export interface Bild { thing: number; options: number[]; cell: number; turn: number }
export const openTime = (diff: Lvl, speed: Lvl): number => [11.5, 10, 9][diff - 1] * [1.1, 1, 0.88][speed - 1];
export function plan(seed: number, dur: number, diff: Lvl, speed: Lvl): Bild[] {
  const r = forkRng(seed, 'falten'), n = Math.max(2, Math.floor(dur / (LEAD + openTime(diff, speed) + SHOW_S))), pool = r.shuffle(THINGS.map((_, i) => i)).slice(0, n);
  return pool.map((thing) => { const near = r.shuffle(THINGS.map((_, i) => i).filter((i) => i !== thing && THINGS[i][2] === THINGS[thing][2])), far = r.shuffle(THINGS.map((_, i) => i).filter((i) => i !== thing && THINGS[i][2] !== THINGS[thing][2])), wrong = [...near.slice(0, diff), ...far].slice(0, 3); return { thing, options: r.shuffle([thing, ...wrong]), cell: r.pick([5, 6, 9, 10]), turn: r.int(0, 1) }; });
}
export const pointsFor = (t: number, len: number): number => Math.round(100 - 70 * Math.max(0, Math.min(1, t / len)));
export class FaltGame implements BlattLogic {
  readonly bilder: Bild[]; readonly len: number; round = 0; phase = OPEN; t = -LEAD; over = false; readonly pick: number[]; readonly at: number[]; readonly pts: number[]; readonly gain: number[]; readonly right: number[]; readonly fast: number[]; private rng: Rng; private botT: number[] = [];
  constructor(readonly ids: string[], readonly dur: number, speed: Lvl, seed: number, readonly diff: Lvl) { const z = (v = 0) => ids.map(() => v); this.bilder = plan(seed, dur, diff, speed); this.len = openTime(diff, speed); this.pick = z(-1); this.at = z(); this.pts = z(); this.gain = z(); this.right = z(); this.fast = z(99); this.rng = forkRng(seed, 'bots'); }
  get cur(): Bild { return this.bilder[this.round]; }
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { r?: unknown; o?: unknown }; if (i < 0 || this.phase !== OPEN || this.t < 0 || m.r !== this.round || this.pick[i] >= 0 || !Number.isInteger(m.o) || (m.o as number) < 0 || (m.o as number) > 3) return;
    this.pick[i] = m.o as number; this.at[i] = this.t; const ok = this.cur.options[m.o as number] === this.cur.thing; this.gain[i] = ok ? pointsFor(this.t, this.len) : this.diff === 3 ? -20 : 0; this.pts[i] = Math.max(0, this.pts[i] + this.gain[i]); if (ok) { this.right[i]++; this.fast[i] = Math.min(this.fast[i], this.t); }
  }
  update(dt: number): void { this.t += dt; if (this.phase === OPEN && (this.t >= this.len + 1.2 || (this.t > 0 && this.pick.every((p) => p >= 0)))) { this.phase = SHOW; this.t = 0; } else if (this.phase === SHOW && this.t >= SHOW_S) { if (this.round + 1 >= this.bilder.length) { this.over = true; return; } this.round++; this.phase = OPEN; this.t = -LEAD; this.pick.fill(-1); this.gain.fill(0); this.botT = []; } }
  snapshot(): unknown { const s = this.phase === SHOW; return { r: this.round, p: this.phase, t: Math.round(this.t * 100), e: this.pick.map((p) => (s ? p : p >= 0 ? 4 : -1)), g: this.gain.map((g) => (s ? g : 0)), s: s ? this.pts : this.pts.map((p, i) => p - this.gain[i]) }; }
  bot(id: string, d: Lvl): unknown | null { const i = this.ids.indexOf(id), r = this.rng; if (i < 0 || this.phase !== OPEN || this.t < 0 || this.pick[i] >= 0) return null; if (this.botT[i] === undefined) this.botT[i] = this.len * ([0.62, 0.45, 0.27][d - 1] + (r.next() - 0.3) * 0.4); if (this.t < Math.max(1, this.botT[i])) return null; const ok = r.next() < [0.62, 0.8, 0.94][d - 1], c = this.cur.options.indexOf(this.cur.thing); return { r: this.round, o: ok ? c : (c + r.int(1, 3)) % 4 }; }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => { const k = this.right[this.ids.indexOf(p.playerId)]; return { ...p, label: `${k} erkannt · ${p.score} Punkte` }; }), hl: Highlight[] = [], f = this.fast.indexOf(Math.min(...this.fast)), k = this.right.indexOf(Math.max(...this.right));
    if (this.fast[f] < 99) hl.push({ title: 'Adlerauge', playerId: this.ids[f], detail: `nach ${this.fast[f].toFixed(1).replace('.', ',')} Sekunden erkannt` }); if (this.right[k] > 0) hl.push({ title: 'Falt-Kenner', playerId: this.ids[k], detail: `${this.right[k]} von ${this.bilder.length} richtig` }); if (!hl.length && placements[0]) hl.push({ title: 'Geduldiger Blick', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
