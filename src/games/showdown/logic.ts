// 1-2-34 Showdown: pure rules. Four blitz stages, every stage is a different mini-task with the same seeded content for all.
//   1 Reaktion – 3 secret-timed flashes, tap as fast as possible (false start = 0)
//   2 Merken   – remember a symbol sequence, repeat it from a palette
//   3 Geschick – keep your dot inside a moving circle (10 Hz position samples, host re-checks them against the seeded path)
//   4 Chaos    – 14 prompts with mixed rules (direct / inverted / count / "believe the word") and fake alarms
// Per stage the players are ranked by the stage score; stage points come from the placement. The host owns the timeline
// (everything is derived from t0 = host start on the shared clock, so clients compute the same phases).
import type { Rng } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export const STAGE_NAMES = ['Reaktion', 'Merken', 'Geschick', 'Chaos'];
export const STAGE_RULES = ['Tippe sofort, wenn der Bildschirm aufblitzt!', 'Merke dir die Symbole und tippe sie nach!', 'Halte deinen Punkt im wandernden Kreis!', 'Wechselnde Regeln, falsche Alarme – bleib wach!'];
export const PTS_BY_PLACE = [10, 7, 5, 4, 3, 2, 1];
export const stagePts = (place: number): number => PTS_BY_PLACE[place - 1] ?? 0;

export interface Timeline { stages: number[]; intro: number; trans: number; task: number; end: number; practice: boolean }
export function timeline(durationSec: number): Timeline {
  if (durationSec <= 15) return { stages: [0, 2], intro: 600, trans: 1500, task: 3300, end: 0, practice: true };
  const intro = 1500, trans = 2200, end = 1800;
  const task = Math.max(8000, Math.min(15000, Math.floor((durationSec * 1000 - intro - 4 * trans - end) / 4)));
  return { stages: [0, 1, 2, 3], intro, trans, task, end, practice: false };
}
/** Start (ms after t0) of the transition screen of stage slot k, and of its task. */
export const transStart = (tl: Timeline, k: number): number => tl.intro + k * (tl.trans + tl.task);
export const taskStart = (tl: Timeline, k: number): number => transStart(tl, k) + tl.trans;
export function phaseAt(tl: Timeline, e: number): { slot: number; phase: 'intro' | 'trans' | 'task' | 'end'; el: number } {
  if (e < tl.intro) return { slot: -1, phase: 'intro', el: e };
  for (let k = 0; k < tl.stages.length; k++) {
    if (e < taskStart(tl, k)) return { slot: k, phase: 'trans', el: e - transStart(tl, k) };
    if (e < taskStart(tl, k) + tl.task) return { slot: k, phase: 'task', el: e - taskStart(tl, k) };
  }
  return { slot: tl.stages.length - 1, phase: 'end', el: e - (tl.intro + tl.stages.length * (tl.trans + tl.task)) };
}
export const totalMs = (tl: Timeline): number => tl.intro + tl.stages.length * (tl.trans + tl.task) + tl.end;

// ---- stage 1: reaction ---------------------------------------------------------------------------------------
export const REACT_MIN_MS = 130;       // faster than this is a false start (cannot be a real reaction)
export const REACT_MISS_MS = 1500;
export const ANNOUNCE_MS = 800;        // flash time is announced this long ahead (events + snapshot)
export interface FlashPlan { i: number; announce: number; at: number }   // offsets (ms) from task start
export function flashPlan(secret: number, tl: Timeline): FlashPlan[] {
  const rng = createRng(secret >>> 0);
  const F = tl.task < 7000 ? 1 : 3, lead = 300, slot = (tl.task - lead) / F;
  return Array.from({ length: F }, (_, i) => {
    const at = Math.round(lead + i * slot + ANNOUNCE_MS + 150 + rng.int(0, Math.max(100, Math.floor(slot - ANNOUNCE_MS - REACT_MISS_MS - 700))));
    return { i, announce: at - ANNOUNCE_MS, at };
  });
}
export const reactScore = (rt: number): number => (rt < 0 ? 0 : Math.max(1, REACT_MISS_MS - Math.round(rt)));

