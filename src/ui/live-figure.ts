// A whole paper animal that moves on a menu screen (winner podium, profile). Heads stay heads everywhere else.
import { sharp } from './device';
import type { FigureLike } from '../core/figure';
import { reducedMotion } from '../core/app-settings';
import { drawRunner, preloadRunner, type Pose } from './runner';
import { animalFrame, animalPic, HAT_ROOM } from '../core/animal-assets';
import { figureOf } from '../core/figure';
import { wearKey } from '../core/kleid';

/** `u` = size in px (the animal is about 1.5 u high, ears on top). The loop ends when the element leaves the page. */
export function liveFigure(p: FigureLike, pose: Pose, u: number, wait = 0): HTMLCanvasElement {
  const c = document.createElement('canvas'), W = u * 1.75, H = u * 2.35, d = Math.min(3, sharp()); c.className = 'lebfig'; c.width = Math.ceil(W * d); c.height = Math.ceil(H * d); c.style.aspectRatio = `${W} / ${H}`; c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d')!, t0 = performance.now(); let last = 0, seen = false; preloadRunner([p], true);
  const go = (now: number): void => {
    if (c.isConnected) seen = true; else if (seen || now - t0 > 8000) return; requestAnimationFrame(go); if (now - last < 30 || !c.isConnected) return; last = now;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(80,50,30,.18)'; g.beginPath(); g.ellipse(W / 2, H - u * 0.13, u * 0.42, u * 0.1, 0, 0, 6.2832); g.fill();
    drawRunner(g, p, W / 2, H - u * 0.12, u, reducedMotion() || now - t0 < wait * 1000 ? 'stand' : pose, 0, 'side');
  };
  requestAnimationFrame(go); return c;
}

/** Still picture of the animal wearing one piece, for the wardrobe: the head for hats and glasses, the whole body for scarf, bow tie and cape. */
export function wearThumb(p: FigureLike, kind: 'hat' | 'glasses' | 'neck'): HTMLCanvasElement {
  const c = document.createElement('canvas'), S = 200; c.width = c.height = S; c.className = 'wear-pic'; c.setAttribute('aria-hidden', 'true'); preloadRunner([p]);
  const g = c.getContext('2d')!, wear = wearKey(p), s = figureOf(p).shape; let tries = 0;
  const draw = (): void => {
    let dressed = false; g.clearRect(0, 0, S, S);
    if (kind === 'neck') { const f = animalFrame(s, p.color, 12, wear); dressed = !!f && (!wear || f !== animalFrame(s, p.color, 12)); if (f) { const k = S / (150 * f.res); g.drawImage(f.im, S / 2 - (68 * f.res + f.mx) * k, S - (160 * f.res + f.my) * k, f.im.width * k, f.im.height * k); } }
    else { const im = animalPic('k', s, p.color, 'normal', wear) ?? animalPic('k', s, p.color); dressed = !!im && (!wear || im !== animalPic('k', s, p.color)); if (im) { const head = S * 0.7, W = wear && dressed ? head * (1 + 2 * HAT_ROOM) : head; g.drawImage(im, (S - W) / 2, S * 0.63 - W / 2, W, W); } }
    if (!dressed && tries++ < 100) setTimeout(draw, 120);
  };
  draw(); return c;
}
