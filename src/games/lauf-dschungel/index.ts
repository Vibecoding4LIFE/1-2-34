// Lauf-Dschungel: endless runner with the same seeded level for everyone ('parallel'). Clients simulate on a fixed 60 Hz tick and send
// their cumulative jump/slide actions plus current tick; the host replays those actions with the same code and ranks by the distance
// it computed itself. Ghost positions in the snapshot come from the host's own (committed) simulation, not from a claimed distance.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { HZ, RunGame, cfgFor, makeObstacles } from './logic';
import { RunClient } from './client';

export class RunHost implements HostGame {
  game!: RunGame;
  private ctx!: HostCtx;
  private startAt = 0;
  private started = false;

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    const cfg = cfgFor(ctx.speed);
    this.game = new RunGame(ctx.players.map((p) => p.id), ctx.durationSec, makeObstacles(ctx.rng, ctx.difficulty, cfg), cfg, forkRng(ctx.seed, 'bots'));
  }
  start(): void { this.started = true; this.startAt = this.ctx.now(); }
  private tick(): number { return Math.max(0, Math.floor(((this.ctx.now() - this.startAt) / 1000) * HZ)); }

  /** Input: `{ a: [tick*4+kind, ...], k: clientTick }` (kind 1 jump, 2 slide). Cumulative, re-simulated by the host. */
  input(playerId: PlayerId, input: unknown): void { if (this.started) this.game.apply(playerId, input, this.tick()); }
  update(): void { /* clock driven */ }
  snapshot(): unknown { return this.game.snapshot(this.tick()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.started ? this.game.botReport(playerId, difficulty, this.tick()) : null; }
  isOver(): boolean { return this.started && this.tick() >= this.game.endTick + 15; }
  result(): Ranking { return this.game.result(); }
}

const laufDschungel: GameModule = {
  meta: {
    id: 'lauf-dschungel',
    name: 'Lauf-Dschungel',
    emoji: '🐒',
    description: 'Renne durch den Dschungel: springen, rutschen, weiterrennen! Wer stolpert, wird nur langsamer – die Geister der anderen zeigen, wo du stehst.',
    category: 'race',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 60,
    fullscreen: true, netMode: 'parallel',
    controls: { kind: ['tap', 'swipe', 'keys'], hint: 'Tippen = springen (nochmal = Doppelsprung), nach unten wischen = rutschen', keyboardHint: 'Leertaste springen, Pfeil runter rutschen' },
    theme: { bg: '#0c3b24', accent: '#FFD95E' },
    music: { bpm: 132, mood: 'epic' },
  },
  createHost: () => new RunHost(),
  createClient: () => new RunClient(),
};

export default laufDschungel;
