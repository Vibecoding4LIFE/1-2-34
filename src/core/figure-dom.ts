// DOM head figure, unstyled placeholder: a coloured block with the first letter of the legacy emoji slot. The new design replaces this.
import { SHAPES, figureOf, type FigureLike } from './figure';

export function fillFigure(el: HTMLElement, p: FigureLike): void {
  const fig = figureOf(p);
  el.classList.add(`sh-${SHAPES[fig.shape]}`);
  el.style.setProperty('--c', p.color);
  el.style.background = p.color;
}

export function figureEl(p: FigureLike, px: number): HTMLElement {
  const d = Math.round(px * 0.9);
  const el = document.createElement('span');
  el.className = 'avatar fig';
  el.style.cssText = `display:inline-block;width:${d}px;height:${d}px;border-radius:50%;vertical-align:middle`;
  fillFigure(el, p);
  return el;
}
