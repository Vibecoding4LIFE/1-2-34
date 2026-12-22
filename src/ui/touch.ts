// Every button answers a finger at once: a short buzz on touch, a spring back on release, a few paper scraps when it fires.
import { reducedMotion } from '../core/app-settings';
import { vibrate } from './device';
import { h } from './dom';

const PRESS = 'button, .btn, .tile, .tgl, [role="button"]', SCRAPS = ['#F285A8', '#FFD95E', '#A8E6BC', '#A6DAF7', '#B79BEA', '#FFB46E'];
const hit = (e: Event): HTMLElement | null => { const b = (e.target as Element | null)?.closest?.<HTMLElement>(PRESS) ?? null; return b && !(b as HTMLButtonElement).disabled ? b : null; };
let live = 0;

export function scraps(layer: HTMLElement, x: number, y: number, n: number, reach: number): void {
  for (let i = 0; i < n && live < 42; i++) {
    const a = (i / n) * 6.283 + Math.random() * 0.7, d = reach * (0.6 + Math.random() * 0.6), s = 6 + Math.random() * 7, r = Math.random() * 360;
    const e = h('i', { class: 'fetz', style: `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${SCRAPS[(i + Math.floor(x)) % SCRAPS.length]}` }); layer.append(e); live++;
    const run = e.animate([{ transform: `translate(-50%,-50%) rotate(${r}deg)`, opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px) rotate(${r + 200}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 22}px) rotate(${r + 330}deg) scale(.4)`, opacity: 0 }], { duration: 460 + Math.random() * 160, easing: 'cubic-bezier(.23,1,.32,1)' });
    const gone = () => { e.remove(); live--; }; run.onfinish = gone; run.oncancel = gone;
  }
}

export function initTouch(layer: HTMLElement): void {
  let down: HTMLElement | null = null;
  document.addEventListener('pointerdown', (e) => { down = hit(e); if (down && !down.classList.contains('ctl-btn')) vibrate(9); }, { capture: true, passive: true });
  const up = (): void => { const b = down; down = null; if (b?.isConnected && !reducedMotion()) b.animate([{ scale: '.95' }, { scale: '1.035', offset: 0.55 }, { scale: '1' }], { duration: 230, easing: 'ease-out' }); };
  document.addEventListener('pointerup', up, { capture: true, passive: true }); document.addEventListener('pointercancel', () => { down = null; }, { capture: true, passive: true });
  document.addEventListener('click', (e) => {
    const b = hit(e); if (!b || reducedMotion() || !e.isTrusted) return;
    const r = b.getBoundingClientRect(), o = layer.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    scraps(layer, x - o.left, y - o.top, b.closest('.stage') ? 5 : 8, Math.min(70, 26 + r.height * 0.5));
  }, { capture: true, passive: true });
}
