// Minimal screen system: one active screen, paper-fold transition between screens.
import type { RoomState } from '../core/types';
import { reducedMotion } from '../core/app-settings';
import { audio } from '../audio';
import { applyScene } from './scene';

/** Paper transitions: [shut, open] in ms. Must match the #wipe animations in origami.css (duration + longest delay). */
const FOLDS = { falt: [280, 360], fan: [310, 400], plane: [400, 420] } as const;
type Fold = keyof typeof FOLDS;
/** Menu pages: a paper plane pulls the new page in. Everything about a game: a fan. Lobby and results: four corners. */
const foldFor = (el: HTMLElement): Fold => (el.matches('.start, .page') ? 'plane' : el.matches('.lobby, .results, .final') ? 'falt' : 'fan');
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
  constructor(private layer: HTMLElement, private wipe: HTMLElement) {}

  get current(): Screen | null { return this.cur; }

  /**
   * Paper transition: paper covers the old screen (see `foldFor`), the screens are swapped underneath,
   * then the paper goes away again. It opens only after the swap is done, so a slow phone never shows a half-built screen.
   */
  show(next: Screen, o: { wipe?: boolean } = {}): void {
    if (this.pending) { this.pending.destroy?.(); this.pending.el.remove(); this.pending = null; }
    if (!o.wipe || reducedMotion() || !this.cur) { if (o.wipe && this.cur) audio.sfx('paper'); this.swap(next); return; }
    this.pending = next;
    if (this.busy) return; // the running fold picks it up
    this.busy = true;
    const w = this.wipe.classList, fold = foldFor(next.el), [shutMs, openMs] = FOLDS[fold];
    this.wipe.dataset.fold = fold;
    w.add('shut'); audio.sfx(fold === 'plane' ? 'whoosh' : 'fold', fold === 'plane' ? { volume: 0.6 } : undefined);
    setTimeout(() => {
      this.swapPending();
      // timers, not requestAnimationFrame: frames stop in a hidden tab and the paper would stay shut
      setTimeout(() => {
        w.add('open'); audio.sfx('unfold');
        setTimeout(() => { w.remove('shut', 'open'); this.busy = false; this.swapPending(); }, openMs);
      }, 40);
    }, shutMs);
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
