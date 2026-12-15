// Bomben-Weitergabe rules (pure): hidden fuse, tasks, passing, elimination order, bots.
import type { Rng } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import { rankByScore } from '../../core/ranking';
import type { Highlight, PlayerId, Ranking } from '../../core/types';

export { rankByScore };

export const SYMBOLS = ['⭐', '❤️', '⚡', '🍀', '🔔', '🌙', '🔷', '🔺'] as const;
export const DIRS = ['up', 'right', 'down', 'left'] as const;
export const MIN_REACT = 0.12;         // s between a task appearing and the earliest humanly possible answer
export const WRONG_LOCK = 0.7;         // s lockout after a wrong answer
export const WAIT_START = 1.6;
export const WAIT_BOOM = 2.0;
export const MIN_FUSE = 2.5;

/** Task shown to the holder: kind 0 = tap the symbol (answer = position 0..3), 1 = swipe direction, 2 = swipe the OPPOSITE direction. */
export interface Task { k: 0 | 1 | 2; sy: number; o: number[]; d: number }
export const taskAnswer = (t: Task): number => (t.k === 0 ? t.o.indexOf(t.sy) : t.k === 1 ? t.d : (t.d + 2) % 4);

export function makeTask(rng: Rng, difficulty: 1 | 2 | 3): Task {
  const kinds: (0 | 1 | 2)[] = difficulty === 1 ? [0, 0, 1] : difficulty === 2 ? [0, 1, 1] : [0, 1, 2];
  const k = rng.pick(kinds);
  const o = rng.shuffle(SYMBOLS.map((_, i) => i)).slice(0, 4);
  return { k, sy: rng.pick(o), o, d: rng.int(0, 3) };
}

export type BombEvent = { k: 'pass'; f: number; t: number; ms: number } | { k: 'boom'; p: number } | { k: 'miss'; p: number };

/** Target average fuse for the next bomb so that the match roughly fits the remaining time. */
export function fuseTarget(timeLeft: number, alive: number): number {
  const rounds = Math.max(1, alive - 1);
  const per = (timeLeft - rounds * WAIT_BOOM) / rounds;
  return Math.max(3.5, Math.min(14, per));
}

export type Phase = 'wait' | 'live' | 'boom' | 'done';

interface BotPlan { n: number; at: number; wrong: boolean }

export class BombGame {
  readonly ids: PlayerId[];
  alive: PlayerId[];
  readonly out: PlayerId[] = [];          // elimination order
  readonly passes: Record<PlayerId, number> = {};
  readonly fastest: Record<PlayerId, number> = {};
  readonly events: BombEvent[] = [];
  phase: Phase = 'wait';
  holder: PlayerId = '';
  lastHolder: PlayerId = '';
  age = 0;                                 // s since this bomb was armed
  fuse = 0;
  serial = 0;
  task!: Task;
  taskAge = 0;                             // s since the current task appeared
  lockLeft = 0;
  waitLeft = WAIT_START;
  elapsed = 0;
  bombNo = 0;
  lastBoom = -1;
  private tasksRng: Rng;
  private passRng: Rng;
  private botRng: Rng;
  private botPlan = new Map<PlayerId, BotPlan>();

  /** @param fuseRng unpredictable host secret; everything else derives from the public seed. */
  constructor(ids: PlayerId[], readonly durationSec: number, readonly difficulty: 1 | 2 | 3, readonly speed: 1 | 2 | 3, private readonly fuseRng: Rng, seed: number) {
    this.ids = ids.slice(); this.alive = ids.slice();
    for (const id of ids) { this.passes[id] = 0; this.fastest[id] = Infinity; }
    this.tasksRng = forkRng(seed, 'bomb-tasks'); this.passRng = forkRng(seed, 'bomb-pass'); this.botRng = forkRng(seed, 'bomb-bots');
    this.task = makeTask(this.tasksRng, difficulty);
    if (this.alive.length <= 1) this.phase = 'done';
  }

  get over(): boolean { return this.phase === 'done'; }
  get timeLeft(): number { return Math.max(0, this.durationSec - this.elapsed); }

  private arm(): void {
    this.bombNo++;
    const L = fuseTarget(this.timeLeft, this.alive.length) / (this.speed === 3 ? 1.2 : this.speed === 2 ? 1.1 : 1);
    this.fuse = Math.max(MIN_FUSE, L * (0.6 + 0.8 * this.fuseRng.next()));
    this.age = 0; this.phase = 'live';
    this.holder = this.passRng.pick(this.alive);
    this.newTask();
  }

  private newTask(): void { this.serial++; this.task = makeTask(this.tasksRng, this.difficulty); this.taskAge = 0; this.botPlan.delete(this.holder); }

