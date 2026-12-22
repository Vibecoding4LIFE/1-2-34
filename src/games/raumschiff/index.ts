// Raumschiff in Panik – shout orders, own real controls, punish the sleepyhead. The host flies the ship.
import type { GameMeta } from '../../core/game-api';
import { blattModule } from '../_arena/blatt';
import { RaumClient } from './client';
import { RaumGame } from './logic';
export const meta: GameMeta = {
  id: 'raumschiff', name: 'Raumschiff in Panik', emoji: '🚀',
  description: 'Jeder hat andere Knöpfe und sieht Befehle für die anderen. Ruft laut, bringt das Schiff ans Ziel und bestraft, wer patzt!',
  category: 'action', formats: ['ffa'], minPlayers: 2, maxPlayers: 8, durationSec: 110, fullscreen: true, netMode: 'shared',
  controls: { kind: ['tap', 'keys'], hint: 'Lies deinen Befehl laut vor. Drück deine Knöpfe, wenn jemand sie ruft. Schub macht schnell, aber heiß!', keyboardHint: 'Tasten 1 bis 9' },
  theme: { bg: '#C9BCEB', accent: '#FFB46E' }, music: { bpm: 138, mood: 'tense' },
};
export default blattModule(meta, (c, ids) => new RaumGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new RaumClient());
