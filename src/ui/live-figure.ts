// A whole paper animal that moves on a menu screen (winner podium, profile). Heads stay heads everywhere else.
import type { FigureLike } from '../core/figure';
import { reducedMotion } from '../core/app-settings';
import { drawRunner, preloadRunner, type Pose } from './runner';

/** `u` = size in px (the animal is about 1.5 u high, ears on top). The loop ends when the element leaves the page. */
export function liveFigure(p: FigureLike, pose: Pose, u: number, wait = 0): HTMLCanvasElement {
  const c = document.createElement('canvas'), W = u * 1.75, H = u * 2.35, d = Math.min(3, window.devicePixelRatio || 1); c.className = 'lebfig'; c.width = Math.ceil(W * d); c.height = Math.ceil(H * d); c.style.aspectRatio = `${W} / ${H}`; c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d')!, t0 = performance.now(); let last = 0, seen = false; preloadRunner([p], true);
  const go = (now: number): void => {
    if (c.isConnected) seen = true; else if (seen || now - t0 > 8000) return; requestAnimationFrame(go); if (now - last < 30 || !c.isConnected) return; last = now;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(80,50,30,.18)'; g.beginPath(); g.ellipse(W / 2, H - u * 0.13, u * 0.42, u * 0.1, 0, 0, 6.2832); g.fill();
    drawRunner(g, p, W / 2, H - u * 0.12, u, reducedMotion() || now - t0 < wait * 1000 ? 'stand' : pose, 0, 'side');
  };
  requestAnimationFrame(go); return c;
}
