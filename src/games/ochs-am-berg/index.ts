// Ochs am Berg – red light, green light with a changing ox. 'shared': the host owns the track, phones send "finger down / tap".
import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { GRACE_S, OchsGame } from './logic';
import { OchsClient } from './client';

export class OchsHost implements HostGame {
  game!: OchsGame;
  private ctx!: HostCtx; private running = false; private sent = -1;
  init(ctx: HostCtx): void {
    this.ctx = ctx; // slow relay: snapshots arrive late, so everybody gets more time to stop
    this.game = new OchsGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.seed, ctx.difficulty, GRACE_S + (ctx.snapshotHz < 8 ? 0.25 : 0));
  }
  start(): void { this.running = true; }
  input(playerId: PlayerId, input: unknown): void { if (this.running) this.game.input(playerId, input); }
  update(dt: number): void {
    if (!this.running) return;
    this.game.update(dt);
    // the turn is what counts: tell everyone at once instead of waiting for the next snapshot
    if (this.game.phaseN !== this.sent) { this.sent = this.game.phaseN; this.ctx.broadcast({ p: this.game.phase, n: this.game.phaseN, o: this.game.ox, w: this.game.winner }); }
  }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
}

const ochs: GameModule = {
  meta: {
    id: 'ochs-am-berg', name: 'Ochs am Berg', emoji: '🐂',
    description: 'Schleicht zum Ochsen, aber bleibt stehen, wenn er sich umdreht! Wer ihn zuerst antippt, wird selbst der Ochse.',
    category: 'race', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 45, fullscreen: true, netMode: 'shared',
    controls: { kind: ['tap'], hint: 'Halten = schleichen, loslassen = stehen. Bei „34!“ schaut der Ochse. Als Ochse: Tippen = umdrehen.', keyboardHint: 'Leertaste halten' },
    theme: { bg: '#CBE7C9', accent: '#FFB46E' }, music: { bpm: 104, mood: 'tense' },
  },
  createHost: () => new OchsHost(),
  createClient: () => new OchsClient(),
};
export default ochs;
