// Wortblitz: everyone gets the same 9-10 letters (seeded). Build words from tiles; the host validates every word
// against the embedded German list. Words found by several players score less. After the play time a short reveal
// shows who found what. Inputs: { w: 'WORT' } (reliable, one per word). Events: { k:'no', w } (reject, to sender),
// { k:'rev', w:[[...]] } (reveal, broadcast).

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { WortblitzGame } from './logic';
import { minLen, setupWordsLocal } from './local';
import { WortblitzClient } from './client';

/** Reveal time at the end of the game (seconds); shorter in practice rounds. */
export function revealSec(durationSec: number): number { return durationSec >= 30 ? 8 : 2; }

export class WortblitzHost implements HostGame {
  game!: WortblitzGame;
  private ctx!: HostCtx;
  private running = false;
  private revealSent = 0;
  private snapN = 0;
  private human = new Set<PlayerId>();

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    const { dict, set } = setupWordsLocal(ctx);
    const play = ctx.durationSec - revealSec(ctx.durationSec);
    this.game = new WortblitzGame(ctx.players.map((p) => p.id), set.letters, dict, play, ctx.seed, minLen(ctx.difficulty));
    this.human = new Set(ctx.players.filter((p) => !p.isBot).map((p) => p.id));
  }

  start(): void { this.running = true; }

  input(playerId: PlayerId, input: unknown): void {
    if (!this.running) return;
    const r = this.game.submit(playerId, input);
    if (r !== 'ok' && r !== 'player' && this.human.has(playerId)) {
      const w = (input as { w?: unknown } | null)?.w;
      this.ctx.sendTo(playerId, { k: 'no', w: typeof w === 'string' ? w.slice(0, 12) : '', r });
    }
  }

  update(dt: number): void {
    if (!this.running) return;
    this.game.update(dt);
    if (this.game.closed) {
      const since = this.game.elapsed - this.game.playSec;
      if (this.revealSent === 0) { this.revealSent = 1; this.ctx.broadcast({ k: 'rev', w: this.game.reveal() }); }
      else if (this.revealSent === 1 && since > 1.5) { this.revealSent = 2; this.ctx.broadcast({ k: 'rev', w: this.game.reveal() }); }
    }
  }

  snapshot(): unknown {
    const g = this.game;
    const left = Math.max(0, g.playSec - g.elapsed);
    const s: { c: number[]; l: number; p: 0 | 1; w?: string[][] } = { c: g.ids.map((id) => g.words.get(id)!.length), l: Math.round(left * 10) / 10, p: g.closed ? 1 : 0 };
    if (g.closed && this.snapN++ % 12 === 0) s.w = g.reveal();
    return s;
  }

  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null { return this.running ? this.game.bot(playerId, difficulty) : null; }
  isOver(): boolean { return this.running && this.game.elapsed >= this.ctx.durationSec; }
  result(): Ranking { return this.game.result(); }
}

const wortblitz: GameModule = {
  meta: {
    id: 'wortblitz',
    name: 'Wortblitz',
    emoji: '🔤',
    description: 'Alle haben dieselben Buchstaben. Bilde so viele Wörter wie möglich – Wörter, die nur du findest, zählen voll!',
    category: 'brain',
    formats: ['ffa', 'highscore'],
    minPlayers: 1,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'parallel',
    controls: { kind: ['tap', 'keys'], hint: 'Tippe Buchstaben, dann ✔ Senden', keyboardHint: 'Tippen, Enter = senden, Leertaste = mischen' },
    theme: { bg: '#1b2a49', accent: '#FFD95E' },
    music: { bpm: 126, mood: 'funky' },
  },
  createHost: () => new WortblitzHost(),
  createClient: () => new WortblitzClient(),
};

export default wortblitz;
