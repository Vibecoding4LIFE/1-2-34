// Was faltet sich da? – recognise the picture while it unfolds. The host keeps time and points.
import type { GameMeta } from '../../core/game-api';
import { blattModule } from '../_arena/blatt';
import { FaltClient } from './client';
import { FaltGame } from './logic';
export const meta: GameMeta = {
  id: 'faltet-sich', name: 'Was faltet sich da?', emoji: '📄',
  description: 'Ein Bild faltet sich langsam auf. Wer es früher erkennt, bekommt mehr Punkte. Aber du hast nur einen Versuch!',
  category: 'brain', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 75, fullscreen: true, netMode: 'shared',
  controls: { kind: ['choice', 'keys'], hint: 'Tippe den richtigen Namen an. Früh raten bringt mehr, falsch raten bringt nichts.', keyboardHint: 'Tasten 1 bis 4' },
  theme: { bg: '#FBE2BE', accent: '#B79BEA' }, music: { bpm: 112, mood: 'funky' },
};
export default blattModule(meta, (c, ids) => new FaltGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new FaltClient());
