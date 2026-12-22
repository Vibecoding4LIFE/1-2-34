import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'minigolf', name: 'Minigolf für alle', emoji: '⛳',
  description: 'Alle schlagen gleichzeitig, und die Bälle stoßen sich an. Wer zuerst im Loch ist, bekommt die meisten Punkte.',
  category: 'action', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 110, fullscreen: true, netMode: 'shared',
  controls: { kind: ['tap', 'keys'], hint: 'Finger zurückziehen, zielen, loslassen. Je weiter, desto stärker. Sobald der Ball liegt, darfst du wieder.', keyboardHint: 'Pfeile drehen, Leertaste halten = Kraft' },
  theme: { bg: '#A8E6BC', accent: '#F58E84' }, music: { bpm: 108, mood: 'chill' },
};
