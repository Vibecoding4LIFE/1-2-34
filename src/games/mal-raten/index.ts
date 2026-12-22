// Malen und Raten: one player draws a secret word (3 options via sendTo), the others guess by typing. Guesses show up in a
// public chat (wrong ones as typed, a correct one only as "✓ erraten", never with the word). Strokes travel as small reliable batches:
// drawer -> host input { k:'st', r, s, c, w, a:[ints 0..500], f } -> validated, stored, broadcast to all with a version.
// Late/reconnecting players get a keyframe of all strokes inside the snapshot (small drawings: always, else every ~4 s).
// Inputs: st / un / clr (drawer), pick {r,i} (drawer), g {r,g} (guessers), need {r} (drawer lost the secret).
// Events: broadcast st/un/clr (+ v = drawing version); sendTo drawer o (options) / w (word); sendTo guesser ok / cl.

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { MalGame, cleanCustom } from './logic';
import { MalClient } from './client';

export class MalHost implements HostGame {
  game!: MalGame;
  private ctx!: HostCtx;
  private running = false;
  private human = new Set<PlayerId>();
  private seenRound = -1;
  private seenPhase = '';

  init(ctx: HostCtx): void {
    this.ctx = ctx;
    this.human = new Set(ctx.players.filter((p) => !p.isBot).map((p) => p.id));
    const bots = new Set(ctx.players.filter((p) => p.isBot).map((p) => p.id));
    // mock mode has no isBot flags on fake players; the framework still calls botInput for them
    this.game = new MalGame(ctx.players.map((p) => p.id), bots, ctx.durationSec, ctx.speed, ctx.difficulty, forkRng(ctx.seed, 'mal-order'), ctx.seed, cleanCustom(ctx.settings?.customWords));
  }

  start(): void { this.running = true; this.sync(); }

  private tell(id: PlayerId): void {
    const g = this.game;
    if (!this.human.has(id) || id !== g.drawer) return;
    if (g.phase === 'pick') this.ctx.sendTo(id, { k: 'o', r: g.round, o: g.options });
    else if (g.phase === 'draw') this.ctx.sendTo(id, { k: 'w', r: g.round, w: g.word });
  }

  private sync(): void {
    const g = this.game;
    if (g.round !== this.seenRound || g.phase !== this.seenPhase) { this.seenRound = g.round; this.seenPhase = g.phase; this.tell(g.drawer); }
  }

  input(playerId: PlayerId, input: unknown): void {
    if (!this.running) return;
    const g = this.game;
    const k = (input as { k?: unknown } | null)?.k;
    if (k === 'pick') { if (g.pick(playerId, input)) this.sync(); }
    else if (k === 'g') {
      const r = g.guess(playerId, input);
      if (r !== 'ignored') {
        const raw = (input as { g?: unknown }).g;
        const txt = typeof raw === 'string' ? raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '';
        const p = g.ids.indexOf(playerId);
        if (r === 'ok') this.ctx.broadcast({ k: 'chat', r: g.round, p, ok: 1 });
        else if (txt) this.ctx.broadcast({ k: 'chat', r: g.round, p, t: txt, cl: r === 'close' ? 1 : 0 });
      }
      if (r === 'ok' && this.human.has(playerId)) this.ctx.sendTo(playerId, { k: 'ok', r: g.round, p: g.lastGain?.pts ?? 0 });
      else if (r === 'close' && this.human.has(playerId)) this.ctx.sendTo(playerId, { k: 'cl', r: g.round });
    } else if (k === 'st' || k === 'un' || k === 'clr') {
      const op = g.drawOp(playerId, input);
      if (!op) return;
      if (op === 'st') { const m = input as { r: number; s: number; c: number; w: number; a: number[]; f?: number }; this.ctx.broadcast({ k: 'st', r: m.r, v: g.draw.ver, s: m.s, c: m.c, w: m.w, a: m.a, f: m.f === 1 ? 1 : 0 }); }
      else this.ctx.broadcast({ k: op, r: g.round, v: g.draw.ver });
    } else if (k === 'need') this.tell(playerId);
  }

  update(dt: number): void {
    if (!this.running) return;
    this.game.update(dt);
    this.sync();
  }

  snapshot(): unknown {
    const g = this.game;
    const s: Record<string, unknown> = {
      r: g.round, n: g.plan.rounds, ph: g.phase === 'pick' ? 0 : g.phase === 'draw' ? 1 : g.phase === 'reveal' ? 2 : 3,
      t: Math.max(0, Math.round((g.phaseLen - g.t) * 10) / 10), dr: g.ids.indexOf(g.drawer), h: g.hint, g: g.guessed.map((id) => g.ids.indexOf(id)),
      v: g.draw.ver, s: g.ids.map((id) => g.scores[id]),
    };
    if (g.phase === 'reveal' || g.phase === 'done') s.w = g.word;
    if ((g.phase === 'draw' || g.phase === 'reveal') && g.wantKeyframe()) s.kf = g.draw.keyframe();
    return s;
  }

  botInput(playerId: PlayerId): unknown | null { return this.running ? this.game.bot(playerId) : null; }
  isOver(): boolean { return this.running && (this.game.over || this.game.elapsed >= this.ctx.durationSec + 3); }
  result(): Ranking { return this.game.result(); }
}

const malRaten: GameModule = {
  meta: {
    id: 'mal-raten',
    name: 'Malen und Raten',
    emoji: '🎨',
    description: 'Einer zeichnet einen Begriff, die anderen raten. Schnelles Raten und gutes Zeichnen bringen Punkte!',
    category: 'creative',
    formats: ['ffa'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 120,
    netMode: 'shared',
    controls: { kind: ['draw', 'tap', 'keys'], hint: 'Zeichnen mit dem Finger oder Begriff eintippen und raten', keyboardHint: 'Enter = raten' },
    theme: { bg: '#10324a', accent: '#F58E84' },
    music: { bpm: 108, mood: 'chill' },
  },
  createHost: () => new MalHost(),
  createClient: () => new MalClient(),
};

export default malRaten;
