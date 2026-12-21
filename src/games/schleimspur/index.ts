// Schleimspur – snake / tron arena for up to 12 players. 'shared': the host simulates the meadow at 30 Hz,
// clients send joystick + boost and rebuild the worms from compact delta snapshots.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { SchleimGame } from './logic';
import { SchleimClient } from './client';
import { layout } from './controls';

export class SchleimHost implements HostGame {
  game!: SchleimGame;
  private running = false;

  init(ctx: HostCtx): void {
    this.game = new SchleimGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.seed, ctx.difficulty);
  }
  start(): void { this.running = true; }

  /** Input: `{ x, y: -16..16, b: 0|1 }` = joystick + boost held. Everything else is dropped. */
  input(playerId: PlayerId, input: unknown): void { if (this.running) this.game.input(playerId, input); }
  update(dt: number): void { if (this.running) this.game.update(dt); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
}

const schleimspur: GameModule = {
  meta: {
    id: 'schleimspur',
    name: 'Schleimspur',
    emoji: '🐍',
    description: 'Lenke deinen Wurm frei über die große Wiese, sammle Edelsteine und Power-Ups und schneide den anderen mit dem Boost den Weg ab. Wer crasht, kommt nach 3 Sekunden zurück!',
    category: 'arena',
    formats: ['ffa', 'highscore'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 60,
    fullscreen: true, netMode: 'shared',
    controls: layout,
    theme: { bg: '#0f3b2e', accent: '#A8E6BC' },
    music: { bpm: 140, mood: 'funky' },
  },
  createHost: () => new SchleimHost(),
  createClient: () => new SchleimClient(),
};

export default schleimspur;
