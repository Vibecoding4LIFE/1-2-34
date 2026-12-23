import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'papier-voelkerball', name: 'Völkerball', emoji: '🏐',
  description: 'Abwerfen, ausweichen, fangen! Wer getroffen wird, wechselt die Seite. Fängst du einen Ball, muss der Werfer zu dir rüber.',
  category: 'arena', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 60, fullscreen: true, netMode: 'shared',
  controls: { kind: ['joystick', 'buttons', 'keys'], aim: true, buttons: [{ id: 'a', label: 'Ball!' }], hint: 'Links laufen. Rechts mit Ball: zielen und loslassen. Rechts ohne Ball: tippen und fangen. Goldball zählt doppelt!', keyboardHint: 'Pfeile/WASD, Leertaste = werfen/fangen' },
  theme: { bg: '#FBE2BE', accent: '#F58E84' }, music: { bpm: 126, mood: 'hype' },
};
