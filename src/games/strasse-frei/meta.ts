import type { GameMeta } from '../../core/game-api';
export const meta: GameMeta = {
  id: 'strasse-frei', name: 'Straße frei!', emoji: '🚦',
  description: 'Hüpf über Straßen, Flüsse und Gleise. Von links schiebt die Walze! Wer am weitesten kommt, gewinnt.',
  category: 'race', formats: ['ffa'], minPlayers: 2, maxPlayers: 12, durationSec: 50, fullscreen: true, netMode: 'shared',
  controls: { kind: ['swipe', 'keys'], hint: 'Ein Wisch = ein Schritt, tippen = nach vorn. Du kannst andere weiterschieben! Schild, Wind und Uhr helfen dir.', keyboardHint: 'Pfeile/WASD' },
  theme: { bg: '#BFE8C4', accent: '#8F88A3' }, music: { bpm: 124, mood: 'funky' },
};
