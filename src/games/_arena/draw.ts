// Small canvas helpers shared by the arena games. Everything is plain shapes + emoji; no per-frame allocations.
import { drawFold, HEAD } from '../../ui/falttext';
import { FX, keyed, strip, type FxKind } from '../../ui/floors';
import { fitFont } from '../../core/text-fit';
import { drawFigure } from '../../core/figure-canvas';
import type { FigureLike } from '../../core/figure';
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** Display font for big words and numbers; missing signs fall back to the system font. */
export const DISPLAY = `"Titan One", ${FONT}`;

/** Headline colour: a named fill stays in its family, dark text gets a strong paper colour of its own. */
const TONES = [HEAD.rot, HEAD.blau, HEAD.gruen, HEAD.lila, HEAD.orange, HEAD.pink];
function headColor(text: string, fill: string): string {
  const f = fill.toLowerCase(); if (f === '#f58e84') return HEAD.rot; if (f === '#7dbdf0') return HEAD.blau; if (f === '#7fcf97') return HEAD.gruen; if (f === '#ffd95e' || f === '#f5c242') return HEAD.orange;
  if (/^[\d.,:%+-]+$/.test(text)) return HEAD.lila; let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TONES[h % TONES.length];
}
export function outlinedText(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill = '#fff', stroke = '#0b0320', maxWidth = 0): void {
  if (size >= 26 && drawFold(g, text, x, y, size * 0.78, headColor(text, fill), { align: g.textAlign === 'left' || g.textAlign === 'start' ? 'left' : 'center', max: maxWidth })) return; // big words are folded from paper bands
  if (maxWidth > 0) size = fitFont(g, text, maxWidth, size, 400, DISPLAY); else g.font = `400 ${size}px ${DISPLAY}`; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.22);
  g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
}

/** Round avatar. pattern 0..3 draws a different rim decoration so colour is never the only cue. */
export function avatar(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, pattern: number, who: string | FigureLike, me: boolean, t: number, alpha = 1): void {
  g.globalAlpha = alpha;
  if (me) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r * 0.18); g.globalAlpha = alpha * (0.55 + 0.35 * Math.sin(t * 5.5)); g.beginPath(); g.arc(x, y, r * 1.38, 0, 6.2832); g.stroke(); g.globalAlpha = alpha; }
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
  g.lineWidth = Math.max(3, r * 0.13); g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,249,238,.75)'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke();
  g.strokeStyle = frac >= 1 ? '#7FCF97' : '#F5C242';
  g.beginPath(); g.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * Math.max(0.001, Math.min(1, frac))); g.stroke();
}

/** Floating "+1" style labels without per-frame allocation (fixed pool). */
export class Floats {
  private x = new Float32Array(24); private y = new Float32Array(24); private life = new Float32Array(24);
  private text: string[] = new Array(24).fill(''); private col: string[] = new Array(24).fill('#fff');
  private n = 0; private fxs: { kind: FxKind; x: number; y: number; size: number; t: number; color: string; rot: number }[] = [];
  /** Paper effect under the labels, for games without scraps. */
  fx(kind: FxKind, x: number, y: number, size: number, color = '', rot = 0): void { if (this.fxs.length > 9) this.fxs.shift(); this.fxs.push({ kind, x, y, size, t: 0, color, rot }); }
  add(x: number, y: number, text: string, col = '#FFD95E'): void {
    const k = this.n < 24 ? this.n++ : 0;
    this.x[k] = x; this.y[k] = y; this.life[k] = 1; this.text[k] = text; this.col[k] = col;
  }
  /** Positions are in screen space. */
  draw(g: CanvasRenderingContext2D, dt: number, size: number): void {
    if (this.fxs.length) this.fxs = this.fxs.filter((q) => drawFx(g, q, dt));
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < this.n; k++) {
      if (this.life[k] <= 0) continue;
      this.life[k] -= dt * 0.85; this.y[k] -= dt * 46 * this.life[k];
      g.globalAlpha = Math.max(0, Math.min(1, this.life[k] * 1.6));
      outlinedText(g, this.text[k], this.x[k], this.y[k], size, this.col[k]);
    }
    g.globalAlpha = 1;
  }
}

/** Draws one running effect and moves it on; false when it is over. */
export function drawFx(g: CanvasRenderingContext2D, q: { kind: FxKind; x: number; y: number; size: number; t: number; color: string; rot: number }, dt: number): boolean {
  const [name, n, sec, up] = FX[q.kind], e = q.t / sec; if (e >= 1) return false; q.t += dt; const f = Math.min(n - 0.01, e * n), old = g.globalAlpha, y = q.y - q.size * up; g.globalAlpha = old * Math.min(1, (1 - e) * 3.5);
  if (q.color) { const im = keyed(name, q.color, 1.2, n, Math.floor(f)); if (im) { const h = (q.size * im.height) / im.width; g.drawImage(im, q.x - q.size / 2, y - h / 2, q.size, h); } } else strip(g, name, n, f, q.x, y, q.size, q.rot, f < n - 1);
  g.globalAlpha = old; return true;
}

