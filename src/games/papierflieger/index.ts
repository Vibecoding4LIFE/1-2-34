// Papierflieger: everybody glides through the same sky at the same time ('parallel'). Clients simulate on a fixed 60 Hz tick and
// send only when they pressed and released; the host replays that and ranks by the distance it computed itself.
import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { FlyClient } from './client';
import { cfgFor, FlyGame, HZ, makeCourse } from './logic';

export class FlyHost implements HostGame {
  game!: FlyGame;
  private ctx!: HostCtx; private startAt = 0; private started = false;
  init(ctx: HostCtx): void { this.ctx = ctx; this.game = new FlyGame(ctx.players.map((p) => p.id), ctx.durationSec, makeCourse(ctx.rng, ctx.difficulty), cfgFor(ctx.speed), forkRng(ctx.seed, 'bots')); }
  start(): void { this.started = true; this.startAt = this.ctx.now(); }
  private tick(): number { return Math.max(0, Math.floor(((this.ctx.now() - this.startAt) / 1000) * HZ)); }
  input(playerId: PlayerId, input: unknown): void { if (this.started) this.game.apply(playerId, input, this.tick()); }
  update(): void { /* clock driven */ }
  snapshot(): unknown { return this.game.snapshot(this.tick()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.started ? this.game.botReport(playerId, difficulty, this.tick()) : null; }
  isOver(): boolean { return this.started && this.tick() >= this.game.endTick + 15; }
  result(): Ranking { return this.game.result(); }
}

const papierflieger: GameModule = {
  meta: {
    id: 'papierflieger', name: 'Papierflieger', emoji: '✈️',
    description: 'Segelt alle durch denselben Himmel! Ringe geben Schub, Aufwind trägt dich hoch, Gewitterwolken bremsen. Wer am weitesten fliegt, gewinnt.',
    category: 'race', formats: ['ffa', 'highscore'], minPlayers: 1, maxPlayers: 12, durationSec: 45, fullscreen: true, netMode: 'parallel',
    controls: { kind: ['tap', 'keys'], hint: 'Halten = steigen, loslassen = Sturzflug für Tempo. Flieg durch die Ringe und meide Gewitterwolken!', keyboardHint: 'Leertaste halten = steigen, loslassen = Sturzflug' },
    theme: { bg: '#A6DAF7', accent: '#F285A8' }, music: { bpm: 118, mood: 'epic' },
  },
  createHost: () => new FlyHost(),
  createClient: () => new FlyClient(),
};
export default papierflieger;