// ---- stage 2: memory -------------------------------------------------------------------------------------------
export const MEM_SYMBOLS = ['▲', '●', '■', '★', '◆', '✚'];
export const memLen = (d: 1 | 2 | 3): number => 3 + d;
export const memPalette = (d: 1 | 2 | 3): number => (d >= 2 ? 6 : 4);
export const memShowMs = (len: number): number => 1600 + len * 520;
export const MIN_TAP_MS = 100;
export function memSequence(secret: number, d: 1 | 2 | 3): number[] {
  const rng = createRng((secret ^ 0xa5a5) >>> 0), n = memPalette(d), out: number[] = [];
  for (let i = 0; i < memLen(d); i++) { let v = rng.int(0, n - 1); if (i > 0 && v === out[i - 1]) v = (v + 1 + rng.int(0, n - 2)) % n; out.push(v); }
  return out;
}

// ---- stage 3: skill --------------------------------------------------------------------------------------------
export const SAMPLE_MS = 100;
export const MAX_STEP = 900;           // max jump of the dot between two samples (units of a 1000x1000 field) – rejects teleporting
export function radiusFor(d: 1 | 2 | 3): number { return [170, 140, 115][d - 1]; }
export function pathParams(seed: number, speed: 1 | 2 | 3): { a: number[]; ph: number[] } {
  const r = forkRng(seed, 'sd-path'), k = 1 + (speed - 1) * 0.25;
  return { a: [0.00085 * k * (0.9 + r.next() * 0.3), 0.0013 * k * (0.9 + r.next() * 0.3), 0.0011 * k * (0.9 + r.next() * 0.3)], ph: [r.next() * 6.28, r.next() * 6.28, r.next() * 6.28] };
}
/** Centre of the target circle at ms after the stage began (1000x1000 field). */
export function circleAt(p: { a: number[]; ph: number[] }, r: number, tau: number): { x: number; y: number } {
  const lo = r + 20, hi = 1000 - r - 20, mid = (lo + hi) / 2, amp = (hi - lo) / 2;
  const x = mid + amp * (0.62 * Math.sin(p.a[0] * tau + p.ph[0]) + 0.38 * Math.sin(p.a[1] * tau * 1.7 + p.ph[1]));
  const y = mid + amp * (0.62 * Math.sin(p.a[2] * tau * 1.3 + p.ph[2]) + 0.38 * Math.cos(p.a[0] * tau * 2.1 + p.ph[1]));
  return { x, y };
}

// ---- stage 4: chaos --------------------------------------------------------------------------------------------
export const CHAOS_N = 14;
export const CHAOS_MIN_MS = 130;
export const WORDS = ['DREIECK', 'KREIS', 'QUADRAT', 'STERN'];
export const CH_SYMBOLS = ['▲', '●', '■', '★'];
export interface Prompt { kind: 0 | 1 | 2 | 3; sym: number; word: number; count: number; fake: boolean; answer: number }
export function chaosPrompts(seed: number, d: 1 | 2 | 3): Prompt[] {
  const r = forkRng(seed, 'sd-chaos'), out: Prompt[] = [];
  for (let i = 0; i < CHAOS_N; i++) {
    const kind = (i < 2 ? r.int(0, 1) : r.int(0, d >= 2 ? 3 : 2)) as 0 | 1 | 2 | 3;
    const sym = r.int(0, 3); let word = r.int(0, 3); if (word === sym) word = (word + 1 + r.int(0, 2)) % 4;
    const count = r.int(1, 4);
    const answer = kind === 0 ? sym : kind === 1 ? 3 - sym : kind === 2 ? count - 1 : word;
    out.push({ kind, sym, word, count, fake: i > 1 && r.next() < (d === 1 ? 0.15 : 0.3), answer });
  }
  return out;
}

