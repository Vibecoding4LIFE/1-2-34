// Minimal screen system: one active screen, paper-fold transition between screens.
import type { RoomState } from '../core/types';
import { reducedMotion } from '../core/app-settings';
import { audio } from '../audio';
import { createFold, warmFold } from './folds';
import { scraps } from './touch';
import { applyScene } from './scene';

const ENTER_MS = 1300;

export interface Screen {
  el: HTMLElement;
  update?(s: RoomState): void;
  /** Called after the screen became visible. */
  shown?(): void;
  destroy?(): void;
}

export class Router {
  private cur: Screen | null = null;
  private pending: Screen | null = null;
  private busy = false;
  private tap: { x: number; y: number; at: number } | null = null;
  constructor(private layer: HTMLElement, private wipe: HTMLElement) {
    warmFold(); addEventListener('pointerdown', (e) => { this.tap = { x: e.clientX, y: e.clientY, at: Date.now() }; }, { capture: true, passive: true });
  }

  get current(): Screen | null { return this.cur; }

  /**
   * Paper transition: paper covers the old screen (see folds.ts), the screens are swapped underneath,
   * then the paper goes away again. It opens only after the swap is done, so a slow phone never shows a half-built screen.
   */
  show(next: Screen, o: { wipe?: boolean } = {}): void {
    if (this.pending) { this.pending.destroy?.(); this.pending.el.remove(); this.pending = null; }
    if (!o.wipe || reducedMotion() || !this.cur) { if (o.wipe && this.cur) audio.sfx('paper'); this.swap(next); return; }
    this.pending = next;
    if (this.busy) return; // the running fold picks it up
    this.busy = true;
    const w = this.wipe, r = w.getBoundingClientRect(), t = this.tap && Date.now() - this.tap.at < 1500 ? this.tap : null;
    const fold = createFold(w, t ? t.x - r.left : r.width / 2, t ? t.y - r.top : r.height / 2);
    w.classList.add('shut'); audio.sfx(fold.sound);
    setTimeout(() => {
      this.swapPending();
      // timers, not requestAnimationFrame: frames stop in a hidden tab and the paper would stay shut
      setTimeout(() => {
        w.classList.add('open'); scraps(w.parentElement!.querySelector<HTMLElement>('#overlay') ?? w, r.width / 2, r.height / 2, 18, Math.min(r.width, r.height) * 0.42); audio.sfx(fold.name === 'treppe' ? 'fold' : 'unfold');
        setTimeout(() => { w.classList.remove('shut', 'open'); w.replaceChildren(); this.busy = false; this.swapPending(); }, fold.open());
      }, 40);
    }, fold.shut());
  }

  private swapPending(): void { const p = this.pending; this.pending = null; if (p) this.swap(p); }

  private swap(next: Screen): void {
    const old = this.cur;
    if (old) { old.destroy?.(); old.el.remove(); }
    next.el.classList.add('screen');
    if (this.busy) next.el.classList.add('no-in'); // the paper reveals it, no second entrance
    if (next.el.matches('.start, .lobby, .page:not(.loading), .preview, .countdown, .results, .final')) next.el.classList.add('paper'); // all non-game screens get the paper look
    applyScene(next.el);
    next.el.classList.add('rein'); setTimeout(() => next.el.classList.remove('rein'), ENTER_MS); // the parts of the screen come in one after the other
    this.layer.appendChild(next.el);
    this.cur = next;
    next.shown?.();
  }
}
