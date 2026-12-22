// Rhythmusparty client (canvas). Lanes use colour + shape + key label. The backing track is generated with WebAudio in a
// game-local AudioContext, scheduled against the shared clock (ctx.now()); the stage's own background music is switched off
// while the song plays. Each hit plays the melody note of that chart note, so only hit notes make the tune audible.
import { gem } from '../_arena/draw';
import { fitText } from '../../core/text-fit';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { getSettings, onSettings } from '../../core/app-settings';
import { OVERLAY } from '../../core/ranking';
import {
  CAL_LIMIT_MS, LEAD_MS, MAX_BATCH, WINDOW_MS, BASE_POINTS, judge, makeChart, makeSong, multiplier, noteMidi, maxScore, type Chart, type SongEvent,
} from './logic';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const COL = ['#A6DAF7', '#FFB46E', '#A8E6BC', '#F285A8', '#B79BEA'];
const SHAPE = ['●', '▲', '■', '◆'];
export const CAL_KEY = 'rhythmus-party.cal';
const hz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

function loadCal(): number {
  try { const v = Number(localStorage.getItem(CAL_KEY)); return Number.isFinite(v) ? Math.max(-CAL_LIMIT_MS, Math.min(CAL_LIMIT_MS, Math.round(v))) : 0; } catch { return 0; }
}
function saveCal(v: number): void { try { localStorage.setItem(CAL_KEY, String(v)); } catch { /* private mode */ } }

class Song {
  private ac: AudioContext | null = null; private master!: GainNode; private noise!: AudioBuffer;
  private ptr = 0; private timer = 0; private off: (() => void) | null = null;
  t0 = Infinity;
  constructor(private events: SongEvent[], private now: () => number) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ac = new Ctor({ latencyHint: 'interactive' }); this.ac = ac;
      this.master = ac.createGain(); this.master.connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.volume(); this.off = onSettings(() => this.volume());
      this.timer = window.setInterval(() => this.pump(), 80);
    } catch { this.ac = null; }
  }
  get ok(): boolean { return !!this.ac; }
  resume(): void { if (this.ac && this.ac.state === 'suspended') void this.ac.resume(); }
  private volume(): void { if (!this.ac) return; const s = getSettings(); this.master.gain.value = s.mute ? 0 : s.volMaster * s.volMusic * 0.5; }
  private at(songT: number): number { return this.ac!.currentTime + (this.t0 + songT - this.now()) / 1000; }
  private pump(): void {
    const ac = this.ac; if (!ac || ac.state !== 'running' || document.hidden) return;
    const horizon = this.now() - this.t0 + 450;
    while (this.ptr < this.events.length && this.events[this.ptr].t <= horizon) {
      const e = this.events[this.ptr++]; const t = this.at(e.t);
      if (t < ac.currentTime - 0.04) continue;
      this.play(e, Math.max(t, ac.currentTime));
    }
  }
  private env(g: GainNode, t: number, v: number, d: number): void { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
  private osc(type: OscillatorType, f: number, t: number, d: number, v: number, f2?: number, lp?: number): void {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    let n: AudioNode = o; if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; o.connect(b); n = b; }
    this.env(g, t, v, d); n.connect(g).connect(this.master); o.start(t); o.stop(t + d + 0.05);
  }
  private burst(t: number, d: number, v: number, type: BiquadFilterType, f: number): void {
    const ac = this.ac!, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f;
    this.env(g, t, v, d); s.connect(b).connect(g).connect(this.master); s.start(t); s.stop(t + d + 0.02);
  }
  private play(e: SongEvent, t: number): void {
    switch (e.k) {
      case 'kick': this.osc('sine', 160, t, 0.16, 0.9, 42); break;
      case 'snare': this.burst(t, 0.14, 0.45, 'bandpass', 1900); this.osc('triangle', 190, t, 0.08, 0.25, 120); break;
      case 'hat': this.burst(t, 0.04, 0.18, 'highpass', 7000); break;
      case 'bass': this.osc('sawtooth', hz(e.m!), t, (e.d ?? 200) / 1000, 0.32, undefined, 520); break;
      case 'pad': this.osc('triangle', hz(e.m!), t, (e.d ?? 1000) / 1000, 0.07); break;
    }
  }
  blip(midi: number, vol = 0.6): void { const ac = this.ac; if (!ac || ac.state !== 'running') return; const t = ac.currentTime; this.osc('square', hz(midi), t, 0.2, 0.16 * vol, undefined, 3200); this.osc('triangle', hz(midi + 12), t, 0.14, 0.12 * vol); }
  stop(): void { clearInterval(this.timer); this.off?.(); try { void this.ac?.close(); } catch { /* ignore */ } this.ac = null; }
}

