// Memory Blitz – growing Simon sequence. 'shared' netMode: the host runs the level clock and the secret sequence,
// players send CUMULATIVE "level L, pads [...]" lists that the host verifies pad by pad.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { MemClient } from './client';
import { MemoryGame } from './logic';

function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class MemHost implements HostGame {
  game!: MemoryGame;
  private ctx!: HostCtx;
  constructor(private readonly fixedSecret?: number) {}
  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new MemoryGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.difficulty, ctx.rng, ctx.seed, this.fixedSecret ?? secretSeed());
  }
  start(): void { this.game.start(this.ctx.now()); }
  input(playerId: PlayerId, input: unknown): void { this.game.input(playerId, input, this.ctx.now()); }
  update(): void {
    this.game.update(this.ctx.now());
    for (const e of this.game.drainEvents()) this.ctx.broadcast(e);
  }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.game.bot(playerId, difficulty, this.ctx.now()); }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  result(): Ranking { return this.game.result(); }
}

const memoryBlitz: GameModule = {
  meta: {
    id: 'memory-blitz',
    name: 'Memory Blitz',
    emoji: '🧠',
    description: 'Merke dir die wachsende Folge aus Farben und Tönen und spiele sie nach. Ein Fehler wirft dich nur aus dieser Runde!',
    category: 'memory',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 70,
    netMode: 'shared',
    controls: { kind: ['tap', 'keys'], hint: 'Schau und hör zu, dann tippe die Folge nach', keyboardHint: 'Tasten 1 bis 6' },
    theme: { bg: '#14103a', accent: '#56b4e9' },
    music: { bpm: 100, mood: 'chill' },
  },
  createHost: () => new MemHost(),
  createClient: () => new MemClient(),
};

export default memoryBlitz;
