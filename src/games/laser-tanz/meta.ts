import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'laser-tanz', name: 'Laser-Tanz', emoji: '✨',
  description: 'Tanz zwischen den Lichtstrahlen! Die Bühne schrumpft, die Muster werden schneller. Der Letzte auf der Bühne gewinnt.',
  category: 'arena', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 45, fullscreen: true, netMode: 'shared',
  controls: { kind: ['joystick', 'buttons', 'keys'], buttons: [{ id: 'a', label: 'Hüpf' }], hint: 'Stick = laufen, Hüpf = über einen Strahl springen (lange Pause). Blasse Linie = gleich brennt es!', keyboardHint: 'Pfeile/WASD, Leertaste = hüpfen' },
  theme: { bg: '#B79BEA', accent: '#FFD95E' }, music: { bpm: 128, mood: 'hype' },
};
