// Picker for the head-sticker figure: shape, face and colour. A shape/colour combination that another player already wears is locked.
import type { Profile } from '../core/types';
import { AVATAR_COLORS } from '../core/defaults';
import { ACC_COUNT, ACC_NAMES, FACE_COUNT, SHAPE_COUNT, SHAPES, accOf, figureOf, freeLook, lookKey } from '../core/figure';
import { accUrl } from '../core/shape-assets';
import { audio } from '../audio';
import { t } from '../i18n';
import { h } from './dom';
import { avatar } from './kit';

export interface FigureValue { shape: number; face: number; color: string; acc: number }
export interface FigurePicker { el: HTMLElement; value(): FigureValue; set(v: FigureValue): void; setTaken(taken: ReadonlySet<string>): void }

const COLOR_SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '♥', '♠', '♣', '⬟', '✦', '⬢'];

export function createFigurePicker(initial: Pick<Profile, 'emoji' | 'color'> & Partial<Pick<Profile, 'shape' | 'face' | 'acc'>>, taken: ReadonlySet<string>, onChange: (v: FigureValue) => void): FigurePicker {
  const f0 = figureOf(initial);
  const v: FigureValue = { shape: f0.shape, face: f0.face, color: initial.color, acc: accOf(initial) };
  let locked: ReadonlySet<string> = taken;
  const isTaken = (shape: number, color: string) => locked.has(lookKey(shape, color));

  const shapeBtns: HTMLButtonElement[] = [], faceBtns: HTMLButtonElement[] = [], colorBtns: HTMLButtonElement[] = [];
  const reject = (b: HTMLButtonElement) => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); audio.sfx('error'); };

  for (let s = 0; s < SHAPE_COUNT; s++) {
    const b = h('button', { type: 'button', class: 'pick-f', 'aria-label': `${t('profile.shape')} ${s + 1}` });
    b.addEventListener('click', () => { if (isTaken(s, v.color)) return reject(b); v.shape = s; audio.sfx('tap'); paint(); onChange({ ...v }); });
    shapeBtns.push(b);
  }
  for (let i = 0; i < FACE_COUNT; i++) {
    const b = h('button', { type: 'button', class: 'pick-f', 'aria-label': `${t('profile.face')} ${i + 1}` });
    b.addEventListener('click', () => { v.face = i; audio.sfx('tap'); paint(); onChange({ ...v }); });
    faceBtns.push(b);
  }
  const accBtns: HTMLButtonElement[] = [];
  for (let i = -1; i < ACC_COUNT; i++) {
    const b = h('button', { type: 'button', class: 'pick-a', 'aria-label': i < 0 ? 'Kein Zubehör' : ACC_NAMES[i], title: i < 0 ? 'Kein Zubehör' : ACC_NAMES[i] },
      i < 0 ? h('span', { class: 'no', 'aria-hidden': 'true' }, '–') : h('img', { src: accUrl(i), alt: '', draggable: false }));
    b.addEventListener('click', () => { v.acc = i; audio.sfx('tap'); paint(); onChange({ ...v }); });
    accBtns.push(b);
  }
  AVATAR_COLORS.forEach((c, i) => {
    const b = h('button', { type: 'button', class: 'pick-c', style: `--c:${c}`, 'aria-label': `${t('profile.color')} ${i + 1}` }, h('span', { class: 'sym', 'aria-hidden': 'true' }, COLOR_SYMBOLS[i]));
    b.addEventListener('click', () => { if (isTaken(v.shape, c)) return reject(b); v.color = c; audio.sfx('tap'); paint(); onChange({ ...v }); });
    colorBtns.push(b);
  });

  /** The current look may have been taken meanwhile: move to the nearest free one. */
  const settle = (): boolean => {
    if (!isTaken(v.shape, v.color)) return false;
    const l = freeLook({ shape: v.shape, color: v.color }, locked);
    v.shape = l.shape; v.color = l.color; return true;
  };

  function paint() {
    shapeBtns.forEach((b, s) => {
      const lk = isTaken(s, v.color);
      b.replaceChildren(avatar({ emoji: '', color: v.color, shape: s, face: v.face }, 42), ...(lk ? [h('i', { class: 'lk', 'aria-hidden': 'true' }, '🔒')] : []));
      b.classList.toggle('on', s === v.shape); b.classList.toggle('locked', lk); b.disabled = lk; b.title = lk ? t('profile.taken') : SHAPES[s];
    });
    faceBtns.forEach((b, i) => {
      b.replaceChildren(avatar({ emoji: '', color: v.color, shape: v.shape, face: i }, 42));
      b.classList.toggle('on', i === v.face);
    });
    accBtns.forEach((b, i) => b.classList.toggle('on', i - 1 === v.acc));
    colorBtns.forEach((b, i) => {
      const lk = isTaken(v.shape, AVATAR_COLORS[i]);
      b.classList.toggle('on', AVATAR_COLORS[i] === v.color); b.classList.toggle('locked', lk); b.disabled = lk; b.title = lk ? t('profile.taken') : '';
      b.firstElementChild!.textContent = lk ? '🔒' : COLOR_SYMBOLS[i];
    });
  }

  const row = (label: string, kids: HTMLElement[], cls = '') => h('div', { class: 'row col' }, h('span', { class: 'row-label' }, label), h('div', { class: `pick-grid ${cls}` }, kids));
  const el = h('div', { class: 'fig-picker' }, row(t('profile.shape'), shapeBtns, 'shapes'), row(t('profile.face'), faceBtns, 'faces'), row(t('profile.color'), colorBtns, 'colors'), row('Zubehör', accBtns, 'accs'));
  settle(); paint();
  return {
    el,
    value: () => ({ ...v }),
    set(next) { Object.assign(v, next); settle(); paint(); },
    setTaken(next) { locked = next; const moved = settle(); paint(); if (moved) onChange({ ...v }); },
  };
}
