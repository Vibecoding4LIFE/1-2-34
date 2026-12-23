// Tauziehen client (canvas). Top: team strength bars; middle: the rope with both crowds (they follow the knot);
// bottom: the tap zone with an approach ring that closes exactly on the beat. Power-Moments swap the tap zone for four
// symbol buttons (shape + colour + number, so they work without colour vision).
import { edges } from '../../ui/device';
import { fitText } from '../../core/text-fit';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { TEAM_COLORS, TEAM_NAMES } from '../_arena/team-match';
import { assign, beatMsFor, gradeTap, pmPlan, comboMult, PM_SYMBOLS, type PmPlan } from './logic';
import { drawRunner, preloadRunner } from '../../ui/runner';
import { shadow, teamBadge } from '../_arena/draw';
import { sprite, flag } from '../../ui/floors';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const SYM = ['▲', '●', '■', '★'];
const SYM_COL = ['#E69F00', '#56B4E9', '#009E73', '#F0E442'];

interface Snap { t0: number; r: number; c: number[]; k: number[]; q: number[] }
interface Pop { text: string; t: number; col: string; x: number }

export class TugClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private g!: CanvasRenderingContext2D; private W = () => 1; private H = () => 1;
  private offs: (() => void)[] = [];
  private canvas!: HTMLCanvasElement;
  private n = 0; private me = -1; private team: number[] = []; private beatMs = 600; private plan: PmPlan[] = [];
  private snap: Snap | null = null;
  private rope = 0; private ropeVis = 0;
  private hist: number[] = []; private cnt = 0; private sent = 0; private flushT = 0;
  private lastBeat = -1; private combo = 0; 
  private ticked = -1;
  private att: number[] = []; private pmDone = new Set<number>(); private pmErr = 0;
  private pops: Pop[] = [];
  private pulse = 0; private shake = 0;
  private cPrev: number[] = []; private cPulse: number[] = [];
  private time = 0;
  private rm = false; private hc = false;
  private endSfx = false;
  private lastQ = -1;

  init(ctx: ClientCtx, el: HTMLElement): void {
    preloadRunner(ctx.players);
    this.ctx = ctx;
    this.n = ctx.players.length;
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.team = assign(ctx.players, !!ctx.settings?.teamMode);
    this.beatMs = beatMsFor(ctx.speed);
    this.plan = pmPlan(ctx.seed, ctx.durationSec, ctx.difficulty);
    this.cPrev = Array(this.n).fill(0); this.cPulse = Array(this.n).fill(0);
    const cl = document.documentElement.classList;
    this.rm = cl.contains('rm'); this.hc = cl.contains('hc');
    this.root = document.createElement('div'); this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none';
    el.append(this.root);
    const cv = ctx.createCanvas(this.root);
    this.g = cv.ctx; this.W = cv.width; this.H = cv.height; this.canvas = cv.canvas;
    this.canvas.style.touchAction = 'none';
    if (!ctx.isSpectator) {
      const pd = (e: PointerEvent) => { e.preventDefault(); this.pointer(e.offsetX, e.offsetY); };
      this.canvas.addEventListener('pointerdown', pd);
      const key = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (e.key >= '1' && e.key <= '4' && this.activePm() >= 0) this.qteTap(Number(e.key) - 1);
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (this.activePm() < 0) this.beatTap(); }
      };
      window.addEventListener('keydown', key);
      this.flushT = window.setInterval(() => this.flush(), 60);
      this.offs.push(() => { this.canvas.removeEventListener('pointerdown', pd); window.removeEventListener('keydown', key); clearInterval(this.flushT); });
    }
  }

  start(): void {}
  hud(): string { return this.me >= 0 ? `Team ${TEAM_NAMES[this.team[this.me]]}` : ''; }

  applySnapshot(s: unknown): void {
    const sn = s as Snap;
    if (!sn || typeof sn.t0 !== 'number') return;
    this.snap = sn; this.rope = sn.r / 1000;
    sn.c.forEach((c, i) => { if (c > (this.cPrev[i] ?? 0)) this.cPulse[i] = 1; this.cPrev[i] = c; });
  }

  // ------------------------------------------------------------------ input
  private t0(): number { return this.snap ? this.snap.t0 : 0; }
  private activePm(): number {
    if (!this.snap) return -1; const now = this.ctx.now();
    for (let q = 0; q < this.plan.length; q++) { const s = this.snap.t0 + this.plan[q].at; if (now >= s && now < s + this.plan[q].ms) return this.pmDone.has(q) ? -1 : q; }
    return -1;
  }
  private pmRunning(): number {
    if (!this.snap) return -1; const now = this.ctx.now();
    for (let q = 0; q < this.plan.length; q++) { const s = this.snap.t0 + this.plan[q].at; if (now >= s && now < s + this.plan[q].ms) return q; }
    return -1;
  }
  private pointer(x: number, y: number): void {
    if (!this.snap) return;
    const q = this.activePm();
    if (q >= 0) { const b = this.pmButtons(); for (let i = 0; i < b.length; i++) { const r = b[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { this.qteTap(i); return; } } return; }
    if (this.pmRunning() >= 0) return;
    this.beatTap();
  }
  private ended(): boolean { return !!this.snap && (Math.abs(this.rope) >= 1 || this.ctx.now() >= this.snap.t0 - 2500 + this.ctx.durationSec * 1000); }
  private beatTap(): void {
    if (!this.snap || this.ended()) return;
    const now = Math.round(this.ctx.now());
    if (now < this.snap.t0 - 400) return;
    this.hist.push(now); if (this.hist.length > 24) this.hist.shift(); this.cnt++;
    const g = gradeTap(now, this.snap.t0, this.beatMs, this.lastBeat);

    this.pulse = 1;
    if (g.grade === 'off') {
      this.combo = 0; this.ctx.audio.sfx('miss', { pitch: 1.2, volume: 0.35 }); this.ctx.haptics(12);
      this.pops.push({ text: g.err < 0 ? '✗ zu früh' : '✗ zu spät', t: 0, col: '#F58E84', x: 0 });
    } else {
      this.lastBeat = g.beat; this.combo++;
      this.ctx.audio.sfx('tap', { pitch: g.grade === 'perfect' ? 1.5 + Math.min(10, this.combo) * 0.03 : 1.1, volume: 0.9 }); this.ctx.haptics(g.grade === 'perfect' ? 8 : 5);
      this.pops.push({ text: g.grade === 'perfect' ? '★ PERFEKT' : '✓ gut', t: 0, col: g.grade === 'perfect' ? '#FFD95E' : '#A8E6BC', x: 0 });
    }
    if (this.pops.length > 2) this.pops.shift();
    this.flush();
  }
  private qteTap(sym: number): void {
    const q = this.activePm(); if (q < 0 || !this.snap) return;
    const seq = this.plan[q].seq, k = this.att.length;
    this.ctx.haptics(8);
    if (sym !== seq[k]) { this.att = []; this.pmErr++; this.shake = 1; this.ctx.audio.sfx('error', { volume: 0.6 }); this.ctx.haptics([40, 30, 40]); return; }
    this.att.push(sym); this.ctx.audio.sfx('coin', { pitch: 0.9 + k * 0.15, volume: 0.7 });
    if (this.att.length === seq.length) {
      this.pmDone.add(q); this.ctx.send({ k: 'q', q, s: this.att.slice(), t: Math.round(this.ctx.now()) });
      this.att = []; this.ctx.audio.sfx('powerup'); this.ctx.haptics([20, 20, 40]);
      this.pops.push({ text: '💪 POWER!', t: 0, col: '#FFD95E', x: 0 });
    }
  }
  private flush(): void {
    if (this.cnt === this.sent) return;
    this.ctx.send({ k: 't', c: this.cnt, t: this.hist.slice(-16) });
    this.sent = this.cnt;
  }

  // ------------------------------------------------------------------ layout
  private pmButtons(): { x: number; y: number; w: number; h: number }[] {
    const Wu = this.W() - OVERLAY.right, H = this.H(), gap = 10;
    if (Wu > H * 1.25) {                                   // landscape: one row of four
      const w = Math.min(150, (Wu - 30 - 3 * gap) / 4), h = Math.min(H * 0.27, 90), x0 = Wu / 2 - (4 * w + 3 * gap) / 2, y0 = H * 0.7;
      return [0, 1, 2, 3].map((i) => ({ x: x0 + i * (w + gap), y: y0, w, h }));
    }
    const top = H * 0.685, hh = H * 0.94 - top;
    const w = Math.min(160, (Wu - 30 - gap) / 2), h = Math.min(hh / 2 - gap / 2, 110);
    const x0 = Wu / 2 - w - gap / 2, y0 = top + (hh - 2 * h - gap) / 2;
    return [0, 1, 2, 3].map((i) => ({ x: x0 + (i % 2) * (w + gap), y: y0 + Math.floor(i / 2) * (h + gap), w, h }));
  }

  render(dt: number): void {
    this.time += dt; const now = this.ctx.now();
    this.ropeVis += (this.rope - this.ropeVis) * Math.min(1, dt * 8);
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 5);
    for (let i = 0; i < this.n; i++) if (this.cPulse[i] > 0) this.cPulse[i] = Math.max(0, this.cPulse[i] - dt * 4);
    // metronome
    if (this.snap && !this.ended()) {
      const k = Math.floor((now - this.snap.t0) / this.beatMs);
      if (k > this.ticked && k >= 0 && now - this.snap.t0 - k * this.beatMs < 120) { this.ticked = k; this.ctx.audio.sfx(k % 4 === 0 ? 'click' : 'tick', { pitch: k % 4 === 0 ? 0.7 : 1, volume: 0.4 }); }
    }
    const q = this.pmRunning();
    if (q !== this.lastQ) { if (q >= 0) { this.att = []; this.ctx.audio.sfx('powerup', { pitch: 0.8 }); this.ctx.haptics([30, 40, 30]); } this.lastQ = q; }
    if (this.ended() && !this.endSfx) { this.endSfx = true; const w = this.rope < 0 ? 0 : 1; this.ctx.audio.sfx(this.team[this.me] === w ? 'win' : 'lose'); }
    this.draw(dt, now);
  }

  private t2 = 0;
  private draw(dt: number, now: number): void {
    this.t2 += dt;
    const g = this.g, W = this.W(), H = this.H(), Wu = W - OVERLAY.right;
    g.save();
    if (this.shake > 0 && !this.rm) { this.shake = Math.max(0, this.shake - dt * 3); g.translate(Math.sin(this.time * 39) * 0.5 * 8 * this.shake, 0); }
    // backdrop
    if (this.hc) { g.fillStyle = '#FFF9EE'; g.fillRect(-10, -10, W + 20, H + 20); } else g.clearRect(-20, -20, W + 40, H + 40);
    const gap = Math.min(54, H * 0.15, (Wu / 2 - 74) / Math.max(1, Math.ceil(this.n / 2))), u = Math.max(26, gap * 0.95);
    const ry = Math.max(H * 0.35, Math.min(H * 0.41, edges.t + 40 + u * 1.3)); // ears stay below the team bar
    const meadow = this.hc ? null : sprite('tau_01_boden');
    if (meadow) g.drawImage(meadow, -10, ry - 28, W + 20, H - ry + 38);
    else { g.fillStyle = this.hc ? '#D6ECCF' : '#A9D68A'; g.fillRect(-10, ry + 20, W + 20, H * 0.5 - ry - 20); }
    if (!this.hc) { g.fillStyle = '#ffffff10'; for (let i = 0; i < 8; i++) g.fillRect(((i * 120 + this.time * 6) % (Wu + 80)) - 60, 20 + (i % 3) * 18, 70, 12); }
    // zones
    const half = Wu / 2 - 44, kx = Wu / 2 + this.ropeVis * half;
    for (const t of [0, 1]) {
      const x0 = t === 0 ? 0 : Wu - 34, col = TEAM_COLORS[t];
      g.fillStyle = col + '55'; g.fillRect(x0, ry - 36, 34, 74);
      g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(t === 0 ? 34 : Wu - 34, ry - 40); g.lineTo(t === 0 ? 34 : Wu - 34, ry + 44); g.stroke();
      g.fillStyle = '#fff'; g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.strokeStyle = '#FFF9EE'; g.lineWidth = 5; g.strokeText(t === 0 ? '▲' : '■', x0 + 17, ry + 6); g.fillText(t === 0 ? '▲' : '■', x0 + 17, ry + 6);
    }
    g.strokeStyle = '#ffffffaa'; g.setLineDash([5, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(Wu / 2, ry - 44); g.lineTo(Wu / 2, ry + 50); g.stroke(); g.setLineDash([]);
    // rope
    const rope = sprite('tau_02_seil');
    if (rope) g.drawImage(rope, 10, ry - 7 + (this.rm ? 0 : Math.sin(now / 34) * 0.9), Wu - 20, 14);
    else { g.strokeStyle = '#FFB46E'; g.lineWidth = 7; g.beginPath(); g.moveTo(10, ry); g.lineTo(Wu - 10, ry); g.stroke(); }
    // crowds
    const per = [0, 0], foot = ry + u * 0.62;
    for (let i = 0; i < this.n; i++) {
      const t = this.team[i], k = per[t]++, dir = t === 0 ? -1 : 1, p = this.ctx.players[i], pull = this.rm ? 0 : this.cPulse[i];
      const x = kx + dir * (gap * 0.8 + k * gap + pull * 5), y = foot + (k % 2) * 5;
      shadow(g, x, y + 2, u * 0.55, 5);
      if (i === this.me) { g.fillStyle = 'rgba(255,249,238,.75)'; g.beginPath(); g.ellipse(x, y + 2, u * 0.7, 8, 0, 0, 6.2832); g.fill(); }
      g.save(); g.translate(x, y); g.scale(-dir, 1); g.rotate(-0.08 - pull * 0.12); drawRunner(g, p, 0, 0, u, 'pull'); g.restore();
      teamBadge(g, x, y + 13, 5, t, TEAM_COLORS[t]);
      g.textBaseline = 'alphabetic'; g.textAlign = 'center';
      if (i === this.me) { g.fillStyle = '#2B211C'; g.font = `900 14px ${FONT}`; g.strokeStyle = '#FFF9EE'; g.lineWidth = 4; g.strokeText('DU', x, y - u * 1.45); g.fillText('DU', x, y - u * 1.45); }
      if (this.snap && this.snap.k[i] >= 8) { g.font = `14px ${FONT}`; g.fillText('🔥', x + u * 0.5, y - u * 1.1); }
    }
    // knot / flag
    g.fillStyle = '#F58E84'; g.strokeStyle = 'rgba(96,58,70,.42)'; g.lineWidth = 2; g.beginPath(); g.moveTo(kx - 10, ry - 4); g.lineTo(kx + 10, ry - 4); g.lineTo(kx, ry + 16); g.closePath(); g.fill(); g.stroke();
    flag(g, 'gelb', kx, ry - 2, 34, this.rm ? 0 : this.t2);
    flag(g, 'blau', 16, ry + 44, 40, this.rm ? 0 : this.t2); flag(g, 'rot', Wu - 48, ry + 44, 40, this.rm ? 0 : this.t2 + 0.4);
    // team bars
    this.drawBars(g, Wu);
    // lower zone
    const q = this.pmRunning();
    if (q >= 0) { this.drawPm(g, Wu, H, q, now); this.pops.length = 0; } else { this.drawBeat(g, Wu, H, now, dt); this.drawPops(g, Wu, H, dt); }
    if (!this.snap) { g.fillStyle = '#fff'; g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.fillText('Gleich geht\'s los …', Wu / 2, H * 0.7); }
    else if (this.ended()) this.drawEnd(g, Wu, H);
    g.restore();
  }

  private drawBars(g: CanvasRenderingContext2D, Wu: number): void {
    const sums = [0, 0];
    if (this.snap) this.snap.c.forEach((c, i) => { sums[this.team[i]] += c; });
    const tot = Math.max(1, sums[0] + sums[1]), y = edges.t + 20, w = Wu - 24;
    g.fillStyle = '#FBE2BEdd'; g.beginPath(); g.roundRect(10, y - 14, w + 4, 30, 12); g.fill();
    const f0 = this.snap ? sums[0] / tot : 0.5;
    g.fillStyle = TEAM_COLORS[0]; g.beginPath(); g.roundRect(12, y - 12, Math.max(6, w * f0), 26, 10); g.fill();
    g.fillStyle = TEAM_COLORS[1]; g.beginPath(); g.roundRect(12 + Math.max(6, w * f0), y - 12, Math.max(6, w * (1 - f0)) - 2, 26, 10); g.fill();
    g.fillStyle = '#2B211C'; g.textAlign = 'left'; fitText(g, `▲ ${TEAM_NAMES[0]}`, 20, y + 6, Wu / 2 - 30, 16, { minPx: 11 }); g.textAlign = 'right'; fitText(g, `${TEAM_NAMES[1]} ■`, Wu - 20, y + 6, Wu / 2 - 30, 16, { minPx: 11 });
  }

  private drawBeat(g: CanvasRenderingContext2D, Wu: number, H: number, now: number, dt: number): void {
    void dt;
    const cx = Wu / 2, cy = H * 0.77, R0 = Math.min(Wu * 0.17, H * 0.11);
    if (!(R0 > 8)) return; // canvas not laid out yet (or tiny): arc() throws on negative radii
    g.fillStyle = '#FFF6E6'; g.strokeStyle = '#E3C79A'; g.lineWidth = 3; g.beginPath(); g.roundRect(8, H * 0.54, Wu - 16, H * 0.45, 24); g.fill(); g.stroke();
    if (!this.snap) return;
    const ph = (((now - this.snap.t0) / this.beatMs) % 1 + 1) % 1;            // 0 = on the beat
    const toNext = now < this.snap.t0 ? (this.snap.t0 - now) / this.beatMs : 1 - ph;
    const f = this.ended() ? 0 : Math.min(1, toNext);
    // target ring
    g.lineWidth = 8; g.strokeStyle = this.pulse > 0 ? '#fff' : '#FFD95E'; g.beginPath(); g.arc(cx, cy, R0, 0, 6.2832); g.stroke();
    const flash = ph < 0.12 || ph > 0.9 ? 1 : 0;
    g.fillStyle = flash ? '#FFD95E55' : '#ffffff14'; g.beginPath(); g.arc(cx, cy, R0 - 4, 0, 6.2832); g.fill();
    // approach ring closes on the beat
    const R = R0 * (1 + 0.65 * f);
    g.lineWidth = 6; g.strokeStyle = f < 0.2 ? '#A8E6BC' : '#ffffffcc'; g.setLineDash(f < 0.2 ? [] : [10, 8]); g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = `900 ${Math.round(R0 * 0.55)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.ended() ? '' : 'TIPP', cx, cy); g.textBaseline = 'alphabetic';
    // one text line: Powermoment warning beats combo / hint
    const nxt = this.plan.findIndex((p) => now < this.snap!.t0 + p.at);
    const left = nxt >= 0 ? this.snap.t0 + this.plan[nxt].at - now : 1e9;
    const land = Wu > H * 1.25, tx = land ? Wu * 0.2 : cx, ty = land ? cy : H * 0.6, tw = land ? Wu * 0.3 : Wu - 36;   // landscape: beside the ring
    if (left < 3500 && left > 0) { g.fillStyle = '#F285A8'; fitText(g, `⚡ Powermoment in ${Math.ceil(left / 1000)} …`, tx, ty, tw, 22); }
    else { g.fillStyle = '#FFD95E'; fitText(g, this.combo > 1 ? `Kombo ×${comboMult(this.combo).toFixed(1).replace('.', ',')}  🔥${this.combo}` : 'Tippe im Takt!', tx, ty, tw, 22); }
    // beat dots
    for (let i = 0; i < 4; i++) { const k = Math.floor((now - this.snap.t0) / this.beatMs); const on = ((k % 4) + 4) % 4 === i; g.fillStyle = on ? '#FFD95E' : '#ffffff44'; g.beginPath(); g.arc(cx + (i - 1.5) * 26, H * 0.9, on ? 8 : 6, 0, 6.2832); g.fill(); }
  }

  private drawPm(g: CanvasRenderingContext2D, Wu: number, H: number, q: number, now: number): void {
    const p = this.plan[q], start = this.t0() + p.at, left = Math.max(0, start + p.ms - now);
    g.fillStyle = '#FFF6E6'; g.strokeStyle = '#E3C79A'; g.lineWidth = 3; g.beginPath(); g.roundRect(8, H * 0.54, Wu - 16, H * 0.45, 24); g.fill(); g.stroke();
    g.fillStyle = '#FFD95E'; g.textAlign = 'center';
    const land = Wu > H * 1.25;
    fitText(g, this.pmDone.has(q) ? '💪 Geschafft!' : '⚡ POWERMOMENT!', land ? Wu * 0.3 : Wu / 2, land ? H * 0.54 + 44 : H * 0.585, (land ? Wu * 0.5 : Wu) - 36, Math.min(26, Wu / 14));
    // the sequence to copy
    const sw = Math.min(48, H * 0.09, (Wu - 40) / (p.len + 0.5));
    for (let k = 0; k < p.len; k++) {
      const x = (land ? Wu * 0.72 : Wu / 2) + (k - (p.len - 1) / 2) * (sw + 8), y = land ? H * 0.54 + 20 : H * 0.6;
      const done = k < this.att.length || this.pmDone.has(q);
      g.fillStyle = done ? '#7FCF97' : SYM_COL[p.seq[k]]; g.strokeStyle = '#0b0320'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(x - sw / 2, y, sw, sw * 0.8, 10); g.fill(); g.stroke();
      g.fillStyle = '#0b0320'; g.font = `900 ${Math.round(sw * 0.55)}px ${FONT}`; g.textBaseline = 'middle'; g.fillText(SYM[p.seq[k]], x, y + sw * 0.42); g.textBaseline = 'alphabetic';
    }
    // buttons
    const b = this.pmButtons();
    for (let i = 0; i < PM_SYMBOLS; i++) {
      const r = b[i]; g.fillStyle = SYM_COL[i]; g.strokeStyle = '#0b0320'; g.lineWidth = 4;
      g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 18); g.fill(); g.stroke();
      g.fillStyle = '#0b0320'; g.font = `900 ${Math.round(Math.min(r.h * 0.6, 56))}px ${FONT}`; g.textBaseline = 'middle'; g.fillText(SYM[i], r.x + r.w / 2, r.y + r.h / 2); g.textBaseline = 'alphabetic';
      g.font = `900 16px ${FONT}`; g.textAlign = 'left'; g.fillText(String(i + 1), r.x + 10, r.y + 22); g.textAlign = 'center';
    }
    // timer bar
    g.fillStyle = '#ffffff33'; g.fillRect(16, H * 0.54 + 4, Wu - 32, 6); g.fillStyle = '#F285A8'; g.fillRect(16, H * 0.54 + 4, (Wu - 32) * (left / p.ms), 6);
  }

  private drawPops(g: CanvasRenderingContext2D, Wu: number, H: number, dt: number): void {
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i]; p.t += dt; if (p.t > 0.8) { this.pops.splice(i, 1); continue; }
      g.globalAlpha = 1 - p.t / 0.8; g.textAlign = 'center'; g.fillStyle = p.col;
      const land = Wu > H * 1.25, y = (land ? H * 0.77 : H * 0.72) - p.t * 20 - (this.pops.length - 1 - i) * 26;
      fitText(g, p.text, land ? Wu * 0.8 : Wu / 2, y, land ? Wu * 0.3 : Wu - 36, 26, { stroke: '#0b0320', lineWidth: 5 });
    }
    g.globalAlpha = 1;
  }

  private drawEnd(g: CanvasRenderingContext2D, Wu: number, H: number): void {
    const w = this.rope < -0.01 ? 0 : this.rope > 0.01 ? 1 : -1;
    const bw = Math.min(320, Wu - 16);
    g.fillStyle = '#0b0320cc'; g.beginPath(); g.roundRect(Wu / 2 - bw / 2, H * 0.2, bw, 70, 20); g.fill();
    g.fillStyle = w < 0 ? '#fff' : TEAM_COLORS[w]; g.textAlign = 'center';
    fitText(g, w < 0 ? 'Unentschieden!' : `${w === 0 ? '▲' : '■'} Team ${TEAM_NAMES[w]} gewinnt!`, Wu / 2, H * 0.2 + 44, bw - 20, 28);
  }

  end(): void { this.offs.forEach((f) => f()); this.offs = []; this.root?.remove(); }
}
