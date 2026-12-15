// Small DOM head sticker for game UIs that build their own chips. Same look as ui/kit avatar(), without cosmetics.
import { SHAPES, figureOf, type FigureLike } from './figure';
import { FACE_URLS } from './face-assets';

export function figureEl(p: FigureLike, px: number): HTMLElement {
  const fig = figureOf(p);
  const d = Math.round(px * 0.9), m = Math.round(px * 0.05);
  const el = document.createElement('span');
  el.className = `avatar fig sh-${SHAPES[fig.shape]}`;
  el.style.cssText = `--c:${p.color};width:${d}px;height:${d}px;margin:${m}px;font-size:${d}px;display:inline-block;vertical-align:middle`;
  const img = document.createElement('img');
  img.className = 'fg-face'; img.src = FACE_URLS[fig.face]; img.alt = ''; img.draggable = false;
  el.append(img);
  return el;
}
