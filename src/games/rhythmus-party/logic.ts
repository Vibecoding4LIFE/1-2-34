// Rhythmus-Party: pure rules. Chart and backing track come from the shared seed (identical on every device). Clients judge
// their own taps for instant feedback and send CUMULATIVE hit lists { k:'h', c: total, l: [[noteIdx, songMs], ...] }; the host
// re-judges every entry against the deterministic chart, rejects impossible timings and recomputes combo + score itself.
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const LEAD_MS = 3200;           // shared clock: song time 0 = t0 = start + LEAD_MS (count-in bar before the first note)
export const PERFECT_MS = 55;
export const GOOD_MS = 115;
export const WINDOW_MS = 175;          // beyond this a tap is not a hit at all
export const MIN_GAP_MS = 40;          // a human cannot tap faster (per player)
export const FUTURE_MS = 250;
export const SETTLE_MS = 1100;         // late (reliable but delayed) hit lists are still accepted until a note is this old
export const MAX_BATCH = 16;
export const CAL_LIMIT_MS = 250;

export type Judge = 'perfect' | 'good' | 'daneben';
export function judge(dt: number): Judge | null {
  const d = Math.abs(dt);
  if (d <= PERFECT_MS) return 'perfect';
  if (d <= GOOD_MS) return 'good';
  if (d <= WINDOW_MS) return 'daneben';
  return null;
}
export const BASE_POINTS = { perfect: 100, good: 60, daneben: 0 } as const;
export const multiplier = (combo: number): number => 1 + Math.min(3, Math.floor(combo / 10));

export interface Note { t: number; lane: number; p: number }
export interface Chart { bpm: number; beatMs: number; lanes: 3 | 4; notes: Note[]; endMs: number; fallMs: number }

const SCALE = [0, 2, 4, 7, 9];                    // major pentatonic
export const noteMidi = (p: number): number => 69 + SCALE[((p % 5) + 5) % 5] + 12 * Math.floor(p / 5);   // A4 area

export function lanesFor(difficulty: 1 | 2 | 3): 3 | 4 { return difficulty >= 2 ? 4 : 3; }
export const bpmFor = (speed: 1 | 2 | 3): number => [108, 118, 128][speed - 1];

export function makeChart(seed: number, durationSec: number, speed: 1 | 2 | 3, difficulty: 1 | 2 | 3): Chart {
  const rng: Rng = forkRng(seed, 'rhythm-chart');
  const bpm = bpmFor(speed), beatMs = 60000 / bpm, lanes = lanesFor(difficulty);
  const short = durationSec <= 15;
  const firstMs = short ? 0 : beatMs * 4;                           // one count-in bar on a real round
  const endMs = Math.max(4000, (durationSec * 1000 - LEAD_MS) - (short ? 1500 : 2500));
  const step = difficulty === 1 ? beatMs : beatMs / 2;              // quarter grid (easy) or eighth grid
  const notes: Note[] = [];
  let p = 5 + rng.int(0, 4);                                         // melody pitch index (random walk)
  let lastLane = -1, lastT = -1e9;
  for (let k = 0; ; k++) {
    const t = Math.round(firstMs + k * step);
    if (t > endMs) break;
    const strong = Math.abs(t / beatMs - Math.round(t / beatMs)) < 0.01;   // on a beat
    const pHit = difficulty === 1 ? 0.8 : difficulty === 2 ? (strong ? 0.85 : 0.45) : (strong ? 0.95 : 0.7);
    // every melody step moves the pitch (even skipped slots) so the tune keeps flowing
    const move = rng.int(-2, 2); p = Math.max(0, Math.min(12, p + move));
    if (rng.next() > pHit || t - lastT < 200) continue;
    let lane = Math.min(lanes - 1, Math.floor((p / 13) * lanes));
    if (lane === lastLane && rng.next() < 0.35) lane = (lane + 1 + rng.int(0, lanes - 2)) % lanes;
    notes.push({ t, lane, p }); lastLane = lane; lastT = t;
  }
  const fallMs = difficulty === 1 ? 2100 : difficulty === 2 ? 1800 : 1550;
  return { bpm, beatMs, lanes, notes, endMs, fallMs };
}

