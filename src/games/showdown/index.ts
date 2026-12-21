// 1-2-34 Showdown – the finale. Four stages (1 Reaktion, 2 Merken, 3 Geschick, 4 Chaos), points by placement per stage.
// The lead puts 'showdown' last and doubles its points (settings.finalDouble); the game itself has no double-points logic.
// 'parallel' netMode: every stage is a per-player task on seeded content; the host validates cumulative/idempotent messages:
//   { k:'r', i, t } reaction tap, { k:'m', s:[..], t } memory attempt, { k:'g', n, p:[x,y,..] } position samples, { k:'c', a:[..], t } chaos answers.
// The reaction flash times and the memory sequence come from a host-only crypto secret, so nobody can pre-compute them.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { ShowdownClient } from './client';
import { ShowdownGame } from './logic';

function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class ShowdownHost implements HostGame {
  game!: ShowdownGame;
  private ctx!: HostCtx;
  constructor(private readonly fixedSecret?: number) {}
  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.game = new ShowdownGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, ctx.difficulty, ctx.seed, this.fixedSecret ?? secretSeed());
  }
  start(): void { this.game.start(this.ctx.now()); }
  input(playerId: PlayerId, input: unknown): void {
    const i = this.game.ids.indexOf(playerId);
    if (i >= 0) this.game.input(i, input, this.ctx.now());
  }
  update(): void {
    this.game.update(this.ctx.now());
    while (this.game.events.length) this.ctx.broadcast(this.game.events.shift());
  }
  snapshot(): unknown { return this.game.snapshot(this.ctx.now()); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null {
    const i = this.game.ids.indexOf(playerId);
    return i < 0 ? null : this.game.bot(i, difficulty, this.ctx.now());
  }
  isOver(): boolean { return this.game.isOver(this.ctx.now()); }
  extraTimeSec(): number { return this.game.extraSec(); }
  result(): Ranking { return this.game.result(); }
}

const showdown: GameModule = {
  meta: {
    id: 'showdown',
    name: '1-2-34 Showdown',
    emoji: '🏆',
    description: 'Das große Finale in vier Stufen: Reaktion, Merken, Geschick und Chaos. In jeder Stufe zählt dein Platz!',
    category: 'brain',
    formats: ['ffa'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 70,
    netMode: 'parallel',
    controls: { kind: ['tap', 'draw', 'choice'], hint: 'Vier Mini-Aufgaben: tippen, merken, Punkt führen, Chaos', keyboardHint: 'Leertaste, Tasten 1 bis 6, Maus ziehen' },
    theme: { bg: '#0d0a1f', accent: '#FFD95E' },
    music: { bpm: 132, mood: 'epic' },
  },
  createHost: () => new ShowdownHost(),
  createClient: () => new ShowdownClient(),
};

export default showdown;
