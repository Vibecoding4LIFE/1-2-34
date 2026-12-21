// Königsteich – shove arena on a shrinking ice floe. 'shared': the host simulates 30 Hz, clients interpolate.
import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { KoenigGame } from './logic';
import { KoenigClient } from './client';
import { meta } from './meta';

export class KoenigHost implements HostGame {
  game!: KoenigGame;
  private running = false;
  init(ctx: HostCtx): void { this.game = new KoenigGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.seed, ctx.difficulty); }
  start(): void { this.running = true; }
  /** Input `{x,y,a?}`: joystick ints -16..16 + cumulative button counter. Junk (types, NaN, huge values) is dropped. */
  input(playerId: PlayerId, input: unknown): void { if (this.running) this.game.input(playerId, input); }
  update(dt: number): void { if (this.running) this.game.update(dt); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
}

const koenigsteich: GameModule = {
  meta,
  createHost: () => new KoenigHost(),
  createClient: () => new KoenigClient(),
};
export default koenigsteich;