/** Backing track as plain events (song ms) so host tests can check determinism; played by the client with WebAudio. */
export interface SongEvent { t: number; k: 'kick' | 'snare' | 'hat' | 'bass' | 'pad'; m?: number; d?: number }
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];     // Am F C G
export function makeSong(seed: number, chart: Chart): SongEvent[] {
  const rng = createRng((seed ^ 0x51ed) >>> 0);
  const ev: SongEvent[] = [];
  const bars = Math.ceil((chart.endMs + 4000) / (chart.beatMs * 4));
  const swapBass = rng.int(0, 1);
  for (let b = 0; b < bars; b++) {
    const t = b * chart.beatMs * 4, ch = PROG[b % PROG.length];
    ev.push({ t, k: 'pad', m: ch[0], d: chart.beatMs * 4 }, { t, k: 'pad', m: ch[1], d: chart.beatMs * 4 }, { t, k: 'pad', m: ch[2], d: chart.beatMs * 4 });
    for (let i = 0; i < 4; i++) {
      const bt = t + i * chart.beatMs;
      ev.push({ t: bt, k: 'kick' });
      if (i % 2 === 1) ev.push({ t: bt, k: 'snare' });
      ev.push({ t: bt + chart.beatMs / 2, k: 'hat' });
      ev.push({ t: bt, k: 'bass', m: ch[0] - 12 + (i === 2 && swapBass ? 7 : 0), d: chart.beatMs * 0.45 });
      ev.push({ t: bt + chart.beatMs / 2, k: 'bass', m: ch[0] - 12 + (i === 3 ? 12 : 0), d: chart.beatMs * 0.3 });
    }
  }
  return ev;
}

export function maxScore(chart: Chart): number {
  let s = 0;
  chart.notes.forEach((_, i) => { s += BASE_POINTS.perfect * multiplier(i); });
  return s;
}

export interface HitMsg { c: number; l: [number, number][] }
export function parseHits(input: unknown, noteCount: number): HitMsg | null {
  if (!input || typeof input !== 'object') return null;
  const { k, c, l } = input as Record<string, unknown>;
  if (k !== 'h' || typeof c !== 'number' || !Number.isInteger(c) || c < 1 || c > 100000) return null;
  if (!Array.isArray(l) || l.length > MAX_BATCH) return null;
  for (const e of l) {
    if (!Array.isArray(e) || e.length !== 2) return null;
    const [i, t] = e as unknown[];
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= noteCount) return null;
    if (typeof t !== 'number' || !Number.isFinite(t)) return null;
  }
  return { c, l: l as [number, number][] };
}

interface PS {
  count: number; lastT: number; taken: Map<number, Judge>; ptr: number;
  score: number; combo: number; maxCombo: number; perfect: number; good: number; daneben: number; miss: number; rejected: number;
  plan?: { t: number; i: number }[]; planPos: number; sent: [number, number][];
}

export class RhythmGame {
  readonly chart: Chart;
  readonly n: number;
  t0 = 0;
  private st: PS[];
  private started = false; private startAt = 0;
  private botRng: Rng;
  private finalised = false;

  constructor(readonly ids: PlayerId[], readonly durationSec: number, readonly speed: 1 | 2 | 3, readonly difficulty: 1 | 2 | 3, readonly seed: number) {
    this.n = ids.length;
    this.chart = makeChart(seed, durationSec, speed, difficulty);
    this.st = ids.map(() => ({ count: 0, lastT: -1e9, taken: new Map(), ptr: 0, score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, daneben: 0, miss: 0, rejected: 0, planPos: 0, sent: [] }));
    this.botRng = forkRng(seed, 'rhythm-bots');
  }
  start(now: number): void { this.started = true; this.startAt = now; this.t0 = now + LEAD_MS; }
  stat(i: number): Readonly<PS> { return this.st[i]; }
  songMs(now: number): number { return now - this.t0; }
  isOver(now: number): boolean { return this.started && now >= this.startAt + this.durationSec * 1000 - 200; }

  input(i: number, msg: unknown, now: number): number {
    const m = parseHits(msg, this.chart.notes.length); const s = this.st[i];
    if (!m || !s || !this.started || this.finalised) return 0;
    const fresh = m.c - s.count;
    if (fresh <= 0 || fresh > 80) return 0;
    s.count = m.c;
    const use = m.l.slice(Math.max(0, m.l.length - fresh));
    const songNow = this.songMs(now);
    let ok = 0;
    for (const [idx, t] of use) {
      const note = this.chart.notes[idx];
      if (idx < s.ptr || s.taken.has(idx)) { s.rejected++; continue; }                     // duplicate or already settled
      if (t > songNow + FUTURE_MS || t - s.lastT < MIN_GAP_MS) { s.rejected++; continue; }   // from the future / too fast
      const j = judge(t - note.t);
      if (!j) { s.rejected++; continue; }                                                  // impossible timing for that note
      if (songNow > note.t + SETTLE_MS) { s.rejected++; continue; }                        // far too late to count
      s.lastT = t; s.taken.set(idx, j); ok++;
    }
    return ok;
  }

