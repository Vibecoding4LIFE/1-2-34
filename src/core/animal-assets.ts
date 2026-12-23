// The twelve paper animals: head from the front / from the side, a big picture and a sheet with all movements.
import { AVATAR_COLORS, currentColor } from './defaults';
import { cutDyed } from './faerben';
import { drawWear, preloadWear } from './kleid';
const files = import.meta.glob('../assets/origami/figur/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Where each movement picture lies in its sheet: [x, y, w, h, dx, dy], dx/dy from the corner of the cell (negative: ears or a tail reach beyond it). */
const RECTS = import.meta.glob('../assets/origami/figur/*.json', { eager: true, import: 'default' }) as Record<string, number[][]>;
/** Pixels per unit of the sheets (FEIN and GROSS in figuren.py). */
const RES = { b: 2, p: 2.4 } as const;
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
export function preloadAnimal(shape: number, wear = '', large = false): void { for (const n of large ? ['p', 'b'] : ['k', 's', 'b']) pic(n + (shape % ANIMALS)); preloadWear(shape % ANIMALS, wear, large); }
export function preloadHeads(): void { for (let a = 0; a < ANIMALS; a++) pic(`k${a}`); }

const done = new Map<string, HTMLCanvasElement>();
/** Finished movement pictures are big: only the newest stay (12 animals running, jumping and cheering need about 400). */
const MOST = 320;
const keep = (key: string, o: HTMLCanvasElement): HTMLCanvasElement => { if (done.size >= MOST) for (const k of done.keys()) { if (k[0] === 'b' || k[0] === 'p') { done.delete(k); if (done.size < MOST - 40) break; } } done.set(key, o); return o; };
/** Faces of a head from the front, side by side in one picture. */
export const FACES = { normal: 0, blink: 1, happy: 2, hurt: 3 } as const;
export type Mood = keyof typeof FACES;
/** Heads with a hat are drawn on a larger sheet: HAT_ROOM of the head size is free on every side. */
export const HAT_ROOM = 0.42;
/** Dyed head: `k` front, `s` turned to the right, `g` the whole animal waving (big). With `wear` the picture is 1 + 2 * HAT_ROOM times as big. Null while it loads. */
export function animalPic(kind: 'k' | 's' | 'g', shape: number, color: string, mood: Mood = 'normal', wear = ''): HTMLCanvasElement | null {
  const c = AVATAR_COLORS[colorIndex(color)], n = kind === 'k' ? 4 : 1, f = kind === 'k' ? FACES[mood] : 0, a = shape % ANIMALS, key = `${kind}${f}|${a}${c}${wear}`, hit = done.get(key); if (hit) return hit;
  if (wear) {
    const base = animalPic(kind, shape, color, mood); if (!base) return null;
    const o = document.createElement('canvas'), W = base.width, m = Math.round(W * HAT_ROOM); o.width = o.height = W + m * 2; const g = o.getContext('2d')!; g.drawImage(base, m, m);
    if (!drawWear(g, 'h', a, wear, kind === 's' ? 1 : 0, m + (W - 224) / 2, m + (W - 224) / 2, 2.3)) return null; done.set(key, o); return o;
  }
  const im = pic(kind + a); if (!ready(im)) return null;
  const o = cutDyed(im, (im.naturalWidth / n) * f, 0, im.naturalWidth / n, im.naturalHeight, c, kind === 'g' ? 1.6 : 2.3); done.set(key, o); return o;
}
/** Size of one movement picture in the units of runner.ts; the sheets hold more pixels. */
export const CELL_W = 136, CELL_H = 168;
/** Movements that also exist as large pictures (podium, profile): standing and cheering. */
const BIG = new Map([12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28].map((i, k) => [i, k]));
export interface Frame { im: HTMLCanvasElement; /** pixels per unit */ res: number; /** the cell starts this many px inside the picture */ mx: number; my: number }
const frames = new WeakMap<HTMLCanvasElement, Frame>();
/** Movement picture `i` (order: BILDER in figuren.py), dyed and dressed. `large` asks for the big sheet and falls back to the normal one while it loads. */
export function animalFrame(shape: number, color: string, i: number, wear = '', large = false): Frame | null {
  const a = shape % ANIMALS, c = AVATAR_COLORS[colorIndex(color)], big = large && BIG.has(i), kind = big ? 'p' : 'b', key = `${kind}${a}${c}${i}${wear}`, hit = done.get(key); if (hit) return frames.get(hit)!;
  const im = pic(kind + a); if (!ready(im)) return big ? animalFrame(shape, color, i, wear) : null;
  const rect = RECTS[`../assets/origami/figur/${kind + a}.json`], n = big ? BIG.get(i)! : i, line = 2, res = RES[kind], w = Math.round(CELL_W * res), h = Math.round(CELL_H * res); if (!rect?.[n]) return null;
  const [sx, sy, sw, sh, dx, dy] = rect[n]; let o = cutDyed(im, sx, sy, sw, sh, c, line), mx = (o.width - sw) / 2 - dx, my = (o.height - sh) / 2 - dy;
  if (wear) {
    const d = document.createElement('canvas'), ex = Math.max(Math.round(w * 0.2), 4 - dx), ey = Math.max(Math.round(h * 0.2), 4 - dy); d.width = w + ex * 2; d.height = h + ey * 2; const g = d.getContext('2d')!; g.drawImage(o, ex - mx, ey - my);
    if (!drawWear(g, kind, a, wear, n, ex, ey, line)) return big ? animalFrame(shape, color, i, wear) : animalFrame(shape, color, i); // undressed until the clothes are here
    o = d; mx = ex; my = ey;
  }
  const f: Frame = { im: o, res, mx, my }; frames.set(o, f); keep(key, o); return f;
}

const urls = new Map<string, string>();
/** Puts the dyed picture into an <img>, now or as soon as it is loaded. A hat needs a larger picture, the head itself keeps its size. */
export function setAnimal(el: HTMLImageElement, kind: 'k' | 's' | 'g', shape: number, color: string, wear = ''): void {
  const key = `${kind}${shape % ANIMALS}${colorIndex(color)}${wear}`; el.dataset.fig = key; let tries = 0;
  const put = (w: string): boolean => { const k = w ? key : key.slice(0, key.length - wear.length); let u = urls.get(k); if (!u) { const c = animalPic(kind, shape, color, 'normal', w); if (!c) return false; u = c.toDataURL(); urls.set(k, u); } if (el.dataset.fig === key) { el.src = u; el.style.scale = w ? String(1 + 2 * HAT_ROOM) : ''; } return true; };
  const go = (): void => { if (el.dataset.fig !== key || put(wear)) return; put(''); if (tries++ < 120) setTimeout(go, 120); };
  go();
}
