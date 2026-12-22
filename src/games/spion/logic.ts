// Der Spion weiß nichts rules (pure). All know the place, one does not. Questions go round with plenty of time (it can be
// made longer), then everybody points at one. The spy may guess the place at any time, right = won at once, and has a last
// guess when caught. Place and spy come from a secret seed and are mailed one by one.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { createRng, forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { BlattLogic, Lvl } from '../_arena/blatt';
import { ASK, PLACES, SPY_SAY } from './places';

export const LOOK = 0, TALK = 1, VOTE = 2, LAST = 3, SHOW = 4, LOOK_S = 11, VOTE_S = 30, LAST_S = 20, SHOW_S = 9, TURN_S = 45, MORE_S = 30, MORE_MAX = 3;
export const LISTED: Record<Lvl, number> = { 1: 8, 2: 12, 3: 16 };
/** How it ended. */
export const OPEN = 0, GUESSED = 1, WRONG = 2, CAUGHT = 3, ESCAPED = 4, CAUGHT_GUESSED = 5;
export class SpionGame implements BlattLogic {
  readonly n: number; readonly list: number[]; readonly place: number; readonly spy: number; phase = LOOK; t = 0; talk: number; more = 0; over = false; end = OPEN; asker: number; target = 0; turn = 0; turnT = 0; question = 0; bubble = ''; readonly ready: boolean[]; readonly vote: number[]; readonly pts: number[]; readonly asked: number[]; guess = -1; mail: { to: string | null; msg: unknown }[] = [];
  private r: Rng; private br: Rng; private qs: number[]; private botAt = new Map<string, number>(); private prev = -1; private said = 0;
  constructor(readonly ids: string[], readonly dur: number, _speed: Lvl, seed: number, readonly diff: Lvl, secret: number) {
    this.n = ids.length; const s = createRng(secret >>> 0); this.r = forkRng(seed, 'spion'); this.br = createRng((secret ^ 0x5bd1e995) >>> 0); this.list = this.r.shuffle(PLACES.map((_, i) => i)).slice(0, LISTED[diff]); this.place = this.list[s.int(0, this.list.length - 1)]; this.spy = s.int(0, this.n - 1); this.talk = Math.max(20, dur - LOOK_S - VOTE_S - 10); this.ready = ids.map(() => false); this.vote = ids.map(() => -1); this.pts = ids.map(() => 0); this.asked = ids.map(() => 0); this.qs = this.r.shuffle(ASK.map((_, i) => i)); this.asker = this.r.int(0, this.n - 1); this.aim(); ids.forEach((_, i) => this.tell(i));
  }
  private tell(i: number): void { this.mail.push({ to: this.ids[i], msg: { role: i === this.spy ? 'spy' : 'in', place: i === this.spy ? -1 : this.place } }); }
  /** The one who answered asks next; whoever was asked least gets the question. */
  private aim(): void { const c = this.ids.map((_, i) => i).filter((i) => i !== this.asker && (this.n < 3 || i !== this.prev)), m = Math.min(...c.map((i) => this.asked[i])); this.target = this.r.pick(c.filter((i) => this.asked[i] === m)); this.asked[this.target]++; this.question = this.qs[this.turn % this.qs.length]; this.bubble = ''; this.turnT = 0; }
  private next(): void { this.prev = this.asker; this.asker = this.target; this.turn++; this.aim(); }
  input(id: string, raw: unknown): void {
    const i = this.ids.indexOf(id), m = raw as { q?: unknown; next?: unknown; ready?: unknown; more?: unknown; v?: unknown; g?: unknown; say?: unknown }; if (i < 0) return; if (m.q) { this.tell(i); return; }
    if (typeof m.g === 'number' && i === this.spy && (this.phase === TALK || this.phase === LAST) && this.list.includes(m.g)) { this.guess = m.g; const ok = m.g === this.place; this.finish(this.phase === LAST ? (ok ? CAUGHT_GUESSED : CAUGHT) : ok ? GUESSED : WRONG); return; }
    if (this.phase === TALK) { if (m.next && (i === this.asker || i === this.target) && this.turnT > 1.5) this.next(); else if (m.say && i === this.target && !this.bubble) { const p = PLACES[this.place]; this.bubble = i === this.spy ? SPY_SAY[this.said++ % SPY_SAY.length] : p.say[(i + this.turn) % 3]; } else if (m.ready) { this.ready[i] = !this.ready[i]; if (this.ready.filter((q) => q).length * 2 > this.n) this.toVote(); } else if (m.more && this.more < MORE_MAX && this.talk - this.t < 60) { this.more++; this.talk += MORE_S; } return; }
    if (this.phase === VOTE && Number.isInteger(m.v) && (m.v as number) >= 0 && (m.v as number) < this.n && m.v !== i && this.vote[i] < 0) { this.vote[i] = m.v as number; if (this.vote.every((q) => q >= 0)) this.count(); }
  }
  private toVote(): void { this.phase = VOTE; this.t = 0; }
  private count(): void { const k = this.ids.map((_, i) => this.vote.filter((q) => q === i).length), m = Math.max(...k); if (m > 0 && k[this.spy] === m && k.filter((q) => q === m).length === 1) { this.phase = LAST; this.t = 0; } else this.finish(ESCAPED); }
  private finish(e: number): void {
    this.end = e; this.phase = SHOW; this.t = 0; for (let i = 0; i < this.n; i++) if (i === this.spy) this.pts[i] = e === GUESSED ? 120 : e === ESCAPED ? 100 : e === CAUGHT_GUESSED ? 60 : 0; else { const right = this.vote[i] === this.spy; this.pts[i] = (right ? 50 : 0) + (e === CAUGHT ? 50 : e === CAUGHT_GUESSED ? 25 : e === WRONG ? 80 : 0); }
  }
  update(dt: number): void { this.t += dt; if (this.phase === LOOK) { if (this.t >= LOOK_S) { this.phase = TALK; this.t = 0; this.turnT = 0; } } else if (this.phase === TALK) { this.turnT += dt; if (this.t >= this.talk) this.toVote(); else if (this.turnT > TURN_S) this.next(); } else if (this.phase === VOTE) { if (this.t >= VOTE_S) this.count(); } else if (this.phase === LAST) { if (this.t >= LAST_S) this.finish(CAUGHT); } else if (this.t >= SHOW_S) this.over = true; }
  extra(): number { return MORE_MAX * MORE_S + LAST_S + SHOW_S; }
  /** Who the spy is and which place it was stands here only at the very end (the spy after being caught). */
  snapshot(): unknown {
    const s = this.phase === SHOW, len = [LOOK_S, this.talk, VOTE_S, LAST_S, SHOW_S][this.phase]; return { p: this.phase, u: Math.max(0, Math.round((len - this.t) * 10)), l: this.list, a: this.asker, b: this.target, q: this.question, n: this.turn, w: this.bubble, r: this.ready.map((q) => (q ? 1 : 0)), m: MORE_MAX - this.more, v: s ? this.vote : this.vote.map((q) => (q >= 0 ? 0 : -1)), ...(s || this.phase === LAST ? { y: this.spy } : {}), ...(s ? { z: this.place, e: this.end, g: this.guess, s: this.pts } : {}) };
  }
  bot(id: string, d: Lvl): unknown | null {
    const i = this.ids.indexOf(id), r = this.br; if (i < 0) return null; const wait = (k: string, a: number, b: number): boolean => { k = `${i}:${k}`; const q = this.botAt.get(k); if (q === undefined) { this.botAt.set(k, this.t + a + r.next() * b); return false; } return this.t >= q; };
    if (this.phase === TALK) {
      if (i === this.target && !this.bubble) return wait(`s${this.turn}`, 2.5, 2.5) ? { say: 1 } : null; if (i === this.target && this.bubble) return wait(`n${this.turn}`, 4, 2.5) ? { next: 1 } : null;
      if (i === this.spy && this.turn > this.n && wait('g', 25, 60)) return { g: r.next() < [0.2, 0.4, 0.65][d - 1] ? this.place : r.pick(this.list) }; if (!this.ready[i] && this.turn >= this.n * 2 && wait('r', 10, 40)) return { ready: 1 }; return null;
    }
    if (this.phase === VOTE && this.vote[i] < 0 && wait('v', 3, 7)) { const o = this.ids.map((_, k) => k).filter((k) => k !== i); return { v: i !== this.spy && r.next() < [0.3, 0.45, 0.65][d - 1] ? this.spy : r.pick(o) }; }
    if (this.phase === LAST && i === this.spy && wait('l', 4, 5)) return { g: r.next() < [0.15, 0.35, 0.6][d - 1] ? this.place : r.pick(this.list) }; return null;
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.pts[i]]))).map((p) => ({ ...p, label: `${this.ids[this.spy] === p.playerId ? 'Spion' : 'Eingeweiht'} · ${p.score} Punkte` })), hl: Highlight[] = [], spy = this.ids[this.spy], e = this.end; if (e === GUESSED || e === CAUGHT_GUESSED) hl.push({ title: 'Meisterspion', playerId: spy, detail: `hat den Ort erraten: ${PLACES[this.place].name}` }); else if (e === ESCAPED) hl.push({ title: 'Pokergesicht', playerId: spy, detail: 'wurde nicht erkannt' }); else hl.push({ title: 'Aufgeflogen', playerId: spy, detail: e === WRONG ? 'hat den falschen Ort geraten' : 'war der Spion' });
    const good = this.vote.findIndex((v, i) => v === this.spy && i !== this.spy); if (good >= 0) hl.push({ title: 'Spürnase', playerId: this.ids[good], detail: 'hat auf den Spion gezeigt' }); return { placements, highlights: hl };
  }
}
