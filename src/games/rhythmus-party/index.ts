// Rhythmus-Party – tap falling notes in time with a procedural song (same chart + backing track for everyone from ctx.seed).
// 'parallel' netMode: every device simulates its own copy and judges instantly; the host re-judges the CUMULATIVE hit list
// { k:'h', c, l:[[noteIdx, songMs],...] } against the deterministic chart, rejects impossible timings and owns combo/score.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { RhythmClient } from './client';
import { RhythmGame } from './logic';

export class RhythmHost implements HostGame {
  game!: RhythmGame;
  private ctx!: HostCtx;
  init(ctx: HostCtx): void { this.ctx = ctx; this.game = new RhythmGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.difficulty, ctx.seed); }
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

const rhythmusParty: GameModule = {
  meta: {
    id: 'rhythmus-party',
    name: 'Rhythmus-Party',
    emoji: '🥁',
    description: 'Tippe die Noten genau auf der Linie! Perfekte Treffer bauen Kombos auf und spielen die Melodie.',
    category: 'memory',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'parallel',
    controls: { kind: ['tap', 'keys'], hint: 'Tippe die Spur, wenn die Note die Linie trifft', keyboardHint: 'D F J K (3 Spuren: F, Leertaste, J)' },
    theme: { bg: '#12082b', accent: '#ff4fd8' },
    music: { bpm: 118, mood: 'funky' },
  },
  createHost: () => new RhythmHost(),
  createClient: () => new RhythmClient(),
};

export default rhythmusParty;
