// Raumschiff in Panik rules (pure). One ship, everybody owns other real controls. Orders appear on somebody else's phone.
//  The ship is simulated: thrust makes speed and heat, speed eats fuel, an empty tank stops it, heat and missed dangers
//  break the hull. Three legs, between them the board court: the crew votes who has to go on with chewing gum on the fingers.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { CORE, FUNK, KABEL, KOMPASS, KUEHLER, LASER, LICHT, MORE, NETZ, partsFor, PARTS, PUMPE, SCHILD, SCHUB, STEUER, WISCHER } from './parts';

export const FLY = 0, COURT = 1, VERDICT = 2, END = 3, LEGS = 3, COURT_S = 9, VERDICT_S = 3, END_S = 3.5, HULL = 10, SLIME = 6, FAULTS_SLIME = 2;
export interface Task { c: number; v: number; t: number; len: number }
const SPEED = [0.62, 1, 1.42], HEAT = [0.6, 2.4, 6], FUEL = [2, 3, 4.4];
export class RaumGame implements BlattLogic {
  readonly n: number; phase = FLY; leg = 0; t = 0; over = false; pos = 0; hull = HULL; fuel = 80; heat = 15; won = false;
  /** Lever positions: steering, thrust, light, compass, cable, radio. */
  readonly set: number[] = PARTS.map(() => 0); readonly owner: number[] = PARTS.map(() => -1); readonly tasks: (Task | null)[]; private gap: number[]; private readonly legS: number; private readonly base: number;
  readonly pts: number[]; readonly good: number[]; readonly faults: number[]; readonly told: number[]; readonly slime: number[]; readonly gum: boolean[]; readonly wiped: number[]; private legFaults: number[]; vote: number[]; guilty = -1; shieldT = 0; private coolT = 0; private last: string[]; private lastT: number[]; dirt = 0; private rng: Rng; private br: Rng; private botAt = new Map<string, number>(); mail: { to: null; msg: unknown }[] = [];
  constructor(readonly ids: string[], readonly dur: number, readonly speed: Lvl, seed: number, readonly diff: Lvl) {
    this.n = ids.length; const z = (v = 0) => ids.map(() => v); this.pts = z(); this.good = z(); this.faults = z(); this.told = z(); this.slime = z(); this.wiped = z(); this.legFaults = z(); this.vote = z(-1); this.gum = ids.map(() => false); this.last = ids.map(() => ''); this.lastT = z(-9); this.tasks = ids.map(() => null); this.gap = z(1.5); this.rng = forkRng(seed, 'raum'); this.br = forkRng(seed, 'bots');
    this.legS = Math.max(8, (dur - (LEGS - 1) * (COURT_S + VERDICT_S)) / LEGS); this.base = 100 / (this.legS * LEGS * [0.74, 0.8, 0.86][diff - 1] * (1 + 0.018 * (this.n - 4))); this.set[STEUER] = 1; this.set[SCHUB] = 1; this.set[LICHT] = 1; this.deal();
  }
  /** New owners: the buttons change hands before every leg. */
  private deal(): void { const k = partsFor(this.n), use = this.rng.shuffle([...CORE, ...this.rng.shuffle(MORE.slice())].slice(0, k)), who = this.rng.shuffle(this.ids.map((_, i) => i)); this.owner.fill(-1); use.forEach((c, i) => { this.owner[c] = who[i % this.n]; }); }
  private say(k: string, i: number, c = -1): void { this.mail.push({ to: null, msg: { k, i, c } }); }
  private free(): number[] { const busy = new Set(this.tasks.filter((t) => t).map((t) => t!.c)); return this.owner.map((o, c) => (o >= 0 && !busy.has(c) ? c : -1)).filter((c) => c >= 0); }
  private newTask(i: number): void {
    const F = this.free().filter((c) => this.owner[c] !== i); let c = -1; if (F.includes(PUMPE) && this.fuel < 38) c = PUMPE; else if (F.includes(KUEHLER) && this.heat > 62) c = KUEHLER; else { const q = F.filter((k) => k !== PUMPE && k !== KUEHLER && !(k === SCHILD && this.shieldT > -4)); if (!q.length) return; c = this.rng.pick(q); }
    const o = PARTS[c].opts.length, lever = [STEUER, SCHUB, KABEL, LICHT, KOMPASS].includes(c), v = c === FUNK ? this.rng.int(0, 3) : lever ? (this.set[c] + this.rng.int(1, o - 1)) % o : 0, len = [13, 11, 9][this.diff - 1] * [1.12, 1, 0.88][this.speed - 1] * (1 - 0.08 * this.leg) * (c === PUMPE || c === KUEHLER ? 1.15 : 1); this.tasks[i] = { c, v, t: len, len }; if (c === WISCHER) this.dirt = 1;
  }
  private done(i: number): void { const T = this.tasks[i]!, o = this.owner[T.c]; this.tasks[i] = null; this.gap[i] = 0.9 + this.rng.next() * 1.1; this.told[i]++; this.pts[i] += 5; if (o >= 0) { this.good[o]++; this.pts[o] += 10; } if (T.c === NETZ) { this.pos += 2; this.pts[i] += 5; if (o >= 0) this.pts[o] += 5; } this.say('ok', o, T.c); }
  private fault(i: number): void { const T = this.tasks[i]!, o = this.owner[T.c]; this.tasks[i] = null; this.gap[i] = 1.6; if (o >= 0) { this.faults[o]++; this.legFaults[o]++; this.pts[o] = Math.max(0, this.pts[o] - 5); if (this.legFaults[o] % FAULTS_SLIME === 0) { this.slime[o] = SLIME; this.say('slime', o); } } if (T.c !== NETZ) this.hit(1); this.say('bad', o, T.c); }
  private hit(k: number): void { this.hull = Math.max(0, this.hull - k); if (this.hull <= 0) this.finish(false); }
  private finish(won: boolean): void { if (this.phase === END) return; this.won = won; this.phase = END; this.t = 0; this.tasks.fill(null); if (won) for (let i = 0; i < this.n; i++) this.pts[i] += 50; this.say(won ? 'win' : 'lose', -1); }
  private check(c: number, v: number): void { this.tasks.forEach((T, i) => { if (T && T.c === c && (T.v === v || PARTS[c].opts.length === 1)) this.done(i); }); }
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { c?: unknown; v?: unknown; w?: unknown; j?: unknown }; if (i < 0) return;
    if (this.phase === COURT) { if (Number.isInteger(m.j) && (m.j as number) >= 0 && (m.j as number) < this.n && m.j !== i && this.vote[i] < 0) { this.vote[i] = m.j as number; if (this.vote.every((q) => q >= 0)) this.judge(); } return; }
    if (this.phase !== FLY) return; if (m.w) { if (this.slime[i] > 0 && --this.slime[i] === 0) { this.wiped[i]++; this.say('clean', i); } return; }
    const c = m.c as number, v = m.v as number; if (!Number.isInteger(c) || !Number.isInteger(v) || this.owner[c] !== i || v < 0 || v >= PARTS[c].opts.length || this.slime[i] > 0) return;
    if (this.gum[i] && c !== KUEHLER) { const k = `${c}:${v}`; if (this.last[i] !== k || this.t - this.lastT[i] > 2) { this.last[i] = k; this.lastT[i] = this.t; return; } this.last[i] = ''; } this.use(c, v);
  }
  /** What a control does, with or without an order. */
  private use(c: number, v: number): void {
    if (c === PUMPE) { this.fuel = Math.min(100, this.fuel + 9); if (this.fuel >= 75) this.check(c, 0); return; } if (c === KUEHLER) { this.coolT = 0.7; return; }
    if (c === SCHILD) { if (this.shieldT > -3) return; this.shieldT = 3; } else if (c === WISCHER) this.dirt = 0; else if (c === LASER || c === NETZ) this.say('fire', this.owner[c], c); else this.set[c] = v; this.check(c, v);
  }
  private judge(): void {
    const k = this.ids.map((_, i) => this.vote.filter((q) => q === i).length), m = Math.max(...k), top = k.map((q, i) => (q === m ? i : -1)).filter((i) => i >= 0); this.guilty = m > 0 && top.length === 1 ? top[0] : -1; this.gum.fill(false); if (this.guilty >= 0) { this.gum[this.guilty] = true; this.pts[this.guilty] = Math.max(0, this.pts[this.guilty] - 15); } this.phase = VERDICT; this.t = 0; this.say('judge', this.guilty);
  }
  get moving(): number { return this.fuel <= 0 ? 0 : this.base * SPEED[this.set[SCHUB]] * (this.coolT > 0 ? 0.65 : 1); }
  update(dt: number): void {
    this.t += dt; if (this.phase === COURT) { if (this.t >= COURT_S) this.judge(); return; } if (this.phase === VERDICT) { if (this.t >= VERDICT_S) { this.leg++; this.legFaults.fill(0); this.slime.fill(0); this.deal(); this.phase = FLY; this.t = 0; this.last.fill(''); this.gap = this.gap.map(() => 1.8); this.botAt.clear(); this.say('swap', -1); } return; } if (this.phase === END) { if (this.t >= END_S) this.over = true; return; }
    this.shieldT -= dt; this.coolT -= dt; const s = this.set[SCHUB]; this.pos += this.moving * dt; this.fuel = Math.max(0, this.fuel - FUEL[s] * dt); this.heat = Math.max(0, this.heat + (this.coolT > 0 ? -30 : this.fuel > 0 ? HEAT[s] : -2) * dt); if (this.coolT > 0 && this.heat < 32) this.check(KUEHLER, 0); if (this.heat >= 100) { this.heat = 60; const i = this.tasks.findIndex((T) => T?.c === KUEHLER); if (i >= 0) this.fault(i); else { this.hit(1); this.say('bad', this.owner[KUEHLER], KUEHLER); } if (this.phase !== FLY) return; }
    for (let i = 0; i < this.n; i++) { const T = this.tasks[i]; if (T) { T.t -= dt; if (T.t <= 0) this.fault(i); } else if ((this.gap[i] -= dt) <= 0) this.newTask(i); if (this.phase !== FLY) return; }
    if (this.pos >= 100) { this.pos = 100; this.finish(true); return; } if (this.t >= this.legS) { if (this.leg + 1 >= LEGS) this.finish(false); else { this.phase = COURT; this.t = 0; this.tasks.fill(null); this.dirt = 0; this.vote.fill(-1); this.guilty = -1; this.botAt.clear(); this.say('court', -1); } }
  }
  extra(): number { return END_S + 3; }
  snapshot(): unknown {
    return { p: this.phase, l: this.leg, t: Math.round(this.t * 10), q: Math.round((this.phase === FLY ? this.legS : this.phase === COURT ? COURT_S : VERDICT_S) * 10), x: Math.round(this.pos * 10), h: this.hull, f: Math.round(this.fuel), e: Math.round(this.heat), s: this.set, o: this.owner, k: this.tasks.flatMap((T) => (T ? [T.c, T.v, Math.round(T.t * 10), Math.round(T.len * 10)] : [-1, 0, 0, 0])), sl: this.slime, g: this.gum.map((q) => (q ? 1 : 0)), fa: this.faults, v: this.phase === VERDICT ? this.vote : this.vote.map((q) => (q >= 0 ? 0 : -1)), y: this.guilty, sh: this.shieldT > 0 ? 1 : 0, co: this.coolT > 0 ? 1 : 0, d: this.dirt, mv: Math.round(this.moving * 100), pt: this.pts, w: this.won ? 1 : 0 };
  }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.br, wait = (k: string, s: number): boolean => { k = `${i}:${k}`; const a = this.botAt.get(k); if (a === undefined) { this.botAt.set(k, this.t + s * (0.6 + 0.8 * r.next())); return false; } if (this.t < a) return false; return true; }; if (i < 0) return null;
    if (this.phase === COURT) { if (this.vote[i] >= 0 || !wait('vote', 3)) return null; const o = this.ids.map((_, k) => k).filter((k) => k !== i), m = Math.max(...o.map((k) => this.legFaults[k])); return { j: r.pick(m > 0 && r.next() < 0.75 ? o.filter((k) => this.legFaults[k] === m) : o) }; }
    if (this.phase !== FLY) return null; if (this.slime[i] > 0) { if (!wait('w', 0.3)) return null; this.botAt.delete(`${i}:w`); return { w: 1 }; }
    for (const T of this.tasks) { if (!T || this.owner[T.c] !== i) continue; if (T.len - T.t < [6.6, 4.6, 2.8][d - 1] * (0.6 + 0.12 * ((T.c * 7 + this.leg * 3 + Math.round(T.len * 10)) % 7))) continue; if (T.c === PUMPE || (this.gum[i] && T.c !== KUEHLER)) { if (!wait('p', 0.25)) return null; this.botAt.delete(`${i}:p`); } if (T.c === KUEHLER || r.next() < 0.3) return { c: T.c, v: T.v }; } return null;
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => ({ ...p, label: `${this.won ? 'Ziel erreicht' : `${Math.floor(this.pos)} % geschafft`} · ${p.score} Punkte` })), hl: Highlight[] = [], g = this.good.indexOf(Math.max(...this.good)), f = this.faults.indexOf(Math.max(...this.faults)), t = this.told.indexOf(Math.max(...this.told));
    if (this.good[g] > 0) hl.push({ title: 'Flinkster Knopf', playerId: this.ids[g], detail: `${this.good[g]} Befehle ausgeführt` }); if (this.faults[f] > 1) hl.push({ title: 'Sand im Getriebe', playerId: this.ids[f], detail: `${this.faults[f]}× zu spät` }); else if (this.told[t] > 0) hl.push({ title: 'Lauteste Stimme', playerId: this.ids[t], detail: `${this.told[t]} Befehle weitergerufen` }); if (!hl.length && placements[0]) hl.push({ title: 'An Bord', playerId: placements[0].playerId, detail: placements[0].label }); return { placements, highlights: hl };
  }
}
