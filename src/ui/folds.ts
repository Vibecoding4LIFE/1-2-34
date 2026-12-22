// Paper transitions between two screens. Every transition is one simple fold in one paper colour. They take turns,
// so a fold only comes back after all the others. Each fold covers the screen (`shut`) and uncovers it again (`open`); both return their length in ms.
import type { SfxName } from '../core/game-api';
import { h } from './dom';

export const FOLD_NAMES = ['bluete', 'ecken', 'schraeg', 'quadrate', 'treppe', 'faecher', 'lamellen', 'stern'] as const;
export type FoldName = (typeof FOLD_NAMES)[number];
export interface Fold { name: FoldName; sound: SfxName; shut(): number; open(): number }

/** light side, middle, shaded side of one sheet of paper */
const PAPER: [string, string, string][] = [
  ['#FBC4D4', '#F285A8', '#D96C90'], ['#FFEDB0', '#FFD95E', '#E8BC3F'], ['#D3F3DD', '#A8E6BC', '#82CB9B'],
  ['#D9C9F6', '#B79BEA', '#9A7CD3'], ['#D0ECFB', '#A6DAF7', '#7FBEE2'], ['#FFD7AE', '#FFB46E', '#E8964C'],
];
const OUT = 'cubic-bezier(.23,1,.32,1)', INOUT = 'cubic-bezier(.77,0,.175,1)';
type KF = [Record<string, string | number>, Record<string, string | number>];
const run = (el: Element, kf: KF, duration: number, delay = 0, easing = INOUT): number => { el.animate(kf, { duration, delay, easing, fill: 'both' }); return duration + delay; };
const longest = (n: number[]): number => Math.max(...n);
const rad = Math.PI / 180;