// ---- messages ---------------------------------------------------------------------------------------------------
const isInt = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi;
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export type Msg =
  | { k: 'r'; i: number; t: number }
  | { k: 'm'; s: number[]; t: number }
  | { k: 'g'; n: number; p: number[] }
  | { k: 'c'; a: number[]; t: number };
export function parseMsg(input: unknown): Msg | null {
  if (!input || typeof input !== 'object') return null;
  const m = input as Record<string, unknown>;
  if (m.k === 'r') return isInt(m.i, 0, 5) && isNum(m.t) ? { k: 'r', i: m.i, t: m.t } : null;
  if (m.k === 'm') return Array.isArray(m.s) && m.s.length >= 1 && m.s.length <= 8 && m.s.every((x) => isInt(x, 0, 5)) && isNum(m.t) ? { k: 'm', s: m.s as number[], t: m.t } : null;
  if (m.k === 'g') return isInt(m.n, 0, 400) && Array.isArray(m.p) && m.p.length >= 2 && m.p.length <= 60 && m.p.length % 2 === 0 && m.p.every((x) => isInt(x, 0, 1000)) ? { k: 'g', n: m.n, p: m.p as number[] } : null;
  if (m.k === 'c') return Array.isArray(m.a) && m.a.length >= 1 && m.a.length <= 60 && m.a.every((x) => isInt(x, 0, 3)) && isNum(m.t) ? { k: 'c', a: m.a as number[], t: m.t } : null;
  return null;
}

interface PS {
  react: number[];                 // per flash: rt ms, -1 = false start, -2 = miss/none
  memS: number[]; memFailed: boolean; memDoneAt: number; memOk: number;
  samples: number[]; inside: number; checked: number; gBad: number;
  ans: number[]; chOk: number; chErr: number; lastAnsT: number;
  stageScore: number[]; stagePts: number[]; stagePlace: number[];
  bestReact: number; rejected: number;
  bot?: Record<string, unknown>;
}

export interface ShowdownSnapshot { t0: number; sc: number[]; lv: number[]; fl?: number[]; sq?: number[] }

export class ShowdownGame {
  readonly n: number; readonly tl: Timeline;
  readonly flashes: FlashPlan[]; readonly seq: number[]; readonly path; readonly R: number; readonly prompts: Prompt[];
  private st: PS[];
  private started = false; t0 = 0;
  private settled = -1;
  private botRng: Rng;
  events: unknown[] = [];
  private announced = -1;

  constructor(readonly ids: PlayerId[], readonly durationSec: number, readonly speed: 1 | 2 | 3, readonly difficulty: 1 | 2 | 3, readonly seed: number, secret: number) {
    this.n = ids.length; this.tl = timeline(durationSec);
    this.flashes = flashPlan(secret, this.tl); this.seq = memSequence(secret, difficulty);
    this.path = pathParams(seed, speed); this.R = radiusFor(difficulty); this.prompts = chaosPrompts(seed, difficulty);
    this.st = ids.map(() => ({
      react: this.flashes.map(() => -2), memS: [], memFailed: false, memDoneAt: 0, memOk: 0, samples: [], inside: 0, checked: 0, gBad: 0, ans: [], chOk: 0, chErr: 0, lastAnsT: 0,
      stageScore: [0, 0, 0, 0], stagePts: [0, 0, 0, 0], stagePlace: [0, 0, 0, 0], bestReact: Infinity, rejected: 0,
    }));
    this.botRng = forkRng(seed, 'sd-bots');
  }
  start(now: number): void { this.started = true; this.t0 = now; }
  stat(i: number): Readonly<PS> { return this.st[i]; }
  totalPts(i: number): number { return this.st[i].stagePts.reduce((a, b) => a + b, 0); }
  /** Which slot is active at `now`: { slot, phase }; slot -1 = intro, phase 'trans' | 'task' | 'end'. */
  at(now: number): { slot: number; phase: 'intro' | 'trans' | 'task' | 'end'; el: number } { return phaseAt(this.tl, now - this.t0); }
  isOver(now: number): boolean { return this.started && now - this.t0 >= totalMs(this.tl) - 200; }
  /** Seconds beyond the nominal duration this game needs (only for very short duration settings). */
  extraSec(): number { return Math.max(0, (totalMs(this.tl) - this.durationSec * 1000) / 1000 + 0.4); }
  private slotOfStage(stage: number): number { return this.tl.stages.indexOf(stage); }

