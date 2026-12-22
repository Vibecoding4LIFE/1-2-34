// The host of the show: a folded crane with a microphone. Slides in with a speech bubble; the text is always shown,
// the voice (speechSynthesis) is optional and controlled in settings. On the result screens it stays on stage.
import { audio } from '../audio';
import { reducedMotion } from '../core/app-settings';
import { cutDyed } from '../core/faerben';
import { h } from './dom';
import SHEET from '../assets/origami/neu/moderator.webp';

const W = 139, H = 176; // one picture; 0-7 talks, 8-13 stands, 14-21 cheers (docs/origami/blender/moderator.py)
const MOVES = { talk: [0, 8, 6.5], idle: [8, 6, 3], cheer: [14, 8, 6.5] } as const;
type Move = keyof typeof MOVES;

class Mascot {
  private root: HTMLElement | null = null;
  private bubble!: HTMLElement;
  private cv!: HTMLCanvasElement;
  private img: HTMLImageElement | null = null;
  private cells: HTMLCanvasElement[] = [];
  private timer = 0;
  private enabled = true;
  private staying = false;
  private move: Move = 'idle';
  private until = 0;
  private t = 0;
  private last = 0;
  private running = false;

  init(parent: HTMLElement): void {
    this.cv = document.createElement('canvas'); this.cv.width = (W + 6) * 2; this.cv.height = (H + 6) * 2; this.cv.setAttribute('aria-hidden', 'true');
    this.bubble = h('div', { class: 'mascot-bubble', role: 'status', 'aria-live': 'polite' });
    this.root = h('div', { class: 'mascot' }, h('div', { class: 'mascot-fig' }, this.cv), this.bubble);
    parent.appendChild(this.root);
  }

  /** Hide completely (e.g. during a running game). */
  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) { this.stay(false); this.hide(); }
  }

  /** Stand on stage even without words (results, award ceremony: there is a place for it). */
  stay(on: boolean): void { this.staying = on; this.root?.classList.toggle('da', on && this.enabled); if (on) this.play('idle'); }

  say(text: string, o: { ms?: number; speak?: boolean; mood?: 'talk' | 'cheer' } = {}): void {
    if (!this.root || !this.enabled) return;
    this.bubble.textContent = text;
    this.root.classList.add('on');
    clearTimeout(this.timer);
    const compact = !this.staying && (window.innerHeight <= 600 || window.innerWidth <= 360); // elsewhere the bubble covers more on phones: show it shorter
    const ms = o.ms ?? Math.max(3200, text.length * 85), show = compact ? Math.min(ms, Math.max(2600, text.length * 60)) : ms;
    this.timer = window.setTimeout(() => this.hide(), show);
    this.until = performance.now() + Math.min(show - 300, 700 + text.length * 55); this.play(o.mood ?? 'talk');
    if (o.speak !== false) audio.speak(text);
  }

  hide(): void { this.root?.classList.remove('on'); clearTimeout(this.timer); if (this.staying) this.play('idle'); }

  private play(m: Move): void {
    if (m !== this.move) { this.move = m; this.t = 0; }
    if (!this.img) { this.img = new Image(); this.img.src = SHEET; }
    if (!this.running) { this.running = true; this.last = 0; requestAnimationFrame(this.frame); }
  }
  private cell(i: number): HTMLCanvasElement { return (this.cells[i] ??= cutDyed(this.img!, i * W, 0, W, H, '', 1, 1.4)); }
  private frame = (now: number): void => {
    const r = this.root; if (!r || !(r.classList.contains('on') || r.classList.contains('da') || now < this.until + 900)) { this.running = false; return; }
    requestAnimationFrame(this.frame); if (now - this.last < 30) return; const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0; this.last = now;
    if (!this.img?.complete || !this.img.naturalWidth) return;
    if (this.move !== 'idle' && now > this.until) { this.move = 'idle'; this.t = 0; }
    const [from, n, rate] = MOVES[this.move]; this.t += reducedMotion() ? 0 : dt * rate;
    const g = this.cv.getContext('2d')!, a = Math.floor(this.t), q = Math.max(0, (this.t - a - 0.55) / 0.45), c = this.cell(from + (a % n)); // short soft change to the next picture
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W + 6, H + 6); g.globalAlpha = 1; g.drawImage(c, 0, 0);
    if (q > 0) { g.globalAlpha = q; g.drawImage(this.cell(from + ((a + 1) % n)), 0, 0); g.globalAlpha = 1; }
  };
}
export const mascot = new Mascot();
