import type { ControlLayout } from '../../core/game-api';

export const layout: ControlLayout = {
  kind: ['joystick', 'buttons', 'keys'],
  buttons: [{ id: 'a', label: 'Boost' }],
  hint: 'Stick = lenken, Boost gedrückt halten = schneller. Fahr nicht in andere Würmer oder den Rand!',
  keyboardHint: 'Pfeile/WASD, Leertaste halten = Boost',
};