  input(i: number, msg: unknown, now: number): boolean {
    const m = parseMsg(msg); const s = this.st[i];
    if (!m || !s || !this.started) return false;
    const a = this.at(now), stage = a.slot >= 0 ? this.tl.stages[a.slot] : -1;
    const grace = 500;
    const inTask = (st: number): boolean => { const k = this.slotOfStage(st); if (k < 0) return false; const e = now - this.t0; return e >= taskStart(this.tl, k) - 50 && e <= taskStart(this.tl, k) + this.tl.task + grace; };
    void stage;
    if (m.k === 'r') {
      if (!inTask(0) || m.i >= this.flashes.length || s.react[m.i] !== -2) return false;
      const T = this.t0 + taskStart(this.tl, this.slotOfStage(0)) + this.flashes[m.i].at;
      if (now < T - ANNOUNCE_MS || m.t > now + 300) { s.rejected++; return false; }
      const rt = m.t - T;
      s.react[m.i] = rt < REACT_MIN_MS ? -1 : rt > REACT_MISS_MS ? -2 : Math.round(rt);
      if (s.react[m.i] > 0) s.bestReact = Math.min(s.bestReact, s.react[m.i]);
      return true;
    }
    if (m.k === 'm') {
      if (!inTask(1) || s.memFailed || s.memDoneAt) return false;
      const base = this.t0 + taskStart(this.tl, this.slotOfStage(1)), showEnd = base + memShowMs(this.seq.length);
      if (m.s.length > this.seq.length || m.t > now + 300 || m.t < showEnd - 100 || m.t - showEnd < m.s.length * MIN_TAP_MS - 150) { s.rejected++; return false; }
      s.memS = m.s.slice(); let ok = 0;
      for (let k = 0; k < m.s.length; k++) { if (m.s[k] !== this.seq[k]) { s.memFailed = true; break; } ok++; }
      s.memOk = ok;
      if (!s.memFailed && ok === this.seq.length) s.memDoneAt = Math.max(1, Math.round(m.t - showEnd));
      return true;
    }
    if (m.k === 'g') {
      if (!inTask(2)) return false;
      const base = this.t0 + taskStart(this.tl, this.slotOfStage(2)), maxIdx = Math.floor((now - base) / SAMPLE_MS) + 3;
      const cnt = m.p.length / 2;
      if (m.n > s.samples.length / 2 || m.n + cnt > maxIdx) { s.rejected++; return false; }        // gaps and samples from the future
      for (let k = 0; k < cnt; k++) {
        const idx = m.n + k, x = m.p[2 * k], y = m.p[2 * k + 1];
        if (idx >= Math.floor(this.tl.task / SAMPLE_MS)) break;
        const px = idx > 0 ? (idx - 1 < s.samples.length / 2 ? s.samples[2 * (idx - 1)] : x) : x, py = idx > 0 ? (idx - 1 < s.samples.length / 2 ? s.samples[2 * (idx - 1) + 1] : y) : y;
        if (Math.hypot(x - px, y - py) > MAX_STEP) { s.rejected++; s.gBad++; return false; }         // teleporting finger
        if (idx >= s.samples.length / 2) { s.samples.push(x, y); }
      }
      this.checkSamples(s);
      return true;
    }
    if (m.k === 'c') {
      if (!inTask(3) || s.ans.length >= m.a.length) return false;
      const base = this.t0 + taskStart(this.tl, this.slotOfStage(3));
      if (m.t > now + 300 || m.a.length > (now - base + 600) / CHAOS_MIN_MS + 1) { s.rejected++; return false; }
      for (let k = 0; k < s.ans.length; k++) if (s.ans[k] !== m.a[k]) { s.rejected++; return false; }  // history must not change
      s.ans = m.a.slice(); s.lastAnsT = m.t;
      let pos = 0, ok = 0, err = 0;
      for (const a of s.ans) { if (pos < this.prompts.length && a === this.prompts[pos].answer) { pos++; ok++; } else if (pos < this.prompts.length) err++; }
      s.chOk = ok; s.chErr = err;
      return true;
    }
    return false;
  }

