// Wackel-Turm: stack swinging blocks as precisely as possible. 'parallel': every device simulates its own tower from the same
// seeded levels; the client reports the cumulative list of drop times and the host re-simulates the tower (height = result).

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { Rng } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { StackerGame, makeLevels, planDrop } from './logic';
import { TowerClient } from './client';

export class TowerHost implements HostGame {
  game!: StackerGame;
  private ctx!: HostCtx;
  private botRng!: Rng;
  private startAt = 0;
  private started = false;

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new StackerGame(ctx.players.map((p) => p.id), ctx.durationSec * 1000, makeLevels(ctx.rng, ctx.speed, undefined, ctx.difficulty));
    this.botRng = forkRng(ctx.seed, 'bots');
  }
  start(): void { this.started = true; this.startAt = this.ctx.now(); }
  private rel(): number { return this.ctx.now() - this.startAt; }

  /** Input: `{ d: [t1, t2, ...] }` = cumulative drop times in ms since the start. Only new, legal entries are replayed. */
  input(playerId: PlayerId, input: unknown): void {
    if (!this.started) return;
    this.game.apply(playerId, input, this.rel());
  }
  update(): void { /* clock driven */ }
  snapshot(): unknown { return this.game.snapshot(); }

  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null {
    const s = this.game.st[playerId];
    if (!s || !this.started || s.tower.over) return null;
    if (s.plan < 0) {
      const p = planDrop(s.tower, this.game.levels, this.botRng, difficulty);
      s.plan = p > this.game.durationMs ? Infinity : p;
    }
    if (this.rel() < s.plan) return null;
    const out = { d: [...s.drops, s.plan] };
    s.plan = -1;
    return out;
  }
  isOver(): boolean { return this.started && (this.rel() >= this.game.durationMs || this.game.allDone()); }
  result(): Ranking { return this.game.result(); }
}

const wackelTurm: GameModule = {
  meta: {
    id: 'wackel-turm',
    name: 'Wackel-Turm',
    emoji: '🏗️',
    description: 'Stapele die schwingenden Blöcke so genau wie möglich. Überstehendes fällt ab – wer am höchsten baut, gewinnt!',
    category: 'action',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 60,
    fullscreen: true, netMode: 'parallel',
    controls: { kind: ['tap', 'keys'], hint: 'Tippe, wenn der Block genau über dem Turm schwebt', keyboardHint: 'Leertaste oder Klick' },
    theme: { bg: '#1c1f4a', accent: '#FFB46E' },
    music: { bpm: 104, mood: 'tense' },
  },
  createHost: () => new TowerHost(),
  createClient: () => new TowerClient(),
};

export default wackelTurm;
