// Small canvas helpers shared by the arena games. Everything is plain shapes + emoji; no per-frame allocations.
import { fitFont } from '../../core/text-fit';
import { drawFigure } from '../../core/figure-canvas';
import type { FigureLike } from '../../core/figure';
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function outlinedText(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill = '#fff', stroke = '#0b0320', maxWidth = 0): void {
  if (maxWidth > 0) size = fitFont(g, text, maxWidth, size, 900, FONT); else g.font = `900 ${size}px ${FONT}`; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.22);
  g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
}

/** Round avatar. pattern 0..3 draws a different rim decoration so colour is never the only cue. */
export function avatar(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, pattern: number, who: string | FigureLike, me: boolean, t: number, alpha = 1): void {
  g.globalAlpha = alpha;
  if (me) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r * 0.18); g.globalAlpha = alpha * (0.55 + 0.35 * Math.sin(t * 8)); g.beginPath(); g.arc(x, y, r * 1.38, 0, 6.2832); g.stroke(); g.globalAlpha = alpha; }
  if (typeof who !== 'string') { drawFigure(g, who, x, y, r * 0.88, color); g.globalAlpha = 1; return; } // head sticker: shape + face tell players apart, no pattern rim needed
  const emoji = who;
  g.fillStyle = color; g.strokeStyle = '#0b0320'; g.lineWidth = Math.max(2, r * 0.16);
  g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.stroke();
  rim(g, x, y, r, pattern);
  if (r >= 8 && emoji) { g.font = `${Math.round(r * 1.25)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(emoji, x, y + r * 0.06); }
  g.globalAlpha = 1;
}

export function rim(g: CanvasRenderingContext2D, x: number, y: number, r: number, pattern: number): void {
  if (pattern === 0) return;
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = 'rgba(255,255,255,.95)';
  if (pattern === 1) { g.lineWidth = Math.max(1.5, r * 0.18); g.setLineDash([r * 0.5, r * 0.4]); g.beginPath(); g.arc(x, y, r * 0.82, 0, 6.2832); g.stroke(); g.setLineDash([]); }
  else if (pattern === 2) { for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, Math.max(1.5, r * 0.13), 0, 6.2832); g.fill(); } }
  else { g.lineWidth = Math.max(2, r * 0.3); g.strokeStyle = 'rgba(11,3,32,.55)'; g.beginPath(); g.arc(x, y, r * 0.85, 0.3, 2.4); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.85, 3.44, 5.54); g.stroke(); }
}

/** Team badge: team 0 = triangle, team 1 = square (colour-blind safe). */
export function teamBadge(g: CanvasRenderingContext2D, x: number, y: number, s: number, team: number, color: string): void {
  g.fillStyle = color; g.strokeStyle = '#0b0320'; g.lineWidth = Math.max(1.5, s * 0.22); g.beginPath();
  if (team === 0) { g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); g.closePath(); }
  else g.rect(x - s * 0.85, y - s * 0.85, s * 1.7, s * 1.7);
  g.fill(); g.stroke();
}

/** Cooldown ring around an avatar: green full circle when ready, yellow arc filling while recharging. */
export function cooldownRing(g: CanvasRenderingContext2D, x: number, y: number, r: number, frac: number): void {
  g.lineWidth = Math.max(3, r * 0.22); g.lineCap = 'round';
  g.strokeStyle = 'rgba(11,3,32,.5)'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke();
  g.strokeStyle = frac >= 1 ? '#7dff9a' : '#ffd23f';
  g.beginPath(); g.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * Math.max(0.001, Math.min(1, frac))); g.stroke();
}

/** Floating "+1" style labels without per-frame allocation (fixed pool). */
export class Floats {
  private x = new Float32Array(24); private y = new Float32Array(24); private life = new Float32Array(24);
  private text: string[] = new Array(24).fill(''); private col: string[] = new Array(24).fill('#fff');
  private n = 0;
  add(x: number, y: number, text: string, col = '#ffd23f'): void {
    const k = this.n < 24 ? this.n++ : 0;
    this.x[k] = x; this.y[k] = y; this.life[k] = 1; this.text[k] = text; this.col[k] = col;
  }
  /** Positions are in screen space. */
  draw(g: CanvasRenderingContext2D, dt: number, size: number): void {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < this.n; k++) {
      if (this.life[k] <= 0) continue;
      this.life[k] -= dt * 1.2; this.y[k] -= dt * 38;
      g.globalAlpha = Math.max(0, Math.min(1, this.life[k] * 1.6));
      outlinedText(g, this.text[k], this.x[k], this.y[k], size, this.col[k]);
    }
    g.globalAlpha = 1;
  }
}