  private checkSamples(s: PS): void {
    while (s.checked < s.samples.length / 2) {
      const i = s.checked, c = circleAt(this.path, this.R, i * SAMPLE_MS);
      if (Math.hypot(s.samples[2 * i] - c.x, s.samples[2 * i + 1] - c.y) <= this.R) s.inside++;
      s.checked++;
    }
  }

  update(now: number): void {
    if (!this.started) return;
    const a = this.at(now);
    // announce the next flash (event + snapshot field)
    if (a.slot >= 0 && this.tl.stages[a.slot] === 0 && a.phase === 'task') {
      const next = this.flashes.find((f) => f.i > this.announced && a.el >= f.announce);
      if (next) { this.announced = next.i; this.events.push({ k: 'fl', i: next.i, T: this.t0 + taskStart(this.tl, a.slot) + next.at }); }
    }
    // settle finished stages
    // a stage is settled 600 ms after its task ended (late reliable messages still count until then)
    const upTo = a.phase === 'intro' ? -1 : a.phase === 'task' ? a.slot - 1 : a.phase === 'trans' ? (a.el >= 600 ? a.slot - 1 : a.slot - 2) : a.el >= 600 ? this.tl.stages.length - 1 : this.tl.stages.length - 2;
    while (this.settled < upTo) this.settle(++this.settled);
  }

  private stageScore(i: number, stage: number): number {
    const s = this.st[i];
    if (stage === 0) return s.react.reduce((x, rt) => x + (rt > 0 ? reactScore(rt) : 0), 0);
    if (stage === 1) return s.memOk * 1000 + (s.memDoneAt ? Math.max(0, Math.round((this.tl.task - memShowMs(this.seq.length) - s.memDoneAt) / 10)) : 0) + (s.memOk > 0 && s.memFailed ? 0 : 0);
    if (stage === 2) return s.inside * 10;
    return Math.max(0, s.chOk * 100 - s.chErr * 50) + (s.chOk >= this.prompts.length ? 200 : 0);
  }
  private settle(slot: number): void {
    const stage = this.tl.stages[slot];
    if (stage === 2) for (const s of this.st) this.checkSamples(s);
    const sc: Record<string, number> = {};
    this.ids.forEach((id, i) => { const v = this.stageScore(i, stage); this.st[i].stageScore[stage] = v; sc[id] = v; });
    const ranks = rankByScore(sc);
    for (const p of ranks) { const i = this.ids.indexOf(p.playerId); this.st[i].stagePlace[stage] = p.place; this.st[i].stagePts[stage] = p.score > 0 ? stagePts(p.place) : 0; }
  }

  /** Live progress of the running stage per player (small ints for the live ranking). */
  private live(stage: number, i: number): number {
    const s = this.st[i];
    if (stage === 0) return s.react.filter((x) => x !== -2).length;
    if (stage === 1) return s.memOk;
    if (stage === 2) return s.inside;
    return s.chOk;
  }
  snapshot(now = this.t0): ShowdownSnapshot {
    const a = this.at(now), stage = a.slot >= 0 ? this.tl.stages[a.slot] : 0;
    const sn: ShowdownSnapshot = { t0: this.t0, sc: this.ids.map((_, i) => this.totalPts(i)), lv: this.ids.map((_, i) => (a.phase === 'task' ? this.live(stage, i) : 0)) };
    if (a.slot >= 0 && stage === 0 && a.phase === 'task' && this.announced >= 0) { const f = this.flashes[this.announced]; sn.fl = [f.i, this.t0 + taskStart(this.tl, a.slot) + f.at]; }
    if (a.slot >= 0 && stage === 1 && (a.phase === 'trans' || (a.phase === 'task' && a.el < memShowMs(this.seq.length) + 600))) sn.sq = this.seq.slice();
    return sn;
  }

