// Clothes: own picture layers per animal and per movement picture (docs/origami/blender/kleidung.py), so a hat sits exactly on
// its head and a scarf swings along. They are never dyed. Only the sheets of things somebody really wears are loaded.
import type { Profile } from './types';
const PICS = import.meta.glob('../assets/origami/kleid/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const META = import.meta.glob('../assets/origami/kleid/*.json', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** cosmetic id -> name of the layer */
export const PIECE: Record<string, string> = {
  'hat-top': 'zylinder', 'hat-cap': 'kappe', 'hat-grad': 'doktorhut', 'hat-sun': 'sonnenhut', 'hat-crown': 'krone', 'hat-helm': 'helm', 'hat-party': 'partyhut',
  'glasses-cool': 'brille', 'neck-scarf': 'schal', 'neck-bow': 'fliege', 'neck-cape': 'umhang',
};
const ONLY_BODY = new Set(['schal', 'fliege', 'umhang']);
export type Wears = Partial<Pick<Profile, 'hat' | 'glasses' | 'neck'>>;
/** What somebody wears, from the neck up to the hat, as one short key ('' = nothing). */
export function wearKey(p: Wears): string { let k = ''; for (const id of [p.neck, p.glasses, p.hat]) { const n = id ? PIECE[id] : undefined; if (n) k += (k ? '+' : '') + n; } return k; }

type Rect = [x: number, y: number, w: number, h: number, dx: number, dy: number];
const meta = new Map<number, Record<string, Rect[]> | null>();
const pics = new Map<string, HTMLImageElement>();
function rects(shape: number): Record<string, Rect[]> | null {
  if (!meta.has(shape)) { meta.set(shape, null); const u = META[`../assets/origami/kleid/k${shape}.json`]; if (u) void fetch(u).then((r) => r.json()).then((j) => meta.set(shape, j), () => meta.delete(shape)); }
  return meta.get(shape) ?? null;
}
function pic(name: string): HTMLImageElement | null {
  let im = pics.get(name); if (!im) { const u = PICS[`../assets/origami/kleid/${name}.webp`]; if (!u) return null; im = new Image(); im.src = u; pics.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}
/** Load everything this look needs. `big` = also the large pictures of the podium. */
export function preloadWear(shape: number, wear: string, big = false): void { if (!wear || typeof Image === 'undefined') return; rects(shape); for (const n of wear.split('+')) { pic(`b${shape}_${n}`); if (big) pic(`p${shape}_${n}`); if (!ONLY_BODY.has(n)) pic(`h${shape}`); } }

/** Draws the clothes of picture `i` over a figure whose cell starts at x, y. `false` while something is still loading. */
export function drawWear(g: CanvasRenderingContext2D, kind: 'b' | 'p' | 'h', shape: number, wear: string, i: number, x: number, y: number, line: number, edge = 'rgba(74,52,48,.8)'): boolean {
  const m = rects(shape), list = wear.split('+').filter((n) => kind !== 'h' || !ONLY_BODY.has(n)); const ims = list.map((n) => pic(kind === 'h' ? `h${shape}` : `${kind}${shape}_${n}`));
  if (!m || ims.some((q) => !q)) return false;
  list.forEach((n, k) => {
    const r = m[`${kind}_${n}`]?.[i]; if (!r || r[2] < 2) return; const im = ims[k]!, [sx, sy, w, h, dx, dy] = r;
    const c = document.createElement('canvas'), pad = Math.ceil(line) + 1; c.width = w + pad * 2; c.height = h + pad * 2; const s = c.getContext('2d')!; s.drawImage(im, sx, sy, w, h, pad, pad, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = edge; s.fillRect(0, 0, c.width, c.height);
    for (let a = 0; a < 8; a++) g.drawImage(c, x + dx - pad + Math.cos(a * 0.7854) * line, y + dy - pad + Math.sin(a * 0.7854) * line);
    g.drawImage(im, sx, sy, w, h, x + dx, y + dy, w, h);
  });
  return true;
}
