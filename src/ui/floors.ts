// Origami-Spielböden (helle Papier-Texturen) für die Canvas-Spiele. Liefert null, solange ein Bild noch lädt.
import { drawContoured } from '../core/contour';
import muenzen from '../assets/origami/ui/floor_01_muenzen.webp';
import gras from '../assets/origami/ui/floor_03_gras.webp';
import eis from '../assets/origami/ui/floor_04_eis.webp';
import rasen from '../assets/origami/ui/floor_05_rasen.webp';
import skyline from '../assets/origami/ui/floor_06_skyline.webp';
import asphalt from '../assets/origami/ui/floor_02_asphalt.webp';

const URLS = { muenzen, gras, eis, rasen, skyline, asphalt } as const;
export type FloorKey = keyof typeof URLS;
const cache = new Map<FloorKey, HTMLImageElement>();
export function floor(key: FloorKey): HTMLImageElement | null {
  let im = cache.get(key);
  if (!im) { im = new Image(); im.src = URLS[key]; cache.set(key, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

// Origami-Sprites (ui2): Name = Dateiname ohne .webp, z. B. sprite('zahl_01_blau'). null, solange das Bild lädt.
const SPR_RAW = import.meta.glob('../assets/origami/ui2/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const SPR: Record<string, string> = {};
const OBJ = import.meta.glob('../assets/origami/obj/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const NEU = import.meta.glob('../assets/origami/neu/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const DING = import.meta.glob(['../assets/origami/ui/fig_0[12346]_*.webp', '../assets/origami/ui/item_0[1234789]_*.webp'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
for (const [k, v] of Object.entries({ ...DING, ...SPR_RAW, ...NEU, ...OBJ })) SPR[k.split('/').pop()!.replace('.webp', '')] = v;
const sprCache = new Map<string, HTMLImageElement>();
export function sprite(name: string): HTMLImageElement | null {
  let im = sprCache.get(name);
  if (!im) { const u = SPR[name]; if (!u) return null; im = new Image(); im.src = u; sprCache.set(name, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
/** Cream sprite dyed in a player colour (the paper folds stay). Each combination is painted once. */
const dyed = new Map<string, HTMLCanvasElement>();
export function tinted(name: string, color: string): HTMLCanvasElement | null {
  const key = name + color, hit = dyed.get(key); if (hit) return hit;
  const im = sprite(name); if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d')!;
  // per pixel instead of ctx.filter, which Safari on iPhones does not know: brightness of the paper stays, its hue becomes `color`
  g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data, lum = new Uint8Array(d.length / 4), hist = new Uint32Array(256); let n = 0;
  for (let i = 0, k = 0; i < d.length; i += 4, k++) { lum[k] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (d[i + 3] > 200) { hist[lum[k]]++; n++; } }
  let ref = 255; for (let sum = 0; ref > 1 && (sum += hist[ref]) < n * 0.3; ref--);
  const col = [1, 3, 5].map((o) => parseInt(color.slice(o, o + 2), 16) || 0);
  for (let i = 0, k = 0; i < d.length; i += 4, k++) { const f = lum[k] / ref; for (let q = 0; q < 3; q++) d[i + q] = f <= 1 ? col[q] * f : col[q] + (255 - col[q]) * (f - 1) * 1.6; }
  g.putImageData(px, 0, 0);
  dyed.set(key, c); return c;
}
/** Draws a sprite centred on x/y with the given width; the height follows the picture unless given. False while it loads. */
/** Things that must stand out from the floor (coins, blocks, items) get a thin contour. */
const CONTOUR = new Set(['obj_03_muenze', 'obj_08_stern', 'block_1', 'block_2', 'block_3', 'kiste', 'banane', 'stein', ...Array.from({ length: 12 }, (_, i) => `kart_${i}`)]);
const paint = (g: CanvasRenderingContext2D, name: string, im: HTMLImageElement | HTMLCanvasElement, x: number, y: number, w: number, h: number): void => { if (CONTOUR.has(name)) drawContoured(g, im, x, y, w, h); else g.drawImage(im, x, y, w, h); };
export function put(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h = 0, rot = 0, color = ''): boolean {
  const im = color ? tinted(name, color) : sprite(name); if (!im) return false;
  const hh = h || w * (im.height / im.width);
  if (rot) { g.save(); g.translate(x, y); g.rotate(rot); paint(g, name, im, -w / 2, -hh / 2, w, hh); g.restore(); } else paint(g, name, im, x - w / 2, y - hh / 2, w, hh);
  return true;
}
/** Same, but standing with its bottom edge on y. */
export function stand(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h = 0, color = ''): boolean {
  const im = color ? tinted(name, color) : sprite(name); if (!im) return false;
  const hh = h || w * (im.height / im.width); paint(g, name, im, x - w / 2, y - hh, w, hh); return true;
}
/** Load sprites before the first frame needs them. */
export function preload(...names: string[]): void { for (const n of names) sprite(n); }
export function spriteUrl(name: string): string { return SPR[name] ?? ''; }
