// Device helpers: haptics, wake lock, safe-area, DPR-aware canvas.
import { paperContext } from './paperize';
import { getSettings, onSettings } from '../core/app-settings';
import { h } from './dom';

/** iPhones do not know navigator.vibrate. Up to iOS 26.4 a click on the label of a switch gives a light tap; later versions ignore it. */
let tapper: HTMLLabelElement | null = null, tapped = 0;
function iosTap(): void {
  const now = performance.now(), a = document.activeElement; if (now - tapped < 70 || (a && /^(INPUT|TEXTAREA)$/.test(a.tagName))) return; tapped = now;
  if (!tapper) { const sw = h('input', { type: 'checkbox', switch: '', tabindex: '-1' }); tapper = h('label', { class: 'ios-tap', 'aria-hidden': 'true' }, sw); tapper.addEventListener('click', (e) => e.stopPropagation()); document.body.append(tapper); }
  tapper.click();
}
const IOS = typeof navigator !== 'undefined' && !(navigator as { vibrate?: unknown }).vibrate && navigator.maxTouchPoints > 1;
export function vibrate(pattern: number | number[]): void {
  const s = getSettings();
  if (!s.haptics) return;
  if (IOS) { iosTap(); return; }
  if (!('vibrate' in navigator) || navigator.userActivation?.hasBeenActive === false) return;
  const k = s.hapticStrength;
  const p = Array.isArray(pattern) ? pattern.map((x, i) => (i % 2 === 0 ? Math.round(x * k) : x)) : Math.round(pattern * k);
  try { navigator.vibrate(p); } catch { /* unsupported */ }
}

/** Safe-area insets in CSS px (notch / home indicator), measured with a probe element. */
export function getSafeInsets(): { top: number; right: number; bottom: number; left: number } {
  const probe = h('div', { style: 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)' });
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const r = { top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0 };
  probe.remove();
  return r;
}

// --- Wake Lock -------------------------------------------------------------------------------
let lock: WakeLockSentinel | null = null;
async function acquire(): Promise<void> {
  if (!getSettings().keepAwake || document.hidden || lock) return;
  try { lock = (await navigator.wakeLock?.request('screen')) ?? null; lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
export function initWakeLock(): void {
  void acquire();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void acquire(); });
  onSettings((s) => { if (s.keepAwake) void acquire(); else { void lock?.release(); lock = null; } });
}

// --- Safe radii ------------------------------------------------------------------------------
// While a phone is turned, a canvas can be 1 px high for a moment. Radii worked out from that become negative, the browser
// throws, and the game would be stopped. Here they count as 0, for every canvas and every Path2D.
for (const C of [globalThis.CanvasRenderingContext2D, globalThis.Path2D]) {
  if (!C) continue;
  const P = C.prototype as unknown as Record<string, (...a: number[]) => unknown>;
  for (const [name, at] of [['arc', [2]], ['ellipse', [2, 3]], ['arcTo', [4]], ['createRadialGradient', [2, 5]]] as [string, number[]][]) {
    const old = P[name]; if (!old) continue;
    P[name] = function (this: unknown, ...a: number[]) { for (const i of at) if (a[i] < 0) a[i] = 0; return old.apply(this, a); };
  }
}

// --- Canvas ----------------------------------------------------------------------------------
export function dprFor(): number {
  const s = getSettings();
  const cap = s.dataSaver || s.quality === 'low' ? 1.5 : s.quality === 'medium' ? 2 : 3;
  return Math.min(window.devicePixelRatio || 1, cap);
}

export interface GameCanvas { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; resize(): void; width(): number; height(): number }

/** Creates a canvas filling `el`, DPR-aware, auto-resizing (ResizeObserver). Returns also a dispose fn via `disposers`. */
export function createGameCanvas(el: HTMLElement, disposers: (() => void)[]): GameCanvas {
  const canvas = h('canvas', { class: 'game-canvas' });
  el.appendChild(canvas);
  const raw = canvas.getContext('2d')!;
  let w = 1, hh = 1;
  const ctx = paperContext(raw, () => [canvas.width, canvas.height]);
  const resize = () => {
    readEdges();
    // clientWidth/Height = layout size, unaffected by CSS transforms (the stage animates in with a scale/translate,
    // which made getBoundingClientRect() report ~2 % too small and no ResizeObserver fired afterwards).
    w = Math.max(1, el.clientWidth); hh = Math.max(1, el.clientHeight);
    const d = dprFor();
    canvas.width = Math.round(w * d); canvas.height = Math.round(hh * d);
    canvas.style.width = `${w}px`; canvas.style.height = `${hh}px`;
    raw.setTransform(d, 0, 0, d, 0, 0); raw.imageSmoothingQuality = 'high';
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  const onOrient = () => setTimeout(resize, 120);
  window.addEventListener('orientationchange', onOrient);
  disposers.push(() => { ro.disconnect(); window.removeEventListener('orientationchange', onOrient); canvas.remove(); });
  return { canvas, ctx, resize, width: () => w, height: () => hh };
}

/** Free edges of the screen in px: t = below the HUD strip, l/r/b = notch and home bar. Full-screen games paint
 *  their world up to every edge and keep texts and buttons inside these. Refreshed whenever a canvas is measured. */
export const edges = { t: 46, l: 0, r: 0, b: 0 };
export function readEdges(): void {
  const cs = getComputedStyle(document.documentElement), v = (n: string) => parseFloat(cs.getPropertyValue(n)) || 0;
  edges.l = v('--sal'); edges.r = v('--sar'); edges.b = v('--sab'); edges.t = v('--sat') + (document.documentElement.classList.contains('tv') ? 72 : 46);
}
