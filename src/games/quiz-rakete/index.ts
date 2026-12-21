// Quiz-Rakete – fast 4-answer quiz, rockets climb on a shared sky. 'shared' netMode: the host runs the question
// clock, holds the correct answers (secret) and scores; clients receive the question + shuffled answers at its start
// and the correct index only at the reveal.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { QuizClient } from './client';
import { QuizGame, sanitizeCustom } from './logic';

/** Host-only entropy: clients cannot derive question order or answer positions from ctx.seed. */
function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class QuizHost implements HostGame {
  game!: QuizGame;
  private ctx!: HostCtx;
  constructor(private readonly fixedSecret?: number) {}

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new QuizGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.rng, ctx.seed, this.fixedSecret ?? secretSeed(), sanitizeCustom(ctx.settings?.customQuestions), ctx.difficulty);
  }
  start(): void { this.game.start(this.ctx.now()); }
  input(playerId: PlayerId, input: unknown): void { this.game.answer(playerId, input, this.ctx.now()); }
  update(): void {
    this.game.update(this.ctx.now());
    for (const e of this.game.drainEvents()) this.ctx.broadcast(e);
  }
  snapshot(): unknown { return this.game.snapshot(this.ctx.now()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.game.bot(playerId, difficulty, this.ctx.now()); }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  result(): Ranking { return this.game.result(); }
}

const quizRakete: GameModule = {
  meta: {
    id: 'quiz-rakete',
    name: 'Quiz-Rakete',
    emoji: '🚀',
    description: 'Schnelle Quizfragen mit vier Antworten. Wer richtig und schnell antwortet, lässt seine Rakete höher steigen!',
    category: 'brain',
    formats: ['ffa', 'highscore'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'shared',
    controls: { kind: ['choice'], hint: 'Tippe die richtige Antwort – je schneller, desto mehr Punkte', keyboardHint: 'Tasten 1 bis 4' },
    theme: { bg: '#0b1a4a', accent: '#F58E84' },
    music: { bpm: 128, mood: 'tense' },
  },
  createHost: () => new QuizHost(),
  createClient: () => new QuizClient(),
};

export default quizRakete;
