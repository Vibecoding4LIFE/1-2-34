// Canvas view of Ampelreflex (client side only).
import { HEAD, canFold, drawFold } from '../../ui/falttext';
import { edges } from '../../ui/device';
import type { ClientCtx } from '../../core/game-api';
import { fitText } from '../../core/text-fit';
import { FALSE_START_MS, MISS_MS, judgeTap } from './logic';
import { drawFace } from '../../core/figure-canvas';
import { sprite } from '../../ui/floors';

export interface AmpelSnap {
  r: number; n: number; ph: 0 | 1 | 2 | 3; g: number;
  fk: number[][]; s: number[]; l: number[]; f: number[];
}

const FAKE_MS = 560;
const COL = { red: '#F58E84', yellow: '#FFD95E', green: '#7FCF97', blue: '#7DBDF0', off: '#26303a' };

export class AmpelView {
  private g: CanvasRenderingContext2D;
  private cv: ReturnType<ClientCtx['createCanvas']>;
  private r = -1;
  private n = 5;
  private greenAt = 0;
  private fakes: number[][] = [];
  private tapped = false;
  private mine: { ms: number; fs: boolean; miss: boolean } | null = null;
  private snap: AmpelSnap | null = null;
  private revealShown = false;
  private flash = 0; private glow = 0;
  private shake = 0;
  private myIdx: number;
  private off: (() => void)[] = [];

  constructor(private ctx: ClientCtx, el: HTMLElement) {
    this.cv = ctx.createCanvas(el);
    this.g = this.cv.ctx;
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    const down = (e: Event) => { e.preventDefault(); this.tap(); };
    this.cv.canvas.addEventListener('pointerdown', down);
    this.cv.canvas.style.touchAction = 'none';
    this.off.push(() => this.cv.canvas.removeEventListener('pointerdown', down));
  }

  begin(): void { /* host drives the rounds */ }

  private newRound(r: number, fk: number[][], g: number): void {
    this.r = r; this.fakes = fk; this.greenAt = g; this.tapped = false; this.mine = null; this.revealShown = false;
  }

  onEvent(e: unknown): void {
    const ev = e as { k?: string; r?: number; fk?: number[][]; g?: number };
    if (typeof ev?.r !== 'number') return;
    if (ev.k === 'r') this.newRound(ev.r, ev.fk ?? [], 0);
    else if (ev.k === 'g') { if (ev.r !== this.r) this.newRound(ev.r, [], ev.g ?? 0); else this.greenAt = ev.g ?? 0; }
  }

  applySnapshot(s: AmpelSnap): void {
    this.snap = s; this.n = s.n;
    if (s.ph === 0 && s.r > this.r) this.newRound(s.r, s.fk, s.g);
    else if (s.ph === 0 && s.r === this.r) { if (s.g) this.greenAt = s.g; if (!this.fakes.length) this.fakes = s.fk; }
    else if (s.ph >= 2 && s.r > this.r) this.newRound(s.r, [], s.g);
    if (s.ph >= 2 && s.r === this.r) {
      if (!this.revealShown) { this.revealShown = true; }
      if (this.myIdx >= 0) {
        const v = s.l[this.myIdx];
        this.mine = { ms: v, fs: v >= FALSE_START_MS, miss: v >= MISS_MS && v < FALSE_START_MS };
      }
    }
  }

  tap(): void {
    if (this.ctx.isSpectator || this.tapped || this.r < 0 || (this.snap && this.snap.r === this.r && this.snap.ph !== 0)) return;
    const t = this.ctx.now();
    this.tapped = true;
    this.ctx.send({ r: this.r, t });
    const early = !this.greenAt || t < this.greenAt;
    const v = early ? { ms: FALSE_START_MS, falseStart: true, missed: false } : judgeTap(t, this.greenAt);
    this.mine = { ms: v.ms, fs: v.falseStart, miss: v.missed };
    if (v.falseStart) { this.ctx.audio.sfx('buzz'); this.ctx.haptics([60, 40, 60]); this.shake = 0.4; }
    else { this.ctx.audio.sfx('score', { pitch: 1 + Math.max(0, (400 - v.ms) / 800) }); this.ctx.haptics(20); this.flash = 0.35; }
  }

  hud(): string {
    return this.r < 0 ? 'Mach dich bereit …' : `Runde ${Math.min(this.r + 1, this.n)}/${this.n}`;
  }

  private fakeNow(now: number): number[] | null {
    for (const f of this.fakes) if (now >= f[0] && now < f[0] + FAKE_MS) return [now - f[0], f[1]];
    return null;
  }

  render(dt: number): void {
    const { g } = this;
    const w = this.cv.width(), h = this.cv.height() - edges.t;
    if (w < 80 || h < 80) return;
    g.save(); g.translate(0, edges.t);
    const now = this.ctx.now();
    this.glow += dt; this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt);
    const done = this.snap?.ph === 3 && this.snap.r === this.r;
    const revealing = !!this.snap && this.snap.ph >= 2 && this.snap.r === this.r;
    const live = this.r >= 0 && !!this.greenAt && now >= this.greenAt && !revealing;
    const fake = !live && !this.tapped && this.r >= 0 && !revealing ? this.fakeNow(now) : null;

