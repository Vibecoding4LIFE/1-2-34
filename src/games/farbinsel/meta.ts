import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'farbinsel', name: 'Farbinsel', emoji: '🏝️',
  description: 'Die Fahne ruft eine Farbe, alle anderen Inseln versinken! Renn los, halt dich fest und schubs die anderen ins Wasser.',
  category: 'arena', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 60, fullscreen: true, netMode: 'shared',
  controls: { kind: ['joystick', 'buttons', 'keys'], buttons: [{ id: 'a', label: 'Schubs' }], hint: 'Stick = laufen, Schubs = alle um dich wegstoßen. Aufpassen: Manchmal heißt es NICHT!', keyboardHint: 'Pfeile/WASD, Leertaste = schubsen' },
  theme: { bg: '#A6DAF7', accent: '#F285A8' }, music: { bpm: 122, mood: 'funky' },
};
