// Malen und Raten rules (pure): word choice, guess checking, hints, stroke state with limits, scoring, bots.
import type { Rng } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';
import { DOODLES, DOODLE_WORDS, type DoodleStroke } from './doodles';
import { TIERS } from './words';

export { rankByScore };

export const PALETTE = ['#111111', '#E2574D', '#4F9FE0', '#43A047', '#FFD03F', '#A07FE0', '#ffffff', '#EE8A2E', '#F285A8', '#8A5A34'] as const;   // 6 = eraser (paper colour)
export const WIDTHS = [0.008, 0.022, 0.052] as const;
export const COORD_MAX = 500;
export const MAX_STROKES = 300;
export const MAX_INTS_TOTAL = 30000;
export const MAX_INTS_STROKE = 4000;
export const MAX_BATCH_INTS = 160;

export interface Stroke { c: number; w: number; p: number[] }

// ---------- guess checking --------------------------------------------------------------------
export function normalizeGuess(s: unknown): string {
  if (typeof s !== 'string') return '';
  return s.slice(0, 40).toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/[^a-z]/g, '');
}

export function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** 'ok' exact (case/umlaut-insensitive), 'ok' with 1 typo for words >= 5 letters (2 typos >= 10), 'close' = nearly there. */
export function checkGuess(guess: unknown, word: string): 'ok' | 'close' | 'no' {
  const g = normalizeGuess(guess), w = normalizeGuess(word);
  if (!g || !w) return 'no';
  if (g === w) return 'ok';
  const d = editDistance(g, w);
  const tol = w.length >= 10 ? 2 : w.length >= 5 ? 1 : 0;
  if (d <= tol) return 'ok';
  if (w.length >= 4 && d <= tol + 1 && Math.abs(g.length - w.length) <= 2) return 'close';
  return 'no';
}

// ---------- hints -----------------------------------------------------------------------------
export function hintCount(word: string): number { return Math.min(3, Math.floor((word.length - 1) / 2)); }
export function hintString(word: string, shown: ReadonlySet<number>): string {
  return word.split('').map((ch, i) => (/[A-Za-zÄÖÜäöüß]/.test(ch) && !shown.has(i) ? '_' : ch)).join('');
}

// ---------- stroke simplification (client helper, kept here so it is unit-tested) -----------------
export function simplifyPoints(pts: readonly [number, number][], minDist = 0.004): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(pts[i][0] - last[0], pts[i][1] - last[1]) >= minDist || i === pts.length - 1) out.push(pts[i]);
  }
  return out;
}
export const quantize = (v: number): number => Math.max(0, Math.min(COORD_MAX, Math.round(v * COORD_MAX)));

// ---------- stroke state ----------------------------------------------------------------------
export interface StrokeMsg { s: number; c: number; w: number; a: number[]; f?: 0 | 1 }

export class DrawState {
  strokes: Stroke[] = [];
  ver = 0;
  private openId = -1;
  private lastId = 0;
  ints = 0;

  applyStroke(m: unknown): boolean {
    const x = m as Partial<StrokeMsg> | null;
    if (!x || typeof x.s !== 'number' || !Number.isInteger(x.s) || x.s < 1 || !Array.isArray(x.a)) return false;
    if (!Number.isInteger(x.c) || x.c! < 0 || x.c! >= PALETTE.length || (x.w !== 0 && x.w !== 1 && x.w !== 2)) return false;
    const a = x.a;
    if (a.length === 0 || a.length % 2 !== 0 || a.length > MAX_BATCH_INTS) return false;
    for (const v of a) if (!Number.isInteger(v) || v < 0 || v > COORD_MAX) return false;
    if (this.ints + a.length > MAX_INTS_TOTAL) return false;
    if (x.s === this.openId) {
      const st = this.strokes[this.strokes.length - 1];
      if (!st || st.p.length + a.length > MAX_INTS_STROKE) return false;
      st.p.push(...a);
    } else {
      if (x.s <= this.lastId || this.strokes.length >= MAX_STROKES) return false;
      this.strokes.push({ c: x.c!, w: x.w, p: a.slice() });
      this.lastId = x.s; this.openId = x.s;
    }
    this.ints += a.length;
    if (x.f === 1) this.openId = -1;
    this.ver++;
    return true;
  }
  undo(): boolean { const s = this.strokes.pop(); if (!s) return false; this.ints -= s.p.length; this.openId = -1; this.ver++; return true; }
  clear(): boolean { if (!this.strokes.length) return false; this.strokes = []; this.ints = 0; this.openId = -1; this.ver++; return true; }
  keyframe(): [number, number, number[]][] { return this.strokes.map((s) => [s.c, s.w, s.p]); }
}

