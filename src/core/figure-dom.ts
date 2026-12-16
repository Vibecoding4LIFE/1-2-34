// DOM origami head: inline SVG (see figure-geom.ts). Used by ui/kit avatar() and small chips.
import { figureSvg } from './figure-geom';
import type { FigureLike } from './figure';

export function fillFigure(el: HTMLElement, p: FigureLike): void {
  el.style.setProperty('--c', p.color);
  el.innerHTML = figureSvg(p);
}

export function figureEl(p: FigureLike, px: number): HTMLElement {
  const d = Math.round(px * 0.95);
  const el = document.createElement('span');
  el.className = 'avatar fig';
  el.style.cssText = `width:${d}px;height:${d}px;font-size:${d}px;display:inline-block;vertical-align:middle`;
  fillFigure(el, p);
  return el;
}
