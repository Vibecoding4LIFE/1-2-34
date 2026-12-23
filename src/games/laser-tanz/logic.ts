// Lasertanz rules (pure, deterministic). Everybody dances on a round stage that shrinks; thin light beams are first
// announced (pale line) and then burn. Every beam is a function of time, so phones draw exactly what the host checks.
//  - Beam = -1 heart and a short safe time. Button = hop over beams (long pause). No hearts left: ghost at the edge, whose
//    button sends an own beam through the middle.
import type { Highlight, Ranking } from '../../core/types';
import { rankByScore } from '../../core/ranking';
import { BODY, GHOST, LaufGame, OK, tempo } from '../_arena/lauf';

export const LINE = 0, SWEEP = 1, ROTOR = 2, RING = 3, SWING = 4;
export const HEARTS = [5, 4, 3], WARN = [1.5, 0.95, 0.72], HOP_T = 0.55, HOP_CD = 3.2, /** beam speed, pause between waves, how early the tricky patterns come, most moving beams at once */ PACE = [0.76, 1, 1.18], PAUSE = [2.6, 1.7, 1.3], EARLY = [-0.35, 0, 0.3], MOVING = [1, 2, 3], GHOST_CD = 3.6, HIT = 0.62;
/** k kind · a, b, c see beamSegs() · t0 announced at · w warning time · l burning time · o owner (-1 = stage) */
export interface Beam { id: number; k: number; a: number; b: number; c: number; t0: number; w: number; l: number; o: number }
export const stage0 = (n: number): number => 12 + n * 0.3;
export const stageAt = (n: number, dur: number, t: number): number => stage0(n) * (1 - 0.52 * Math.min(1, t / (dur * 0.85)));
const GAP = 2.7;

/** Straight parts of a beam at burning time u (< 0 = still announced) on a stage of radius R, as [x1, y1, x2, y2]. */
export function beamSegs(b: Beam, u: number, R: number): number[][] {
  const uu = Math.max(0, Math.min(b.l, u)), chord = (a: number, off: number): [number, number, number, number, number] => { const h = Math.sqrt(Math.max(0, R * R - off * off)); return [-Math.sin(a) * off, Math.cos(a) * off, Math.cos(a), Math.sin(a), h]; };
  if (b.k === LINE) { const [x, y, dx, dy, h] = chord(b.a, b.b); return h > 0.2 ? [[x - dx * h, y - dy * h, x + dx * h, y + dy * h]] : []; }
  if (b.k === SWEEP) { // travels across the stage, with a gap at c
    const [x, y, dx, dy, h] = chord(b.a, -b.b + (2 * b.b * uu) / b.l), out: number[][] = [], c = b.c;
    if (c - GAP > -h) out.push([x - dx * h, y - dy * h, x + dx * Math.min(h, c - GAP), y + dy * Math.min(h, c - GAP)]);
    if (c + GAP < h) out.push([x + dx * Math.max(-h, c + GAP), y + dy * Math.max(-h, c + GAP), x + dx * h, y + dy * h]);
    return out;
  }
  if (b.k === ROTOR) { const out: number[][] = []; for (let i = 0; i < b.c; i++) { const a = b.a + b.b * uu + (i * 6.28319) / b.c; out.push([Math.cos(a) * 0.8, Math.sin(a) * 0.8, Math.cos(a) * R, Math.sin(a) * R]); } return out; }
  if (b.k === SWING) { const px = Math.cos(b.a) * R, py = Math.sin(b.a) * R, a = b.a + Math.PI + b.b * Math.sin(uu * b.c), l = 2 * R * Math.cos(a - b.a - Math.PI); return [[px, py, px + Math.cos(a) * l, py + Math.sin(a) * l]]; }
  return [];
}
/** RING: radius of the circle; it has two gaps of half width c around the angles a and a + 180°. b = 1 outwards, -1 inwards. */
export const ringR = (b: Beam, u: number, R: number): number => { const k = Math.max(0, Math.min(1, u / b.l)); return b.b > 0 ? 0.6 + (R - 0.6) * k : R - (R - 0.6) * k; };
/** Distance from a point to the light (9 = far away). */
export function beamDist(b: Beam, u: number, R: number, x: number, y: number): number {
  if (b.k === RING) { let d = Math.atan2(y, x) - b.a; d = Math.abs(d - Math.round(d / Math.PI) * Math.PI); return d < b.c ? 9 : Math.abs(Math.hypot(x, y) - ringR(b, u, R)); }
  let best = 9;
  for (const [ax, ay, bx, by] of beamSegs(b, u, R)) { const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l2)) : 0; best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t)); }
  return best;
}

