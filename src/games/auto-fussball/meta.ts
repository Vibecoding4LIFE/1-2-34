import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
  id: 'auto-fussball',
  name: 'Auto-Fußball',
  emoji: '⚽',
  description: 'Kleine Autos schieben einen Riesenball ins gegnerische Tor. Zwei Teams, Turbo-Boost und Tor-Jubel!',
  category: 'arena',
  formats: ['team'],
  minPlayers: 2,
  maxPlayers: 12,
  durationSec: 75,
  fullscreen: true, netMode: 'shared',
  controls: {
    kind: ['joystick', 'buttons', 'keys'],
    buttons: [{ id: 'a', label: '🚀' }],
    hint: 'Stick = Richtung (Gas ist automatisch), 🚀 = Turbo (kurze Pause).',
    keyboardHint: 'Pfeile/WASD, Leertaste = Turbo',
  },
  theme: { bg: '#0f3d1f', accent: '#A8E6BC' },
  music: { bpm: 150, mood: 'epic' },
};
