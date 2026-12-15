// Canvas drawing of the head-sticker figures. Face, shape and accessory sprites are small data-URI images, preloaded once.
import { ACC_COUNT, ACC_PLACE, FACE_COUNT, IMG_SHAPE_FROM, SHAPES, SHAPE_COUNT, accOf, figureOf, type FigureLike } from './figure';
import { FACE_URLS } from './face-assets';
import { SHAPE_FACE, accUrl, shapeFill, shapeRim } from './shape-assets';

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
  for (let i = 0; i < FACE_COUNT; i++) faceImg(i);
  for (let s = IMG_SHAPE_FROM; s < SHAPE_COUNT; s++) { img(shapeFill(s)); img(shapeRim(s)); }
  for (let a = 0; a < ACC_COUNT; a++) img(accUrl(a));
}
preloadFaces();

/** Only the face (for games that draw their own coloured disc). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number): void {
  const im = faceImg(figureOf(p).face);
  if (!im || w < 6) return;
  const h = w * (im.naturalHeight / im.naturalWidth);
  g.drawImage(im, x - w / 2, y - h / 2, w, h);
}

const tinted = new Map<string, HTMLCanvasElement>();
/** Artwork shape filled with `color` (cached per shape and colour). */
function tintedFill(shape: number, color: string): HTMLCanvasElement | null {
  const key = `${shape}|${color}`;
  const hit = tinted.get(key);
  if (hit) return hit;
  const im = img(shapeFill(shape));
  if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d')!;
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  tinted.set(key, c);
  return c;
}

/** Optional accessory on a figure whose box is `box` px wide, centred on x/y. */
function drawAcc(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, box: number): void {
  const a = accOf(p);
  if (a < 0) return;
  const im = img(accUrl(a));
  if (!im) return;
  const pl = ACC_PLACE[a], w = pl.w * box, h = w * (im.naturalHeight / im.naturalWidth);
  g.save(); g.translate(x + pl.dx * box, y + pl.dy * box); g.rotate(((pl.rot ?? 0) * Math.PI) / 180);
  g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}

/** Full head sticker: shape in `color`, ink outline, white rim, face, optional accessory. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const fig = figureOf(p);
  if (fig.shape >= IMG_SHAPE_FROM) {
    const m0 = SHAPE_FACE[fig.shape - IMG_SHAPE_FROM], box = r * 2.3 * m0.k, fill = tintedFill(fig.shape, color), rim = img(shapeRim(fig.shape));
    if (fill && rim) {
      g.drawImage(fill, x - box / 2, y - box / 2, box, box); g.drawImage(rim, x - box / 2, y - box / 2, box, box);
      drawFace(g, p, x + (m0.fx - 0.5) * box, y + (m0.fy - 0.5) * box, m0.fw * box);
      drawAcc(g, p, x, y, r * 2.3 * 0.82);
    }
    return;
  }
  const shape = SHAPES[fig.shape];
  const path = (k: number) => {
    const s = r * k;
    g.beginPath();
    if (shape === 'circle') g.arc(x, y, s, 0, 6.2832);
    else if (shape === 'rhombus') g.roundRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44, s * 0.24);
    else g.roundRect(x - s, y - s, s * 2, s * 2, shape === 'square' ? s * 0.24 : s * 0.62);
  };
  const draw = (k: number) => {
    if (shape === 'rhombus') { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); path(k); g.restore(); } else path(k);
  };
  const lw = Math.max(2, r * 0.14);
  g.lineJoin = 'round';
  draw(1.12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = lw; g.strokeStyle = '#0b0320'; g.stroke(); // sticker rim
  draw(0.96); g.fillStyle = color; g.fill(); g.lineWidth = Math.max(1.5, r * 0.08); g.stroke();
  drawFace(g, p, x, y, r * (shape === 'rhombus' ? 1.05 : 1.3));
  drawAcc(g, p, x, y, r * 2.1);
}
