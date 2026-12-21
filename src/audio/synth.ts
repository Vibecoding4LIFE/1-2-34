// Tiny Web Audio synthesis helpers shared by SFX and music (all sounds are procedural, 0 bytes of assets).

export interface OscOpts {
  type?: OscillatorType; f: number; f2?: number; t: number; d: number; v: number; a?: number;
  lp?: number; // optional low-pass cutoff
}
export interface NoiseOpts { t: number; d: number; v: number; type?: BiquadFilterType; f: number; f2?: number; q?: number }

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ac: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(ac);
  if (!b) {
    b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(ac, b);
  }
  return b;
}

export function osc(ac: BaseAudioContext, dest: AudioNode, o: OscOpts): void {
  const os = ac.createOscillator();
  const g = ac.createGain();
  os.type = o.type ?? 'sine';
  os.frequency.setValueAtTime(o.f, o.t);
  if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), o.t + o.d);
  const a = Math.min(o.a ?? 0.005, o.d / 2);
  g.gain.setValueAtTime(0.0001, o.t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.v), o.t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
  let node: AudioNode = os;
  if (o.lp) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = o.lp;
    os.connect(f); node = f;
  }
  node.connect(g).connect(dest);
  os.start(o.t);
  os.stop(o.t + o.d + 0.03);
}

export function noise(ac: BaseAudioContext, dest: AudioNode, o: NoiseOpts): void {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac);
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.frequency.setValueAtTime(o.f, o.t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), o.t + o.d);
  f.Q.value = o.q ?? 1;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, o.t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.v), o.t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
  src.connect(f).connect(g).connect(dest);
  src.start(o.t, Math.random());
  src.stop(o.t + o.d + 0.03);
}

const crinkleCache = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Paper is not steady noise: it is a crowd of tiny, irregular crackles over a faint hiss. */
function crinkleBuffer(ac: BaseAudioContext): AudioBuffer {
  let b = crinkleCache.get(ac);
  if (!b) {
    const sr = ac.sampleRate;
    b = ac.createBuffer(1, sr * 2, sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.1;
    for (let i = 0; i < d.length; i += Math.floor(sr * (0.0006 + Math.random() * Math.random() * 0.018))) {
      const amp = 0.2 + 0.8 * Math.pow(Math.random(), 2.5), len = Math.floor(sr * (0.0005 + Math.random() * 0.0035));
      for (let k = 0; k < len && i + k < d.length; k++) d[i + k] += (Math.random() * 2 - 1) * amp * Math.exp((-4 * k) / len);
    }
    crinkleCache.set(ac, b);
  }
  return b;
}

/** Paper rustle. f → f2 is the brightness (band centre), `peak` says where in 0..1 the movement is loudest. */
export function paper(ac: BaseAudioContext, dest: AudioNode, o: { t: number; d: number; v: number; f: number; f2?: number; q?: number; peak?: number; rate?: number }): void {
  const src = ac.createBufferSource();
  src.buffer = crinkleBuffer(ac);
  src.loop = true;
  src.playbackRate.value = o.rate ?? 1;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass'; f.Q.value = o.q ?? 0.7;
  f.frequency.setValueAtTime(o.f, o.t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.d);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, o.t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.v), o.t + Math.max(0.002, o.d * (o.peak ?? 0.1)));
  g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
  src.connect(f).connect(g).connect(dest);
  src.start(o.t, Math.random() * 1.9);
  src.stop(o.t + o.d + 0.03);
}

export const midiToHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
