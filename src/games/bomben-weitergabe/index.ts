// Bomben-Weitergabe: a bomb with a hidden fuse (host-only, crypto-seeded) is held by one player. The holder solves a
// tiny task (tap the symbol / swipe the direction / swipe the opposite) to pass it on. Whoever holds it at the
// explosion is out; new bomb, new fuse, until one is left or time runs out. Ranking by elimination order.
// Input: { k:'a', n: taskSerial, a: 0..3 }. Events (broadcast): pass {f,t,ms}, boom {p}, miss {p} (player indexes).

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { createRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { BombGame } from './logic';
import { BombClient } from './client';

/** Host-only entropy. NOT derived from ctx.seed (every client knows that one). */
function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class BombHost implements HostGame {
  game!: BombGame;
  private ctx!: HostCtx;
  private running = false;

  constructor(private readonly fixedSecret?: number) {}

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new BombGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.difficulty, ctx.speed, createRng(this.fixedSecret ?? secretSeed()), ctx.seed);
  }
  start(): void { this.running = true; }

  private flush(): void { const g = this.game; while (g.events.length) this.ctx.broadcast(g.events.shift()); }

  input(playerId: PlayerId, input: unknown): void {
    if (!this.running) return;
    if ((input as { k?: unknown } | null)?.k === 'a') { this.game.answer(playerId, input); this.flush(); }
  }

  update(dt: number): void { if (!this.running) return; this.game.update(dt); this.flush(); }

  snapshot(): unknown {
    const g = this.game;
    const idx = (id: PlayerId) => g.ids.indexOf(id);
    const t = g.task;
    return {
      st: g.phase === 'wait' ? 0 : g.phase === 'live' ? 1 : g.phase === 'boom' ? 2 : 3,
      h: g.phase === 'live' ? idx(g.holder) : -1, e: Math.round(g.age * 10) / 10, n: g.serial,
      tk: t.k === 0 ? [0, t.sy, ...t.o] : [t.k, t.d], o: g.out.map(idx), lk: g.lockLeft > 0 ? 1 : 0, b: g.bombNo, tl: Math.round(g.timeLeft),
    };
  }

  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.running && this.game.over; }
  result(): Ranking { return this.game.result(); }
}

const bombenWeitergabe: GameModule = {
  meta: {
    id: 'bomben-weitergabe',
    name: 'Bomben-Weitergabe',
    emoji: '💣',
    description: 'Die Bombe tickt! Löse schnell deine Mini-Aufgabe und gib sie weiter – wer sie beim Knall hat, ist raus.',
    category: 'action',
    formats: ['ffa'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'shared',
    controls: { kind: ['tap', 'swipe', 'keys'], hint: 'Tippe das Symbol oder wische in Pfeilrichtung', keyboardHint: 'Pfeiltasten oder 1–4' },
    theme: { bg: '#3a1020', accent: '#F58E84' },
    music: { bpm: 150, mood: 'tense' },
  },
  createHost: () => new BombHost(),
  createClient: () => new BombClient(),
};

export default bombenWeitergabe;
