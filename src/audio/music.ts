// Procedural looping music. A look-ahead step sequencer (16th notes) plays bass, plucks, a small melody, pad and brushed paper,
// parametrised by "mood". setIntensity(0..1) speeds the tempo up a little and adds a few notes.
import { midiToHz, osc, paper } from './synth';

export type MusicArea = 'start' | 'lobby' | 'intro' | 'game' | 'results' | 'final';
export type Mood = 'hype' | 'tense' | 'chill' | 'funky' | 'epic';
export interface MusicSpec { bpm: number; mood: Mood; root?: number }

/** Everything is played on soft "paper instruments": music box, card marimba, warm pad, brushed paper. No hard drums, no buzzing
 *  square waves: the music lies under the game and never covers a sound that matters. */
interface MoodDef {
  scale: number[]; prog: number[][];          // chord = scale degrees, one chord per bar, eight bars until it comes round
  bass: number[]; pluck: number[]; melody: number[]; // 16th steps on which they may play
  brush: number[]; knock: number[];           // brushed paper, dull knock on card
  slow: number;                               // tempo factor on the bpm of the game
  tone: 'box' | 'marimba';
}
const MOODS: Record<Mood, MoodDef> = {
  hype: { scale: [0, 2, 4, 7, 9], prog: [[0, 2, 3], [3, 5, 7], [1, 3, 5], [0, 2, 4], [0, 2, 3], [4, 6, 7], [3, 5, 6], [1, 3, 5]], bass: [0, 6, 8, 14], pluck: [0, 3, 6, 8, 11, 14], melody: [0, 4, 6, 10, 12], brush: [4, 12], knock: [0, 8], slow: 0.78, tone: 'marimba' },
  tense: { scale: [0, 2, 3, 5, 7, 8, 10], prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8], [0, 2, 4], [2, 4, 6], [5, 7, 9], [4, 6, 8]], bass: [0, 8], pluck: [0, 4, 6, 10, 12], melody: [2, 8, 14], brush: [6, 14], knock: [0, 10], slow: 0.8, tone: 'marimba' },
  chill: { scale: [0, 2, 4, 7, 9], prog: [[0, 2, 4], [1, 3, 5], [2, 4, 6], [1, 3, 5], [0, 2, 4], [3, 5, 7], [2, 4, 6], [1, 3, 4]], bass: [0, 8], pluck: [0, 4, 8, 12], melody: [2, 6, 10], brush: [12], knock: [], slow: 0.86, tone: 'box' },
  funky: { scale: [0, 2, 4, 7, 9], prog: [[0, 2, 4], [0, 3, 5], [3, 5, 7], [1, 3, 5], [0, 2, 4], [4, 6, 8], [3, 5, 7], [2, 4, 6]], bass: [0, 6, 10], pluck: [2, 5, 7, 10, 13], melody: [0, 3, 8, 11], brush: [4, 12], knock: [0, 7], slow: 0.8, tone: 'marimba' },
  epic: { scale: [0, 2, 4, 5, 7, 9, 11], prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8], [0, 2, 4], [2, 4, 6], [3, 5, 7], [4, 6, 8]], bass: [0, 8, 12], pluck: [0, 2, 4, 6, 8, 10, 12, 14], melody: [0, 6, 8, 14], brush: [4, 12], knock: [0, 8], slow: 0.74, tone: 'box' },
};

export const AREA_SPECS: Record<Exclude<MusicArea, 'game'>, MusicSpec> = {
  start: { bpm: 104, mood: 'funky', root: 57 },
  lobby: { bpm: 92, mood: 'chill', root: 60 },
  intro: { bpm: 104, mood: 'chill', root: 62 },
  results: { bpm: 104, mood: 'hype', root: 60 },
  final: { bpm: 116, mood: 'epic', root: 60 },
};

const degToMidi = (root: number, scale: number[], deg: number): number => {
  const n = scale.length;
  return root + scale[((deg % n) + n) % n] + 12 * Math.floor(deg / n);
};

export class MusicPlayer {
  private spec: MusicSpec | null = null;
  private track: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private intensity = 0;
  private tempoNow = 80;
  /** Where the melody is (scale degree); it wanders in small steps, so it never repeats exactly and never jumps. */
  private tune = 4;
  constructor(private ac: AudioContext, private bus: AudioNode) {}

