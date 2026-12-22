// DOM head of a player. Shared by ui/kit avatar() and small chips.
import { SHAPES, figureOf, type FigureLike } from './figure';
import { setAnimal } from './animal-assets';

/** Adds the head picture to `el` (which already has class `avatar fig`). */
export function fillFigure(el: HTMLElement, p: FigureLike): void {
  const fig = figureOf(p);
  el.classList.add(`sh-${SHAPES[fig.shape]}`, 'sh-animal');
  el.style.setProperty('--c', p.color);
  const an = document.createElement('img'); an.className = 'fg-animal'; setAnimal(an, 'k', fig.shape, p.color); an.alt = ''; an.draggable = false; el.append(an);
}

export function figureEl(p: FigureLike, px: number): HTMLElement {
  const d = Math.round(px * 0.9), m = Math.round(px * 0.05);
  const el = document.createElement('span');
  el.className = 'avatar fig';
  el.style.cssText = `width:${d}px;height:${d}px;margin:${m}px;font-size:${d}px;display:inline-block;vertical-align:middle`;
  fillFigure(el, p);
  return el;
}