  // ------------------------------------------------------------------ bots
  static readonly REACT_MEAN = { 1: 430, 2: 310, 3: 225 } as const;
  static readonly FALSE_P = { 1: 0.16, 2: 0.07, 3: 0.03 } as const;
  static readonly MEM_OK = { 1: 0.55, 2: 0.8, 3: 0.95 } as const;
  static readonly MEM_PER = { 1: 520, 2: 370, 3: 260 } as const;
  static readonly SD = { 1: 85, 2: 55, 3: 28 } as const;
  static readonly LAG = { 1: 260, 2: 140, 3: 60 } as const;
  static readonly CH_MS = { 1: 1700, 2: 1150, 3: 760 } as const;
  static readonly CH_ERR = { 1: 0.22, 2: 0.11, 3: 0.04 } as const;

  private g(): number { return (this.botRng.next() + this.botRng.next() + this.botRng.next() - 1.5) * 2; }

  bot(i: number, d: 1 | 2 | 3, now: number): unknown | null {
    const s = this.st[i];
    if (!s || !this.started) return null;
    const a = this.at(now); if (a.phase !== 'task') return null;
    const stage = this.tl.stages[a.slot], base = this.t0 + taskStart(this.tl, a.slot);
    const b = (s.bot ??= {}) as Record<string, any>;
    if (stage === 0) {
      const f = this.flashes.find((q) => s.react[q.i] === -2 && !(b[`r${q.i}`]) && now >= base + q.announce);
      if (!f) return null;
      const T = base + f.at; const pl = b[`p${f.i}`] ??= { at: this.botRng.next() < ShowdownGame.FALSE_P[d] ? T - 80 : Math.round(T + Math.max(150, ShowdownGame.REACT_MEAN[d] + this.g() * 90)) };
      if (now < pl.at) return null;
      b[`r${f.i}`] = 1; return { k: 'r', i: f.i, t: Math.min(pl.at, Math.round(now)) };
    }
    if (stage === 1) {
      if (b.mem === undefined) {
        const ok = this.botRng.next() < ShowdownGame.MEM_OK[d], len = this.seq.length;
        const list = this.seq.slice(); if (!ok) { const k = this.botRng.int(0, len - 1); list[k] = (list[k] + 1) % memPalette(d); }
        const showEnd = base + memShowMs(len);
        b.mem = { at: showEnd + 400 + len * ShowdownGame.MEM_PER[d] * (0.8 + this.botRng.next() * 0.5), list, sent: false };
      }
      if (b.mem.sent || now < b.mem.at) return null;
      b.mem.sent = true; return { k: 'm', s: b.mem.list, t: Math.round(Math.min(now, b.mem.at)) };
    }
    if (stage === 2) {
      b.gi ??= 0; b.dot ??= { x: 500, y: 500 };
      const upto = Math.min(Math.floor((now - base) / SAMPLE_MS), Math.floor(this.tl.task / SAMPLE_MS) - 1);
      if (upto - b.gi + 1 < 3 && now - base < this.tl.task - 400) return null;
      const out: number[] = []; const n0 = b.gi;
      while (b.gi <= upto && out.length < 56) {
        const c = circleAt(this.path, this.R, Math.max(0, b.gi * SAMPLE_MS - ShowdownGame.LAG[d]));
        const sd = ShowdownGame.SD[d] * 1.2;
        const tx = c.x + this.g() * sd, ty = c.y + this.g() * sd;
        b.dot.x += Math.max(-MAX_STEP * 0.5, Math.min(MAX_STEP * 0.5, (tx - b.dot.x) * 0.7)); b.dot.y += Math.max(-MAX_STEP * 0.5, Math.min(MAX_STEP * 0.5, (ty - b.dot.y) * 0.7));
        out.push(Math.round(Math.max(0, Math.min(1000, b.dot.x))), Math.round(Math.max(0, Math.min(1000, b.dot.y)))); b.gi++;
      }
      if (!out.length) return null;
      return { k: 'g', n: n0, p: out };
    }
    // chaos
    b.ans ??= []; b.nextAt ??= base + 700 + this.botRng.next() * 400; b.pos ??= 0;
    if (now < b.nextAt || b.pos >= this.prompts.length) return null;
    const pr = this.prompts[b.pos];
    const wrong = this.botRng.next() < ShowdownGame.CH_ERR[d];
    const ans = wrong ? (pr.answer + 1 + this.botRng.int(0, 2)) % 4 : pr.answer;
    b.ans.push(ans); if (!wrong) b.pos++;
    b.nextAt = now + ShowdownGame.CH_MS[d] * (0.7 + this.botRng.next() * 0.7) + (wrong ? 300 : 0);
    return { k: 'c', a: b.ans.slice(), t: Math.round(now) };
  }

