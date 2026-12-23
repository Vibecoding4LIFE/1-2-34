// The folded cardboard button for canvas games: same rendered light and shadow as the DOM buttons, laid over any colour.
import AUF from '../assets/origami/knopf/licht_auf.webp';
import AB from '../assets/origami/knopf/licht_ab.webp';
const pics = new Map<string, HTMLImageElement>();
const pic = (u: string): HTMLImageElement | null => { let im = pics.get(u); if (!im) { im = new Image(); im.src = u; pics.set(u, im); } return im.complete && im.naturalWidth ? im : null; };
/** Draws one button; false while the pictures are loading. */
export function karton(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, down: boolean): boolean {
  const auf = pic(AUF), ab = pic(AB), im = down ? ab : auf; if (!im) return false;
  const W = im.naturalWidth, H = im.naturalHeight, r = Math.min(18, w * 0.3, h * 0.36), rb = r * 1.12, c = r * 0.52;
  g.fillStyle = color; g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x + c, y + h); g.lineTo(x, y + h - c); g.lineTo(x, y + c); g.closePath();
  g.save(); g.shadowColor = 'rgba(80,50,30,.28)'; g.shadowBlur = 5; g.shadowOffsetY = down ? 1 : 4; g.fill(); g.restore();
  g.save(); g.clip();
  const sx = [0, 78, W - 78, W], sy = [0, 78, H - 86, H], dx = [x, x + r, x + w - r, x + w], dy = [y, y + r, y + h - rb, y + h];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(im, sx[i], sy[j], sx[i + 1] - sx[i], sy[j + 1] - sy[j], dx[i], dy[j], dx[i + 1] - dx[i] + (i < 2 ? 0.4 : 0), dy[j + 1] - dy[j] + (j < 2 ? 0.4 : 0));
  g.restore(); return true;
}
