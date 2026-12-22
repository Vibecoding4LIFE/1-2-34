// Der Spion weiß nichts – a talking game. Place and spy are real secrets: drawn from crypto on the host, mailed one by one.
import type { GameMeta } from '../../core/game-api';
import { blattModule, secretSeed } from '../_arena/blatt';
import { SpionClient } from './client';
import { SpionGame } from './logic';
export const meta: GameMeta = {
  id: 'spion', name: 'Der Spion weiß nichts', emoji: '🕵️',
  description: 'Alle kennen den Ort, nur der Spion nicht. Stellt euch Fragen, findet ihn heraus, bevor er den Ort errät!',
  category: 'brain', formats: ['ffa'], minPlayers: 4, maxPlayers: 12, durationSec: 240, fullscreen: true, netMode: 'shared',
  controls: { kind: ['choice', 'keys'], hint: 'Redet miteinander! Halte deine Karte gedrückt, um den Ort zu sehen. Antworte so, dass der Spion nichts merkt.', keyboardHint: 'Leertaste: Karte, Enter: weiter' },
  theme: { bg: '#DCD3F5', accent: '#F9BDD0' }, music: { bpm: 76, mood: 'chill' },
};
export default blattModule(meta, (c, ids) => new SpionGame(ids, c.durationSec, c.speed, c.seed, c.difficulty, secretSeed()), () => new SpionClient());
