// Canvas drawing of the head-sticker figures. The heads are small images, preloaded once.
import { figureOf, type FigureLike } from './figure';
import { AVATAR_COLORS } from './defaults';
import { animalUrl } from './animal-assets';

const cache = new Map<string, HTMLImageElement>();
function img(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !url) return null; // node (tests): nothing to draw
  let im = cache.get(url);
  if (!im) { im = new Image(); im.src = url; cache.set(url, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
/** Start loading every sprite (so the first frame already has them). */
export function preloadFaces(): void {
  for (let a = 0; a < 6; a++) for (const c of AVATAR_COLORS) { img(animalUrl(a, c)); img(animalUrl(a, c, true)); }
}
preloadFaces();

/** Only the head, without shadow (sits on vehicles, balloons, windows). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number, side = false): void {
  const im = img(animalUrl(figureOf(p).shape, p.color, side));
  if (!im || w < 6) return;
  const b = w * 1.3;
  g.drawImage(im, x - b / 2, y - b / 2, b, b);
}

/** Origami animal of the player; the skin follows the player colour. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const im = img(animalUrl(figureOf(p).shape, color)); const box = r * 2.5;
  if (!im) return;
  g.fillStyle = 'rgba(80,50,30,.16)'; g.beginPath(); g.ellipse(x, y + r * 1.02, r * 0.85, r * 0.24, 0, 0, 6.2832); g.fill(); // soft contact shadow (much cheaper than shadowBlur)
  g.drawImage(im, x - box / 2, y - box / 2, box, box);
}
