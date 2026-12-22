// Thin dark contour around a sprite, so that it stands out on every background (a mint rabbit on a mint floor, a yellow
// coin on peach). Painted once per picture and size step, afterwards it is a plain drawImage.
const EDGE = '#5A4038';
const STEPS = [32, 48, 64, 96, 128, 192, 256, 384];
interface Baked { c: HTMLCanvasElement; pad: number; w: number; h: number }
const cache = new WeakMap<object, Map<string, Baked>>();
type Pic = HTMLImageElement | HTMLCanvasElement;
const wide = (im: Pic): number => (im as HTMLImageElement).naturalWidth || im.width;
const high = (im: Pic): number => (im as HTMLImageElement).naturalHeight || im.height;

/** Shrinks in halves: one big step makes jagged edges. */
function shrink(im: Pic, w: number, h: number): CanvasImageSource {
  let src: CanvasImageSource = im, sw = wide(im), sh = high(im);
  while (sw / 2 > w && sh / 2 > h) {
    const c = document.createElement('canvas'); c.width = Math.ceil(sw / 2); c.height = Math.ceil(sh / 2);
    c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; sh = c.height;
  }
  return src;
}
function bake(im: Pic, w: number, h: number, line: number): Baked {
  const pad = Math.ceil(line) + 1, src = shrink(im, w, h);
  const make = () => { const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; return c; };
  const sil = make(), s = sil.getContext('2d')!;
  s.drawImage(src, pad, pad, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = EDGE; s.fillRect(0, 0, sil.width, sil.height);
  const c = make(), g = c.getContext('2d')!; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.drawImage(sil, Math.cos(a) * line, Math.sin(a) * line); }
  g.drawImage(src, pad, pad, w, h);
  return { c, pad, w, h };
}
/** Like `g.drawImage(im, x, y, w, h)`, with the contour outside of the picture. */
export function drawContoured(g: CanvasRenderingContext2D, im: Pic, x: number, y: number, w: number, h: number): void {
  if (!(w > 0 && h > 0)) return;            // sizes may be far below 1: some games draw in cells and scale the canvas
  const m = g.getTransform?.(), scale = m ? Math.hypot(m.a, m.b) : 1, need = Math.max(w, h) * scale;
  const step = STEPS.find((q) => q >= need) ?? STEPS[STEPS.length - 1], flat = Math.max(1, Math.round(Math.min(w, h) / Math.max(w, h) * 20)) / 20;
  let sizes = cache.get(im); if (!sizes) cache.set(im, (sizes = new Map()));
  const key = `${step}|${flat}|${w >= h}`; let b = sizes.get(key);
  if (!b) { const q = Math.max(4, Math.round(step * flat)); b = bake(im, w >= h ? step : q, w >= h ? q : step, Math.max(1.4, step * 0.02)); sizes.set(key, b); }
  const kx = w / b.w, ky = h / b.h;
  g.drawImage(b.c, x - b.pad * kx, y - b.pad * ky, b.c.width * kx, b.c.height * ky);
}
