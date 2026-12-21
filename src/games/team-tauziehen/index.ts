// Team-Tauziehen – two teams, one rope, rhythm beats spam. 'shared' netMode: the host owns the rope, the beat grid (shared clock,
// t0 in every snapshot) and grades CUMULATIVE tap batches { k:'t', c, t:[timestamps] } and Power-Moment attempts { k:'q', q, s:[symbols], t }.
// Teams: player.team when settings.teamMode and both teams are populated (and balanced within 2), otherwise alternating seats.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { TugClient } from './client';
import { TugGame, assign } from './logic';

export class TugHost implements HostGame {
  game!: TugGame;
  private ctx!: HostCtx;
  init(ctx: HostCtx): void {
    this.ctx = ctx;
    const teams = assign(ctx.players, !!ctx.settings?.teamMode);
    this.game = new TugGame(ctx.players.map((p) => p.id), teams, ctx.durationSec, ctx.speed, ctx.difficulty, ctx.seed);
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
  result(): Ranking { return this.game.result(); }
}

const teamTauziehen: GameModule = {
  meta: {
    id: 'team-tauziehen',
    name: 'Team-Tauziehen',
    emoji: '🪢',
    description: 'Tippe im Takt und zieh dein Team zum Sieg! Wildes Tippen zieht kaum, Rhythmus und Power-Momente schon.',
    category: 'arena',
    formats: ['team', 'ffa'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 60,
    fullscreen: true, netMode: 'shared',
    controls: { kind: ['tap'], hint: 'Tippe genau im Takt, bei POWER tippe die Symbole', keyboardHint: 'Leertaste im Takt, 1 bis 4 bei POWER' },
    theme: { bg: '#1c2b1f', accent: '#FFD95E' },
    music: { bpm: 100, mood: 'funky' },
  },
  createHost: () => new TugHost(),
  createClient: () => new TugClient(),
};

export default teamTauziehen;
