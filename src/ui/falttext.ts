// Lettering from folded paper bands (docs/origami/blender/schrift.py), dyed in any colour. Capital letters, digits and a few signs.
import { sharp } from './device';
import { cutDyed } from '../core/faerben';
import { reducedMotion } from '../core/app-settings';
import { sprite } from './floors';
import { LETTERS } from './falt-masse';

const CELL = 180, CAP = 110, TOP = 53;        // cell height, height of a capital letter, its upper edge inside the cell
const GAP = 15, SPACE = 46;
const cache = new Map<string, HTMLCanvasElement>();
const up = (s: string): string => s.replace(/ß/g, 'SS').toUpperCase().replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[’'„“"]/g, '');
/** Can this text be written with the paper letters? */
export const canFold = (s: string): boolean => { const t = up(s).trim(); return t.length > 0 && [...t].every((c) => c === ' ' || c in LETTERS); };
function letter(c: string, color: string): HTMLCanvasElement | null {
  const key = c + color, hit = cache.get(key); if (hit) return hit;
  const im = sprite('falt_abc'), m = LETTERS[c]; if (!im || !m) return null;
  if (cache.size > 420) cache.clear();
  const o = cutDyed(im, m[0], m[1], m[2], CELL, color, 2.2, 8); cache.set(key, o); return o;
}
export const foldReady = (): boolean => !!sprite('falt_abc');
/** Width for capital letters of `h` px height. */
export function foldWidth(text: string, h: number): number { let w = 0; for (const c of up(text)) w += (c === ' ' ? SPACE : (LETTERS[c]?.[2] ?? 60) + GAP); return ((w - GAP) * h) / CAP; }
export interface FoldOpts { align?: 'left' | 'center'; max?: number; /** 0…1: the letters unfold one after the other */ open?: number; /** time in s: a soft wave runs through the word */ wave?: number }
/** Writes `text` with its middle on `y`. Returns false while the letters load or if a sign is missing. */
export function drawFold(g: CanvasRenderingContext2D, text: string, x: number, y: number, h: number, color: string | string[], o: FoldOpts = {}): boolean {
  if (!canFold(text) || !foldReady()) return false;
  const t = up(text).trim(); let w = foldWidth(t, h); if (o.max && w > o.max) { h *= o.max / w; w = o.max; }
  const k = h / CAP, n = [...t].length, calm = reducedMotion(); let px = o.align === 'left' ? x : x - w / 2, i = 0;
  for (const c of t) {
    if (c === ' ') { px += SPACE * k; i++; continue; }
    const im = letter(c, typeof color === 'string' ? color : color[i % color.length]), cw = LETTERS[c][2]; if (!im) return false;
    const q = o.open === undefined || calm ? 1 : Math.max(0, Math.min(1, o.open * (1 + n * 0.12) - i * 0.12)), e = q === 1 ? 1 : 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2;
    if (q > 0.02) {
      const pad = (im.width - cw) / 2, dy = o.wave === undefined || calm ? 0 : Math.sin(o.wave * 4 - i * 0.55) * h * 0.045;
      g.save(); g.translate(px + (cw * k) / 2, y + dy); if (q < 1) g.rotate((1 - e) * 0.5); g.scale(k * (0.6 + 0.4 * e), k * e); g.drawImage(im, -cw / 2 - pad, -CAP / 2 - TOP - pad); g.restore();
    }
    px += (cw + GAP) * k; i++;
  }
  return true;
}
/** The same as an element for menus and signs. `h` = letter height in CSS px. */
export function foldEl(text: string, h: number, color: string | string[], cls = ''): HTMLElement {
  const el = document.createElement('span'); el.className = `falttext ${cls}`; el.setAttribute('role', 'img'); el.setAttribute('aria-label', text);
  const c = document.createElement('canvas'), w = foldWidth(text, h) + h * 0.3, d = Math.min(3, Math.max(2, sharp())); c.width = Math.ceil(w * d); c.height = Math.ceil(h * 1.62 * d); c.style.cssText = `width:${(w / h).toFixed(3)}em;height:1.62em`; el.style.fontSize = `${h}px`; c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d')!; let tries = 0;
  const go = (): void => { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h * 2); if (!drawFold(g, text, w / 2, h * 0.92, h, color) && tries++ < 400) setTimeout(go, tries < 40 ? 60 : 300); }; // slow net: keep waiting for the letters (2 min)
  go(); el.append(c); return el;
}
/** Strong paper colours for headlines: readable on every pastel ground. */
export const HEAD = { rot: '#e2574d', blau: '#3f86c9', gruen: '#2fa07c', lila: '#8a5fd0', orange: '#ee8a2e', pink: '#dd5c8c' };
/** One tone per text, always the same. Digits do not count: a running number keeps its colour (and is not dyed again at every step). */
const TONES = Object.values(HEAD);
export const headTone = (text: string): string => { const t = text.replace(/[\d.,:%+-]/g, ''); if (!t) return HEAD.lila; let n = 0; for (const c of t) n = (n * 31 + c.charCodeAt(0)) >>> 0; return TONES[n % TONES.length]; };
/** Headline from paper letters, one piece per word so that it can wrap. Plain text (with a paper outline) if a sign is missing. */
export function foldTitle(tag: 'h1' | 'h2' | 'b', text: string, h: number, color = headTone(text), cls = ''): HTMLElement {
  const el = document.createElement(tag); el.className = `faltkopf ${cls}`;
  if (!canFold(text)) { el.textContent = text; el.classList.add('schlicht'); return el; }
  el.setAttribute('aria-label', text); text.trim().split(/\s+/).forEach((w, i) => { const s = foldEl(w, h, color, 'auf'); s.style.setProperty('--w', String(i)); el.append(s); }); return el;
}
/** Headline on one line in the middle of its place: it shrinks until everything fits (`h` = the largest letter height). */
export function fitTitle(text: string, h: number, color = headTone(text)): HTMLElement {
  const el = foldTitle('h1', text, h, color, 'passt'), parts = [...el.children] as HTMLElement[];
  const fit = (): void => {
    const room = el.clientWidth; if (room < 20) return;
    if (!parts.length) { el.style.fontSize = `${h}px`; el.style.fontSize = `${Math.min(h, (h * room) / Math.max(1, el.scrollWidth))}px`; return; }
    const need = parts.reduce((a, p) => a + parseFloat((p.firstElementChild as HTMLElement).style.width), 0) + (parts.length - 1) * 0.3, px = Math.max(11, Math.min(h, (room - 4) / need)); // in letter heights
    el.style.fontSize = `${px}px`; parts.forEach((p) => { p.style.fontSize = '1em'; });
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(el); requestAnimationFrame(fit); return el;
}
