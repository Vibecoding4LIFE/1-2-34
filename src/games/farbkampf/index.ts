// Farbkampf – paint battle. 'shared': the host owns the wall; taps go to the host, splats come back in snapshots.
import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { assignTeams } from '../_arena/team-match';
import { FarbGame } from './logic';
import { FarbClient } from './client';

export class FarbHost implements HostGame {
  game!: FarbGame;
  private running = false;
  init(ctx: HostCtx): void { this.game = new FarbGame(ctx.players.map((p) => p.id), ctx.settings?.teamMode ? assignTeams(ctx.players, true) : null, ctx.durationSec, ctx.speed, ctx.seed, ctx.difficulty); }
  start(): void { this.running = true; }
  input(playerId: PlayerId, input: unknown): void { if (this.running) this.game.input(playerId, input); }
  update(dt: number): void { if (this.running) this.game.update(dt); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
}

const farbkampf: GameModule = {
  meta: {
    id: 'farbkampf', name: 'Farbkampf', emoji: '🪣',
    description: 'Alle klecksen gleichzeitig auf dieselbe Wand. Wer am Ende die größte Fläche hat, gewinnt!',
    category: 'action', formats: ['ffa', 'team'], minPlayers: 2, maxPlayers: 12, durationSec: 45, fullscreen: true, netMode: 'shared',
    controls: { kind: ['tap'], hint: 'Tippe auf die Wand: Klecks! Eimer und Rolle volltippen: Wer den letzten Tropfen setzt, bekommt die Riesenfläche.', keyboardHint: 'Mausklick auf die Wand' },
    theme: { bg: '#FBE2BE', accent: '#F285A8' }, music: { bpm: 138, mood: 'funky' },
  },
  createHost: () => new FarbHost(),
  createClient: () => new FarbClient(),
};
export default farbkampf;
