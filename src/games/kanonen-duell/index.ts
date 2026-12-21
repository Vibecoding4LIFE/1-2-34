// Kanonen-Duell – simultaneous artillery on a ring world. 'shared' netMode: the host owns the rounds and resolves every
// flight; clients send CUMULATIVE aim messages { r: round, a: angle, p: power, f: locked } (idempotent, last one wins) and
// animate the shells from the snapshot with the same closed-form formulas. Ring layout (see client.ts) keeps 12 towers readable.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { DuelClient } from './client';
import { DuelGame } from './logic';

export class DuelHost implements HostGame {
  game!: DuelGame;
  private ctx!: HostCtx;
  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new DuelGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.difficulty, ctx.seed);
  }
  start(): void { this.game.start(this.ctx.now()); }
  input(playerId: PlayerId, input: unknown): void {
    const i = this.game.ids.indexOf(playerId);
    if (i >= 0) this.game.input(i, input, this.ctx.now());
  }
  update(): void { this.game.update(this.ctx.now()); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null {
    const i = this.game.ids.indexOf(playerId);
    return i < 0 ? null : this.game.bot(i, difficulty, this.ctx.now());
  }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  extraTimeSec(): number { return this.game.extraSec(this.ctx.now()); }
  result(): Ranking { return this.game.result(); }
}

const kanonenDuell: GameModule = {
  meta: {
    id: 'kanonen-duell',
    name: 'Kanonen-Duell',
    emoji: '💥',
    description: 'Stelle Winkel und Kraft ein und feuere gleichzeitig mit allen. Achte auf den Wind und knacke die Türme der anderen!',
    category: 'arena',
    formats: ['ffa', 'duel'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 75,
    fullscreen: true, netMode: 'shared',
    controls: { kind: ['draw', 'buttons'], hint: 'Ziehe zurück wie bei einer Schleuder oder nimm die Regler, dann FEUER', keyboardHint: 'Pfeile = Winkel/Kraft, Leertaste = Feuer' },
    theme: { bg: '#2a1442', accent: '#FFB46E' },
    music: { bpm: 126, mood: 'hype' },
  },
  createHost: () => new DuelHost(),
  createClient: () => new DuelClient(),
};

export default kanonenDuell;
