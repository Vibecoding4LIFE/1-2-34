// Kartrennen: top-down kart racing, 'shared' world simulated on the host at 30 Hz. Clients send steering/drift/item inputs only when they
// change; the host decides physics, pickups, item effects and ranking and broadcasts compact snapshots (~6 numbers per kart).

import type { GameModule, HostCtx, HostGame } from '../../core/game-api';
import { forkRng } from '../../core/rng';
import type { PlayerId, Ranking } from '../../core/types';
import { KartRace, parseInput, speedFactor, spinTime } from './logic';
import { TRACKS } from './tracks';
import { KartClient } from './client';

export class KartHost implements HostGame {
  race!: KartRace;
  private running = false;

  init(ctx: HostCtx): void {
    // the first two draws are shared with the clients: track and item box layout
    const trackIdx = ctx.rng.int(0, TRACKS.length - 1);
    const laps = ctx.durationSec >= 50 ? 3 : 2;
    const cd = 0.15; // the call "Auf die Plätze, fertig, LOS!" already ran (ui/start-call.ts)
    this.race = new KartRace(ctx.players.map((p) => p.id), ctx.players.map((p) => p.isBot), trackIdx, laps, ctx.durationSec, ctx.rng, forkRng(ctx.seed, 'items'), forkRng(ctx.seed, 'bots'), cd, speedFactor(ctx.speed, ctx.difficulty), spinTime(ctx.difficulty));
  }
  start(): void { this.running = true; }

  /** Input: `{ s: -4..4, d: 0|1, u: counter }` – steering step, drift held, item-use press counter. */
  input(playerId: PlayerId, input: unknown): void {
    if (!this.running) return;
    const i = parseInput(input), idx = this.race.ids.indexOf(playerId);
    if (i && idx >= 0) this.race.setInput(idx, i);
  }
  update(dt: number): void { if (this.running) this.race.update(dt); }
  snapshot(): unknown { return this.race.snapshot(); }
  botInput(playerId: PlayerId, difficulty: 1 | 2 | 3): unknown | null {
    if (!this.running) return null;
    return this.race.bot(playerId, difficulty);
  }
  isOver(): boolean { return this.running && this.race.over; }
  result(): Ranking { return this.race.result(); }
}

const kartSprint: GameModule = {
  meta: {
    id: 'kart-sprint',
    name: 'Kartrennen',
    emoji: '🏎️',
    description: 'Rase 3 Runden über kurze Strecken. Drifte für kleine Boosts und nutze Turbo, Bananen und Schilde!',
    category: 'race',
    formats: ['ffa', 'highscore'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 80,
    fullscreen: true, netMode: 'shared',
    controls: {
      kind: ['joystick', 'buttons', 'keys'],
      buttons: [{ id: 'drift', label: 'Drift' }, { id: 'item', label: 'Item' }],
      hint: 'Joystick lenkt, Gas gibt dein Kart automatisch. Drift halten und lenken = kleiner Boost beim Loslassen!',
      keyboardHint: 'Pfeile/WASD lenken, Leertaste Drift, Shift Item',
    },
    theme: { bg: '#1b2a41', accent: '#F58E84' },
    music: { bpm: 150, mood: 'hype' },
  },
  createHost: () => new KartHost(),
  createClient: () => new KartClient(),
};

export default kartSprint;
