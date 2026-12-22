// Labyrinth-Rennen: the same seeded maze for everyone ('parallel'). Clients walk locally and report their cumulative path as a
// run-length string; the host replays it step by step (walls, speed limit) and ranks by finish time, then distance to the goal.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { MazeGame, cellsPerSec, generateMaze, mazeDims } from './logic';
import { MazeClient } from './client';

export class MazeHost implements HostGame {
  game!: MazeGame;
  private ctx!: HostCtx;
  private startAt = 0;
  private started = false;

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    const { cols, rows } = mazeDims(ctx.difficulty, ctx.players.length);
    this.game = new MazeGame(generateMaze(ctx.rng, cols, rows), ctx.players.map((p) => p.id), ctx.durationSec * 1000, cellsPerSec(ctx.speed), forkRng(ctx.seed, 'bots'));
  }
  start(): void { this.started = true; this.startAt = this.ctx.now(); }
  private rel(): number { return this.ctx.now() - this.startAt; }

  /** Input: `{ p: "1c3a...", t: ms }` – cumulative run-length path from the start cell and the client's time. */
  input(playerId: PlayerId, input: unknown): void { if (this.started) this.game.apply(playerId, input, this.rel()); }
  update(): void { /* clock driven */ }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.started ? this.game.botReport(playerId, difficulty, this.rel()) : null; }
  isOver(): boolean { return this.started && (this.rel() >= this.game.durationMs || this.game.allFinished()); }
  result(): Ranking { return this.game.result(); }
}

const labyrinthRennen: GameModule = {
  meta: {
    id: 'labyrinth-rennen',
    name: 'Labyrinth-Rennen',
    emoji: '🌀',
    description: 'Alle rennen durch dasselbe Papier-Labyrinth. Wer zuerst das Ziel erreicht, gewinnt – die anderen zählen nach Entfernung zum Ziel.',
    category: 'race',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'parallel',
    controls: { kind: ['swipe', 'joystick', 'keys'], hint: 'Ein Wisch = ein Schritt. Wer schnell hintereinander wischt, läuft schneller', keyboardHint: 'Pfeiltasten / WASD' },
    theme: { bg: '#0a0620', accent: '#7DBDF0' },
    music: { bpm: 122, mood: 'funky' },
  },
  createHost: () => new MazeHost(),
  createClient: () => new MazeClient(),
};

export default labyrinthRennen;
