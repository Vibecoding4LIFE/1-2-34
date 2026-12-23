// Procedural sound effects for every SfxName in core/game-api.ts.
import type { SfxName } from '../core/game-api';
import { noise, osc, paper } from './synth';

/** Small random spread, so repeated sounds never repeat exactly. */
const vary = (x: number, by = 0.08): number => x * (1 + (Math.random() * 2 - 1) * by);

type Fn = (ac: AudioContext, out: AudioNode, t: number, p: number, v: number) => void;
/** Music-box note: a soft tone with a short bright overtone, like a small metal tongue on a card box. */
const pluck = (ac: AudioContext, out: AudioNode, t: number, f: number, d: number, v: number): void => {
  osc(ac, out, { type: 'sine', f, t, d, v, a: 0.003 });
  osc(ac, out, { type: 'triangle', f: f * 2, t, d: d * 0.5, v: v * 0.25, a: 0.003 });
  osc(ac, out, { type: 'sine', f: f * 5.4, t, d: 0.03, v: v * 0.18, a: 0.001 });
};
const tune = (ac: AudioContext, out: AudioNode, t: number, freqs: number[], step: number, d: number, v: number): void => freqs.forEach((f, i) => pluck(ac, out, t + i * step, f, d, v));
/** Dull knock of folded card. */
const thump = (ac: AudioContext, out: AudioNode, t: number, f: number, d: number, v: number): void => osc(ac, out, { type: 'sine', f, f2: f * 0.4, t, d, v, a: 0.002 });
/** Many small flakes, one after the other. */
const flakes = (ac: AudioContext, out: AudioNode, t: number, n: number, span: number, v: number, p = 1): void => {
  for (let i = 0; i < n; i++) paper(ac, out, { t: t + (i / n) * span + Math.random() * 0.02, d: 0.04 + Math.random() * 0.04, v: v * (1 - (i / n) * 0.7), f: vary(4200, 0.35) * p, q: 1.6, peak: 0.1, rate: vary(1.2, 0.2) });
};

