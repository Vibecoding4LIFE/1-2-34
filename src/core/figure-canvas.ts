// Canvas drawing of the head-sticker figures. The heads are small images, preloaded once.
import { figureOf, type FigureLike } from './figure';
import { AVATAR_COLORS } from './defaults';
import { reducedMotion } from './app-settings';
import { animalUrl } from './animal-assets';
import { drawContoured } from './contour';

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
  drawContoured(g, im, x - b / 2, y - b / 2, b, b);
}

/** Origami animal of the player; the skin follows the player colour. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const im = img(animalUrl(figureOf(p).shape, color)); const box = r * 2.5;
  if (!im || r <= 0) return;
  g.fillStyle = 'rgba(80,50,30,.16)'; g.beginPath(); g.ellipse(x, y + r * 1.02, r * 0.85, r * 0.24, 0, 0, 6.2832); g.fill(); // soft contact shadow (much cheaper than shadowBlur)
  if (reducedMotion()) { drawContoured(g, im, x - box / 2, y - box / 2, box, box); return; }
  // breathes and rocks a little, everybody in an own rhythm
  const t = performance.now() / 1000 * 3 + (color.charCodeAt(2) % 9) + (color.charCodeAt(5) % 7), b = Math.sin(t) * 0.028;
  g.save(); g.translate(x, y + r); g.rotate(Math.sin(t * 0.63) * 0.07); g.scale(1 - b, 1 + b); drawContoured(g, im, -box / 2, -r - box / 2, box, box); g.restore();
}
