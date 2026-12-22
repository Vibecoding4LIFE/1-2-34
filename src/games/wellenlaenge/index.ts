// Auf einer Wellenlänge – one word, one scale, many pointers. The target is a real secret: drawn from crypto on the host.
import type { GameMeta } from '../../core/game-api';
import { blattModule, secretSeed } from '../_arena/blatt';
import { WelleClient } from './client';
import { WelleGame } from './logic';
export const meta: GameMeta = {
  id: 'wellenlaenge', name: 'Auf einer Wellenlänge', emoji: '📻',
  description: 'Einer sieht eine geheime Stelle zwischen zwei Wörtern und sagt laut ein Wort. Alle anderen stellen den Zeiger darauf.',
  category: 'creative', formats: ['ffa'], minPlayers: 3, maxPlayers: 12, durationSec: 150, fullscreen: true, netMode: 'shared',
  controls: { kind: ['choice', 'keys'], hint: 'Redet miteinander! Zieh den Zeiger mit dem Finger und drück „Fertig“. Keine Idee? Dann zeig ein Beispielwort.', keyboardHint: 'Pfeile und Leertaste' },
  theme: { bg: '#CFEAF9', accent: '#B79BEA' }, music: { bpm: 84, mood: 'chill' },
};
export default blattModule(meta, (c, ids) => new WelleGame(ids, c.durationSec, c.speed, c.seed, c.difficulty, secretSeed()), () => new WelleClient());
