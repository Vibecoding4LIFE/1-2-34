// DOM head sticker. Shared by ui/kit avatar() and small chips: shape (CSS or artwork), face and optional accessory.
import { ACC_PLACE, IMG_SHAPE_FROM, SHAPES, accOf, figureOf, type FigureLike } from './figure';
import { FACE_URLS } from './face-assets';
import { SHAPE_FACE, accUrl, shapeFill, shapeRim } from './shape-assets';
import { animalUrl } from './animal-assets';

/** Adds the face/rim/accessory children and the css variables for the figure to `el` (which already has class `avatar fig`). */
export function fillFigure(el: HTMLElement, p: FigureLike): void {
  const fig = figureOf(p);
  el.classList.add(`sh-${SHAPES[fig.shape]}`);
  el.style.setProperty('--c', p.color);
  el.classList.add('sh-animal');
  const an = document.createElement('img'); an.className = 'fg-animal'; an.src = animalUrl(fig.shape, p.color); an.alt = ''; an.draggable = false; el.append(an);
  return;
  if (fig.shape >= IMG_SHAPE_FROM) {
    const m = SHAPE_FACE[fig.shape - IMG_SHAPE_FROM];
    el.classList.add('sh-img');
    el.style.setProperty('--fill', `url(${shapeFill(fig.shape)})`);
    el.style.setProperty('--rim', `url(${shapeRim(fig.shape)})`);
    el.style.setProperty('--k', String(m.k)); el.style.setProperty('--fx', String(m.fx)); el.style.setProperty('--fy', String(m.fy)); el.style.setProperty('--fw', String(m.fw));
    const rim = document.createElement('i'); rim.className = 'fg-rim'; rim.setAttribute('aria-hidden', 'true'); el.append(rim);
  }
  const img = document.createElement('img');
  img.className = 'fg-face'; img.src = FACE_URLS[fig.face]; img.alt = ''; img.draggable = false;
  el.append(img);
  const a = accOf(p);
  if (a >= 0) {
    const pl = ACC_PLACE[a];
    const acc = document.createElement('img');
    acc.className = 'fg-acc'; acc.src = accUrl(a); acc.alt = ''; acc.draggable = false;
    acc.style.cssText = `left:${(0.5 + pl.dx) * 100}%;top:${(0.5 + pl.dy) * 100}%;width:${pl.w * 100}%;transform:translate(-50%,-50%) rotate(${pl.rot ?? 0}deg)`;
    el.append(acc);
  }
}

export function figureEl(p: FigureLike, px: number): HTMLElement {
  const d = Math.round(px * 0.9), m = Math.round(px * 0.05);
  const el = document.createElement('span');
  el.className = 'avatar fig';
  el.style.cssText = `width:${d}px;height:${d}px;margin:${m}px;font-size:${d}px;display:inline-block;vertical-align:middle`;
  fillFigure(el, p);
  return el;
}