export class LaserGame extends LaufGame {
  beams: Beam[] = []; readonly dodged: number[]; readonly ghostHits: number[]; waves = 0;
  private next = 1.4; private id = 0; private last = -1;
  constructor(ids: string[], dur: number, speed: 1 | 2 | 3, seed: number, diff: 1 | 2 | 3 = 2) {
    super(ids, dur, speed, seed, diff, HEARTS[diff - 1]); this.dodged = ids.map(() => 0); this.ghostHits = ids.map(() => 0);
    for (let i = 0; i < this.n; i++) { const a = (i / this.n) * 6.28319, r = this.n > 1 ? stage0(this.n) * 0.62 : 0; this.place(i, Math.cos(a) * r, Math.sin(a) * r); }
  }
  get R(): number { return stageAt(this.n, this.dur, this.time); }
  protected keep(i: number): void {
    const w = this.w, d = Math.hypot(w.x[i], w.y[i]) || 1, g = this.state[i] === GHOST, m = g ? this.R + 2.2 : this.R - BODY * 0.7;
    if (g ? Math.abs(d - m) > 0.01 : d > m) { w.x[i] *= m / d; w.y[i] *= m / d; }
  }
  protected act(i: number): void { this.air[i] = HOP_T; this.safe[i] = Math.max(this.safe[i], HOP_T); this.cd[i] = HOP_CD; }
  protected ghostAct(i: number): void { this.cd[i] = GHOST_CD; const a = Math.atan2(this.w.y[i], this.w.x[i]); this.add(LINE, a, 0, 0, 1, 0.45, i); }
  private add(k: number, a: number, b: number, c: number, warn: number, live: number, owner = -1): void { this.beams.push({ id: ++this.id, k, a, b, c, t0: this.time, w: warn, l: live, o: owner }); }

  private wave(): void {
    const r = this.rng, p = Math.min(1, this.time / (this.dur * 0.8)), sp = tempo(this.speed) * PACE[this.diff - 1], R = this.R, w = (WARN[this.diff - 1] * (1 - 0.3 * p)) / sp, hard = p + EARLY[this.diff - 1];
    const moving = this.beams.filter((b) => b.k !== LINE).length, a = r.next() * 6.28319;
    const pool = [0, 1, 2]; if (moving < (hard > 0.9 ? MOVING[this.diff - 1] : hard > 0.6 ? Math.min(2, MOVING[this.diff - 1]) : 1)) pool.push(3, 4, 5, 6); if (hard > 0.4) pool.push(7);
    let k = r.pick(pool); if (k === this.last) k = r.pick(pool); this.last = k; this.waves++;
    if (k === 0) { // straight through somebody
      const al = this.alive(); for (let q = 0; q < Math.min(al.length, this.diff === 1 ? 1 : hard > 0.5 ? 3 : 2); q++) { const i = r.pick(al), g = a + q * 1.3 + r.next(); this.add(LINE, g, -Math.sin(g) * this.w.x[i] + Math.cos(g) * this.w.y[i], 0, w, 0.55); }
    } else if (k === 1) { const m = hard > 0.5 ? 4 : 3, gap = (2 * R) / m, off = (r.next() - 0.5) * gap; for (let q = 0; q < m; q++) this.add(LINE, a, (q - (m - 1) / 2) * gap + off, 0, w + q * 0.09, 0.5); }
    else if (k === 2) { const m = hard > 0.5 ? 4 : 3; for (let q = 0; q < m; q++) this.add(LINE, a + (q * Math.PI) / m, (r.next() - 0.5) * R * 0.5, 0, w, 0.55); }
    else if (k === 3) this.add(SWEEP, a, R, (r.next() - 0.5) * R * 0.9, w, (2 * R) / (7.2 * sp * (1 + 0.25 * p)));
    else if (k === 4) this.add(ROTOR, a, (r.next() < 0.5 ? -1 : 1) * (0.75 + 0.3 * p) * sp, hard > 0.7 ? 3 : hard > 0.25 ? 2 : 1, w + 0.15, 3.6);
    else if (k === 5) this.add(RING, a, r.next() < 0.6 ? 1 : -1, 0.62 - 0.12 * p, w + 0.1, R / (6 * sp));
    else if (k === 6) this.add(SWING, a, 0.75, 2.1 * sp, w, 3);
    else for (const o of [0, Math.PI / 2]) for (const q of [-0.45, 0.45]) this.add(LINE, a + o, q * R, 0, w + (o ? 0.35 : 0), 0.5);
    this.next = this.time + (PAUSE[this.diff - 1] * (1 - 0.48 * p)) / sp;
  }

