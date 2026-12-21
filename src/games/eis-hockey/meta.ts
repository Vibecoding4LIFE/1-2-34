import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
  id: 'eis-hockey',
  name: 'Eis-Hockey',
  emoji: '🏒',
  description: 'Rutschiges Mini-Hockey im Team: bis 6 gegen 6! Schieß den Puck ins gegnerische Tor.',
  category: 'arena',
  formats: ['team'],
  minPlayers: 2,
  maxPlayers: 12,
  durationSec: 75,
  fullscreen: true, netMode: 'shared',
  controls: {
    kind: ['joystick', 'buttons', 'keys'],
    buttons: [{ id: 'a', label: '🏒' }],
    hint: 'Stick = gleiten, 🏒 = Schuss in Stick-Richtung, wenn der Puck nah ist.',
    keyboardHint: 'Pfeile/WASD, Leertaste = Schuss',
  },
  theme: { bg: '#0d2b4d', accent: '#A6DAF7' },
  music: { bpm: 140, mood: 'hype' },
};