/** Little folded paper scraps (goals, hits, landings). Fixed pool, no allocation while playing. */
export class Scraps {
  private d = new Float32Array(120 * 7); private c: string[] = new Array(120).fill('#fff'); private k = 0;
  burst(x: number, y: number, n: number, colors: readonly string[], speed = 160, up = 60): void {
    for (let i = 0; i < n; i++) {
      const o = this.k * 7, a = Math.random() * 6.2832, v = speed * (0.35 + Math.random() * 0.65);
      this.d[o] = x; this.d[o + 1] = y; this.d[o + 2] = Math.cos(a) * v; this.d[o + 3] = Math.sin(a) * v - up; this.d[o + 4] = 0.8 + Math.random() * 0.7; this.d[o + 5] = Math.random() * 6; this.d[o + 6] = 3 + Math.random() * 4;
      this.c[this.k] = colors[i % colors.length]; this.k = (this.k + 1) % 120;
    }
  }
  private fxs: { kind: FxKind; x: number; y: number; size: number; t: number; color: string; rot: number }[] = [];
  /** Plays a rendered paper effect once. `size` = width in px, `color` dyes the splash. */
  fx(kind: FxKind, x: number, y: number, size: number, color = '', rot = 0): void { if (this.fxs.length > 13) this.fxs.shift(); this.fxs.push({ kind, x, y, size, t: 0, color, rot }); }
  /** Paper bang: a rendered star that bursts into scraps. */
  bang(x: number, y: number, size: number): void { this.fx('knall', x, y, size); }
  /** Positions are in screen space; gravity in px/s². */
  draw(g: CanvasRenderingContext2D, dt: number, gravity = 220): void {
    const d = this.d; if (this.fxs.length) this.fxs = this.fxs.filter((q) => drawFx(g, q, dt));
    for (let i = 0, o = 0; i < 120; i++, o += 7) {
      if (d[o + 4] <= 0) continue;
      d[o + 4] -= dt; d[o + 3] += gravity * dt; d[o] += d[o + 2] * dt; d[o + 1] += d[o + 3] * dt; d[o + 5] += dt * 5;
      const s = d[o + 6], w = Math.cos(d[o + 5]) * s, h = s * 0.7; // turning paper: the width swings
      g.globalAlpha = Math.max(0, Math.min(1, d[o + 4] * 3)); g.fillStyle = this.c[i];
      g.beginPath(); g.moveTo(d[o] - w, d[o + 1] - h); g.lineTo(d[o] + w, d[o + 1] - h * 0.4); g.lineTo(d[o] + w * 0.6, d[o + 1] + h); g.lineTo(d[o] - w * 0.8, d[o + 1] + h * 0.5); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
}
export const PARTY = ['#F285A8', '#FFB46E', '#A8E6BC', '#B79BEA', '#A6DAF7', '#FFD95E'];
/** Soft flat shadow under a thing standing on the floor. */
export function shadow(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  g.fillStyle = 'rgba(80,50,30,.18)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill();
}

/** Folded paper disc: `n` facets, lit from the top left. */
const gems = new Map<string, HTMLCanvasElement>();
export function gem(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, n = 10): void {
  const q = Math.max(4, Math.ceil(r / 4) * 4), key = `${color}|${q}|${n}`; let c = gems.get(key);
  if (!c) { if (gems.size > 80) gems.clear(); c = document.createElement('canvas'); c.width = c.height = q * 4; const k = c.getContext('2d')!; k.scale(2, 2); paintGem(k, q, q, q, color, n); gems.set(key, c); }
  g.drawImage(c, x - r, y - r, r * 2, r * 2);
}
function paintGem(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, n: number): void {
  const st = (Math.PI * 2) / n; g.fillStyle = color; g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(i * st) * r, y + Math.sin(i * st) * r); g.closePath(); g.fill();
  for (let i = 0; i < n; i++) {
    const a = i * st, b = a + st, m = Math.cos(a + st / 2 + 2.2), q = r * 0.66; g.fillStyle = m > 0 ? `rgba(255,255,255,${(0.42 * m).toFixed(2)})` : `rgba(90,45,60,${(-0.26 * m).toFixed(2)})`;
    g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.closePath(); g.fill();
  }
}