// ---------- plan ------------------------------------------------------------------------------
export interface Plan { rounds: number; pick: number; draw: number; reveal: number }
export function planFor(nPlayers: number, durationSec: number, speed: 1 | 2 | 3): Plan {
  if (durationSec < 30) return { rounds: 1, pick: 1.5, draw: Math.max(3, durationSec - 1.5 - 2.5), reveal: 2.5 };
  const pick = 6, reveal = 4;
  const baseDraw = [45, 38, 30][speed - 1];
  const rounds = Math.max(1, Math.min(nPlayers, Math.floor(durationSec / (pick + baseDraw + reveal))));
  const draw = Math.max(20, Math.min(75, Math.floor(durationSec / rounds) - pick - reveal));
  return { rounds, pick, draw, reveal };
}

export function cleanCustom(list: readonly string[] | undefined): string[] {
  if (!Array.isArray(list)) return [];
  const out = new Set<string>();
  for (const w of list) { if (typeof w !== 'string') continue; const t = w.trim().replace(/\s+/g, ' ').slice(0, 24); if (t.length >= 2 && normalizeGuess(t).length >= 2) out.add(t); }
  return [...out];
}

/** Three word options for a drawer; tiers by difficulty; bots only get doodle words. */
export function wordOptions(rng: Rng, difficulty: 1 | 2 | 3, used: ReadonlySet<string>, custom: readonly string[], forBot: boolean): string[] {
  const tiers = [[0, 0, 1], [0, 1, 2], [1, 2, 2]][difficulty - 1];
  const out: string[] = [];
  const pickFrom = (pool: readonly string[]): string | null => {
    const c = pool.filter((w) => !used.has(w) && !out.includes(w));
    return c.length ? rng.pick(c) : null;
  };
  for (let i = 0; i < 3; i++) {
    let w: string | null = null;
    if (forBot) w = pickFrom(DOODLE_WORDS) ?? rng.pick(DOODLE_WORDS);
    else {
      if (i === 1 && custom.length && rng.next() < 0.6) w = pickFrom(custom);
      w = w ?? pickFrom(TIERS[tiers[i]]) ?? pickFrom(TIERS.flat()) ?? rng.pick(TIERS[0]);
    }
    out.push(w);
  }
  return out;
}

export const tierOf = (w: string): number => { const i = TIERS.findIndex((t) => t.includes(w)); return i < 0 ? 1 : i; };

export type Phase = 'pick' | 'draw' | 'reveal' | 'done';
export type GuessResult = 'ok' | 'close' | 'no' | 'ignored';
interface RoundLog { drawer: PlayerId; word: string; guessed: { id: PlayerId; t: number }[]; guessers: number }
interface BotMsg { at: number; msg: Record<string, unknown> }

export class MalGame {
  readonly ids: PlayerId[];
  readonly plan: Plan;
  readonly drawers: PlayerId[];
  readonly scores: Record<PlayerId, number> = {};
  readonly log: RoundLog[] = [];
  draw = new DrawState();
  private guessT: number[] = [];
  round = 0;
  phase: Phase = 'pick';
  t = 0;
  elapsed = 0;
  options: string[] = [];
  word = '';
  shown = new Set<number>();
  guessed: PlayerId[] = [];
  private used = new Set<string>();
  private hintRng: Rng;
  private wordRng: Rng;
  private botRng: Rng;
  private hintAt: number[] = [];
  private allDoneAt = -1;
  private tokens = new Map<PlayerId, number>();
  private botGuessAt = new Map<PlayerId, number>();
  private botQueue: BotMsg[] = [];
  private botPickAt = 0;
  private wasKf = -99;

  constructor(ids: PlayerId[], private readonly bots: Set<PlayerId>, durationSec: number, speed: 1 | 2 | 3, readonly difficulty: 1 | 2 | 3,
    order: Rng, seed: number, private readonly custom: readonly string[] = []) {
    this.ids = ids.slice();
    for (const id of ids) { this.scores[id] = 0; this.tokens.set(id, 6); }
    this.plan = planFor(ids.length, durationSec, speed);
    this.drawers = order.shuffle(ids.slice()).slice(0, this.plan.rounds);
    this.hintRng = forkRng(seed, 'mal-hints');
    this.wordRng = forkRng(seed, 'mal-words');
    this.botRng = forkRng(seed, 'mal-bots');
    this.startRound();
  }

