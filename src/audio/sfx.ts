// Procedural sound effects for every SfxName in core/game-api.ts.
import type { SfxName } from '../core/game-api';
import { noise, osc, paper } from './synth';

/** Small random spread, so repeated sounds never repeat exactly. */
const vary = (x: number, by = 0.08): number => x * (1 + (Math.random() * 2 - 1) * by);

type Fn = (ac: AudioContext, out: AudioNode, t: number, p: number, v: number) => void;
const notes = (ac: AudioContext, out: AudioNode, t: number, freqs: number[], step: number, o: { type?: OscillatorType; d: number; v: number; p: number }) =>
  freqs.forEach((f, i) => osc(ac, out, { type: o.type ?? 'square', f: f * o.p, t: t + i * step, d: o.d, v: o.v, lp: 4000 }));

const FX: Record<SfxName, Fn> = {
  tap: (ac, o, t, p, v) => { osc(ac, o, { type: 'triangle', f: 700 * p, f2: 420 * p, t, d: 0.05, v: 0.38 * v }); paper(ac, o, { t, d: 0.045, v: 0.5 * v, f: vary(3800), peak: 0.04 }); },
  // a fingertip on folded card: dull knock + short crackle
  click: (ac, o, t, p, v) => { osc(ac, o, { type: 'sine', f: vary(300) * p, f2: 150 * p, t, d: 0.06, v: 0.42 * v, a: 0.002 }); paper(ac, o, { t, d: 0.07, v: 0.8 * v, f: vary(3000) * p, peak: 0.03, rate: vary(1) }); },
  hit: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.12, v: 0.5 * v, f: 2400 * p, f2: 300 }); osc(ac, o, { f: 170 * p, f2: 45, t, d: 0.18, v: 0.8 * v }); },
  miss: (ac, o, t, p, v) => osc(ac, o, { type: 'sawtooth', f: 260 * p, f2: 110 * p, t, d: 0.22, v: 0.35 * v, lp: 1200 }),
  score: (ac, o, t, p, v) => notes(ac, o, t, [660, 990], 0.07, { d: 0.14, v: 0.4 * v, p, type: 'triangle' }),
  coin: (ac, o, t, p, v) => { osc(ac, o, { type: 'square', f: 988 * p, t, d: 0.07, v: 0.3 * v, lp: 5000 }); osc(ac, o, { type: 'square', f: 1319 * p, t: t + 0.07, d: 0.26, v: 0.3 * v, lp: 5000 }); },
  powerup: (ac, o, t, p, v) => notes(ac, o, t, [392, 494, 587, 784, 988, 1175], 0.055, { d: 0.12, v: 0.35 * v, p }),
  explode: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.9, v: 0.9 * v, f: 3000 * p, f2: 80, q: 0.7 }); osc(ac, o, { f: 90 * p, f2: 28, t, d: 0.8, v: 0.9 * v }); },
  pop: (ac, o, t, p, v) => { osc(ac, o, { f: 520 * p, f2: 90, t, d: 0.07, v: 0.7 * v }); noise(ac, o, { t, d: 0.03, v: 0.3 * v, type: 'highpass', f: 3000 }); },
  countdown: (ac, o, t, p, v) => osc(ac, o, { type: 'triangle', f: 660 * p, t, d: 0.2, v: 0.6 * v, a: 0.01 }),
  go: (ac, o, t, p, v) => { [523, 659, 784, 1047].forEach((f) => osc(ac, o, { type: 'square', f: f * p, t, d: 0.5, v: 0.18 * v, lp: 3500 })); },
  win: (ac, o, t, p, v) => notes(ac, o, t, [523, 659, 784, 1047, 784, 1047, 1319], 0.1, { d: 0.22, v: 0.35 * v, p }),
  lose: (ac, o, t, p, v) => notes(ac, o, t, [392, 349, 311, 262], 0.16, { d: 0.3, v: 0.35 * v, p, type: 'triangle' }),
  error: (ac, o, t, p, v) => { osc(ac, o, { type: 'square', f: 150 * p, t, d: 0.09, v: 0.3 * v, lp: 900 }); osc(ac, o, { type: 'square', f: 130 * p, t: t + 0.12, d: 0.12, v: 0.3 * v, lp: 900 }); },
  whoosh: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.3, v: 0.22 * v, type: 'bandpass', f: 500 * p, f2: 2600 * p, q: 1.2 }); paper(ac, o, { t, d: 0.32, v: 1.6 * v, f: 1800 * p, f2: 4200 * p, peak: 0.45 }); },
  tick: (ac, o, t, p, v) => osc(ac, o, { type: 'triangle', f: 1300 * p, t, d: 0.02, v: 0.3 * v }),
  jump: (ac, o, t, p, v) => osc(ac, o, { type: 'square', f: 280 * p, f2: 640 * p, t, d: 0.14, v: 0.3 * v, lp: 3000 }),
  splash: (ac, o, t, p, v) => { noise(ac, o, { t, d: 0.5, v: 0.5 * v, f: 2800 * p, f2: 250, q: 0.6 }); osc(ac, o, { f: 300 * p, f2: 700 * p, t: t + 0.05, d: 0.1, v: 0.2 * v }); osc(ac, o, { f: 400 * p, f2: 900 * p, t: t + 0.14, d: 0.1, v: 0.15 * v }); },
  buzz: (ac, o, t, p, v) => osc(ac, o, { type: 'sawtooth', f: 110 * p, t, d: 0.32, v: 0.4 * v, lp: 700 }),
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
  paper: (ac, o, t, p, v) => paper(ac, o, { t, d: 0.2, v: 2 * v, f: vary(2800) * p, f2: 3600 * p, peak: 0.25, rate: vary(1) }),
};

export function playSfx(ac: AudioContext, out: AudioNode, name: SfxName, pitch = 1, volume = 1): void {
  FX[name]?.(ac, out, ac.currentTime + 0.005, pitch, volume);
}
