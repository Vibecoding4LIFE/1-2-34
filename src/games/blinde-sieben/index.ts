// Blinde 7 Sekunden – stop an invisible clock. Every phone measures itself on the shared clock, the host checks the arrival.
import type { GameMeta } from '../../core/game-api';
import { blattModule } from '../_arena/blatt';
import { SiebenClient } from './client';
import { SiebenGame } from './logic';
export const meta: GameMeta = {
  id: 'blinde-sieben', name: 'Blinde 7 Sekunden', emoji: '⏱️',
  description: 'Die Uhr läuft los und verschwindet. Drück genau bei 7,00! Später kommen andere Zeiten und fiese Ablenkung.',
  category: 'action', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 60, fullscreen: true, netMode: 'shared',
  controls: { kind: ['tap', 'keys'], hint: 'Zähl im Kopf weiter, wenn die Uhr verschwindet, und tippe im richtigen Moment irgendwohin.', keyboardHint: 'Leertaste' },
  theme: { bg: '#D8CCF3', accent: '#FFD95E' }, music: { bpm: 80, mood: 'chill' },
};
export default blattModule(meta, (c, ids) => new SiebenGame(ids, c.durationSec, c.speed, c.seed, c.difficulty, c.now), () => new SiebenClient());