  /** Holder answers the current task. */
  answer(id: PlayerId, input: unknown): 'pass' | 'miss' | 'ignored' {
    const i = input as { n?: unknown; a?: unknown } | null;
    if (this.phase !== 'live' || id !== this.holder || !i || i.n !== this.serial || typeof i.a !== 'number' || !Number.isInteger(i.a) || i.a < 0 || i.a > 3) return 'ignored';
    if (this.lockLeft > 0 || this.taskAge < MIN_REACT) return 'ignored';
    const idx = this.ids.indexOf(id);
    if (i.a !== taskAnswer(this.task)) { this.lockLeft = WRONG_LOCK; this.events.push({ k: 'miss', p: idx }); this.newTask(); return 'miss'; }
    const others = this.alive.filter((x) => x !== id);
    const pool = others.length > 1 ? others.filter((x) => x !== this.lastHolder) : others;
    const next = this.passRng.pick(pool);
    const ms = Math.round(this.taskAge * 1000);
    this.passes[id]++; if (ms < this.fastest[id]) this.fastest[id] = ms;
    this.events.push({ k: 'pass', f: idx, t: this.ids.indexOf(next), ms });
    this.lastHolder = id; this.holder = next; this.newTask();
    return 'pass';
  }

  update(dt: number): void {
    if (this.phase === 'done') return;
    this.elapsed += dt;
    if (this.lockLeft > 0) this.lockLeft = Math.max(0, this.lockLeft - dt);
    if (this.phase === 'wait') {
      this.waitLeft -= dt;
      if (this.waitLeft <= 0) { if (this.alive.length <= 1 || this.timeLeft <= 0) this.phase = 'done'; else this.arm(); }
    } else if (this.phase === 'live') {
      this.age += dt; this.taskAge += dt;
      if (this.age >= this.fuse || this.timeLeft <= 0) this.explode();
    } else if (this.phase === 'boom') {
      this.waitLeft -= dt;
      if (this.waitLeft <= 0) { if (this.alive.length <= 1 || this.timeLeft <= 0) this.phase = 'done'; else { this.phase = 'wait'; this.waitLeft = 0.2; } }
    }
  }

  private explode(): void {
    const id = this.holder;
    this.alive = this.alive.filter((x) => x !== id); this.out.push(id);
    this.events.push({ k: 'boom', p: this.ids.indexOf(id) });
    this.lastHolder = ''; this.lastBoom = this.ids.indexOf(id);
    this.phase = 'boom'; this.waitLeft = WAIT_BOOM;
  }

  bot(id: PlayerId, d: 1 | 2 | 3): { k: 'a'; n: number; a: number } | null {
    if (this.phase !== 'live' || id !== this.holder) return null;
    let p = this.botPlan.get(id);
    if (!p || p.n !== this.serial) {
      const base = [1.0, 0.65, 0.4][d - 1], spread = [1.0, 0.6, 0.35][d - 1];
      p = { n: this.serial, at: base + this.botRng.next() * spread, wrong: this.botRng.next() < [0.2, 0.08, 0.02][d - 1] };
      this.botPlan.set(id, p);
    }
    if (this.taskAge < p.at || this.lockLeft > 0) return null;
    const right = taskAnswer(this.task);
    return { k: 'a', n: this.serial, a: p.wrong ? (right + 1 + this.botRng.int(0, 2)) % 4 : right };
  }

  scores(): Record<PlayerId, number> {
    const s: Record<PlayerId, number> = {};
    this.out.forEach((id, i) => (s[id] = i));
    for (const id of this.ids) if (!(id in s)) s[id] = this.ids.length;     // survivors share the top
    return s;
  }

  result(): Ranking {
    const placements = rankByScore(this.scores(), true);
    const hl: Highlight[] = [];
    const survivors = this.alive;
    if (survivors.length === 1 && this.ids.length > 1) hl.push({ title: 'Letzter Überlebender', playerId: survivors[0], detail: `${this.passes[survivors[0]]} Mal weitergereicht` });
    const fast = [...this.ids].filter((i) => Number.isFinite(this.fastest[i])).sort((a, b) => this.fastest[a] - this.fastest[b])[0];
    if (fast) hl.push({ title: 'Blitz-Weitergabe', playerId: fast, detail: `${this.fastest[fast]} ms` });
    const most = [...this.ids].sort((a, b) => this.passes[b] - this.passes[a])[0];
    if (most && this.passes[most] > 0 && most !== fast) hl.push({ title: 'Heiße Kartoffel', playerId: most, detail: `${this.passes[most]} Weitergaben` });
    if (this.out[0] && hl.length < 3 && this.ids.length > 1) hl.push({ title: 'Pechvogel', playerId: this.out[0], detail: 'als Erster in die Luft geflogen' });
    return { placements, highlights: hl.slice(0, 3) };
  }
}
