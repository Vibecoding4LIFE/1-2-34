// First-start tutorial: 5 short cards (code/link, ready, controls, scoring, finale), skippable, shown once.
// Auto-advances every 10 s (worst case 50 s); tap "Weiter" to go faster.
import { loadJson, saveJson } from '../core/storage';
import { t } from '../i18n';
import { h } from './dom';
import { btn } from './kit';

const KEY = 'tutorial-done';
const CARDS = [
  { e: '🔗', k: 'tut.1' }, { e: '✅', k: 'tut.2' }, { e: '👆', k: 'tut.3' }, { e: '⭐', k: 'tut.4' }, { e: '🏆', k: 'tut.5' },
];
const STEP_MS = 10_000;

export const tutorialSeen = (): boolean => loadJson<boolean>(KEY, false) === true;
export const markTutorialSeen = (): void => { saveJson(KEY, true); };

/** Show the tutorial unless already seen (or `force`). Automated browsers (webdriver) skip it so tests are not blocked. */
export function maybeShowTutorial(root: HTMLElement, force = false, onClose?: () => void): void {
  if (!force && (tutorialSeen() || navigator.webdriver)) return;
  let i = 0;
  let timer = 0;
  const dots = h('div', { class: 'tut-dots', 'aria-hidden': 'true' }, CARDS.map(() => h('i')));
  const emoji = h('div', { class: 'tut-e', 'aria-hidden': 'true' });
  const title = h('h2');
  const text = h('p');
  const bar = h('div', { class: 'tut-timer', 'aria-hidden': 'true' }, h('i'));
  const next = btn('', { kind: 'pink', class: 'big', onClick: () => go(i + 1) });
  const skip = btn(t('tut.skip'), { kind: 'ghost', onClick: () => close() });
  const card = h('div', { class: 'tut-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('tut.title') }, emoji, title, text, dots, bar, h('div', { class: 'tut-btns' }, skip, next));
  const back = h('div', { class: 'tut-back' }, card);
  function show() {
    const c = CARDS[i];
    emoji.textContent = c.e; title.textContent = t(`${c.k}.t`); text.textContent = t(`${c.k}.x`);
    next.querySelector('.btn-label')!.textContent = i === CARDS.length - 1 ? t('tut.go') : t('tut.next');
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    const fill = bar.firstElementChild as HTMLElement;
    fill.style.transition = 'none'; fill.style.width = '0%'; void fill.offsetWidth;
    fill.style.transition = `width ${STEP_MS}ms linear`; fill.style.width = '100%';
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    clearTimeout(timer);
    timer = window.setTimeout(() => go(i + 1), STEP_MS);
  }
  function go(n: number) { if (n >= CARDS.length) return close(); i = n; show(); }
  function close() { clearTimeout(timer); markTutorialSeen(); back.classList.add('out'); setTimeout(() => back.remove(), 220); onClose?.(); }
  root.appendChild(back);
  show();
  next.focus();
}
