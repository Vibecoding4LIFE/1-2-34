// Paper transitions between two screens. Ten different folds in six paper colours; they take turns, so a fold only comes
// back after all the others. The paper itself is rendered (docs/origami/blender/bahnen.py). Every sheet carries its own light:
// it is dark while it stands upright and becomes bright when it lies flat, like real paper under a lamp.
// Each fold covers the screen (`shut`) and uncovers it again (`open`); both return their length in ms.
import type { SfxName } from '../core/game-api';
import { h } from './dom';

export const FOLD_NAMES = ['bluete', 'ecken', 'schraeg', 'quadrate', 'treppe', 'faecher', 'lamellen', 'stern', 'leporello', 'seite'] as const;
export type FoldName = (typeof FOLD_NAMES)[number];
export interface Fold { name: FoldName; /** sound while it covers the screen, sound while it opens again */ sound: SfxName; away: SfxName; shut(): number; open(): number }

const PICS = import.meta.glob('../assets/origami/papier/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** paper colour: picture, plain colour underneath until it is loaded, colour of its own shadow */
const PAPER: [string, string, string][] = [['rosa', '#F08FAE', '#A03A62'], ['gelb', '#F8D66A', '#B27A18'], ['mint', '#A5DFB8', '#3F8F66'], ['lila', '#B49CE2', '#5F439C'], ['blau', '#A3D3EE', '#3F7FAE'], ['pfirsich', '#F8B476', '#B5652A']];
const url = (n: string): string => PICS[`../assets/origami/papier/papier_${n}.webp`] ?? '';
const warm = (n: string): void => { if (typeof Image !== 'undefined' && url(n)) new Image().src = url(n); };

const OUT = 'cubic-bezier(.23,1,.32,1)', INOUT = 'cubic-bezier(.65,0,.25,1)', SOFT = 'cubic-bezier(.45,0,.3,1)';
type KF = Record<string, string | number>[];
/** All folds run this much calmer than their base times. */
const CALM = 1.35;
const run = (el: Element, kf: KF, duration: number, delay = 0, easing = INOUT): number => { el.animate(kf, { duration: duration * CALM, delay: delay * CALM, easing, fill: 'both' }); return (duration + delay) * CALM; };
const longest = (n: number[]): number => Math.max(...n);
const rad = Math.PI / 180;

/** One sheet of paper. `shade` 0..1 = how dark it lies, `at` = which part of the paper picture it shows. */
interface Sheet { el: HTMLElement; dark: HTMLElement }
type Paper = (style: string, shade?: number, at?: string) => Sheet;
/** Moves a sheet and its light together. `from`/`to` = how dark it is at the start and at the end. */
const turn = (s: Sheet, kf: KF, ms: number, delay: number, ease: string, from: number, to: number): number => { run(s.dark, [{ opacity: from }, { opacity: to }], ms, delay, ease); return run(s.el, kf, ms, delay, ease); };

type Make = (box: HTMLElement, paper: Paper, x: number, y: number) => Pick<Fold, 'shut' | 'open'>;
/** Three stacked sheets whose outline grows out of a point and later opens as a window. Used by flower and star. */
function bloom(box: HTMLElement, paper: Paper, x: number, y: number, ring: (r: number, turn: number, cx: number, cy: number) => string, reach: number, twist: number, rays: number): Pick<Fold, 'shut' | 'open'> {
  const W = box.clientWidth, H = box.clientHeight, far = (cx: number, cy: number): number => Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * reach;
  const hole = (r: number, t: number): string => `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${ring(r, t, W / 2, H / 2)},0 0)`;
  // the creases run from the middle to the tips: light and shaded side by turns
  const rib = (cx: number, cy: number): string => `repeating-conic-gradient(from 0deg at ${cx}px ${cy}px,rgba(255,255,255,.2) 0 ${180 / rays}deg,rgba(70,36,40,.13) ${180 / rays}deg ${360 / rays}deg)`;
  const mk = (i: number): HTMLElement[] => { const sh = h('i', { style: 'inset:0;background:rgba(64,34,30,.3)' }), s = paper('inset:0', (2 - i) * 0.24, `${i * 30}% ${i * 45}%`); s.el.append(h('b', { style: `position:absolute;inset:0;background:${rib(x, y)}` })); box.append(sh, s.el); return [sh, s.el]; };
  const el = [0, 1, 2].map(mk);
  return {
    shut: () => longest(el.map(([sh, e], i) => { const R = far(x, y), k = (r: number, t: number): KF => [{ clipPath: `polygon(${ring(0, -twist, x, y)})` }, { clipPath: `polygon(${ring(r, t, x, y)})` }]; run(sh, k(R * 1.05, 2), 430, i * 95, SOFT); return run(e, k(R, 0), 430, i * 95, SOFT); })),
    open: () => longest(el.map(([sh, e], i) => { const R = far(W / 2, H / 2), d = (2 - i) * 95, k = (r: number): KF => [{ clipPath: hole(0, 0) }, { clipPath: hole(r, twist) }]; run(sh, k(R * 0.95), 480, d, SOFT); return run(e, k(R), 480, d, SOFT); })),
  };
}
const MAKE: Record<FoldName, Make> = {
  // a paper flower blooms out of the finger tip and opens again as a window
  bluete: (box, paper, x, y) => bloom(box, paper, x, y, (r, t, cx, cy) => Array.from({ length: 17 }, (_, i) => { const w = (i * 22.5 + t) * rad, q = i % 2 ? r * 1.0 : r * 0.88; return `${(cx + Math.cos(w) * q).toFixed(1)}px ${(cy + Math.sin(w) * q).toFixed(1)}px`; }).join(','), 1.2, 55, 8),
  // a turning star grows, then a star shaped window opens onto the next screen
  stern: (box, paper, x, y) => bloom(box, paper, x, y, (r, t, cx, cy) => Array.from({ length: 11 }, (_, i) => { const w = (i * 36 + t - 90) * rad, q = i % 2 ? r * 0.52 : r; return `${(cx + Math.cos(w) * q).toFixed(1)}px ${(cy + Math.sin(w) * q).toFixed(1)}px`; }).join(','), 2.35, 80, 5),
  // the four corners of a sheet fold to the middle, like an envelope
  ecken(box, paper) {
    const P: [string, string, string, number][] = [['0 0,100% 0,50% 50.4%', 'rotateX(-100deg)', '50% 0', 0], ['0 100%,100% 100%,50% 49.6%', 'rotateX(100deg)', '50% 100%', 0.2], ['0 0,50.4% 50%,0 100%', 'rotateY(100deg)', '0 50%', 0.08], ['100% 0,49.6% 50%,100% 100%', 'rotateY(-100deg)', '100% 50%', 0.14]];
    const back = paper('inset:0;opacity:0', 0.3).el; box.append(back); // closes the hairline between the corners
    const el = P.map(([clip, , o]) => paper(`inset:0;clip-path:polygon(${clip});transform-origin:${o}`)); box.append(...el.map((s) => s.el));
    const up = (i: number): KF => [{ transform: `perspective(1400px) ${P[i][1]}` }, { transform: 'perspective(1400px) rotateX(0deg)' }], up2 = (i: number): KF => (i < 2 ? up(i) : [{ transform: `perspective(1400px) ${P[i][1]}` }, { transform: 'perspective(1400px) rotateY(0deg)' }]);
    return {
      shut: () => { const t = longest(el.map((s, i) => turn(s, up2(i), 400, i > 1 ? 150 : i * 40, INOUT, 0.75, P[i][3]))); run(back, [{ opacity: 0 }, { opacity: 1 }], 1, t / CALM); return t; },
      open: () => { run(back, [{ opacity: 0 }, { opacity: 0 }], 1); return longest(el.map((s, i) => turn(s, up2(i).reverse(), 440, i > 1 ? 0 : 150, SOFT, P[i][3], 0.75))); },
    };
  },
  // two double sheets are folded along the diagonal
  schraeg(box, paper) {
    const el = [['0 0', '0 0,100.6% 0,0 100.6%', 0.34, 0], ['100% 100%', '100% 100%,-.6% 100%,100% -.6%', 0.42, 0], ['0 0', '0 0,100.6% 0,0 100.6%', 0, 1], ['100% 100%', '100% 100%,-.6% 100%,100% -.6%', 0.14, 1]]
      .map(([o, clip, sh, n], i) => { const s = paper(`inset:0;transform-origin:${o};clip-path:polygon(${clip})`, 0, `${i * 25}% ${i * 30}%`); box.append(s.el); return { s, n: Number(n), sh: Number(sh) }; });
    return {
      shut: () => longest(el.map(({ s, n, sh }) => turn(s, [{ transform: 'scale(0) rotate(-14deg)' }, { transform: 'none' }], 420, n * 120, INOUT, 0.6, sh))),
      open: () => longest(el.map(({ s, n, sh }) => turn(s, [{ transform: 'none' }, { transform: 'scale(0) rotate(14deg)' }], 460, (1 - n) * 120, SOFT, sh, 0.6))),
    };
  },
  // small squares turn over, starting in the middle
  quadrate(box, paper) {
    const wide = box.clientWidth >= box.clientHeight, X = wide ? 6 : 3, Y = wide ? 3 : 6, el: { s: Sheet; d: number; sh: number }[] = [];
    for (let r = 0; r < Y; r++) for (let q = 0; q < X; q++) {
      const s = paper(`left:${(q * 100) / X}%;top:${(r * 100) / Y}%;width:${100 / X + 0.3}%;height:${100 / Y + 0.4}%`, 0, `${(q * 100) / (X - 1)}% ${(r * 100) / (Y - 1)}%`);
      box.append(s.el); el.push({ s, d: Math.hypot(q - (X - 1) / 2, r - (Y - 1) / 2) * 75, sh: (q + r) % 2 ? 0.17 : 0 });
    }
    return {
      shut: () => longest(el.map(({ s, d, sh }) => turn(s, [{ transform: 'perspective(500px) rotateX(-92deg)' }, { transform: 'perspective(500px) rotateX(0deg)' }], 380, d, OUT, 0.8, sh))),
      open: () => longest(el.map(({ s, d, sh }) => turn(s, [{ transform: 'perspective(500px) rotateX(0deg)' }, { transform: 'perspective(500px) rotateX(92deg)' }], 360, d, 'ease-in-out', sh, 0.8))),
    };
  },
  // a folded strip drops down step by step and is pulled up again
  treppe(box, paper) {
    const N = 5, el = Array.from({ length: N }, (_, i) => paper(`left:0;right:0;top:${(i * 100) / N}%;height:${100 / N + 0.3}%;transform-origin:50% 0`, 0, `50% ${i * 25}%`)); box.append(...el.map((s) => s.el));
    const up = 'perspective(700px) rotateX(-92deg)', down = 'perspective(700px) rotateX(0deg)', sh = (i: number): number => (i % 2 ? 0.22 : 0);
    return {
      shut: () => longest(el.map((s, i) => turn(s, [{ transform: up }, { transform: down }], 300, i * 78, OUT, 0.85, sh(i)))),
      open: () => longest(el.map((s, i) => turn(s, [{ transform: down }, { transform: up }], 300, (N - 1 - i) * 70, 'ease-in-out', sh(i), 0.85))),
    };
  },
  // a paper fan spreads out from the lower left corner and closes on the other side
  faecher(box, paper) {
    const N = 8, R = Math.hypot(box.clientWidth, box.clientHeight) * 1.08, s = 90 / N;
    const pt = (deg: number): string => `${(Math.cos(deg * rad) * 100).toFixed(2)}% ${(100 - Math.sin(deg * rad) * 100).toFixed(2)}%`;
    const el = Array.from({ length: N }, (_, i) => paper(`left:0;bottom:0;width:${R}px;height:${R}px;transform-origin:0 100%;clip-path:polygon(0 100%,${pt(i * s - 0.6)},${pt((i + 0.5) * s)},${pt((i + 1) * s + 0.6)})`)); box.append(...el.map((q) => q.el));
    const sh = (i: number): number => (i % 2 ? 0.26 : 0);
    return {
      shut: () => longest(el.map((q, i) => turn(q, [{ transform: `rotate(${(i + 1.4) * s}deg)` }, { transform: 'none' }], 400 + i * 34, 0, INOUT, 0.6, sh(i)))),
      open: () => longest(el.map((q, i) => turn(q, [{ transform: 'none' }, { transform: `rotate(${-(N - i + 0.4) * s}deg)` }], 360 + (N - i) * 34, 0, SOFT, sh(i), 0.6))),
    };
  },
  // folded strips with pointed ends come from above and below like the fingers of two hands
  lamellen(box, paper) {
    const N = 8, el = Array.from({ length: N }, (_, i) => paper(`left:${(i * 100) / N}%;width:${100 / N + 0.3}%;top:-12%;height:124%;clip-path:polygon(0 4%,50% 0,100% 4%,100% 96%,50% 100%,0 96%)`, 0, `${(i * 100) / (N - 1)}% 50%`));
    el.forEach((s) => { s.el.append(h('b', { style: 'position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,.22) 50%,rgba(70,36,40,.16) 50%)' })); box.append(s.el); });
    const d = (i: number): number => Math.min(i, N - 1 - i) * 55, far = (i: number, k: number): string => `translateY(${(i % 2 ? 101 : -101) * k}%)`;
    return {
      shut: () => longest(el.map((s, i) => turn(s, [{ transform: far(i, 1) }, { transform: 'none' }], 430, d(i), OUT, 0.5, 0))),
      open: () => longest(el.map((s, i) => turn(s, [{ transform: 'none' }, { transform: far(i, -1) }], 430, d(i), SOFT, 0, 0.5))),
    };
  },
  // a concertina is pulled across the screen, its pleats flatten one after the other, then it is pushed together on the far side
  leporello(box, paper) {
    const N = 10, el = Array.from({ length: N }, (_, i) => paper(`left:${(i * 100) / N}%;width:${100 / N + 0.3}%;top:0;bottom:0;transform-origin:${i % 2 ? '100%' : '0'} 50%`, 0, `${(i * 100) / (N - 1)}% 50%`)); box.append(...el.map((s) => s.el));
    const sh = (i: number): number => (i % 2 ? 0.24 : 0), slim = (i: number, side: number): string => `translateX(${(side < 0 ? -(i + 1) : N - i) * 100}%) scaleX(.12) skewY(${i % 2 ? 9 : -9}deg)`;
    return {
      shut: () => longest(el.map((s, i) => turn(s, [{ transform: slim(i, -1) }, { transform: 'translateX(0) scaleX(1) skewY(0deg)' }], 520, (N - 1 - i) * 22, INOUT, 0.7, sh(i)))),
      open: () => longest(el.map((s, i) => turn(s, [{ transform: 'translateX(0) scaleX(1) skewY(0deg)' }, { transform: slim(i, 1) }], 520, (N - 1 - i) * 22, INOUT, sh(i), 0.7))),
    };
  },
  // a big page is turned over from the right and later turned on to the left, with a soft shadow in front of its edge
  seite(box, paper) {
    const el = [0, 1].map((n) => { const s = paper(`top:-1%;bottom:-1%;left:${n * 50}%;width:50.2%;transform-origin:${n ? '0' : '100%'} 50%`, 0, `${n * 100}% 50%`); s.el.append(h('b', { style: `position:absolute;inset:0;background:linear-gradient(${n ? 90 : 270}deg,rgba(70,36,40,.3),transparent 24%)` })); return s; });
    const cast = h('i', { style: 'inset:0;background:linear-gradient(90deg,transparent,rgba(50,28,24,.45))' }); box.append(cast, el[1].el, el[0].el);
    const P = 'perspective(1800px) ';
    return {
      shut: () => { run(cast, [{ opacity: 0 }, { opacity: 1 }], 420); turn(el[1], [{ transform: 'translateX(101%)' }, { transform: 'translateX(0)' }], 400, 0, OUT, 0.35, 0.06); return turn(el[0], [{ transform: P + 'rotateY(180deg)', visibility: 'hidden' }, { transform: P + 'rotateY(90deg)', visibility: 'visible', offset: 0.5 }, { transform: P + 'rotateY(0deg)', visibility: 'visible' }], 620, 120, INOUT, 0.8, 0); },
      open: () => { run(cast, [{ opacity: 0 }, { opacity: 0 }], 1); turn(el[0], [{ transform: 'translateX(0)' }, { transform: 'translateX(-101%)' }], 420, 240, SOFT, 0, 0.35); return turn(el[1], [{ transform: P + 'rotateY(0deg)' }, { transform: P + 'rotateY(-90deg)', offset: 0.55 }, { transform: P + 'rotateY(-90deg)' }], 620, 0, INOUT, 0.06, 0.8); },
    };
  },
};
/** Every fold has its own pair of sounds. */
const SOUND: Record<FoldName, [SfxName, SfxName]> = { bluete: ['bloom', 'bloom'], ecken: ['fold', 'unfold'], schraeg: ['crease', 'unfold'], quadrate: ['flip', 'settle'], treppe: ['pleat', 'fold'], faecher: ['pleat', 'pleat'], lamellen: ['paper', 'settle'], stern: ['bloom', 'unfold'], leporello: ['pleat', 'crease'], seite: ['page', 'page'] };

// one random order per visit, then round and round: a fold only comes back after all the others
const order = [...FOLD_NAMES].map((n) => [Math.random(), n] as const).sort((a, b) => a[0] - b[0]).map(([, n]) => n);
let count = 0, tone = Math.floor(Math.random() * PAPER.length);
export const nextFold = (): FoldName => order[count++ % order.length];
/** Loads the paper of the next transition ahead of time. */
export const warmFold = (): void => warm(PAPER[tone % PAPER.length][0]);
/** Puts the paper of one transition into `box`. x, y = where the finger was, in px of the box. */
export function createFold(box: HTMLElement, x: number, y: number, name: FoldName = nextFold()): Fold {
  box.replaceChildren(); const [n, plain, deep] = PAPER[tone++ % PAPER.length], pic = url(n), big = Math.max(box.clientWidth, box.clientHeight * 2); warmFold();
  const paper: Paper = (style, shade = 0, at = '50% 50%') => { const dark = h('b', { style: `position:absolute;inset:0;background:${deep};opacity:${shade}` }); return { dark, el: h('i', { style: `background:${plain} ${pic ? `url("${pic}") ${at} / ${big}px ${big / 2}px` : ''};${style}` }, dark) }; };
  return { name, sound: SOUND[name][0], away: SOUND[name][1], ...MAKE[name](box, paper, x, y) };
}
