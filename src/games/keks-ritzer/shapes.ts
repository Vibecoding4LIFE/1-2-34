// Cookie shapes as closed lines in the square -1..1, sampled evenly so that "progress" means the same way everywhere.
export const SAMPLES = 260;
export interface Shape { name: string; pts: Float64Array; len: number }
type P = [number, number];
const arc = (cx: number, cy: number, r: number, a: number, b: number, n = 16, ry = r): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * ry]; });
const PI = Math.PI;
const heart = (): P[] => Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * 2 * PI; return [0.055 * 16 * Math.sin(t) ** 3, -0.055 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 0.08]; });
const star = (): P[] => Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.42 : 0.95, a = -PI / 2 + (i * PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r + 0.06]; });
const RAW: readonly [string, () => P[]][] = [
  ['Kreis', () => arc(0, 0, 0.8, -PI / 2, 1.5 * PI, 60)],
  ['Drachen', () => [[0, -0.95], [0.72, -0.2], [0, 0.95], [-0.72, -0.2]]],
  ['Herz', heart],
  ['Haus', () => [[0, -0.92], [0.85, -0.15], [0.6, -0.15], [0.6, 0.8], [0.2, 0.8], [0.2, 0.25], [-0.2, 0.25], [-0.2, 0.8], [-0.6, 0.8], [-0.6, -0.15], [-0.85, -0.15]]],
  ['Mond', () => [...arc(0.05, 0, 0.88, -PI * 0.4, -PI * 1.6, 40), ...arc(0.42, 0, 0.8, PI * 0.62, PI * 1.38, 26, 0.74)]],
  ['Stern', star],
  ['Fisch', () => [...arc(-0.18, 0, 0.72, -PI * 0.17, -PI * 1.83, 40, 0.5), [0.9, 0.55], [0.72, 0], [0.9, -0.55]]],
  ['Regenschirm', () => [...arc(0, -0.05, 0.9, -PI / 2, 0, 14), ...arc(0.62, -0.05, 0.28, 0, -PI, 10, 0.2), [0.09, -0.05], [0.09, 0.62], ...arc(-0.13, 0.62, 0.22, 0, PI, 10), ...arc(-0.13, 0.62, 0.07, PI, 0, 5), [-0.06, -0.05], ...arc(-0.62, -0.05, 0.28, 0, -PI, 10, 0.2), ...arc(0, -0.05, 0.9, -PI, -PI / 2, 14)]],
  ['Krone', () => [[0, -0.85], [0.3, -0.05], [0.88, -0.6], [0.72, 0.7], [-0.72, 0.7], [-0.88, -0.6], [-0.3, -0.05]]],
  ['Blitz', () => [[0.25, -0.95], [-0.5, 0.15], [-0.06, 0.15], [-0.28, 0.95], [0.55, -0.2], [0.1, -0.2], [0.5, -0.95]]],
];
export const SHAPES: readonly Shape[] = RAW.map(([name, f]) => {
  const p = f(), m = p.length, seg = p.map((a, i) => Math.hypot(p[(i + 1) % m][0] - a[0], p[(i + 1) % m][1] - a[1])), len = seg.reduce((a, b) => a + b, 0), pts = new Float64Array((SAMPLES + 1) * 2);
  let k = 0, at = 0; for (let i = 0; i <= SAMPLES; i++) { const d = (i / SAMPLES) * len; while (k < m - 1 && at + seg[k] < d - 1e-9) at += seg[k++]; const u = seg[k] ? Math.min(1, (d - at) / seg[k]) : 0, a = p[k], b = p[(k + 1) % m]; pts[i * 2] = a[0] + (b[0] - a[0]) * u; pts[i * 2 + 1] = a[1] + (b[1] - a[1]) * u; }
  return { name, pts, len };
});
/** Easy, middle, hard shapes: the cookies of a match get trickier. */
export const plan = (shuffle: <T>(a: T[]) => T[]): number[] => [...shuffle([0, 1, 2]).slice(0, 1), ...shuffle([3, 4, 5, 9]).slice(0, 2), ...shuffle([6, 8]).slice(0, 1), 7];
