// "Auf die Plätze ... Fertig ... LOS!" on top of the last moments of the preview. At LOS the game is already there and starts in that very moment.
import { audio } from '../audio';
import { t } from '../i18n';
import { vibrate } from './device';
import { h } from './dom';
import { foldTitle, HEAD } from './falttext';

/** Length of the call; the host adds it to the preview (PHASE_MS.intro). */
export const CALL_MS = 2400;
const GO_MS = 1100;

export interface StartCall { tick(remainingMs: number): void; go(): void; cancel(): void }
export function createStartCall(): StartCall {
  const word = h('b');
  const el = h('div', { class: 'ruf', role: 'status' }, h('i', { 'aria-hidden': 'true' }), word);
  let step = 0, done = false;
  const say = (n: 1 | 2 | 3): void => {
    if (step === n) return;
    step = n;
    if (!el.isConnected) document.getElementById('overlay')?.append(el);
    word.replaceChildren(foldTitle('b', t(`ruf.${n}`), Math.min(n === 3 ? 150 : 74, window.innerHeight * (n === 3 ? 0.3 : 0.15), window.innerWidth * (n === 3 ? 0.16 : 0.062)), n === 1 ? HEAD.orange : n === 2 ? HEAD.rot : HEAD.gruen));
    el.className = `ruf r${n}`; void el.offsetWidth; el.classList.add('an');
    if (n < 3) { audio.sfx('countdown', { pitch: 0.9 + n * 0.12 }); vibrate(30); } else { audio.sfx('go'); vibrate([60, 40, 120]); }
  };
  return {
    tick(rem) { if (!done && rem > 0 && rem <= CALL_MS) say(rem > CALL_MS / 2 ? 1 : 2); },
    go() { if (done) return; done = true; say(3); setTimeout(() => el.remove(), GO_MS); },
    cancel() { done = true; el.remove(); },
  };
}