  protected rules(_dt: number): void {
    if (this.time >= this.next) this.wave();
    const R = this.R; this.beams = this.beams.filter((b) => this.time < b.t0 + b.w + b.l);
    for (const b of this.beams) {
      const u = this.time - b.t0 - b.w; if (u < 0) continue;
      for (let i = 0; i < this.n; i++) {
        if (this.state[i] !== OK) continue; const d = beamDist(b, u, R, this.w.x[i], this.w.y[i]);
        if (this.safe[i] > 0) { if (this.air[i] > 0 && d < HIT) this.dodged[i]++; continue; }
        if (d < HIT) { if (b.o >= 0) this.ghostHits[b.o]++; this.lastTouch[i] = -1; this.safe[i] = 1.5; if (this.hurt(i)) this.toGhost(i); }
      }
    }
    if (this.n > 1 && this.alive().length <= 1) this.over = true;
  }
  protected extra(): object { return { b: this.beams.map((b) => [b.id, b.k, Math.round(b.a * 100), Math.round(b.b * 100), Math.round(b.c * 100), Math.round(b.t0 * 30), Math.round(b.w * 100), Math.round(b.l * 100), b.o]) }; }

  /** How dangerous is a place in `s` seconds? 0 = calm. */
  private danger(x: number, y: number, s: number): number {
    const t = this.time + s, R = stageAt(this.n, this.dur, t); let sum = 0;
    for (const b of this.beams) { const u = t - b.t0 - b.w; if (u > b.l || u < -0.25) continue; const d = beamDist(b, u, R, x, y); if (d < 2.4) sum += (2.4 - d) * (d < 1 ? 4 : 1); }
    return sum;
  }
  protected think(i: number, diff: 1 | 2 | 3): void {
    const w = this.w, r = this.brng, x = w.x[i], y = w.y[i];
    if (this.state[i] === GHOST) { const v = r.next() < 0.12 ? r.next() * 6.283 : -1; if (v >= 0) { this.botX[i] = Math.cos(v); this.botY[i] = Math.sin(v); } if (this.cd[i] <= 0 && r.next() < 0.2) this.botA[i]++; return; }
    if (diff === 1 && r.next() < 0.45) return;                         // daydreaming
    const R = this.R - 1.2; let best = 1e9, bx = 0, by = 0;
    for (let q = -1; q < 12; q++) {
      const a = (q * 6.28319) / 12, dx = q < 0 ? 0 : Math.cos(a), dy = q < 0 ? 0 : Math.sin(a); let c = r.next() * [2.5, 0.8, 0.2][diff - 1];
      for (const s of diff === 1 ? [0.35] : [0.12, 0.3, 0.5, 0.75]) { let px = x + dx * 10 * s, py = y + dy * 10 * s; const m = Math.hypot(px, py); if (m > R) { px *= R / m; py *= R / m; c += 0.6; } c += this.danger(px, py, s) + Math.hypot(px, py) * 0.02; }
      if (c < best) { best = c; bx = dx; by = dy; }
    }
    this.botX[i] = bx; this.botY[i] = by;
    if (this.cd[i] <= 0 && this.danger(x, y, 0.12) > 5 && r.next() < [0.12, 0.4, 0.75][diff - 1]) this.botA[i]++;
  }
  result(): Ranking {
    const placements = rankByScore(Object.fromEntries(this.ids.map((id, i) => [id, this.lasted(i)]))).map((p) => ({ ...p, label: this.lastedLabel(this.idx(p.playerId)) }));
    const top = (a: number[]) => a.reduce((b, v, i) => (v > (b < 0 ? 0 : a[b]) ? i : b), -1), hl: Highlight[] = [], d = top(this.dodged), g = top(this.ghostHits), w = placements[0];
    if (d >= 0) hl.push({ title: 'Lichtspringer', playerId: this.ids[d], detail: 'Am häufigsten über Strahlen gehüpft' });
    if (g >= 0) hl.push({ title: 'Rache der Geister', playerId: this.ids[g], detail: `${this.ghostHits[g]} getroffen` });
    if (hl.length < 1 && w) hl.push({ title: 'Letzter Tanz', playerId: w.playerId, detail: w.label ?? '' });
    return { placements, highlights: hl };
  }
}
