// Keks-Ritzer – scratch the shape out of the cookie without breaking it. The phone judges, the host checks the tempo.
import type { GameMeta } from '../../core/game-api';
import { blattModule } from '../_arena/blatt';
import { KeksClient } from './client';
import { KeksGame } from './logic';
export const meta: GameMeta = {
  id: 'keks-ritzer', name: 'Keks-Ritzer', emoji: '🍪',
  description: 'Ritze die Form aus dem Keks. Zu schnell oder daneben gibt einen Riss, drei Risse und er zerbricht.',
  category: 'action', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 50, fullscreen: true, netMode: 'parallel',
  controls: { kind: ['draw', 'keys'], hint: 'Zieh die Nadel langsam der Linie nach. Du kannst überall auf dem Bildschirm ziehen, der Finger verdeckt nichts.', keyboardHint: 'Pfeiltasten' },
  theme: { bg: '#F9D9E2', accent: '#E3B778' }, music: { bpm: 92, mood: 'tense' },
};
export default blattModule(meta, (c, ids) => new KeksGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new KeksClient());
