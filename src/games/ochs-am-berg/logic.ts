// Ochs am Berg rules (pure, deterministic). Everybody sneaks towards the ox while it looks away: hold = walk, let go = stop.
//  - The ox calls "1 ... 2 ... 34!" (phase COUNT) and turns round (WATCH). Whoever still moves after a short grace is sent back.
//  - Whoever touches the ox first gets REACH points and is the ox of the next leg; the old ox (or the paper ox) goes.
//  - A player as ox decides when to turn: tap = start the call, tap again during the call = only a trick. Each catch = 1 point.
// Ranking: points, then the furthest way ever walked.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';

export const GOAL = 100, REACH = 5;
export const AWAY = 0, COUNT = 1, WATCH = 2, PAUSE = 3;
export const CPU = -1;
/** [easy, normal, hard]: length of the call, way that is lost when caught, chance that the paper ox only pretends. */
export const COUNT_S = [0.8, 0.6, 0.45], LOSS = [20, 45, 100], TRICK = [0, 0.15, 0.3];
export const WATCH_S = 1.3, PAUSE_S = 1.8, STUN_S = 0.9, MIN_AWAY = 0.9, IDLE_OX = 4;
export const GRACE_S = 0.28;
const ACCEL = 14, BRAKE = 70, MOVING = 1.2;
export const topSpeed = (speed: 1 | 2 | 3): number => [13.5, 16, 19][speed - 1];

export class OchsGame {
  readonly n: number;
  readonly x: number[]; readonly v: number[]; readonly hold: boolean[]; readonly stun: number[];
  readonly points: number[]; readonly best: number[]; readonly catches: number[]; readonly caught: number[]; readonly reached: number[];
  ox = CPU; phase = AWAY; phaseN = 0; time = 0; legs = 0; winner = -1;
  private left = 1.6; private away = 0; private trick = false;
  private readonly taps: number[];
  private rng: Rng; private brng: Rng;
  private botAt: number[]; private botPhase: number[]; private botTaps: number[];

  constructor(readonly ids: string[], readonly dur: number, readonly speed: 1 | 2 | 3, seed: number, readonly diff: 1 | 2 | 3 = 2, readonly grace = GRACE_S) {
    this.n = ids.length; const z = () => new Array<number>(this.n).fill(0);
    this.x = z(); this.v = z(); this.stun = z(); this.points = z(); this.best = z(); this.catches = z(); this.caught = z(); this.reached = z();
    this.hold = new Array<boolean>(this.n).fill(false); this.taps = z(); this.botAt = z(); this.botPhase = z().fill(-1); this.botTaps = z();
    this.rng = forkRng(seed, 'ox'); this.brng = forkRng(seed, 'bots');
  }
  get over(): boolean { return this.time >= this.dur; }

