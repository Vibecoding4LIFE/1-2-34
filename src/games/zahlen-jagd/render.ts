// Canvas view of Zahlenjagd: numbers on a seeded layout, progress strip of all players on top.
import { edges } from '../../ui/device';
import type { ClientCtx } from '../../core/game-api';
import { fitText } from '../../core/text-fit';
import { PENALTY_MS, placeNumbers, type Layout, type Spot } from './logic';
import { drawFace } from '../../core/figure-canvas';
import { sprite } from '../../ui/floors';

const HUES = [8, 32, 50, 140, 170, 200, 260, 300];
const TILES = ['zahl_01_blau', 'zahl_02_rot', 'zahl_03_pfirsich', 'zahl_04_gelb', 'zahl_05_mint', 'zahl_06_rosa', 'zahl_07_lavendel'];
const HELP_AFTER_MS = 4000;

export class HuntView {
  private cv: ReturnType<ClientCtx['createCanvas']>;
  private g: CanvasRenderingContext2D;
  private next = 1;
  private wrong = 0;
  private freezeUntil = 0;
  private lastProgressAt = 0;
  private spots: Spot[] = [];
  private spotKey = '';
  private prog: number[];
  private myIdx: number;
  private doneAt = 0;
  private placeAtDone = 0;
  private startAt = 0;
  private fx: { x: number; y: number; t: number; size: number; n: number }[] = [];
  private off: (() => void)[] = [];
  private area = { x: 0, y: 0, w: 0, h: 0 };

  constructor(private ctx: ClientCtx, el: HTMLElement, private layout: Layout, private count: number) {
    this.cv = ctx.createCanvas(el);
    this.g = this.cv.ctx;
    this.prog = ctx.players.map(() => 0);
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    const down = (e: PointerEvent) => { e.preventDefault(); const r = this.cv.canvas.getBoundingClientRect(); this.tapAt(e.clientX - r.left, e.clientY - r.top); };
    this.cv.canvas.addEventListener('pointerdown', down);
    this.cv.canvas.style.touchAction = 'none';
    this.off.push(() => this.cv.canvas.removeEventListener('pointerdown', down));
  }

  begin(): void { this.startAt = performance.now(); this.lastProgressAt = performance.now(); }

  applySnapshot(s: { p: number[] }): void { if (Array.isArray(s.p)) this.prog = s.p; }

  hud(): string {
    return this.next > this.count ? 'Geschafft!' : `Suche die ${this.next}`;
  }

  private others(): number[] { return this.ctx.players.map((_, i) => i).filter((i) => i !== this.myIdx); }

  /** Keep clear of the live-ranking overlay on small screens. */
  private padR(w: number): number { return w < 130 ? 0 : 4; }

  private layoutNow(): void {
    const w = this.cv.width(), h = this.cv.height();
    const padR = this.padR(w);
    const per = Math.max(1, Math.floor((w - padR - 8) / 64));
    const rows = Math.ceil(this.ctx.players.length / per);
    const top = Math.min(rows, 3) * 22 + 6 + edges.t;
    this.area = { x: edges.l, y: top, w: w - padR - edges.l - edges.r, h: h - top - 4 };
    const key = `${this.area.w}|${this.area.h}`;
    if (key === this.spotKey) return;
    this.spotKey = key;
    this.spots = placeNumbers(this.layout, this.area.w, this.area.h);
  }