  /** Settles notes whose hit window and grace are over; keeps combo + score authoritative. */
  update(now: number): void {
    if (!this.started) return;
    const songNow = this.songMs(now);
    for (let i = 0; i < this.n; i++) {
      const s = this.st[i];
      while (s.ptr < this.chart.notes.length && (this.finalised || this.chart.notes[s.ptr].t + SETTLE_MS < songNow)) this.settle(s);
    }
  }
  private settle(s: PS): void {
    const j = s.taken.get(s.ptr);
    s.taken.delete(s.ptr); s.ptr++;
    if (!j || j === 'daneben') { if (j) s.daneben++; else s.miss++; s.combo = 0; return; }
    s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
    if (j === 'perfect') s.perfect++; else s.good++;
    s.score += BASE_POINTS[j] * multiplier(s.combo - 1);
  }
  finalise(): void { if (this.finalised) return; this.finalised = true; for (const s of this.st) while (s.ptr < this.chart.notes.length) this.settle(s); }

  snapshot(): { t0: number; s: number[]; c: number[] } { return { t0: this.t0, s: this.st.map((s) => s.score), c: this.st.map((s) => s.combo) }; }

  // ------------------------------------------------------------------ bots
  static readonly SD = { 1: 75, 2: 45, 3: 28 } as const;
  static readonly MISS = { 1: 0.22, 2: 0.09, 3: 0.025 } as const;
  bot(i: number, difficulty: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[i];
    if (!s || !this.started || this.finalised) return null;
    if (!s.plan) {
      const sd = RhythmGame.SD[difficulty], miss = RhythmGame.MISS[difficulty];
      const bias = (this.botRng.next() - 0.5) * 24;                         // each bot has its own latency habit
      const plan: { t: number; i: number }[] = [];
      this.chart.notes.forEach((nt, idx) => {
        if (this.botRng.next() < miss) return;
        const g = (this.botRng.next() + this.botRng.next() + this.botRng.next() - 1.5) * 2;
        plan.push({ t: Math.round(nt.t + bias + g * sd), i: idx });
      });
      plan.sort((a, b) => a.t - b.t);
      for (let k = 1; k < plan.length; k++) if (plan[k].t - plan[k - 1].t < MIN_GAP_MS + 5) plan[k].t = plan[k - 1].t + MIN_GAP_MS + 5;
      s.plan = plan;
    }
    const songNow = this.songMs(now); const out: [number, number][] = [];
    while (s.planPos < s.plan.length && s.plan[s.planPos].t <= songNow) { const e = s.plan[s.planPos++]; out.push([e.i, e.t]); }
    if (!out.length) return null;
    s.sent.push(...out); if (s.sent.length > MAX_BATCH) s.sent.splice(0, s.sent.length - MAX_BATCH);
    const total = s.planPos;
    return { k: 'h', c: total, l: s.sent.slice() };
  }

  // ------------------------------------------------------------------ result
  /** Side-effect free: works on settled copies of the player stats, so it may be called during play (live ranking). */
  private settledStats(): PS[] {
    return this.st.map((s) => {
      const c: PS = { ...s, taken: new Map(s.taken) };
      while (c.ptr < this.chart.notes.length) this.settle(c);
      return c;
    });
  }

  result(): Ranking {
    const st = this.settledStats();
    const scores: Record<PlayerId, number> = {};
    this.ids.forEach((id, i) => { scores[id] = st[i].score; });
    const placements = rankByScore(scores, true).map((p) => ({ ...p, label: `${String(p.score).replace(/\B(?=(\d{3})+$)/g, '.')} Punkte` }));
    const hl: Highlight[] = [];
    const best = (f: (i: number) => number): number => { let b = 0; for (let i = 1; i < this.n; i++) if (f(i) > f(b)) b = i; return b; };
    const total = Math.max(1, this.chart.notes.length);
    const pf = best((i) => st[i].perfect);
    if (st[pf].perfect > 0) hl.push({ title: 'Perfekt-Maschine', playerId: this.ids[pf], detail: `${st[pf].perfect} von ${total} perfekt` });
    const cb = best((i) => st[i].maxCombo);
    if (st[cb].maxCombo >= 3) hl.push({ title: 'Kombo-König', playerId: this.ids[cb], detail: `${st[cb].maxCombo} Noten am Stück` });
    const acc = best((i) => (st[i].perfect + st[i].good) / total - st[i].rejected * 0.001);
    if (hl.length < 3 && acc !== pf) hl.push({ title: 'Treffsicher', playerId: this.ids[acc], detail: `${Math.round(((st[acc].perfect + st[acc].good) / total) * 100)} % getroffen` });
    if (!hl.length && placements[0]) hl.push({ title: 'Taktlos, aber tapfer', playerId: placements[0].playerId, detail: 'immerhin mitgetanzt' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
