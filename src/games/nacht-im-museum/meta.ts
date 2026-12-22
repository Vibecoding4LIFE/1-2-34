import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'nacht-im-museum', name: 'Nacht im Museum', emoji: '🔦',
  description: 'Diebe klauen im Dunkeln das Gold und verkleiden sich als Kiste. Der Wächter sucht mit der Taschenlampe. Jede Runde ein neuer Wächter!',
  category: 'arena', formats: ['ffa'], minPlayers: 3, maxPlayers: 12, durationSec: 100, fullscreen: true, netMode: 'shared',
  controls: { kind: ['joystick', 'buttons', 'keys'], buttons: [{ id: 'a', label: 'Trick' }], hint: 'Dieb: Knopf = als Ding verkleiden, dann stillhalten. Wächter: Knopf = Ding vor dir packen. Käfig berühren befreit alle!', keyboardHint: 'Pfeile/WASD, Leertaste = Trick' },
  theme: { bg: '#B79BEA', accent: '#FFD95E' }, music: { bpm: 96, mood: 'tense' },
};
