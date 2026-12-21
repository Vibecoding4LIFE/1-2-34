// Lügen-Detektiv: each round one player (Erzähler) secretly learns whether the shown statement is TRUE or a LIE
// (sendTo, never in a snapshot). Everyone else votes Wahr/Gelogen; the narrator may add a preset reaction.
// Inputs: { k:'v', r, a:0|1 } vote · { k:'rx', r, i } reaction · { k:'need', r } (narrator lost the secret).
// Events (sendTo narrator): { k:'s', r, v:0|1 }.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { createRng, forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { LuegenGame } from './logic';
import { LuegenClient } from './client';

/** Host-only entropy. NOT derived from ctx.seed (every client knows that one). */
function secretSeed(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export class LuegenHost implements HostGame {
  game!: LuegenGame;
  private ctx!: HostCtx;
  private running = false;
  private human = new Set<PlayerId>();
  private sentRound = -1;

  constructor(private readonly fixedSecret?: number) {}

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.human = new Set(ctx.players.filter((p) => !p.isBot).map((p) => p.id));
    this.game = new LuegenGame(ctx.players.map((p) => p.id), ctx.durationSec, ctx.speed, forkRng(ctx.seed, 'luegen-order'), createRng(this.fixedSecret ?? secretSeed()), ctx.seed, undefined, ctx.difficulty);
  }

  start(): void { this.running = true; this.tellNarrator(); }

  private tellNarrator(): void {
    const g = this.game;
    if (g.over) return;
    this.sentRound = g.round;
    if (this.human.has(g.narrator)) this.ctx.sendTo(g.narrator, { k: 's', r: g.round, v: g.truth ? 1 : 0 });
  }

  input(playerId: PlayerId, input: unknown): void {
    if (!this.running) return;
    const k = (input as { k?: unknown } | null)?.k;
    const g = this.game;
    if (k === 'v') g.vote(playerId, input);
    else if (k === 'rx') g.react(playerId, input);
    else if (k === 'need') { if (playerId === g.narrator && this.human.has(playerId) && !g.over) this.ctx.sendTo(playerId, { k: 's', r: g.round, v: g.truth ? 1 : 0 }); }
  }

  update(dt: number): void {
    if (!this.running) return;
    this.game.update(dt);
    if (this.game.round !== this.sentRound) this.tellNarrator();
  }

  snapshot(): unknown {
    const g = this.game;
    const idx = (id: PlayerId) => g.ids.indexOf(id);
    const s: Record<string, unknown> = {
      r: g.round, n: g.rounds, ph: g.phase === 'read' ? 0 : g.phase === 'vote' ? 1 : g.phase === 'reveal' ? 2 : 3,
      t: Math.max(0, Math.round((g.phaseLen - g.t) * 10) / 10), nar: idx(g.narrator), x: g.shown, rx: g.reaction, vc: g.votes.size, vt: g.voters.length,
      s: g.ids.map((id) => g.scores[id]),
    };
    if (g.phase === 'reveal' || g.phase === 'done') {
      const rv = g.revealInfo();
      s.tr = g.truth ? 1 : 0; s.tx = g.trueText; s.ok = rv.ok.map(idx); s.no = rv.no.map(idx); s.g = g.ids.map((id) => rv.gain[id] ?? 0);
    }
    return s;
  }

  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.running && (this.game.over || this.game.elapsed >= this.ctx.durationSec + 2); }
  result(): Ranking { return this.game.result(); }
}

const luegenDetektiv: GameModule = {
  meta: {
    id: 'luegen-detektiv',
    name: 'Lügen-Detektiv',
    emoji: '🕵️',
    description: 'Der Erzähler weiß heimlich, ob seine Aussage stimmt. Alle anderen stimmen ab: Wahr oder gelogen?',
    category: 'brain',
    formats: ['ffa'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 90,
    netMode: 'shared',
    controls: { kind: ['tap', 'choice'], hint: 'Wahr oder gelogen? Tippe deine Wahl.', keyboardHint: 'W = wahr, G = gelogen' },
    theme: { bg: '#2b1b3d', accent: '#FFB46E' },
    music: { bpm: 100, mood: 'tense' },
  },
  createHost: () => new LuegenHost(),
  createClient: () => new LuegenClient(),
};

export default luegenDetektiv;