interface Fx { lane: number; text: string; col: string; t: number }

export class RhythmClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement; private calEl!: HTMLElement; private calVal!: HTMLElement;
  private g!: CanvasRenderingContext2D; private W = () => 1; private H = () => 1;
  private offs: (() => void)[] = [];
  private chart!: Chart; private song: Song | null = null; private events: SongEvent[] = [];
  private t0 = 0; private t0Local = 0;
  private res: Int8Array = new Int8Array(0);          // 0 open, 1 perfect, 2 good, 3 daneben, -1 missed
  private lanePtr: number[] = []; private laneIdx: number[][] = [];
  private score = 0; private combo = 0; private maxCombo = 0; private counts = [0, 0, 0, 0];
  private hits: [number, number][] = []; private cnt = 0; private sent = 0; private flushT = 0;
  private laneFlash: number[] = []; private fx: Fx[] = [];
  private calLand: boolean | null = null;
  private cal = 0; private time = 0; private shake = 0;
  private max = 1;
  private countSfx = 99;
  private rm = false; private low = false; private hc = false;
  private keys: string[] = [];

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const cl = document.documentElement.classList; this.rm = cl.contains('rm'); this.low = cl.contains('q-low'); this.hc = cl.contains('hc');
    this.chart = makeChart(ctx.seed, ctx.durationSec, ctx.speed, ctx.difficulty);
    this.events = makeSong(ctx.seed, this.chart).sort((a, b) => a.t - b.t);
    this.res = new Int8Array(this.chart.notes.length); this.max = Math.max(1, maxScore(this.chart));
    const L = this.chart.lanes;
    this.laneIdx = Array.from({ length: L }, () => []); this.lanePtr = Array(L).fill(0); this.laneFlash = Array(L).fill(0);
    this.chart.notes.forEach((n, i) => this.laneIdx[n.lane].push(i));
    this.keys = L === 4 ? ['d', 'f', 'j', 'k'] : ['f', ' ', 'j'];
    this.cal = loadCal();
    this.root = document.createElement('div'); this.root.style.cssText = `position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;font-family:${FONT}`;
    el.append(this.root);
    const cv = ctx.createCanvas(this.root); this.g = cv.ctx; this.W = cv.width; this.H = cv.height; cv.canvas.style.touchAction = 'none';
    // calibration widget (bottom left, under the hit line)
    this.calEl = document.createElement('div');
    this.calEl.style.cssText = 'position:absolute;left:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:44px 44px;gap:2px 4px;justify-content:center;color:#fff;font-weight:800;font-size:14px;background:#FBE2BE;border-radius:14px;padding:4px 3px;text-align:center;box-sizing:border-box;width:98px';
    const mkb = (t: string, d: number) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-label', d < 0 ? 'Takt früher' : 'Takt später'); b.style.cssText = 'width:44px;height:44px;border-radius:12px;border:2px solid #D9B27C;background:#FFF9EE;color:#2B211C;font-size:22px;font-weight:900;touch-action:manipulation'; b.addEventListener('click', () => this.setCal(this.cal + d)); return b; };
    this.calVal = document.createElement('span'); this.calVal.style.cssText = 'grid-column:1/3;line-height:1.1;grid-row:1;font-size:13px;white-space:nowrap';
    this.calEl.append(this.calVal, mkb('−', -10), mkb('+', 10));
    this.root.append(this.calEl); this.paintCal();
    if (!ctx.isSpectator) {
      const c = cv.canvas;
      const pd = (e: PointerEvent) => { e.preventDefault(); this.song?.resume(); const L2 = this.layout(); const lane = Math.floor((e.offsetX - L2.x0) / L2.lw); if (lane >= 0 && lane < this.chart.lanes) this.tap(lane); };
      c.addEventListener('pointerdown', pd);
      const kd = (e: KeyboardEvent) => { if (e.repeat) return; const k = this.keys.indexOf(e.key.toLowerCase()); if (k >= 0) { e.preventDefault(); this.tap(k); } };
      window.addEventListener('keydown', kd);
      this.flushT = window.setInterval(() => this.flush(), 60);
      this.offs.push(() => { c.removeEventListener('pointerdown', pd); window.removeEventListener('keydown', kd); clearInterval(this.flushT); });
    } else this.calEl.style.display = 'none';
  }

  start(): void {
    // the stage started its own background music just before start(); our song replaces it (lazy import keeps the module DOM-free for host tests)
    void import('../../audio').then((m) => m.audio.music('off')).catch(() => {});
    this.t0Local = this.ctx.now() + LEAD_MS;
    this.song = new Song(this.events, () => this.ctx.now());
  }
  hud(): string { return this.combo > 1 ? `Kombo ${this.combo}  ×${multiplier(this.combo)}` : ''; }
  private setCal(v: number): void { this.cal = Math.max(-CAL_LIMIT_MS, Math.min(CAL_LIMIT_MS, v)); saveCal(this.cal); this.paintCal(); this.ctx.audio.sfx('click'); }
  private paintCal(): void { this.calVal.textContent = `Takt ${this.cal > 0 ? "+" : ""}${this.cal} ms`; }

  applySnapshot(s: unknown): void {
    const sn = s as { t0: number; s: number[]; c: number[] };
    if (!sn || typeof sn.t0 !== 'number' || !Array.isArray(sn.s)) return;
    this.t0 = sn.t0;                                  // the host's clock is the truth for chart AND backing track
    if (this.song) this.song.t0 = sn.t0;
  }
  private base(): number { return this.t0 || this.t0Local; }

  private layout(): { x0: number; lw: number; wl: number; hitY: number } {
    const W = this.W(), H = this.H(), wl = Math.max(200, W - OVERLAY.right - 8), L = this.chart.lanes;
    const land = W > H * 1.25, lw = land ? Math.min(170, (wl - 130) / L) : Math.min(120, wl / L); return { x0: (wl - lw * L) / 2 + 4 + (land ? 60 : 0), lw, wl, hitY: H * (land ? 0.76 : 0.8) };
  }

  private tap(lane: number): void {
    if (this.ctx.isSpectator) return;
    const songMs = this.ctx.now() - this.base();
    const tt = songMs - this.cal;                                         // calibrated tap time
    this.laneFlash[lane] = 1;
    const list = this.laneIdx[lane]; let best = -1, bd = 1e9;
    for (let k = this.lanePtr[lane]; k < list.length; k++) {
      const i = list[k], n = this.chart.notes[i];
      if (n.t - tt > WINDOW_MS) break;
      if (this.res[i] !== 0) continue;
      const d = Math.abs(tt - n.t); if (d < bd) { bd = d; best = i; }
    }
    if (best < 0 || bd > WINDOW_MS) { this.song ? this.song.blip(48 + lane * 3, 0.2) : this.ctx.audio.sfx('tick', { volume: 0.4 }); return; }
    const note = this.chart.notes[best], j = judge(tt - note.t)!;
    this.hits.push([best, Math.round(tt)]); if (this.hits.length > 40) this.hits.shift(); this.cnt++;
    const x = j === 'perfect' ? 1 : j === 'good' ? 2 : 3; this.res[best] = x; this.counts[x - 1]++;
    if (j === 'daneben') { this.combo = 0; this.fx.push({ lane, text: '✗ Daneben', col: '#F58E84', t: 0 }); this.ctx.audio.sfx('miss', { volume: 0.4 }); this.ctx.haptics(12); this.shake = 0.6; }
    else {
      this.score += BASE_POINTS[j] * multiplier(this.combo); this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.fx.push({ lane, text: j === 'perfect' ? '★ Perfekt' : '✓ Gut', col: j === 'perfect' ? '#FFD95E' : '#A8E6BC', t: 0 });
      if (this.song?.ok) this.song.blip(noteMidi(note.p) + 0, j === 'perfect' ? 0.8 : 0.5); else this.ctx.audio.sfx('tap', { pitch: 0.8 + note.p * 0.06 });
      this.ctx.haptics(j === 'perfect' ? 8 : 5);
      if (this.combo > 0 && this.combo % 10 === 0) { this.ctx.audio.sfx('powerup', { volume: 0.5 }); }
    }
    if (this.fx.length > 10) this.fx.shift();
    this.flush();
  }
  private flush(): void {
    if (this.cnt === this.sent) return;
    this.ctx.send({ k: 'h', c: this.cnt, l: this.hits.slice(-MAX_BATCH) });
    this.sent = this.cnt;
  }

  render(dt: number): void {
    this.time += dt;
    const songMs = this.ctx.now() - this.base();
    // count-in ticks
    if (songMs < 0) { const s = Math.ceil(-songMs / 1000); if (s < this.countSfx && s <= 3) { this.countSfx = s; this.ctx.audio.sfx('countdown', { pitch: 1.2 - s * 0.1, volume: 0.6 }); } }
    // missed notes
    const cutoff = songMs - this.cal - WINDOW_MS;
    for (let l = 0; l < this.laneIdx.length; l++) {
      const list = this.laneIdx[l];
      while (this.lanePtr[l] < list.length) {
        const i = list[this.lanePtr[l]];
        if (this.res[i] !== 0) { this.lanePtr[l]++; continue; }
        if (this.chart.notes[i].t < cutoff) { this.res[i] = -1; this.counts[3]++; this.combo = 0; this.lanePtr[l]++; if (!this.ctx.isSpectator && !this.fx.some((f) => f.lane === l && f.t < 0.5)) { this.fx.push({ lane: l, text: 'Verpasst', col: '#F58E84', t: 0 }); } continue; }
        break;
      }
    }
    for (let l = 0; l < this.laneFlash.length; l++) this.laneFlash[l] = Math.max(0, this.laneFlash[l] - dt * 6);
    this.draw(dt, songMs);
  }

  private draw(dt: number, songMs: number): void {
    const g = this.g, W = this.W(), H = this.H(), { x0, lw, wl, hitY } = this.layout(), L = this.chart.lanes;
    const landNow = W > H * 1.25;                                          // portrait: calibration sits in the free right column
    if (landNow !== this.calLand) { this.calLand = landNow; this.calEl.style.left = landNow ? '6px' : ''; this.calEl.style.right = landNow ? '' : '4px'; }
    const beat = songMs >= 0 ? ((songMs / this.chart.beatMs) % 1 + 1) % 1 : 0, pulse = Math.pow(1 - beat, 3);
    g.save();
    if (this.shake > 0 && !this.rm) { this.shake = Math.max(0, this.shake - dt * 4); g.translate(Math.sin(this.time * 39) * 0.5 * 6 * this.shake, 0); }
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, this.hc ? '#000' : '#12082b'); bg.addColorStop(1, this.hc ? '#000' : `rgb(${50 + pulse * 25},${14 + pulse * 6},${88 + pulse * 20})`);
    g.fillStyle = bg; g.fillRect(-10, -10, W + 20, H + 20);
    if (!this.low && !this.hc) { g.strokeStyle = 'rgba(255,79,216,.12)'; g.lineWidth = 2; const sp = 60, off = ((songMs * 0.12) % sp + sp) % sp; for (let y = off - sp; y < H; y += sp) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    // lanes
    for (let l = 0; l < L; l++) {
      const x = x0 + l * lw;
      g.fillStyle = `rgba(255,255,255,${0.05 + (l % 2) * 0.04 + this.laneFlash[l] * 0.18})`; g.fillRect(x, 0, lw, H);
      g.strokeStyle = '#ffffff30'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    g.beginPath(); g.moveTo(x0 + L * lw, 0); g.lineTo(x0 + L * lw, H); g.stroke();
    // hit line + pads
    g.strokeStyle = `rgba(255,255,255,${0.6 + pulse * 0.4})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, hitY); g.lineTo(x0 + L * lw, hitY); g.stroke();
    for (let l = 0; l < L; l++) {
      const cx = x0 + l * lw + lw / 2, r = Math.min(lw * 0.36, 44, H * 0.12) * (1 + this.laneFlash[l] * 0.18);
      g.fillStyle = this.laneFlash[l] > 0.1 ? COL[l] : '#FFF9EE'; g.strokeStyle = COL[l]; g.lineWidth = 4;
      gem(g, cx, hitY + 4, r + 5, 'rgba(120,70,60,.28)'); gem(g, cx, hitY, r + 4, COL[l]); gem(g, cx, hitY + this.laneFlash[l] * 2, r * 0.8, this.laneFlash[l] > 0.1 ? COL[l] : '#FFF9EE'); if (this.laneFlash[l] > 0.02) { g.globalAlpha = this.laneFlash[l]; g.strokeStyle = COL[l]; g.lineWidth = 5; g.beginPath(); g.arc(cx, hitY, r + 8 + (1 - this.laneFlash[l]) * 34, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = this.laneFlash[l] > 0.1 ? '#2B211C' : '#75595F'; g.font = `900 ${Math.round(r * 0.9)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SHAPE[l], cx, hitY + 1);
      g.fillStyle = '#ffffffcc'; g.font = `800 14px ${FONT}`; g.fillText(this.keys[l] === ' ' ? '␣' : this.keys[l].toUpperCase(), cx, hitY + r + 16); g.textBaseline = 'alphabetic';
    }
    // notes
    const fall = this.chart.fallMs, topY = -30, span = hitY - topY, notes = this.chart.notes;
    const tShow = songMs - this.cal;
    for (let l = 0; l < L; l++) {
      const list = this.laneIdx[l];
      for (let k = this.lanePtr[l]; k < list.length; k++) {
        const i = list[k], n = notes[i], dtn = n.t - tShow;
        if (dtn > fall) break;
        if (this.res[i] > 0) continue;
        const y = hitY - (dtn / fall) * span, cx = x0 + l * lw + lw / 2, r = Math.min(lw * 0.34, 36, H * 0.08);
        if (y < -r) continue;
        g.globalAlpha = this.res[i] < 0 ? 0.3 : 1;
        g.fillStyle = COL[l]; g.strokeStyle = '#FFF9EE'; g.lineWidth = 5; gem(g, cx, y + 3, r + 4, 'rgba(120,70,60,.25)'); gem(g, cx, y, r + 3, '#FFF9EE'); gem(g, cx, y, r, COL[l]);
        g.fillStyle = '#0b0320'; g.font = `900 ${Math.round(r * 1.05)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SHAPE[l], cx, y + 1); g.textBaseline = 'alphabetic';
        g.globalAlpha = 1;
      }
    }
    // feedback texts
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt; if (f.t > 0.7) { this.fx.splice(i, 1); continue; }
      const y = hitY - 54 - f.t * 44;
      g.globalAlpha = 1 - f.t / 0.7; g.font = `900 ${Math.min(20, lw * 0.26 + 6)}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#0b0320';
      const hw = g.measureText(f.text).width / 2 + 4, cx = Math.max(hw, Math.min(wl - hw, x0 + f.lane * lw + lw / 2));   // keep inside the lane area
      g.strokeText(f.text, cx, y); g.fillStyle = f.col; g.fillText(f.text, cx, y);
    }
    g.globalAlpha = 1;
    // top info: score + combo + progress
    g.textAlign = 'left'; g.font = `900 24px ${FONT}`; g.fillStyle = '#fff'; g.lineWidth = 5; g.strokeStyle = '#0b0320';
    g.strokeText(String(this.score), 12, 30); g.fillText(String(this.score), 12, 30);
    g.font = `800 15px ${FONT}`; g.fillStyle = '#ffffffcc'; g.fillText(`${Math.min(100, Math.round((this.score / this.max) * 100))} %`, 12, 50);
    if (this.combo >= 2) {
      g.textAlign = 'center'; g.fillStyle = '#FFD95E';
      fitText(g, `${this.combo}× Kombo`, wl / 2 + 4, 70, wl - 16, 28 + Math.min(10, this.combo) * 0.8, { stroke: '#0b0320', lineWidth: 5 });
      g.fillStyle = '#F285A8'; fitText(g, `Punkte ×${multiplier(this.combo)}`, wl / 2 + 4, 92, wl - 16, 18);
    }
    // count-in
    if (songMs < 0) {
      const s = Math.ceil(-songMs / 1000);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${Math.round(Math.min(wl, H) * 0.34)}px ${FONT}`; g.lineWidth = 8; g.strokeStyle = '#0b0320';
      const txt = s > 3 ? 'Bereit?' : String(s); g.globalAlpha = 0.9; g.strokeText(txt, wl / 2 + 4, H * 0.42); g.fillText(txt, wl / 2 + 4, H * 0.42); g.globalAlpha = 1;
    } else if (songMs > this.chart.endMs + 700) {
      const c = this.counts, tot = Math.max(1, this.chart.notes.length);
      const bw = Math.min(308, wl - 8), bx = wl / 2 + 4, tw = bw - 16;
      g.fillStyle = '#FFF9EE'; g.beginPath(); g.roundRect(bx - bw / 2, H * 0.28, bw, 176, 20); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center';
      fitText(g, `Geschafft! ${Math.round(((c[0] + c[1]) / tot) * 100)} %`, bx, H * 0.28 + 40, tw, 26);
      fitText(g, `★ ${c[0]}  ✓ ${c[1]}  ✗ ${c[2]}  Verpasst ${c[3]}`, bx, H * 0.28 + 76, tw, 17, { weight: 800 });
      fitText(g, `Bester Kombo ${this.maxCombo}`, bx, H * 0.28 + 104, tw, 17, { weight: 800 });
      fitText(g, `Punkte: ${this.score}`, bx, H * 0.28 + 132, tw, 17, { weight: 800 });
      fitText(g, 'Warte auf die anderen …', bx, H * 0.28 + 158, tw, 15, { weight: 700 });
    }
    g.restore();
  }

  end(): void {
    this.song?.stop(); this.song = null;
    this.offs.forEach((f) => f()); this.offs = [];
    this.root?.remove();
  }
}