    // background glow follows the light
    g.clearRect(0, -edges.t, w, h + edges.t);
    const glow = live ? COL.green : this.mine?.fs ? COL.red : null;
    if (glow) { g.globalAlpha = live ? 0.22 : 0.18; g.fillStyle = glow; g.fillRect(0, -edges.t, w, h + edges.t); g.globalAlpha = 1; }
    if (this.flash > 0) { g.globalAlpha = this.flash; g.fillStyle = '#fff'; g.fillRect(0, -edges.t, w, h + edges.t); g.globalAlpha = 1; }

    // lamp states
    let red = COL.off, yellow = COL.off, green = COL.off;
    let redSym = false;
    if (this.r < 0) { yellow = '#5a4a1a'; }
    else if (live) green = COL.green;
    else if (this.mine?.fs && !revealing) red = COL.red;
    else { red = COL.red; redSym = true; }
    if (fake) {
      if (fake[1] === 1) { const ph = Math.floor(fake[0] / 140); if (ph % 2 === 0) yellow = COL.yellow; }
      if (fake[1] === 3) red = COL.blue;
    }
    if (revealing && !live) { red = COL.off; green = this.mine && !this.mine.fs ? COL.green : COL.off; if (this.mine?.fs) red = COL.red; }

    const wide = w > h * 1.15;
    const padR = 0;
    const shakeX = this.shake > 0 ? Math.sin(this.shake * 38) * 8 : 0;
    g.save(); g.translate(shakeX, 0);
    let d: number, hx: number, hy: number, hw: number, hh: number;
    // short landscape: lamps on the left, status text and results on the right
    const side = wide && h < 520;
    const wl = side ? Math.round(w * 0.58) : w - padR;
    if (side) { d = Math.min(h * 0.6, (wl - 24) / 3.9, 190); hw = d * 3.7; hh = d * 1.3; hx = (wl - hw) / 2; hy = (h - hh) / 2 - 4; }
    else if (wide) { d = Math.min(h * 0.36, (w - padR - 40) / 3.9, 150); hw = d * 3.7; hh = d * 1.3; hx = (w - padR - hw) / 2; hy = 10; }
    else { d = Math.min((w - padR) * 0.42, h * 0.16); hw = d * 1.3; hh = d * 3.6; hx = (w - padR - hw) / 2; hy = 10; }
    // housing
    g.fillStyle = '#FBE2BE'; g.strokeStyle = '#BF9355'; g.lineWidth = 5;
    rr(g, hx, hy + 5, hw, hh, d * 0.3); g.fillStyle = '#BF9355'; g.fill();
    rr(g, hx, hy, hw, hh, d * 0.3); g.fillStyle = '#FFF1DC'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#EBC993'; g.stroke();
    const lamps: [string, number][] = [[red, 0], [yellow, 1], [green, 2]];
    for (const [c, i] of lamps) {
      const cx = wide ? hx + hw / 2 + (i - 1) * d * 1.15 : hx + hw / 2;
      const cy = wide ? hy + hh / 2 : hy + hh / 2 + (i - 1) * d * 1.15;
      const on = c === COL.red || c === COL.green || c === COL.yellow;
      const lampImg = sprite(`amp_0${(on ? 5 : 2) + i}_${['rot', 'gelb', 'gruen'][i]}_${on ? 'an' : 'aus'}`);
      if (on || c === COL.blue) { const u = 1 + 0.05 * Math.sin(this.glow * 5), gl = g.createRadialGradient(cx, cy, d * 0.3, cx, cy, d * 0.82 * u); gl.addColorStop(0, i === 0 ? 'rgba(242,90,80,.55)' : i === 1 ? 'rgba(255,205,70,.6)' : 'rgba(90,205,120,.6)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, d * 0.82 * u, 0, 6.2832); g.fill(); } // the lit lamp glows onto the paper
      if (lampImg && c !== COL.blue) g.drawImage(lampImg, cx - d * 0.5, cy - d * 0.5, d, d);
      else { g.beginPath(); g.arc(cx, cy, d * 0.44, 0, Math.PI * 2); g.fillStyle = c === COL.off ? '#EBC993' : c; g.fill(); }
      if (c !== COL.off) this.symbol(g, i, c, cx, cy, d * 0.44, redSym);
    }
    g.restore();

    // status text
    const tx = side ? wl + (w - padR - wl) / 2 : (w - padR) / 2, ty = side ? (revealing ? 60 : h * 0.42) : wide ? hy + hh + 46 : hy + hh + 44;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let main = '', sub = '', mc = '#2B211C';
    if (this.r < 0) { main = 'Gleich geht’s los'; sub = 'Tippe erst bei Grün!'; }
    else if (done) { main = 'Geschafft!'; sub = ''; }
    else if (this.mine && (this.tapped || revealing)) {
      if (this.mine.fs) { main = 'Fehlstart!'; sub = `Strafzeit ${FALSE_START_MS} ms`; mc = '#2B211C'; }
      else if (this.mine.miss) { main = 'Zu langsam'; sub = `${MISS_MS} ms`; mc = '#2B211C'; }
      else { main = `${this.mine.ms} ms`; sub = this.mine.ms < 250 ? 'Blitzschnell!' : this.mine.ms < 400 ? 'Stark!' : 'Geht schneller!'; mc = '#2B211C'; }
    } else if (live) { main = 'JETZT!'; mc = '#2B211C'; sub = 'Tippen!'; }
    else if (fake && fake[1] === 2) { main = 'Grün?'; mc = '#2B211C'; sub = 'Nicht reinfallen …'; }
    else if (fake && fake[1] === 3) { main = 'Blau?'; mc = '#7DBDF0'; sub = 'Nicht reinfallen …'; }
    else { main = 'Warten …'; sub = 'Nicht zu früh tippen!'; mc = '#7A4E00'; }
    const fs = Math.max(30, Math.min(56, w / 9));
    const tw = Math.max(60, (side ? w - padR - wl : w - padR) - 16);
    g.fillStyle = mc;
    const word = main.replace(' …', '...').replace('’', '');
    if (document.documentElement.classList.contains('hc') || !canFold(word) || !drawFold(g, word, tx, ty, fs * 0.82, main === 'JETZT!' || main === 'Grün?' ? HEAD.gruen : main === 'Blau?' ? HEAD.blau : main === 'Fehlstart!' || main === 'Zu langsam' ? HEAD.rot : main === 'Warten …' ? HEAD.orange : HEAD.lila, { max: tw - 14 })) fitText(g, main, tx, ty, tw, fs, { stroke: 'rgba(255,241,220,.95)', lineWidth: 6 });
    g.fillStyle = '#4A3F46'; fitText(g, sub, tx, ty + fs * 0.75, tw, 18, { weight: 700, minPx: 14 });

    // round results of everybody (reveal) or my own history
    if (revealing && this.snap) {
      g.save(); if (side) g.translate(wl, 0);
      this.drawReveal(g, side ? w - padR - wl : w - padR, h, ty + fs * 0.75 + 28, wide && !side);
      g.restore();
    }
    g.restore();
  }

  private symbol(g: CanvasRenderingContext2D, i: number, c: string, cx: number, cy: number, rad: number, redSym: boolean): void {
    g.save(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.fillStyle = 'rgba(0,0,0,.6)'; g.lineWidth = rad * 0.18; g.lineCap = 'round'; g.lineJoin = 'round';
    const k = rad * 0.4;
    g.beginPath();
    if (c === COL.green) { g.moveTo(cx - k, cy); g.lineTo(cx - k * 0.25, cy + k * 0.8); g.lineTo(cx + k, cy - k * 0.7); g.stroke(); }
    else if (c === COL.yellow) { g.arc(cx, cy + k * 0.9, rad * 0.09, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx, cy - k); g.lineTo(cx, cy + k * 0.35); g.stroke(); }
    else if (c === COL.blue) { g.arc(cx, cy, k, 0, 7); g.stroke(); }
    else if (i === 0) { g.moveTo(cx - k, cy - k); g.lineTo(cx + k, cy + k); g.moveTo(cx + k, cy - k); g.lineTo(cx - k, cy + k); g.stroke(); }
    void redSym;
    g.restore();
  }

  private drawReveal(g: CanvasRenderingContext2D, w: number, h: number, top: number, wide: boolean): void {
    const s = this.snap!;
    const rows = this.ctx.players.map((p, i) => ({ p, v: s.l[i] })).sort((a, b) => a.v - b.v);
    const cols = wide ? 4 : w < 340 || w < 420 && h < 520 ? 2 : 3;
    const cw = Math.min(150, (w - 16) / cols), ch = 34;
    const avail = Math.max(1, Math.floor((h - top - 40) / ch) * cols);
    const shown = rows.slice(0, avail);
    const mi = rows.findIndex((r) => r.p.id === this.ctx.me);
    if (mi >= shown.length && shown.length > 0) shown[shown.length - 1] = rows[mi]; // always show my own result
    const x0 = (w - cw * Math.min(cols, shown.length)) / 2;
    g.font = '700 17px system-ui, sans-serif'; g.textAlign = 'left';
    shown.forEach((r, i) => {
      const cx = x0 + (i % cols) * cw, cy = top + Math.floor(i / cols) * ch;
      const me = r.p.id === this.ctx.me;
      g.fillStyle = me ? 'rgba(255,210,58,.25)' : 'rgba(255,255,255,.08)'; rr(g, cx + 2, cy, cw - 4, ch - 4, 10); g.fill();
      drawFace(g, r.p, cx + 16, cy + ch / 2 - 1, 22);
      const fs = r.v >= FALSE_START_MS, miss = !fs && r.v >= MISS_MS;
      g.fillStyle = fs ? COL.red : miss ? COL.yellow : '#fff';
      fitText(g, fs ? 'zu früh' : miss ? 'langsam' : `${r.v} ms`, cx + 34, cy + ch / 2 - 1, cw - 40, 17, { weight: 700, minPx: 12 });
    });
  }

  destroy(): void {
    this.off.forEach((f) => f());
    this.cv.canvas.remove();
  }
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
