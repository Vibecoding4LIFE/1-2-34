// Canvas figure, unstyled placeholder: a plain coloured disc. The new design replaces this; the API stays.
import { figureOf, type FigureLike } from './figure';

export function preloadFaces(): void { /* nothing to load yet */ }

/** Only the face: nothing is drawn until the new design provides one. */
export function drawFace(_g: CanvasRenderingContext2D, _p: FigureLike, _x: number, _y: number, _w: number): void { /* none */ }

export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color): void {
  void figureOf(p);
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill();
}
