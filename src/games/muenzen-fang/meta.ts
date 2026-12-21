import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
  id: 'muenzen-fang',
  name: 'Münzen-Fang',
  emoji: '🪙',
  description: 'Sammle Münzen, warte auf den Goldregen und hol dir die Krone: Wer sie trägt, bekommt ständig Münzen. Mit dem Rempler klaust du sie!',
  category: 'arena',
  formats: ['ffa', 'highscore'],
  minPlayers: 2,
  maxPlayers: 12,
  durationSec: 60,
  fullscreen: true, netMode: 'shared',
  controls: {
    kind: ['joystick', 'buttons', 'keys'],
    buttons: [{ id: 'a', label: '💨' }],
    hint: 'Stick = laufen, 💨 = Rempler: klaut 3 Münzen und die Krone.',
    keyboardHint: 'Pfeile/WASD, Leertaste = Rempler',
  },
  theme: { bg: '#2a1650', accent: '#FFD95E' },
  music: { bpm: 132, mood: 'funky' },
};