type Make = (box: HTMLElement, tone: [string, string, string], x: number, y: number) => Pick<Fold, 'shut' | 'open'>;
const MAKE: Record<FoldName, Make> = {
  // a paper flower blooms out of the finger tip and opens again as a window
  bluete(box, [a, b, c], x, y) {
    const W = box.clientWidth, H = box.clientHeight;
    const ring = (r: number, turn: number, cx: number, cy: number): string => Array.from({ length: 9 }, (_, i) => {
      const w = (i * 45 + turn) * rad; return `${(cx + Math.cos(w) * r).toFixed(1)}px ${(cy + Math.sin(w) * r).toFixed(1)}px`;
    }).join(',');
    const far = (cx: number, cy: number): number => Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.1;
    const hole = (r: number, turn: number): string => `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${ring(r, turn, W / 2, H / 2)},0 0)`;
    const el = [c, b, a].map((bg) => h('i', { style: `inset:0;background:${bg}` })); box.append(...el);
    return {
      shut: () => longest(el.map((e, i) => run(e, [{ clipPath: `polygon(${ring(0, -70, x, y)})` }, { clipPath: `polygon(${ring(far(x, y), 0, x, y)})` }], 300, i * 65, 'cubic-bezier(.5,0,.3,1)'))),
      open: () => longest(el.map((e, i) => run(e, [{ clipPath: hole(0, 0) }, { clipPath: hole(far(W / 2, H / 2), 70) }], 340, (2 - i) * 65, 'cubic-bezier(.5,0,.3,1)'))),
    };
  },
  // the four corners of a sheet fold to the middle
  ecken(box, [a, b, c]) {
    const P: [string, string, string, string][] = [
      ['0 0,100% 0,50% 50.4%', 'scaleY(0)', '50% 0', a], ['0 100%,100% 100%,50% 49.6%', 'scaleY(0)', '50% 100%', c],
      ['0 0,50.4% 50%,0 100%', 'scaleX(0)', '0 50%', b], ['100% 0,49.6% 50%,100% 100%', 'scaleX(0)', '100% 50%', b],
    ];
    box.append(h('i', { style: `inset:0;background:${b};opacity:0` }));
    const back = box.lastElementChild!; // closes the hairline between the corners
    const el = P.map(([clip, , o, bg]) => h('i', { style: `inset:0;clip-path:polygon(${clip});transform-origin:${o};background:${bg}` })); box.append(...el);
    return {
      shut: () => { const t = longest(el.map((e, i) => run(e, [{ transform: P[i][1] }, { transform: 'none' }], 270, i > 1 ? 90 : 0))); run(back, [{ opacity: 0 }, { opacity: 1 }], 1, t); return t; },
      open: () => { run(back, [{ opacity: 0 }, { opacity: 0 }], 1); return longest(el.map((e, i) => run(e, [{ transform: 'none' }, { transform: P[i][1] }], 320, i > 1 ? 0 : 90))); },
    };
  },
  // two sheets are folded along the diagonal
  schraeg(box, [a, b, c]) {
    const el = [['0 0', '0 0,100.6% 0,0 100.6%', c, 0], ['100% 100%', '100% 100%,-.6% 100%,100% -.6%', c, 0], ['0 0', '0 0,100.6% 0,0 100.6%', a, 1], ['100% 100%', '100% 100%,-.6% 100%,100% -.6%', b, 1]]
      .map(([o, clip, bg, n]) => { const e = h('i', { style: `inset:0;transform-origin:${o};clip-path:polygon(${clip});background:${bg}` }); e.dataset.n = String(n); return e; });
    box.append(...el);
    return {
      shut: () => longest(el.map((e) => run(e, [{ transform: 'scale(0)' }, { transform: 'none' }], 290, Number(e.dataset.n) * 80))),
      open: () => longest(el.map((e) => run(e, [{ transform: 'none' }, { transform: 'scale(0)' }], 330, (1 - Number(e.dataset.n)) * 80))),
    };
  },
  // small squares turn over, starting in the middle
  quadrate(box, [a, b, c]) {
    const wide = box.clientWidth >= box.clientHeight, X = wide ? 6 : 3, Y = wide ? 3 : 6, el: [HTMLElement, number][] = [];
    for (let r = 0; r < Y; r++) for (let q = 0; q < X; q++) {
      const odd = (q + r) % 2, e = h('i', { style: `left:${(q * 100) / X}%;top:${(r * 100) / Y}%;width:${100 / X + 0.3}%;height:${100 / Y + 0.4}%;background:linear-gradient(${odd ? 45 : 135}deg,${odd ? b : a} 50%,${odd ? c : b} 50%)` });
      el.push([e, Math.hypot(q - (X - 1) / 2, r - (Y - 1) / 2) * 50]); box.append(e);
    }
    const flat = 'perspective(500px) rotateX(-90deg)', away = 'perspective(500px) rotateX(90deg)';
    return {
      shut: () => longest(el.map(([e, d]) => run(e, [{ transform: flat }, { transform: 'perspective(500px) rotateX(0deg)' }], 240, d, OUT))),
      open: () => longest(el.map(([e, d]) => run(e, [{ transform: 'perspective(500px) rotateX(0deg)' }, { transform: away }], 240, d, 'ease-in-out'))),
    };
  },
  // a folded strip drops down step by step and is pulled up again
  treppe(box, [a, b]) {
    const N = 5, el = Array.from({ length: N }, (_, i) => h('i', { style: `left:0;right:0;top:${(i * 100) / N}%;height:${100 / N + 0.3}%;transform-origin:50% 0;background:${i % 2 ? b : a}` })); box.append(...el);
    const up = 'perspective(700px) rotateX(-92deg)', flat = 'perspective(700px) rotateX(0deg)';
    return {
      shut: () => longest(el.map((e, i) => run(e, [{ transform: up }, { transform: flat }], 190, i * 48, OUT))),
      open: () => longest(el.map((e, i) => run(e, [{ transform: flat }, { transform: up }], 210, (N - 1 - i) * 48, 'ease-in-out'))),
    };
  },
  // a paper fan spreads out from the lower left corner and closes on the other side
  faecher(box, [a, b, c]) {
    const N = 7, W = box.clientWidth, H = box.clientHeight, R = Math.hypot(W, H) * 1.08, s = 90 / N;
    const pt = (deg: number): string => `${(Math.cos(deg * rad) * 100).toFixed(2)}% ${(100 - Math.sin(deg * rad) * 100).toFixed(2)}%`;
    const el = Array.from({ length: N }, (_, i) => h('i', { style: `left:0;bottom:0;width:${R}px;height:${R}px;transform-origin:0 100%;clip-path:polygon(0 100%,${pt(i * s - 0.6)},${pt((i + 0.5) * s)},${pt((i + 1) * s + 0.6)});background:${[a, b, c][i % 3]}` })); box.append(...el);
    return {
      shut: () => longest(el.map((e, i) => run(e, [{ transform: `rotate(${(i + 1.4) * s}deg)` }, { transform: 'none' }], 250 + i * 26, 0, OUT))),
      open: () => longest(el.map((e, i) => run(e, [{ transform: 'none' }, { transform: `rotate(${-(N - i + 0.4) * s}deg)` }], 230 + (N - i) * 26, 0, 'cubic-bezier(.5,0,.4,1)'))),
    };
  },
  // folded strips with jagged ends come from above and below like fingers of two hands
  lamellen(box, [a, b]) {
    const N = 8, el = Array.from({ length: N }, (_, i) => h('i', { style: `left:${(i * 100) / N}%;width:${100 / N + 0.3}%;top:-12%;height:124%;background:${i % 2 ? b : a};clip-path:polygon(0 4%,50% 0,100% 4%,100% 96%,50% 100%,0 96%)` })); box.append(...el);
    const far = (i: number): string => `translateY(${i % 2 ? 101 : -101}%)`, back = (i: number): string => `translateY(${i % 2 ? -101 : 101}%)`;
    return {
      shut: () => longest(el.map((e, i) => run(e, [{ transform: far(i) }, { transform: 'none' }], 270, Math.min(i, N - 1 - i) * 34, OUT))),
      open: () => longest(el.map((e, i) => run(e, [{ transform: 'none' }, { transform: back(i) }], 290, Math.min(i, N - 1 - i) * 34, 'cubic-bezier(.5,0,.4,1)'))),
    };
  },
  // a turning star grows, then a star shaped window opens onto the next screen
  stern(box, [a, b, c], x, y) {
    const W = box.clientWidth, H = box.clientHeight;
    const ring = (r: number, turn: number, cx: number, cy: number): string => Array.from({ length: 11 }, (_, i) => { const w = (i * 36 + turn - 90) * rad, q = i % 2 ? r * 0.52 : r; return `${(cx + Math.cos(w) * q).toFixed(1)}px ${(cy + Math.sin(w) * q).toFixed(1)}px`; }).join(',');
    const far = (cx: number, cy: number): number => Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 2.35;
    const hole = (r: number, turn: number): string => `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${ring(r, turn, W / 2, H / 2)},0 0)`;
    const el = [c, b, a].map((bg) => h('i', { style: `inset:0;background:${bg}` })); box.append(...el);
    return {
      shut: () => longest(el.map((e, i) => run(e, [{ clipPath: `polygon(${ring(0, -90, x, y)})` }, { clipPath: `polygon(${ring(far(x, y), 0, x, y)})` }], 330, i * 60, 'cubic-bezier(.6,0,.4,1)'))),
      open: () => longest(el.map((e, i) => run(e, [{ clipPath: hole(0, 0) }, { clipPath: hole(far(W / 2, H / 2), 90) }], 380, (2 - i) * 60, 'cubic-bezier(.6,0,.4,1)'))),
    };
  },
};
const SOUND: Record<FoldName, SfxName> = { bluete: 'paper', ecken: 'fold', schraeg: 'fold', quadrate: 'flip', treppe: 'unfold', faecher: 'flip', lamellen: 'paper', stern: 'unfold' };

// one random order per visit, then round and round: a fold only comes back after all the others
const order = [...FOLD_NAMES].map((n) => [Math.random(), n] as const).sort((a, b) => a[0] - b[0]).map(([, n]) => n);
let turn = 0, tone = Math.floor(Math.random() * PAPER.length);
export const nextFold = (): FoldName => order[turn++ % order.length];
/** Puts the paper of one transition into `box`. x, y = where the finger was, in px of the box. */
export function createFold(box: HTMLElement, x: number, y: number, name: FoldName = nextFold()): Fold {
  box.replaceChildren();
  return { name, sound: SOUND[name], ...MAKE[name](box, PAPER[tone++ % PAPER.length], x, y) };
}
