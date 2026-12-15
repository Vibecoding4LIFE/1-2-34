import type { GameMeta } from '../../core/game-api';

export const meta: GameMeta = {
    id: 'koenigsteich',
    name: 'Königsteich',
    emoji: '🧊',
    description: 'Schubs deine Gegner von der schrumpfenden Eisscholle! Wer runterfällt, spukt als Eisgeist weiter.',
    category: 'arena',
    formats: ['ffa'],
    minPlayers: 2,
    maxPlayers: 12,
    durationSec: 60,
    netMode: 'shared',
    controls: {
      kind: ['joystick', 'buttons', 'keys'],
      buttons: [{ id: 'a', label: '💨' }],
      hint: 'Stick = rutschen, 💨 = Rempler (kurze Pause). Bleib auf dem Eis!',
      keyboardHint: 'Pfeile/WASD, Leertaste = Rempler',
    },
    theme: { bg: '#0b2a4a', accent: '#7fdcff' },
    music: { bpm: 118, mood: 'tense' },
  };
