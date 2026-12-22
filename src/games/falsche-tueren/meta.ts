import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'falsche-tueren', name: 'Falsche Türen', emoji: '🚪',
  description: 'Viele Türen sind nur gemalt. Bonk! Renn durch die echten, schau dir ab, wo die anderen durchkommen, und sei zuerst im Ziel.',
  category: 'race', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 45, fullscreen: true, netMode: 'shared',
  controls: { kind: ['joystick', 'buttons', 'keys'], buttons: [{ id: 'a', label: 'Schubs' }], hint: 'Stick = rennen, Schubs = andere wegstoßen. Leuchtet eine Tür kurz auf, ist sie echt!', keyboardHint: 'Pfeile/WASD, Leertaste = schubsen' },
  theme: { bg: '#FBE2BE', accent: '#7DBDF0' }, music: { bpm: 132, mood: 'hype' },
};
