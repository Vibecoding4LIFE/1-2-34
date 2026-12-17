// Moderator mascot "Blitz": peeks in with a speech bubble. Subtitle text is always shown;
// the voice (speechSynthesis) is optional and controlled in settings.
import { audio } from '../audio';
import { h } from './dom';
import MASCOT_IMG from '../assets/origami/ui/mas_01_jubel.webp';


class Mascot {
  private root: HTMLElement | null = null;
  private bubble!: HTMLElement;
  private timer = 0;
  private enabled = true;

  init(parent: HTMLElement): void {
    const fig = h('div', { class: 'mascot-fig' });
    fig.innerHTML = `<img src="${MASCOT_IMG}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">`; // constant markup
    this.bubble = h('div', { class: 'mascot-bubble', role: 'status', 'aria-live': 'polite' });
    this.root = h('div', { class: 'mascot' }, fig, this.bubble);
    parent.appendChild(this.root);
  }

  /** Hide completely (e.g. during a running game). */
  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) this.hide();
  }

  say(text: string, o: { ms?: number; speak?: boolean } = {}): void {
    if (!this.root || !this.enabled) return;
    this.bubble.textContent = text;
    this.root.classList.add('on');
    clearTimeout(this.timer);
    const compact = window.innerHeight <= 600 || window.innerWidth <= 360; // bubble covers more there: show it shorter
    const ms = o.ms ?? Math.max(3200, text.length * 85);
    this.timer = window.setTimeout(() => this.hide(), compact ? Math.min(ms, 2600) : ms);
    if (o.speak !== false) audio.speak(text);
  }

  hide(): void { this.root?.classList.remove('on'); clearTimeout(this.timer); }
}
export const mascot = new Mascot();