  get drawer(): PlayerId { return this.drawers[Math.min(this.round, this.drawers.length - 1)]; }
  get guessers(): PlayerId[] { return this.ids.filter((i) => i !== this.drawer); }
  get over(): boolean { return this.phase === 'done'; }
  get phaseLen(): number { return this.phase === 'pick' ? this.plan.pick : this.phase === 'draw' ? this.plan.draw : this.phase === 'reveal' ? this.plan.reveal : 0; }
  get hint(): string { return this.word ? hintString(this.word, this.shown) : ''; }

  private startRound(): void {
    this.phase = 'pick'; this.t = 0; this.word = ''; this.guessed = []; this.shown = new Set(); this.draw = new DrawState(); this.guessT = []; this.allDoneAt = -1; this.botGuessAt.clear(); this.botQueue = []; this.botPickAt = 0.8 + this.botRng.next() * 1.2;
    this.options = wordOptions(this.wordRng, this.difficulty, this.used, this.custom, this.bots.has(this.drawer));
  }

  pick(id: PlayerId, input: unknown): boolean {
    const i = input as { r?: unknown; i?: unknown } | null;
    if (this.phase !== 'pick' || id !== this.drawer || !i || i.r !== this.round || typeof i.i !== 'number' || !Number.isInteger(i.i) || i.i < 0 || i.i >= this.options.length) return false;
    this.chooseWord(this.options[i.i]);
    return true;
  }

  private chooseWord(w: string): void {
    this.word = w; this.used.add(w); this.phase = 'draw'; this.t = 0;
    const n = hintCount(w);
    this.hintAt = [0.4, 0.6, 0.8].slice(0, n).map((f) => f * this.plan.draw);
    const d = this.difficulty;
    const [lo, hi] = [[0.35, 0.95], [0.2, 0.75], [0.12, 0.5]][d - 1];
    for (const id of this.guessers) if (this.bots.has(id)) this.botGuessAt.set(id, this.botRng.next() < [0.25, 0.1, 0.03][d - 1] ? 1e9 : this.plan.draw * (lo + this.botRng.next() * (hi - lo)));
    if (this.bots.has(this.drawer)) this.buildBotDrawing();
  }

  /** Drawer-only stroke/undo/clear. Returns the op performed for broadcasting, or null. */
  drawOp(id: PlayerId, input: unknown): 'st' | 'un' | 'clr' | null {
    const i = input as { k?: unknown; r?: unknown } | null;
    if (this.phase !== 'draw' || id !== this.drawer || !i || i.r !== this.round) return null;
    if (i.k === 'st') return this.draw.applyStroke(input) ? 'st' : null;
    if (i.k === 'un') return this.draw.undo() ? 'un' : null;
    if (i.k === 'clr') return this.draw.clear() ? 'clr' : null;
    return null;
  }

  guess(id: PlayerId, input: unknown): GuessResult {
    const i = input as { r?: unknown; g?: unknown } | null;
    if (this.phase !== 'draw' || !this.ids.includes(id) || id === this.drawer || this.guessed.includes(id) || !i || i.r !== this.round || typeof i.g !== 'string') return 'ignored';
    const tk = this.tokens.get(id) ?? 0;
    if (tk < 1) return 'ignored';
    this.tokens.set(id, tk - 1);
    const r = checkGuess(i.g, this.word);
    if (r !== 'ok') return r;
    const frac = Math.max(0, 1 - this.t / this.plan.draw);
    const mult = [1, 1.2, 1.5][tierOf(this.word)];
    const order = this.guessed.length;
    const pts = Math.round((60 + 140 * frac) * mult) + ([30, 15, 5][order] ?? 0);
    this.scores[id] += pts;
    this.scores[this.drawer] += Math.round(pts * 0.5);
    this.guessed.push(id); this.guessT.push(this.t);
    this.lastGain = { id, pts };
    if (this.guessed.length >= this.guessers.length && this.allDoneAt < 0) { this.scores[this.drawer] += 40; this.allDoneAt = this.t; }
    return 'ok';
  }
  lastGain: { id: PlayerId; pts: number } | null = null;

