// Schätz-Duell – estimate a number, closest wins. 'shared' netMode: the host runs the question clock and keeps the
// answers secret until the reveal; clients send their (latest) guess, the host scores by relative error.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { DuelClient } from './client';
import { DuelGame } from './logic';

function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class DuelHost implements HostGame {
  game!: DuelGame;
  private ctx!: HostCtx;
  constructor(private readonly fixedSecret?: number) {}
  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new DuelGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.rng, ctx.seed, this.fixedSecret ?? secretSeed(), ctx.difficulty);
  }
  start(): void { this.game.start(this.ctx.now()); }
  input(playerId: PlayerId, input: unknown): void { this.game.guessIn(playerId, input, this.ctx.now()); }
  update(): void {
    this.game.update(this.ctx.now());
    for (const e of this.game.drainEvents()) this.ctx.broadcast(e);
  }
  snapshot(): unknown { return this.game.snapshot(this.ctx.now()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.game.bot(playerId, difficulty, this.ctx.now()); }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  result(): Ranking { return this.game.result(); }
}

const schaetzDuell: GameModule = {
  meta: {
    id: 'schaetz-duell',
    name: 'Schätz-Duell',
    emoji: '🎯',
    description: 'Schätze eine Zahl, zum Beispiel die Höhe der Zugspitze. Wer am nächsten dran ist, bekommt die meisten Punkte!',
    category: 'brain',
    formats: ['ffa', 'highscore'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 75,
    netMode: 'shared',
    controls: { kind: ['choice', 'keys'], hint: 'Tippe deine Schätzung ein und bestätige mit OK', keyboardHint: 'Zifferntasten, Enter = OK' },
    theme: { bg: '#102a43', accent: '#7FCF97' },
    music: { bpm: 112, mood: 'chill' },
  },
  createHost: () => new DuelHost(),
  createClient: () => new DuelClient(),
};

export default schaetzDuell;
