import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
  id: 'eis-hockey',
  name: 'Eishockey',
  emoji: '🏒',
  description: 'Rutschiges Eishockey im Team: bis 6 gegen 6! Schieß den Puck ins gegnerische Tor.',
  category: 'arena',
  formats: ['team'],
  minPlayers: 2,
  maxPlayers: 12,
  durationSec: 75,
  fullscreen: true, netMode: 'shared',
  controls: {
    kind: ['joystick', 'buttons', 'keys'],
    aim: true,
    buttons: [{ id: 'a', label: '🏒' }],
    hint: 'Links gleiten, rechts zielen: ziehen, loslassen, Schuss! Der Puck muss nah bei dir sein.',
    keyboardHint: 'Pfeile/WASD, Leertaste = Schuss',
  },
  theme: { bg: '#0d2b4d', accent: '#A6DAF7' },
  music: { bpm: 140, mood: 'hype' },
};
