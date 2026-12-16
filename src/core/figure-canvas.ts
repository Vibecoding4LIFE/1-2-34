// Canvas origami head (same geometry as the DOM head, see figure-geom.ts).
import type { FigureLike } from './figure';
import { FACE_SCALE_CANVAS, figureGeom, shade } from './figure-geom';

export function preloadFaces(): void { /* vector, nothing to load */ }

function drawFaceOps(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number): void {
  const geo = figureGeom(p);
  g.save();
  g.translate(x, y + r * 0.08); g.scale(r * FACE_SCALE_CANVAS, r * FACE_SCALE_CANVAS);
  for (const o of geo.face) {
    const path = new Path2D(o.d);
    if (o.fill) { g.globalAlpha = o.fill === '#e2705f' ? 0.45 : 1; g.fillStyle = o.fill; g.fill(path); g.globalAlpha = 1; }
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.w ?? 0.07; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(path); }
  }
  g.restore();
}

/** Only the face (for games that draw their own coloured disc). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number): void {
  if (w < 6) return;
  drawFaceOps(g, p, x, y, w / 2 / 0.72 / 1.15);
}

export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  const geo = figureGeom(p, color);
  g.save();
  g.translate(x, y); g.scale(r, r);
  g.beginPath(); geo.outline.forEach((q, i) => (i ? g.lineTo(q[0], q[1] + 0.07) : g.moveTo(q[0], q[1] + 0.07))); g.closePath();
  g.fillStyle = shade(color, -0.3); g.fill();
  for (const f of geo.facets) {
    g.beginPath(); f.pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath();
    g.fillStyle = f.fill; g.fill();
    g.strokeStyle = shade(color, -0.22); g.lineWidth = 0.015; g.lineJoin = 'round'; g.stroke();
  }
  g.restore();
  if (r >= 7) drawFaceOps(g, p, x, y, r);
}
