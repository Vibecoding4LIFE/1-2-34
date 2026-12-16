// Canvas drawing of the head-sticker figures. Face, shape and accessory sprites are small data-URI images, preloaded once.
import { FACE_COUNT, figureOf, type FigureLike } from './figure';
import { FACE_URLS } from './face-assets';
import { AVATAR_COLORS } from './defaults';
import { animalUrl } from './animal-assets';

const cache = new Map<string, HTMLImageElement>();
function img(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !url) return null; // node (tests): nothing to draw
  let im = cache.get(url);
  if (!im) { im = new Image(); im.src = url; cache.set(url, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
const faceImg = (i: number) => img(FACE_URLS[i]);
/** Start loading every sprite (so the first frame already has them). */
export function preloadFaces(): void {
  for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) img(animalUrl(a, AVATAR_COLORS[c]));
  for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) img(animalUrl(a, AVATAR_COLORS[c]));
  for (let i = 0; i < FACE_COUNT; i++) faceImg(i);
}
preloadFaces();

/** Only the face (for games that draw their own coloured disc). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number): void {
  const im = faceImg(figureOf(p).face);
  if (!im || w < 6) return;
  const h = w * (im.naturalHeight / im.naturalWidth);
  g.drawImage(im, x - w / 2, y - h / 2, w, h);
}

/** Origami animal of the player; the skin follows the player colour. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const fig = figureOf(p);
  const im = img(animalUrl(fig.shape, color)); const box = r * 2.5;
  if (!im) return;
  g.save(); g.shadowColor = 'rgba(80,50,30,.35)'; g.shadowBlur = r * 0.15; g.shadowOffsetY = r * 0.08;
  g.drawImage(im, x - box / 2, y - box / 2, box, box * (im.naturalHeight / im.naturalWidth)); g.restore();
}
