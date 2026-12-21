// Tipp-Tempo: whoever taps the most wins. 'shared' netMode: clients send CUMULATIVE tap counts (idempotent, batched),
// the host rate-caps them (~16 taps/s), applies Doppel-Tipp / Frost and owns the scores. Power-ups spawn at seeded
// moments for everybody; the earliest shared-clock timestamp wins the claim.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { TipClient } from './client';
import { TipGame } from './logic';

export class TipHost implements HostGame {
  game!: TipGame;
  private ctx!: HostCtx;
  private bots = new Set<PlayerId>();

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.bots = new Set(ctx.players.filter((p) => p.isBot).map((p) => p.id));
    this.game = new TipGame(ctx.players.map((p) => p.id), [...this.bots], ctx.durationSec, ctx.rng, ctx.seed, ctx.difficulty);
  }
  start(): void { this.game.start(this.ctx.now()); }

  input(playerId: PlayerId, input: unknown): void {
    if (!input || typeof input !== 'object') return;
    const now = this.ctx.now();
    if ('g' in input) this.game.claim(playerId, input, now);
    else this.game.tap(playerId, input, now);
  }

  update(): void {
    const now = this.ctx.now();
    this.game.update(now);
    for (const e of this.game.drainEvents()) this.ctx.broadcast(e);
  }

  snapshot(): unknown { return this.game.snapshot(this.ctx.now()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.game.bot(playerId, difficulty, this.ctx.now()); }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  result(): Ranking { return this.game.result(); }
}

const tippTempo: GameModule = {
  meta: {
    id: 'tipp-tempo',
    name: 'Tipp-Tempo',
    emoji: '👆',
    description: 'Tippe so schnell du kannst! Schnapp dir Power-Ups: Doppel-Tipp für dich oder Frost für den Führenden.',
    category: 'action',
    formats: ['ffa', 'highscore'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 30,
    netMode: 'shared',
    controls: { kind: ['tap'], hint: 'Tippe wild auf die Fläche – Power-Ups zuerst antippen!', keyboardHint: 'Leertaste tippt, Maus für Power-Ups' },
    theme: { bg: '#2a0d3d', accent: '#FFD95E' },
    music: { bpm: 150, mood: 'hype' },
  },
  createHost: () => new TipHost(),
  createClient: () => new TipClient(),
};

export default tippTempo;