const FX: Record<SfxName, Fn> = {
  tap: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 700 * p, f2: 420 * p, t, d: 0.05, v: 0.38 * v }); paper(ac, o, { t, d: 0.045, v: 0.5 * v, f: vary(3800), peak: 0.04 }); },
  // a fingertip on folded card: dull knock + short crackle
  click: (ac, o, t, p, v) => { osc(ac, o, { type: 'sine', f: vary(300) * p, f2: 150 * p, t, d: 0.06, v: 0.42 * v, a: 0.002 }); paper(ac, o, { t, d: 0.07, v: 0.8 * v, f: vary(3000) * p, peak: 0.03, rate: vary(1) }); },
  // card bumps into card
  hit: (ac, o, t, p, v) => { thump(ac, o, t, 210 * p, 0.17, 0.8 * v); paper(ac, o, { t, d: 0.12, v: 2 * v, f: vary(1900) * p, f2: 900 * p, peak: 0.03, rate: vary(0.8) }); },
  // a strip is torn off, the tone sinks
  miss: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 300 * p, f2: 140 * p, t, d: 0.24, v: 0.35 * v, lp: 1200 }); paper(ac, o, { t, d: 0.22, v: 1.8 * v, f: 3200 * p, f2: 1500 * p, q: 1.3, peak: 0.2, rate: 1.4 }); },
  score: (ac, o, t, p, v) => { tune(ac, o, t, [660 * p, 990 * p], 0.08, 0.26, 0.28 * v); paper(ac, o, { t, d: 0.09, v: 0.8 * v, f: vary(4200), peak: 0.05 }); },
  coin: (ac, o, t, p, v) => { tune(ac, o, t, [988 * p, 1319 * p], 0.07, 0.3, 0.36 * v); paper(ac, o, { t, d: 0.05, v: 0.7 * v, f: vary(5200), peak: 0.05 }); },
  // a flower folds open, petal by petal
  powerup: (ac, o, t, p, v) => { const f = [392, 494, 587, 784, 988, 1175]; tune(ac, o, t, f.map((x) => x * p), 0.055, 0.2, 0.3 * v); f.forEach((_, i) => paper(ac, o, { t: t + i * 0.055, d: 0.06, v: (0.6 + i * 0.12) * v, f: (2400 + i * 450) * p, peak: 0.1, rate: vary(1) })); },
  // a paper bag bursts, then the scraps come down
  explode: (ac, o, t, p, v) => { thump(ac, o, t, 130 * p, 0.45, 0.55 * v); noise(ac, o, { t, d: 0.22, v: 0.42 * v, f: 3200 * p, f2: 200, q: 0.7 }); paper(ac, o, { t: t + 0.02, d: 0.5, v: 1.3 * v, f: 2600 * p, f2: 1100 * p, peak: 0.05, rate: 0.8 }); flakes(ac, o, t + 0.22, 9, 0.55, 1.2 * v, p); },
  pop: (ac, o, t, p, v) => { osc(ac, o, { f: 520 * p, f2: 110, t, d: 0.08, v: 0.6 * v }); paper(ac, o, { t, d: 0.05, v: 1 * v, f: vary(3600) * p, peak: 0.03 }); },
  countdown: (ac, o, t, p, v) => { pluck(ac, o, t, 660 * p, 0.32, 0.4 * v); paper(ac, o, { t, d: 0.05, v: 0.6 * v, f: vary(3000), peak: 0.04 }); },
  go: (ac, o, t, p, v) => { [523, 659, 784, 1047].forEach((f, i) => pluck(ac, o, t + i * 0.012, f * p, 0.6, 0.2 * v)); paper(ac, o, { t, d: 0.32, v: 1.4 * v, f: 2200 * p, f2: 4600 * p, peak: 0.2 }); },
  win: (ac, o, t, p, v) => { tune(ac, o, t, [523, 659, 784, 1047, 784, 1047, 1319].map((f) => f * p), 0.1, 0.34, 0.36 * v); flakes(ac, o, t + 0.3, 14, 0.9, 1.1 * v); },
  // the sheet is slowly crumpled up
  lose: (ac, o, t, p, v) => { tune(ac, o, t, [392, 349, 311, 262].map((f) => f * p), 0.16, 0.36, 0.27 * v); [0.1, 0.27, 0.42, 0.55].forEach((d, i) => paper(ac, o, { t: t + d, d: 0.14, v: (1.3 - i * 0.2) * v, f: vary(1700, 0.2), peak: 0.3, rate: 0.75 })); },
  // two dull knocks: "no"
  error: (ac, o, t, p, v) => [0, 0.12].forEach((d, i) => { osc(ac, o, { type: 'triangle', f: (175 - i * 25) * p, t: t + d, d: 0.1, v: 0.5 * v, lp: 900 }); paper(ac, o, { t: t + d, d: 0.07, v: 1.3 * v, f: vary(1300), peak: 0.03, rate: 0.8 }); }),
  whoosh: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.3, v: 0.22 * v, type: 'bandpass', f: 500 * p, f2: 2600 * p, q: 1.2 }); paper(ac, o, { t, d: 0.32, v: 1.6 * v, f: 1800 * p, f2: 4200 * p, peak: 0.45 }); },
  tick: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 1300 * p, t, d: 0.02, v: 0.24 * v }); paper(ac, o, { t, d: 0.025, v: 0.8 * v, f: vary(4800) * p, peak: 0.05 }); },
  jump: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 280 * p, f2: 640 * p, t, d: 0.14, v: 0.4 * v, lp: 3000 }); paper(ac, o, { t, d: 0.13, v: 1.3 * v, f: 2000 * p, f2: 4400 * p, peak: 0.15 }); },
  splash: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.5, v: 0.5 * v, f: 2800 * p, f2: 250, q: 0.6 }); osc(ac, o, { f: 300 * p, f2: 700 * p, t: t + 0.05, d: 0.1, v: 0.2 * v }); osc(ac, o, { f: 400 * p, f2: 900 * p, t: t + 0.14, d: 0.1, v: 0.15 * v }); },
  // a strip of paper flutters in the draught
  buzz: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 120 * p, t, d: 0.32, v: 0.32 * v, lp: 700 }); for (let i = 0; i < 8; i++) paper(ac, o, { t: t + i * 0.038, d: 0.034, v: 1.2 * v, f: vary(1500) * p, peak: 0.1, rate: 0.9 }); },
  // folding shut: rustle that rises, then the crease is pressed flat
  fold: (ac, o, t, p, v) => {
    paper(ac, o, { t, d: 0.26, v: 1.3 * v, f: vary(1700) * p, f2: 3600 * p, peak: 0.6, rate: vary(1) });
    paper(ac, o, { t: t + 0.2, d: 0.08, v: 1.1 * v, f: vary(2600) * p, peak: 0.03 });
    osc(ac, o, { f: 190 * p, f2: 95 * p, t: t + 0.2, d: 0.09, v: 0.35 * v });
  },
  // folding open: quick crackle that fades into air
  unfold: (ac, o, t, p, v) => {
    paper(ac, o, { t, d: 0.34, v: 1.7 * v, f: vary(3800) * p, f2: 1900 * p, peak: 0.15, rate: vary(1.05) });
    noise(ac, o, { t: t + 0.03, d: 0.26, v: 0.1 * v, type: 'bandpass', f: 1400 * p, f2: 600 * p, q: 0.8 });
  },
  // a thumbnail runs along a fold: a short bright line that ends in a dull press
  crease: (ac, o, t, p, v) => { paper(ac, o, { t, d: 0.2, v: 1.1 * v, f: vary(2400) * p, f2: 4400 * p, q: 1.6, peak: 0.75, rate: vary(1.25) }); osc(ac, o, { f: 165 * p, f2: 90 * p, t: t + 0.17, d: 0.1, v: 0.28 * v, a: 0.004 }); },
  // a concertina: one soft click per pleat, higher and higher
  pleat: (ac, o, t, p, v) => { for (let i = 0; i < 8; i++) { paper(ac, o, { t: t + i * 0.06, d: 0.06, v: (0.7 + i * 0.05) * v, f: vary(1900 + i * 260, 0.05) * p, q: 1.2, peak: 0.12 }); osc(ac, o, { f: (190 + i * 14) * p, f2: 120 * p, t: t + i * 0.06, d: 0.045, v: 0.1 * v }); } },
  // a big page swings over: air first, then it lies down
  page: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.5, v: 0.07 * v, type: 'bandpass', f: 380 * p, f2: 1100 * p, q: 0.8 }); paper(ac, o, { t, d: 0.5, v: 1.1 * v, f: 1500 * p, f2: 3000 * p, peak: 0.55, rate: vary(0.85) }); paper(ac, o, { t: t + 0.46, d: 0.12, v: 0.8 * v, f: vary(1500) * p, peak: 0.05, rate: 0.8 }); },
  // petals open one after the other, with a breath of a chord
  bloom: (ac, o, t, p, v) => { for (let i = 0; i < 5; i++) paper(ac, o, { t: t + i * 0.085, d: 0.17, v: (0.95 - i * 0.1) * v, f: vary(2200 + i * 420) * p, peak: 0.4, rate: vary(1) }); [523, 659, 784].forEach((f, i) => osc(ac, o, { f: f * p, t: t + 0.06 + i * 0.07, d: 0.55, v: 0.045 * v, a: 0.09 })); },
  // a sheet sails down and comes to rest
  settle: (ac, o, t, p, v) => { paper(ac, o, { t, d: 0.36, v: 0.8 * v, f: 3400 * p, f2: 1500 * p, peak: 0.3, rate: vary(0.9) }); osc(ac, o, { f: 130 * p, f2: 80 * p, t: t + 0.28, d: 0.12, v: 0.2 * v, a: 0.01 }); },
  paper: (ac, o, t, p, v) => paper(ac, o, { t, d: 0.2, v: 2 * v, f: vary(2800) * p, f2: 3600 * p, peak: 0.25, rate: vary(1) }),
  flip: (ac, o, t, p, v) => { paper(ac, o, { t, d: 0.1, v: 2.6 * v, f: 2200 * p, f2: 5200 * p, peak: 0.5, rate: vary(1.1) }); paper(ac, o, { t: t + 0.09, d: 0.04, v: 2.2 * v, f: vary(2600) * p, peak: 0.04 }); },
  stamp: (ac, o, t, p, v) => { thump(ac, o, t, 170 * p, 0.16, 0.5 * v); paper(ac, o, { t, d: 0.06, v: 1.8 * v, f: vary(1600) * p, peak: 0.03, rate: 0.85 }); paper(ac, o, { t: t + 0.1, d: 0.12, v: 0.7 * v, f: 3400 * p, peak: 0.3 }); },
  flutter: (ac, o, t, p, v) => flakes(ac, o, t, 16, 1.1, 3.4 * v, p),
};

export function playSfx(ac: AudioContext, out: AudioNode, name: SfxName, pitch = 1, volume = 1): void {
  FX[name]?.(ac, out, ac.currentTime + 0.005, pitch, volume);
}
