// The twelve paper animals: head from the front / from the side, a big picture and a sheet with all movements.
import { AVATAR_COLORS, currentColor } from './defaults';
import { cutDyed } from './faerben';
const files = import.meta.glob('../assets/origami/figur/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const ANIMALS = 12;
export const colorIndex = (color: string): number => Math.max(0, AVATAR_COLORS.indexOf(currentColor(color)));

const pics = new Map<string, HTMLImageElement>();
function pic(name: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null; // node (tests): nothing to draw
  let im = pics.get(name);
  if (!im) { const u = files[`../assets/origami/figur/${name}.webp`]; if (!u) return null; im = new Image(); im.src = u; pics.set(name, im); }
  return im;
}
const ready = (im: HTMLImageElement | null): im is HTMLImageElement => !!im && im.complete && im.naturalWidth > 0;
/** Start loading the pictures of an animal (all animals: only the heads). */
export function preloadAnimal(shape: number): void { for (const n of ['k', 's', 'b']) pic(n + (shape % ANIMALS)); }
export function preloadHeads(): void { for (let a = 0; a < ANIMALS; a++) pic(`k${a}`); }

const done = new Map<string, HTMLCanvasElement>();
/** Faces of a head from the front, side by side in one picture. */
export const FACES = { normal: 0, blink: 1, happy: 2, hurt: 3 } as const;
export type Mood = keyof typeof FACES;
/** Dyed head: `k` front, `s` turned to the right, `g` the whole animal waving (big). Null while it loads. */
export function animalPic(kind: 'k' | 's' | 'g', shape: number, color: string, mood: Mood = 'normal'): HTMLCanvasElement | null {
  const c = AVATAR_COLORS[colorIndex(color)], n = kind === 'k' ? 4 : 1, f = kind === 'k' ? FACES[mood] : 0, key = `${kind}${f}|${shape % ANIMALS}${c}`, hit = done.get(key); if (hit) return hit;
  const im = pic(kind + (shape % ANIMALS)); if (!ready(im)) return null;
  const o = cutDyed(im, (im.naturalWidth / n) * f, 0, im.naturalWidth / n, im.naturalHeight, c, kind === 'g' ? 1.6 : 2.3); done.set(key, o); return o;
}
export const CELL_W = 136, CELL_H = 168, COLS = 8;
/** Movement picture `i` of the sheet (order: BILDER in figuren.py). */
export function animalFrame(shape: number, color: string, i: number): HTMLCanvasElement | null {
  const c = AVATAR_COLORS[colorIndex(color)], key = `b${shape % ANIMALS}${c}${i}`, hit = done.get(key); if (hit) return hit;
  const im = pic(`b${shape % ANIMALS}`); if (!ready(im)) return null;
  const o = cutDyed(im, (i % COLS) * CELL_W, Math.floor(i / COLS) * CELL_H, CELL_W, CELL_H, c, 1.1); done.set(key, o); return o;
}

const urls = new Map<string, string>();
/** Puts the dyed picture into an <img>, now or as soon as it is loaded. */
export function setAnimal(el: HTMLImageElement, kind: 'k' | 's' | 'g', shape: number, color: string): void {
  const key = `${kind}${shape % ANIMALS}${colorIndex(color)}`; el.dataset.fig = key;
  const put = (): boolean => { let u = urls.get(key); if (!u) { const c = animalPic(kind, shape, color); if (!c) return false; u = c.toDataURL(); urls.set(key, u); } if (el.dataset.fig === key) el.src = u; return true; };
  if (!put()) pic(kind + (shape % ANIMALS))?.addEventListener('load', put, { once: true });
}
