// Origami head: a folded paper polygon (shape) made of lit and shaded facets, with a drawn face (36 expressions).
// One geometry for both the DOM (inline SVG) and the canvas (Path2D), in unit coordinates (-1..1).
import { figureOf, type FigureLike } from './figure';

export const INK = '#3b4070';
type Pt = [number, number];
export interface FaceOp { d: string; fill?: string; stroke?: string; w?: number }
export interface Geom { outline: Pt[]; facets: { pts: Pt[]; fill: string }[]; face: FaceOp[] }

function hex(c: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return [200, 200, 200];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(c: string, a: number): string {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(a >= 0 ? v + (255 - v) * a : v * (1 + a))));
  return '#' + hex(c).map(f).map((v) => v.toString(16).padStart(2, '0')).join('');
}

const ngon = (n: number, off: number, alt = 1): Pt[] =>
  Array.from({ length: n }, (_, k) => { const a = ((off + (360 / n) * k) * Math.PI) / 180; const r = k % 2 && alt !== 1 ? alt : 1; return [r * Math.cos(a), r * Math.sin(a)] as Pt; });
const starPts = (): Pt[] => Array.from({ length: 10 }, (_, k) => { const a = ((-90 + 36 * k) * Math.PI) / 180; const r = k % 2 ? 0.58 : 1; return [r * Math.cos(a), r * Math.sin(a)] as Pt; });

/** index = SHAPES order: circle, squircle, square, rhombus, star, cloud, triangle, hexagon, heart, drop, octagon, blob */
const OUTLINES: (() => Pt[])[] = [
  () => ngon(10, 18), () => ngon(8, 22.5), () => ngon(4, 45), () => ngon(4, 0), starPts, () => ngon(10, 0, 0.86), () => ngon(3, -90),
  () => ngon(6, 0), () => [[0, -0.5], [0.48, -0.95], [0.98, -0.52], [0.82, 0.22], [0, 0.98], [-0.82, 0.22], [-0.98, -0.52], [-0.48, -0.95]],
  () => [[0, -1], [0.82, 0.25], [0.52, 0.86], [-0.52, 0.86], [-0.82, 0.25]], () => ngon(8, 22.5), () => [[0.1, -0.98], [0.9, -0.4], [0.94, 0.4], [0.2, 0.96], [-0.7, 0.8], [-0.98, 0.0], [-0.6, -0.78]],
];

const EYES: ((x: number) => FaceOp[])[] = [
  (x) => [{ d: `M${x - 0.07} -.02a.07 .1 0 1 0 .14 0a.07 .1 0 1 0 -.14 0`, fill: INK }],
  (x) => [{ d: `M${x - 0.1} .04q.1 -.16 .2 0`, stroke: INK, w: 0.07 }],
  (x) => [{ d: `M${x - 0.1} -.02a.1 .13 0 1 0 .2 0a.1 .13 0 1 0 -.2 0`, fill: INK }, { d: `M${x - 0.06} -.07a.03 .03 0 1 0 .06 0a.03 .03 0 1 0 -.06 0`, fill: '#fff' }],
  (x) => [{ d: `M${x - 0.1} 0h.2`, stroke: INK, w: 0.07 }],
  (x) => [{ d: `M${x - 0.07} -.03a.07 .07 0 1 0 .14 0a.07 .07 0 1 0 -.14 0`, fill: INK }],
  (x) => [{ d: `M${x - 0.1} -.06l.2 .06l-.2 .06`, stroke: INK, w: 0.06 }],
];
const MOUTHS: FaceOp[][] = [
  [{ d: 'M-.16 .26q.16 .16 .32 0', stroke: INK, w: 0.07 }],
  [{ d: 'M-.17 .22q.17 .26 .34 0z', fill: INK }],
  [{ d: 'M-.05 .28a.05 .06 0 1 0 .1 0a.05 .06 0 1 0 -.1 0', fill: INK }],
  [{ d: 'M-.13 .3h.26', stroke: INK, w: 0.07 }],
  [{ d: 'M-.2 .22q.1 .16 .2 0q.1 .16 .2 0', stroke: INK, w: 0.06 }],
  [{ d: 'M-.15 .24q.15 .22 .3 0z', fill: INK }, { d: 'M-.05 .32q.05 .1 .1 0z', fill: '#e2705f' }],
];

export function figureGeom(p: FigureLike, color: string = p.color): Geom {
  const f = figureOf(p);
  const outline = OUTLINES[f.shape % OUTLINES.length]();
  const c: Pt = [-0.08, -0.16];
  const facets = outline.map((a, k) => {
    const b = outline[(k + 1) % outline.length];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const L = (-mx - my) / (Math.hypot(mx, my) * 1.414 + 1e-6); // light from the top left
    return { pts: [c, a, b] as Pt[], fill: shade(color, L * 0.3 - 0.02) };
  });
  const face: FaceOp[] = [
    ...EYES[f.face % 6](-0.3), ...EYES[f.face % 6](0.3), ...MOUTHS[Math.floor(f.face / 6) % 6],
    { d: 'M-.6 .2a.1 .06 0 1 0 .2 0a.1 .06 0 1 0 -.2 0', fill: '#e2705f' },
    { d: 'M.4 .2a.1 .06 0 1 0 .2 0a.1 .06 0 1 0 -.2 0', fill: '#e2705f' },
  ];
  return { outline, facets, face };
}

const FACE_SCALE = 0.72;
export function figureSvg(p: FigureLike): string {
  const g = figureGeom(p);
  const poly = (pts: Pt[]) => pts.map((q) => q.map((v) => +v.toFixed(3)).join(',')).join(' ');
  const facets = g.facets.map((t) => `<polygon points="${poly(t.pts)}" fill="${t.fill}" stroke="${shade(p.color, -0.22)}" stroke-width=".015" stroke-linejoin="round"/>`).join('');
  const face = g.face.map((o) => `<path d="${o.d}" ${o.fill ? `fill="${o.fill}"` : 'fill="none"'}${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${o.fill === '#e2705f' ? ' opacity=".45"' : ''}/>`).join('');
  return `<svg viewBox="-1.08 -1.08 2.16 2.16" aria-hidden="true" focusable="false"><polygon points="${poly(g.outline)}" fill="${shade(p.color, -0.3)}" transform="translate(0 .07)"/>${facets}<g transform="translate(0 .08) scale(${FACE_SCALE})">${face}</g></svg>`;
}
export const FACE_SCALE_CANVAS = FACE_SCALE;
