// Canvas drawing of the head-sticker figures. The face sprites are small data-URI images, preloaded once.
import { FACE_COUNT, SHAPES, figureOf, type FigureLike } from './figure';
import { FACE_URLS } from './face-assets';

const imgs: (HTMLImageElement | null)[] = [];
function faceImg(i: number): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null; // node (tests): nothing to draw
  let im = imgs[i];
  if (im === undefined) { im = new Image(); im.src = FACE_URLS[i]; imgs[i] = im; }
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
/** Start loading every face (call once when a game starts, so the first frame already has them). */
export function preloadFaces(): void { for (let i = 0; i < FACE_COUNT; i++) faceImg(i); }
preloadFaces();

/** Only the face (for games that draw their own coloured disc). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number): void {
  const im = faceImg(figureOf(p).face);
  if (!im || w < 6) return;
  const h = w * (im.naturalHeight / im.naturalWidth);
  g.drawImage(im, x - w / 2, y - h / 2, w, h);
}

/** Full head sticker: shape in `color`, ink outline, white rim, face. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const fig = figureOf(p);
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
}