  play(spec: MusicSpec): void {
    if (this.spec && this.spec.bpm === spec.bpm && this.spec.mood === spec.mood && this.spec.root === spec.root && this.timer != null) return;
    this.stop(1.1);
    this.spec = spec;
    this.track = this.ac.createGain();
    this.track.gain.value = 0.0001;
    this.track.gain.linearRampToValueAtTime(1, this.ac.currentTime + 1.6);
    this.track.connect(this.bus);
    this.step = 0;
    this.nextTime = this.ac.currentTime + 0.08;
    this.tempoNow = spec.bpm * MOODS[spec.mood].slow; this.tune = 4;
    this.timer = window.setInterval(() => this.pump(), 40);
  }

  stop(fade = 0.9): void {
    if (this.timer != null) clearInterval(this.timer);
    this.timer = null;
    const tr = this.track;
    if (tr) {
      const now = this.ac.currentTime;
      tr.gain.cancelScheduledValues(now);
      tr.gain.setValueAtTime(tr.gain.value, now);
      tr.gain.linearRampToValueAtTime(0.0001, now + fade);
      setTimeout(() => tr.disconnect(), fade * 1000 + 100);
    }
    this.track = null;
    this.spec = null;
  }

  setIntensity(x: number): void { this.intensity = Math.min(1, Math.max(0, x)); }

  private pump(): void {
    if (!this.spec || !this.track) return;
    const target = this.spec.bpm * MOODS[this.spec.mood].slow * (1 + 0.12 * this.intensity);
    while (this.nextTime < this.ac.currentTime + 0.18) {
      this.tempoNow += (target - this.tempoNow) * 0.04;
      this.playStep(this.step, this.nextTime);
      this.nextTime += 60 / this.tempoNow / 4;
      this.step++;
    }
  }

  /** One struck tongue (music box) or bar of card (marimba): soft start, round tone, long quiet end. */
  private note(t: number, midi: number, v: number, tone: 'box' | 'marimba', beat: number): void {
    const ac = this.ac, out = this.track!, f = midiToHz(midi), d = tone === 'box' ? beat * 2.4 : beat * 1.1;
    osc(ac, out, { type: 'sine', f, t, d, v, a: 0.008 });
    osc(ac, out, { type: 'sine', f: f * (tone === 'box' ? 2 : 3.9), t, d: d * 0.35, v: v * (tone === 'box' ? 0.3 : 0.16), a: 0.004 });
  }

  private playStep(step: number, t0: number): void {
    const spec = this.spec!, m = MOODS[spec.mood], ac = this.ac, out = this.track!, i = step % 16, bar = Math.floor(step / 16);
    const chord = m.prog[bar % m.prog.length], root = spec.root ?? 60, I = this.intensity, beat = 60 / this.tempoNow;
    const t = t0 + (i % 2 ? beat * 0.035 : 0) + Math.random() * 0.006, deg = (d: number, oct = 0): number => degToMidi(root + oct, m.scale, d); // a light swing, like played by hand
    if (i === 0) for (const d of chord) osc(ac, out, { type: 'triangle', f: midiToHz(deg(d)), t, d: beat * 4.4, v: 0.05, a: beat * 1.1, lp: 900 }); // pad breathes in and out
    if (m.bass.includes(i)) osc(ac, out, { type: 'sine', f: midiToHz(deg(chord[i >= 8 && i % 8 ? 2 : 0], -24)), t, d: beat * 0.95, v: 0.17, a: 0.015 });
    if (m.pluck.includes(i) || (I > 0.6 && i % 4 === 2)) this.note(t, deg(chord[(i * 5 + bar) % chord.length], 12), (i % 8 === 0 ? 0.075 : 0.055), m.tone, beat);
    // the melody rests every fourth bar and leaves out notes, so there is always air
    if (m.melody.includes(i) && bar % 4 !== 3 && Math.random() < 0.62) {
      this.tune += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]; if (this.tune > 9) this.tune = 7; if (this.tune < 1) this.tune = 3;
      const d = i % 8 === 0 ? chord.reduce((a, c) => (Math.abs(c - this.tune) < Math.abs(a - this.tune) ? c : a), chord[0]) : this.tune; // strong beats land on the chord
      this.note(t, deg(d, 12), 0.085, 'box', beat);
    }
    if (m.brush.includes(i) || (I > 0.4 && i % 8 === 6)) paper(ac, out, { t, d: 0.13, v: 0.2, f: 3000, f2: 2200, q: 0.9, peak: 0.35 });
    if (m.knock.includes(i)) osc(ac, out, { type: 'sine', f: 120, f2: 68, t, d: 0.13, v: 0.17, a: 0.006 });
  }
}