  update(dt: number): void {
    if (this.phase === 'done') return;
    this.elapsed += dt; this.t += dt;
    for (const [id, v] of this.tokens) this.tokens.set(id, Math.min(6, v + dt * 2));
    if (this.phase === 'pick' && this.t >= this.plan.pick) this.chooseWord(this.options[this.wordRng.int(0, this.options.length - 1)]);
    else if (this.phase === 'draw') {
      while (this.hintAt.length && this.t >= this.hintAt[0]) {
        this.hintAt.shift();
        const free = this.word.split('').map((c, i) => i).filter((i) => /[A-Za-zÄÖÜäöüß]/.test(this.word[i]) && !this.shown.has(i));
        if (free.length > 1) this.shown.add(this.hintRng.pick(free));
      }
      if (this.t >= this.plan.draw || (this.allDoneAt >= 0 && this.t - this.allDoneAt >= 1.5) || this.guessers.length === 0) this.toReveal();
    } else if (this.phase === 'reveal' && this.t >= this.plan.reveal) {
      if (this.round + 1 >= this.plan.rounds) this.phase = 'done'; else { this.round++; this.startRound(); }
    }
  }

  private toReveal(): void {
    this.log.push({ drawer: this.drawer, word: this.word, guessed: this.guessed.map((id, i) => ({ id, t: this.guessT[i] })), guessers: this.guessers.length });
    this.phase = 'reveal'; this.t = 0;
  }

  /** Whether a full keyframe should go into the next snapshot (small drawing, or every 4 s). */
  wantKeyframe(): boolean {
    if (this.draw.ints <= 200 || this.elapsed - this.wasKf >= 4) { this.wasKf = this.elapsed; return true; }
    return false;
  }

  // ---------- bots ----------
  private buildBotDrawing(): void {
    const doodle: DoodleStroke[] | undefined = DOODLES[this.word];
    if (!doodle) return;
    const msgs: Record<string, unknown>[] = [];
    let sid = 1;
    for (const st of doodle) {
      const chunk = 12;
      for (let i = 0; i < st.p.length; i += chunk * 2) {
        const a = st.p.slice(Math.max(0, i - 2), i + chunk * 2);   // overlap one point so chunks join
        const last = i + chunk * 2 >= st.p.length;
        msgs.push({ k: 'st', r: this.round, s: sid, c: st.c, w: st.w, a: i === 0 ? st.p.slice(0, chunk * 2) : a, f: last ? 1 : 0 });
      }
      sid++;
    }
    const span = this.plan.draw * 0.6;
    this.botQueue = msgs.map((msg, i) => ({ at: 1 + (span * i) / Math.max(1, msgs.length), msg }));
  }

  /** Called for every id the framework asks bot input for (also covers fake players in mock mode). */
  markBot(id: PlayerId): void {
    if (this.bots.has(id) || !this.ids.includes(id)) return;
    this.bots.add(id);
    if (this.phase === 'pick' && id === this.drawer) this.options = wordOptions(this.wordRng, this.difficulty, this.used, this.custom, true);
  }

  bot(id: PlayerId): Record<string, unknown> | null {
    this.markBot(id);
    if (this.phase === 'pick' && id === this.drawer) return this.t >= this.botPickAt ? { k: 'pick', r: this.round, i: this.botRng.int(0, 2) } : null;
    if (this.phase !== 'draw') return null;
    if (id === this.drawer) { const n = this.botQueue[0]; if (n && this.t >= n.at) { this.botQueue.shift(); return n.msg; } return null; }
    const at = this.botGuessAt.get(id);
    if (at !== undefined && this.t >= at && !this.guessed.includes(id)) return { k: 'g', r: this.round, g: this.word };
    return null;
  }

  result(): Ranking {
    const placements = rankByScore(this.scores, true);
    const hl: Highlight[] = [];
    const best = [...this.log].filter((l) => l.guessed.length > 0).sort((a, b) => b.guessed.length / b.guessers - a.guessed.length / a.guessers)[0];
    if (best) hl.push({ title: 'Picasso', playerId: best.drawer, detail: `${best.word}: ${best.guessed.length} von ${best.guessers} haben es erraten` });
    const cnt: Record<PlayerId, number> = {};
    for (const l of this.log) for (const g of l.guessed) cnt[g.id] = (cnt[g.id] ?? 0) + 1;
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    if (top) hl.push({ title: 'Rategenie', playerId: top[0], detail: `${top[1]} Begriffe erraten` });
    const fast = this.log.flatMap((l) => l.guessed).sort((a, b) => a.t - b.t)[0];
    if (fast) hl.push({ title: 'Blitzrater', playerId: fast.id, detail: `${fast.t.toFixed(1).replace('.', ',')} s` });
    const rich = [...this.ids].sort((a, b) => this.scores[b] - this.scores[a])[0];
    if (rich && this.scores[rich] > 0 && hl.length < 3 && !hl.some((h) => h.playerId === rich)) hl.push({ title: 'Punktekönig', playerId: rich, detail: `${this.scores[rich]} Punkte` });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
