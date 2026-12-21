// Auto-Fußball – cars push a big ball into the goals, 2 teams. 'shared': host simulates at 30 Hz, clients interpolate.
import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { assignTeams, FussballGame } from './logic';
import { FussballClient } from './client';
import { meta } from './meta';

export class FussballHost implements HostGame {
  game!: FussballGame;
  private running = false;
  init(ctx: HostCtx): void {
    const teams = assignTeams(ctx.players, !!ctx.settings?.teamMode);
    this.game = new FussballGame(ctx.players.map((p) => p.id), teams, ctx.durationSec, ctx.speed, ctx.seed, ctx.difficulty);
  }
  start(): void { this.running = true; }
  /** Input `{x,y,a?}`: joystick ints -16..16 (= target heading) + cumulative boost counter; junk is dropped. */
  input(playerId: PlayerId, input: unknown): void { if (this.running) this.game.input(playerId, input); }
  update(dt: number): void { if (this.running) this.game.update(dt); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.game.over; }
  extraTimeSec(): number { return this.game.match.extraTimeSec(); } // goal pauses + golden goal
  result(): Ranking { return this.game.result(); }
}

const autoFussball: GameModule = { meta, createHost: () => new FussballHost(), createClient: () => new FussballClient() };
export default autoFussball;
