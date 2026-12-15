import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
  id: 'muenzen-fang',
  name: 'Münzen-Fang',
  emoji: '🪙',
  description: 'Sammle Münzen, schnapp dir Riesenmünzen und den Magneten. Mit dem Rempler lässt du andere ihre Münzen verlieren!',
  category: 'arena',
  formats: ['ffa', 'highscore'],
  minPlayers: 2,
  maxPlayers: 12,
  durationSec: 60,
  netMode: 'shared',
  controls: {
    kind: ['joystick', 'buttons', 'keys'],
    buttons: [{ id: 'a', label: '💨' }],
    hint: 'Stick = laufen, 💨 = Rempler: der Getroffene verliert 3 Münzen.',
    keyboardHint: 'Pfeile/WASD, Leertaste = Rempler',
  },
  theme: { bg: '#2a1650', accent: '#ffd23f' },
  music: { bpm: 132, mood: 'funky' },
};
