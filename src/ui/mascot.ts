// Moderator lines, unstyled placeholder: shows the text plainly. The new design replaces the look, the API stays.
class Mascot {
  private el: HTMLElement | null = null;
  private timer = 0;
  private enabled = true;
  init(root: HTMLElement): void { this.el = document.createElement('div'); this.el.className = 'mascot-line'; this.el.hidden = true; root.appendChild(this.el); }
  say(text: string, o: { ms?: number } = {}): void {
    if (!this.el || !this.enabled) return;
    this.el.textContent = text; this.el.hidden = false;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.hide(), o.ms ?? 3200);
  }
  hide(): void { if (this.el) this.el.hidden = true; }
  setEnabled(on: boolean): void { this.enabled = on; if (!on) this.hide(); }
}
export const mascot = new Mascot();