  // ------------------------------------------------------------------ result
  /** Side-effect free (the host also calls it during play for the live ranking): stages that are not settled yet are
   *  settled on a copy of the player state; the real state is put back before returning. */
  result(): Ranking {
    const keepSt = this.st, keepSettled = this.settled;
    this.st = structuredClone(keepSt); // settle on a copy; the real objects stay untouched
    try {
      for (let k = this.settled + 1; k < this.tl.stages.length; k++) this.settle(k);
      this.settled = this.tl.stages.length - 1;
      return this.rankingNow();
    } finally {
      this.st = keepSt;
      this.settled = keepSettled;
    }
  }

  private rankingNow(): Ranking {
    const scores: Record<PlayerId, number> = {};
    this.ids.forEach((id, i) => { scores[id] = this.totalPts(i); });
    const placements = rankByScore(scores, true);
    const hl: Highlight[] = [];
    let br = -1; this.ids.forEach((_, i) => { if (Number.isFinite(this.st[i].bestReact) && (br < 0 || this.st[i].bestReact < this.st[br].bestReact)) br = i; });
    if (br >= 0) hl.push({ title: 'Schnellster Finger', playerId: this.ids[br], detail: `${this.st[br].bestReact} ms` });
    const wins = this.ids.map((_, i) => this.st[i].stagePlace.filter((p, st) => this.tl.stages.includes(st) && p === 1 && this.st[i].stageScore[st] > 0).length);
    const wi = wins.indexOf(Math.max(...wins));
    if (wi >= 0 && wins[wi] >= 2) hl.push({ title: 'Allrounder', playerId: this.ids[wi], detail: `${wins[wi]} Stufen gewonnen` });
    let bg = -1; this.ids.forEach((_, i) => { if (this.st[i].inside > 0 && (bg < 0 || this.st[i].inside > this.st[bg].inside)) bg = i; });
    if (bg >= 0 && hl.length < 3) hl.push({ title: 'Ruhige Hand', playerId: this.ids[bg], detail: `${this.st[bg].inside * SAMPLE_MS / 1000} s im Kreis`.replace('.', ',') });
    let bc = -1; this.ids.forEach((_, i) => { if (this.st[i].chOk > 0 && (bc < 0 || this.st[i].chOk > this.st[bc].chOk)) bc = i; });
    if (bc >= 0 && hl.length < 3) hl.push({ title: 'Chaos-Bändiger', playerId: this.ids[bc], detail: `${this.st[bc].chOk} von ${CHAOS_N} Aufgaben` });
    if (!hl.length && placements[0]) hl.push({ title: 'Finalist', playerId: placements[0].playerId, detail: 'durchgehalten bis zum Schluss' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
