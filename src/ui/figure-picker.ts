// Picker for the origami figure: animal (12) and colour (12). A look (animal + skin) that another player already wears is locked.
import type { Profile } from '../core/types';
import { AVATAR_COLORS } from '../core/defaults';
import { SHAPE_COUNT, SHAPES, figureOf, freeLook, lookKey } from '../core/figure';
import { audio } from '../audio';
import { t } from '../i18n';
import { h } from './dom';
import { avatar } from './kit';

export interface FigureValue { shape: number; face: number; color: string; acc: number }
export interface FigurePicker { el: HTMLElement; value(): FigureValue; set(v: FigureValue): void; setTaken(taken: ReadonlySet<string>): void }

const NAMES = ['Hase', 'Fuchs', 'Bär', 'Katze', 'Frosch', 'Panda', 'Pinguin', 'Dino', 'Elefant', 'Löwe', 'Einhorn', 'Koala'];

export function createFigurePicker(initial: Pick<Profile, 'emoji' | 'color'> & Partial<Pick<Profile, 'shape' | 'face' | 'acc'>>, taken: ReadonlySet<string>, onChange: (v: FigureValue) => void): FigurePicker {
  const f0 = figureOf(initial);
  const v: FigureValue = { shape: f0.shape, face: 0, color: AVATAR_COLORS.includes(initial.color) ? initial.color : AVATAR_COLORS[0], acc: -1 };
  let locked: ReadonlySet<string> = taken;
  const isTaken = (shape: number, color: string) => locked.has(lookKey(shape, color));
  const animalBtns: HTMLButtonElement[] = [], skinBtns: HTMLButtonElement[] = [];
  const reject = (b: HTMLButtonElement) => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); audio.sfx('error'); };
  for (let s = 0; s < SHAPE_COUNT; s++) {
    const b = h('button', { type: 'button', class: 'pick-f', 'aria-label': NAMES[s] });
    b.addEventListener('click', () => { if (isTaken(s, v.color)) return reject(b); v.shape = s; audio.sfx('tap'); paint(); onChange({ ...v }); });
    animalBtns.push(b);
  }
  AVATAR_COLORS.forEach((c, i) => {
    const b = h('button', { type: 'button', class: 'pick-f', 'aria-label': `${t('profile.color')} ${i + 1}` });
    b.addEventListener('click', () => { if (isTaken(v.shape, c)) return reject(b); v.color = c; audio.sfx('tap'); paint(); onChange({ ...v }); });
    skinBtns.push(b);
  });
  const settle = (): boolean => {
    if (!isTaken(v.shape, v.color)) return false;
    const l = freeLook({ shape: v.shape, color: v.color }, locked);
    v.shape = l.shape; v.color = l.color; return true;
  };
  function paint() {
    animalBtns.forEach((b, s) => {
      const lk = isTaken(s, v.color);
      b.replaceChildren(avatar({ emoji: '', color: v.color, shape: s, face: 0 }, 46), ...(lk ? [h('i', { class: 'lk', 'aria-hidden': 'true' }, '🔒')] : []));
      b.classList.toggle('on', s === v.shape); b.classList.toggle('locked', lk); b.disabled = lk; b.title = lk ? t('profile.taken') : SHAPES[s];
    });
    skinBtns.forEach((b, i) => {
      const c = AVATAR_COLORS[i], lk = isTaken(v.shape, c);
      b.replaceChildren(avatar({ emoji: '', color: c, shape: v.shape, face: 0 }, 46), ...(lk ? [h('i', { class: 'lk', 'aria-hidden': 'true' }, '🔒')] : []));
      b.classList.toggle('on', c === v.color); b.classList.toggle('locked', lk); b.disabled = lk; b.title = lk ? t('profile.taken') : '';
    });
  }
  const row = (label: string, kids: HTMLElement[], cls = '') => h('div', { class: 'row col' }, h('span', { class: 'row-label' }, label), h('div', { class: `pick-grid ${cls}` }, kids));
  const el = h('div', { class: 'fig-picker' }, row('Figur', animalBtns, 'shapes'), row('Farbe', skinBtns, 'colors'));
  settle(); paint();
  return {
    el,
    value: () => ({ ...v }),
    set(next) { Object.assign(v, next); settle(); paint(); },
    setTaken(next) { locked = next; const moved = settle(); paint(); if (moved) onChange({ ...v }); },
  };
}
