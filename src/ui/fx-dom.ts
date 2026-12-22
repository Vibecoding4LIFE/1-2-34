// The rendered paper effects (floors.ts → FX) as elements, for screens and games without canvas.
import { reducedMotion } from '../core/app-settings';
import { FX, spriteUrl, type FxKind } from './floors';

const ratio = new Map<string, number>();
/** Plays an effect once with its middle on x/y (px inside `host`). `size` = width in px. */
export function fxDom(host: HTMLElement, kind: FxKind, x: number, y: number, size: number): void {
  if (reducedMotion() || !spriteUrl(FX[kind][0])) return; const [name, n, sec, up] = FX[kind], url = spriteUrl(name), known = ratio.get(name);
  const play = (r: number): void => {
    if (!host.isConnected) return; const e = document.createElement('i'), h = size * r; e.className = 'fxd'; e.setAttribute('aria-hidden', 'true');
    e.style.cssText = `left:${x - size / 2}px;top:${y - h / 2 - size * up}px;width:${size}px;height:${h}px;background-image:url("${url}");background-size:${n * 100}% 100%`;
    host.append(e); e.animate([{ backgroundPosition: '0% 0' }, { backgroundPosition: '100% 0' }], { duration: sec * 1000, easing: `steps(${n - 1}, end)`, fill: 'forwards' });
    e.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: sec * 1000, fill: 'forwards' }).onfinish = () => e.remove();
  };
  if (known) { play(known); return; } const im = new Image(); im.onload = () => { const r = im.naturalHeight / (im.naturalWidth / n); ratio.set(name, r); play(r); }; im.src = url;
}