  /** `{ h: 0|1, t }`: finger down, number of taps so far (repeated messages change nothing). */
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id);
    if (i < 0 || this.over || typeof raw !== 'object' || raw === null) return;
    const m = raw as { h?: unknown; t?: unknown };
    if (m.h === 0 || m.h === 1) this.hold[i] = m.h === 1;
    if (Number.isInteger(m.t) && (m.t as number) > this.taps[i]) { this.taps[i] = m.t as number; if (i === this.ox) this.oxTap(); }
  }
  private oxTap(): void {
    if (this.phase === AWAY && this.away >= MIN_AWAY) this.enter(COUNT, COUNT_S[this.diff - 1]);
    else if (this.phase === COUNT) this.lookAway();
  }
  private enter(phase: number, left: number): void { this.phase = phase; this.left = left; this.phaseN++; }
  private lookAway(): void { this.away = 0; this.trick = false; this.enter(AWAY, this.ox === CPU ? 1 + this.rng.next() * 2 : IDLE_OX); }

  update(dt: number): void {
    if (this.over) return;
    this.time += dt; this.left -= dt; this.away += dt;
    if (this.phase === PAUSE) { if (this.left <= 0) this.newLeg(); return; }
    if (this.left <= 0) {
      if (this.phase === AWAY) { this.trick = this.ox === CPU && this.rng.next() < TRICK[this.diff - 1]; this.enter(COUNT, COUNT_S[this.diff - 1] * (this.ox === CPU ? 0.9 + this.rng.next() * 0.7 : 1)); }
      else if (this.phase === COUNT && !this.trick) this.enter(WATCH, WATCH_S);
      else this.lookAway();
    }
    const top = topSpeed(this.speed), looking = this.phase === WATCH && WATCH_S - this.left > this.grace;
    for (let i = 0; i < this.n; i++) {
      if (i === this.ox) continue;
      this.stun[i] = Math.max(0, this.stun[i] - dt);
      const go = this.hold[i] && this.stun[i] <= 0;
      this.v[i] = go ? Math.min(top, Math.max(top * 0.45, this.v[i] + ACCEL * dt)) : Math.max(0, this.v[i] - BRAKE * dt);
      this.x[i] = Math.min(GOAL, this.x[i] + this.v[i] * dt); this.best[i] = Math.max(this.best[i], this.x[i]);
      if (looking && this.v[i] > MOVING) {
        this.x[i] = Math.max(0, this.x[i] - LOSS[this.diff - 1]); this.v[i] = 0; this.stun[i] = STUN_S; this.caught[i]++;
        if (this.ox >= 0) { this.points[this.ox]++; this.catches[this.ox]++; }
      }
    }
    // the furthest one wins the leg when several arrive in the same step (all get the points, one becomes the ox)
    const there = this.x.map((x, i) => (i !== this.ox && x >= GOAL ? i : -1)).filter((i) => i >= 0);
    if (there.length) { for (const i of there) { this.points[i] += REACH; this.reached[i]++; } this.winner = there.length > 1 ? this.rng.pick(there) : there[0]; this.enter(PAUSE, PAUSE_S); }
  }
  private newLeg(): void {
    this.ox = this.winner; this.legs++;
    for (let i = 0; i < this.n; i++) { this.x[i] = 0; this.v[i] = 0; this.stun[i] = 0; }
    this.lookAway();
  }

  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.points[i] * 1000 + Math.round(this.best[i])])))
      .map((p) => { const i = this.ids.indexOf(p.playerId); return { ...p, label: this.points[i] ? `${this.points[i]} ${this.points[i] === 1 ? 'Punkt' : 'Punkte'}` : `${Math.round(this.best[i])} % geschlichen` }; });
    const top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [];
    const r = top(this.reached), c = top(this.catches), t = top(this.caught);
    if (r >= 0) hl.push({ title: 'Leiseste Pfoten', playerId: this.ids[r], detail: `${this.reached[r]}× beim Ochsen` });
    if (c >= 0) hl.push({ title: 'Adlerauge', playerId: this.ids[c], detail: `${this.catches[c]} erwischt` });
    if (t >= 0) hl.push({ title: 'Zappelfuß', playerId: this.ids[t], detail: `${this.caught[t]}× erwischt worden` });
    return { placements, highlights: hl };
  }
  /** p phase, n running number of the phase, o ox (-1 = paper ox), w winner of the leg, x way * 10, f 1 = moving 2 = caught, s points. */
  snapshot(): { t: number; p: number; n: number; o: number; w: number; x: number[]; f: number[]; s: number[] } {
    return { t: Math.max(0, Math.round((this.dur - this.time) * 10) / 10), p: this.phase, n: this.phaseN, o: this.ox, w: this.winner, x: this.x.map((v) => Math.round(v * 10)), f: this.v.map((v, i) => (this.stun[i] > 0 ? 2 : v > MOVING ? 1 : 0)), s: this.points.slice() };
  }

  bot(id: string, diff: 1 | 2 | 3): unknown | null {
    const i = this.ids.indexOf(id), r = this.brng; if (i < 0 || this.over || this.phase === PAUSE) return null;
    if (this.botPhase[i] !== this.phaseN) { // something changed: decide once when to react
      this.botPhase[i] = this.phaseN;
      if (i === this.ox) this.botAt[i] = this.phase === AWAY ? this.time + MIN_AWAY + 0.1 + r.next() * 2 : this.phase === COUNT && r.next() < 0.2 ? this.time + 0.3 : 1e9;
      else if (this.phase === COUNT) this.botAt[i] = this.time + [0.45, 0.3, 0.16][diff - 1] + r.next() * [0.75, 0.6, 0.38][diff - 1];
      else if (this.phase === AWAY) this.botAt[i] = this.time + [0.5, 0.3, 0.15][diff - 1] + r.next() * 0.5;
    }
    if (this.time < this.botAt[i]) return null;
    if (i === this.ox) { this.botAt[i] = 1e9; return { h: 0, t: (this.botTaps[i] = Math.max(this.botTaps[i], this.taps[i]) + 1) }; }
    const h = this.phase === AWAY ? 1 : 0;
    return (h === 1) === this.hold[i] ? null : { h };
  }
}