  private tapAt(px: number, py: number): void {
    if (this.ctx.isSpectator || this.next > this.count) return;
    const now = performance.now();
    if (now < this.freezeUntil) return;
    if (this.cv.width() < 80 || this.cv.height() < 120) return;
    this.layoutNow();
    const x = px - this.area.x, y = py - this.area.y;
    let hit: Spot | null = null, bd = Infinity;
    for (const s of this.spots) {
      if (s.n < this.next) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d <= s.size / 2 + 4 && d < bd) { hit = s; bd = d; }
    }
    if (!hit) return;
    if (hit.n === this.next) {
      this.fx.push({ x: hit.x, y: hit.y, t: 0, size: hit.size, n: hit.n });
      this.next++; this.lastProgressAt = now;
      this.ctx.send({ n: this.next - 1, t: this.ctx.now(), w: this.wrong });
      this.ctx.audio.sfx('pop', { pitch: 0.9 + (this.next / this.count) * 0.6 });
      this.ctx.haptics(8);
      if (this.next > this.count) { this.doneAt = now; this.placeAtDone = 1 + this.others().filter((i) => (this.prog[i] ?? 0) >= this.count).length; this.ctx.audio.sfx('win'); this.ctx.haptics([30, 40, 80]); }
    } else {
      this.wrong++;
      this.freezeUntil = now + PENALTY_MS;
      this.ctx.audio.sfx('error'); this.ctx.haptics([50, 30, 50]);
    }
  }

  private readonly calm = document.documentElement.classList.contains('rm');
  render(dt: number): void {
    const g = this.g, w = this.cv.width(), h = this.cv.height();
    if (w < 80 || h < 120) return;
    this.layoutNow();
    const now = performance.now();
    g.fillStyle = '#0d2a3a'; g.fillRect(0, 0, w, h);
    this.drawProgress(g, w);
    const frozen = now < this.freezeUntil;
    const help = !frozen && this.next <= this.count && now - this.lastProgressAt > HELP_AFTER_MS;
    g.save(); g.translate(this.area.x, this.area.y);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of this.spots) {
      if (s.n < this.next) continue;
      const hue = HUES[s.n % HUES.length];
      const isNext = s.n === this.next;
      const pulse = help && isNext ? 1 + Math.sin(now / 150) * 0.08 : 1;
      const r = (s.size / 2) * pulse;
      g.save(); if (!this.calm) { g.translate(s.x, s.y + Math.sin(now / 900 + s.n * 1.7) * 2.6); g.rotate(Math.sin(now / 1300 + s.n) * 0.05); g.translate(-s.x, -s.y); } // hangs softly like a paper lantern (less than the tap tolerance)
      const tile = sprite(TILES[s.n % TILES.length]);
      if (tile) {
        if (frozen) g.globalAlpha = 0.45;
        g.drawImage(tile, s.x - r, s.y - r, r * 2, r * 2); g.globalAlpha = 1;
        const ring = help && isNext ? sprite('zahl_08_markierung') : null;
        if (ring) g.drawImage(ring, s.x - r * 1.18, s.y - r * 1.18, r * 2.36, r * 2.36);
      } else {
        g.beginPath(); g.arc(s.x, s.y, r, 0, 7);
        g.fillStyle = frozen ? `hsl(${hue} 20% 38%)` : `hsl(${hue} 78% 58%)`; g.fill();
      }
      g.fillStyle = '#2B211C'; g.font = `900 ${Math.max(18, Math.round(s.size * (s.n >= 10 ? 0.44 : 0.52)))}px system-ui, sans-serif`;
      g.strokeStyle = '#FFF9EE'; g.lineWidth = Math.max(4, s.size * 0.09); g.lineJoin = 'round'; g.strokeText(String(s.n), s.x, s.y + 1); g.fillText(String(s.n), s.x, s.y + 1); g.restore();
    }
    // pop effects for found numbers
    this.fx = this.fx.filter((f) => (f.t += dt) < 0.35);
    for (const f of this.fx) {
      const k = f.t / 0.35;
      g.globalAlpha = 1 - k; g.beginPath(); g.arc(f.x, f.y, (f.size / 2) * (1 + k * 0.7), 0, 7);
      g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = 1;
    }
    g.restore();

    if (frozen) {
      g.fillStyle = 'rgba(255,40,60,.18)'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const cxf = (w - this.padR(w)) / 2;
      fitText(g, `Falsch! Die ${this.next} fehlt`, cxf, h / 2, w - this.padR(w) - 24, 34, { stroke: 'rgba(0,0,0,.6)', lineWidth: 6 });
    }
    if (this.next > this.count) this.drawDone(g, w, h);
  }

  private drawDone(g: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = (w - this.padR(w)) / 2, mw = w - this.padR(w) - 24;
    const others = this.others();
    const fin = others.filter((i) => (this.prog[i] ?? 0) >= this.count).length;
    const hunting = others.length - fin;
    const total = this.ctx.players.length;
    const lines: { t: string; px: number; c: string; wt: number }[] = [
      { t: 'Geschafft! 🏁', px: 44, c: '#FFD95E', wt: 900 },
      { t: `${((this.doneAt - this.startAt) / 1000).toFixed(1).replace('.', ',')} s`, px: 28, c: '#fff', wt: 800 },
    ];
    if (total > 1) {
      lines.push({ t: `Platz ${this.placeAtDone} von ${total}${hunting > 0 ? ' (vorläufig)' : ''}`, px: 24, c: '#FFD95E', wt: 800 });
      lines.push({ t: hunting > 0 ? (hunting === 1 ? '1 Spieler jagt noch' : `${hunting} Spieler jagen noch`) : 'Alle sind im Ziel', px: 20, c: '#A6DAF7', wt: 700 });
    } else lines.push({ t: 'Warte auf das Ende', px: 20, c: '#A6DAF7', wt: 700 });
    const lh = lines.map((l) => l.px * 1.3);
    const boxH = lh.reduce((a, b) => a + b, 0) + 24;
    const top = Math.max(60, Math.min(h * 0.36, h - boxH - 40));
    g.fillStyle = 'rgba(13,42,58,.9)'; g.fillRect(0, top, w, boxH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let y = top + 12;
    lines.forEach((l, i) => { g.fillStyle = l.c; fitText(g, l.t, cx, y + lh[i] / 2, mw, l.px, { weight: l.wt }); y += lh[i]; });
  }

  private drawProgress(g: CanvasRenderingContext2D, w: number): void {
    const padR = this.padR(w);
    const per = Math.max(1, Math.floor((w - padR - 8) / 64));
    const cw = (w - padR - 8 - edges.l - edges.r) / per;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '16px system-ui, sans-serif';
    this.ctx.players.forEach((p, i) => {
      if (Math.floor(i / per) >= 3) return;
      const x = 12 + edges.l + (i % per) * cw, y = edges.t + 14 + Math.floor(i / per) * 22;
      const me = i === this.myIdx;
      const frac = Math.min(1, (me ? this.next - 1 : this.prog[i] ?? 0) / this.count);
      drawFace(g, p, x + 6, y, 22);
      const bx = x + 24, bw = cw - 36;
      g.fillStyle = 'rgba(43,33,28,.38)'; g.fillRect(bx, y - 4, bw, 8);
      g.fillStyle = me ? '#FFD95E' : p.color; g.fillRect(bx, y - 4, bw * frac, 8);
      if (frac >= 1) { g.fillStyle = '#2B211C'; g.fillRect(bx + bw - 2, y - 6, 2, 12); }
    });
  }

  destroy(): void {
    this.off.forEach((f) => f());
    this.cv.canvas.remove();
  }
}
