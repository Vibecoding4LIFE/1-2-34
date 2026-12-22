// Wackelturm client: simulates the own tower locally (same logic as the host), sends cumulative drop times,
// draws a construction-site scene with a crane, a camera that follows the tower and height lines of the other players.

import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { floor, put, stand, flag } from '../../ui/floors';
import { OVERLAY } from '../../core/ranking';
import { fitText } from '../../core/text-fit';
import { FONT, Floats, avatar, outlinedText } from '../_arena/draw';
import { BLOCK_H, HALF, MIN_HOLD_MS, W0, blockPos, canDrop, dropBlock, makeLevels, newTower, type DropResult, type Level, type Tower } from './logic';

interface Placed { cx: number; w: number; type: number; landT: number }
interface Debris { x: number; y: number; w: number; vx: number; vy: number; rot: number; vr: number; type: number; life: number }

const COL = ['#FFB46E', '#F58E84', '#7DBDF0'];
const DARK = ['#a85f00', '#8a1020', '#12766e'];

export class TowerClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private g!: CanvasRenderingContext2D;
  private cw!: () => number;
  private ch!: () => number;
  private resizeCanvas: () => void = () => {};
  private timers: number[] = [];
  private offs: (() => void)[] = [];
  private alive = true;
  /** Bit i = player i's tower has fallen (from the host snapshot). */
  private overMask = 0;
  private levels: Level[] = [];
  private tw: Tower = newTower();
  private drops: number[] = [];
  private placed: Placed[] = [];
  private debris: Debris[] = [];
  private floats = new Floats();
  private t0 = 0;
  private time = 0;
  private camY = 0;
  private shake = 0;
  private flash = 0;
  private reduced = false;
  private lowQ = false;
  private myIdx = -1;
  private hs: number[] = [];       // other players' heights from the host snapshot
  private hd: number[] = [];       // smoothed display heights
  private msg = '';

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const cl = document.documentElement.classList;
    this.reduced = cl.contains('rm'); this.lowQ = cl.contains('q-low');
    this.levels = makeLevels(ctx.rng, ctx.speed, undefined, ctx.difficulty);
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.hs = ctx.players.map(() => 0); this.hd = ctx.players.map(() => 0);
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    if (!ctx.isSpectator) {
      const down = (e: Event) => { e.preventDefault(); this.tap(); };
      cv.canvas.addEventListener('pointerdown', down);
      const key = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') { e.preventDefault(); if (!e.repeat) this.tap(); } };
      window.addEventListener('keydown', key);
      this.offs.push(() => { cv.canvas.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); });
    }
  }

  start(): void {
    this.t0 = this.ctx.now();
    for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms));
  }
  hud(): string { return this.tw.streak >= 2 ? `Serie x${this.tw.streak}` : ''; }
  private rel(): number { return this.ctx.now() - this.t0; }

  // ------------------------------------------------------------------ input
  private tap(): void {
    if (!this.alive || this.tw.over) return;
    const d = Math.round(this.rel());
    if (d > this.ctx.durationSec * 1000 || !canDrop(this.tw, d)) return;
    const r = dropBlock(this.tw, this.levels, d);
    this.drops.push(d);
    this.ctx.send({ d: this.drops });
    this.onDrop(r);
  }

  private onDrop(r: DropResult): void {
    const a = this.ctx.audio, tw = this.tw;
    const type = this.levels[Math.min(tw.over ? tw.h : tw.h - 1, this.levels.length - 1)].type;
    const topY = tw.h * BLOCK_H;
    if (r.kind === 'miss') {
      this.debris.push({ x: r.x, y: topY + BLOCK_H * 1.2, w: r.oldW, vx: (r.x > r.oldCx ? 1 : -1) * 30, vy: 0, rot: 0, vr: (r.x > r.oldCx ? 1 : -1) * 1.5, type, life: 2.5 });
      a.sfx('miss'); a.sfx('explode', { volume: 0.4, pitch: 0.7 }); this.ctx.haptics([40, 40, 100]);
      this.shake = this.reduced ? 0 : 0.5;
      this.msg = `Daneben! ${tw.h} ${tw.h === 1 ? 'Block' : 'Blöcke'}`;
      return;
    }
    this.placed.push({ cx: tw.cx, w: tw.w, type, landT: this.time });
    const sx = this.worldX(r.x);
    if (r.kind === 'perfect') {
      a.sfx('coin', { pitch: 1 + 0.07 * Math.min(8, tw.streak) }); this.ctx.haptics([12, 20, 12]);
      this.flash = this.reduced ? 0 : 0.35;
      this.floats.add(sx, this.screenY(topY) - 30, tw.streak > 1 ? `PERFEKT x${tw.streak}` : 'PERFEKT!', '#FFD95E');
    } else {
      const lo = r.newCx - r.newW / 2, hi = r.newCx + r.newW / 2;
      const left = r.x > r.oldCx ? hi : r.x - r.oldW / 2, right = r.x > r.oldCx ? r.x + r.oldW / 2 : lo;
      this.debris.push({ x: (left + right) / 2, y: topY + BLOCK_H * 0.5, w: right - left, vx: (r.x > r.oldCx ? 1 : -1) * 22, vy: 20, rot: 0, vr: (r.x > r.oldCx ? 1 : -1) * 1.8, type, life: 2 });
      a.sfx('hit', { volume: 0.5, pitch: 0.9 }); this.ctx.haptics(15);
    }
  }

  applySnapshot(snapshot: unknown): void {
    const s = snapshot as { h?: number[]; o?: number };
    if (s && Array.isArray(s.h)) this.hs = s.h;
    if (s && typeof s.o === 'number') this.overMask = s.o;
  }

  // ------------------------------------------------------------------ geometry
  private scale(): number { return Math.min((this.cw() - 40) / (2 * HALF + W0 + 30), 2.4, this.ch() / 330); }
  private cx0(): number { return (this.cw() - OVERLAY.right * 0.4) / 2; }
  private worldX(x: number): number { return this.cx0() + x * this.scale(); }
  private groundY(): number { return this.ch() * 0.88; }
  private screenY(wy: number): number { return this.groundY() - (wy - this.camY) * this.scale(); }

  // ------------------------------------------------------------------ render
  render(dt: number): void {
    if (!this.alive) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const g = this.g, W = this.cw(), H = this.ch(), s = this.scale();
    const tw = this.tw;
    // camera: keep the tower top around the middle of the screen
    const camT = Math.max(0, tw.h * BLOCK_H - (0.88 - 0.55) * H / s);
    this.camY += (camT - this.camY) * Math.min(1, dt * 4);
    const hi = Math.min(1, this.camY / (BLOCK_H * 45));

    this.drawSky(g, W, H, hi);
    g.save();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); g.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake); }
    this.drawGround(g, W, H, s);
    this.drawTower(g, s);
    this.drawSwinger(g, W, s);
    this.drawDebris(g, s, dt);
    g.restore();
    this.drawOthers(g, W, H, s, dt);
    this.floats.draw(g, dt, Math.max(18, Math.min(30, W / 16)));
    if (this.flash > 0) { g.fillStyle = `rgba(255,240,150,${this.flash})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 1.4); }
    this.drawHud(g, W, H);
  }

  private drawSky(g: CanvasRenderingContext2D, W: number, H: number, hi: number): void {
    const mix = (a: number[], b: number[]) => `rgb(${(a[0] + (b[0] - a[0]) * hi) | 0},${(a[1] + (b[1] - a[1]) * hi) | 0},${(a[2] + (b[2] - a[2]) * hi) | 0})`;
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, mix([42, 47, 107], [8, 12, 40])); grd.addColorStop(0.6, mix([140, 80, 140], [30, 28, 80])); grd.addColorStop(1, mix([255, 154, 90], [70, 50, 120]));
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // stars appear when high up
    if (hi > 0.15 && !this.lowQ) {
      g.fillStyle = `rgba(255,255,255,${Math.min(0.9, hi)})`;
      for (let i = 0; i < 40; i++) { const x = (i * 97.3) % W, y = ((i * 53.7 + this.camY * 0.05) % H); g.fillRect(x, y, 2, 2); }
    }
    // clouds (parallax)
    g.fillStyle = 'rgba(255,255,255,.13)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 173 + this.time * (6 + i * 2)) % (W + 160)) - 80, y = ((i * 131 - this.camY * 0.25 * this.scale()) % (H + 100) + H + 100) % (H + 100) - 40;
      g.beginPath(); g.ellipse(x, y, 50, 14, 0, 0, 7); g.ellipse(x + 26, y - 8, 30, 12, 0, 0, 7); g.fill();
    }
  }

  private drawGround(g: CanvasRenderingContext2D, W: number, H: number, s: number): void {
    const gy = this.groundY() + this.camY * s;   // ground in screen space (scrolls away)
    if (gy > H + 200) return;
    // distant skyline
    const sk = floor('skyline');
    if (sk) { const dh = W * (sk.naturalHeight / sk.naturalWidth) * 0.6; g.drawImage(sk, 0, sk.naturalHeight * 0.4, sk.naturalWidth, sk.naturalHeight * 0.6, 0, gy - dh, W, dh); g.fillStyle = 'rgba(255,249,238,.42)'; g.fillRect(0, gy - dh, W, dh); } // the city steps back, the blocks stand out
    else { g.fillStyle = 'rgba(40,24,80,.55)'; for (let i = 0; i < 12; i++) { const bw = 36 + (i * 37) % 40, bh = 40 + (i * 61) % 110, x = i * (W / 11) - 10; g.fillRect(x, gy - bh * 0.9, bw, bh); } }
    g.fillStyle = '#3a2d54'; g.fillRect(0, gy, W, H - gy + 4);
    g.fillStyle = '#6b5a2e'; g.fillRect(0, gy, W, 10);
    // hazard tape
    g.save(); g.beginPath(); g.rect(0, gy + 10, W, 14); g.clip();
    for (let x = -20; x < W + 20; x += 28) { g.fillStyle = '#FFD95E'; g.beginPath(); g.moveTo(x, gy + 24); g.lineTo(x + 14, gy + 24); g.lineTo(x + 28, gy + 10); g.lineTo(x + 14, gy + 10); g.fill(); }
    g.restore();
    // base platform
    const bw = W0 * s, bx = this.worldX(0) - bw / 2;
    g.fillStyle = '#8b8fa8'; g.fillRect(bx - 6, gy - 2, bw + 12, 8);
    g.fillStyle = '#5c607a'; g.fillRect(bx - 6, gy + 4, bw + 12, 4);
  }

  private drawBlock(g: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number, type: number, alpha = 1): void {
    const x = cx - w / 2;
    g.globalAlpha = alpha;
    if (put(g, `block_${type + 1}`, cx, top + h / 2, w, h)) { g.globalAlpha = 1; return; }
    g.fillStyle = COL[type]; g.strokeStyle = '#1a1030'; g.lineWidth = Math.max(2, h * 0.09); g.lineJoin = 'round';
    g.beginPath(); g.roundRect(x, top, w, h, Math.min(5, h * 0.2)); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.rect(x + 1, top + 1, w - 2, h - 2); g.clip();
    g.strokeStyle = DARK[type]; g.fillStyle = DARK[type]; g.lineWidth = Math.max(1.5, h * 0.07);
    if (type === 0) { // X braces
      const step = Math.max(h, 22);
      for (let bx = x; bx < x + w; bx += step) { g.beginPath(); g.moveTo(bx, top); g.lineTo(bx + step, top + h); g.moveTo(bx + step, top); g.lineTo(bx, top + h); g.stroke(); }
    } else if (type === 1) { // chevrons
      for (let bx = x + h * 0.2; bx < x + w; bx += h * 0.7) { g.beginPath(); g.moveTo(bx, top + h * 0.2); g.lineTo(bx + h * 0.28, top + h / 2); g.lineTo(bx, top + h * 0.8); g.stroke(); }
    } else { // dots
      for (let bx = x + h * 0.4; bx < x + w; bx += h * 0.6) { g.beginPath(); g.arc(bx, top + h / 2, h * 0.11, 0, 7); g.fill(); }
    }
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 2, top + 2, w - 4, Math.max(2, h * 0.12));
    g.restore();
    g.globalAlpha = 1;
  }

  private drawTower(g: CanvasRenderingContext2D, s: number): void {
    const bh = BLOCK_H * s;
    const n = this.placed.length;
    const sway = this.reduced ? 0 : Math.min(7, 0.8 + n * 0.12) * Math.abs(this.tw.cx) / 30;
    const first = Math.max(0, n - Math.ceil(this.ch() / bh) - 3);
    for (let i = first; i < n; i++) {
      const b = this.placed[i];
      const fall = Math.max(0, 1 - (this.time - b.landT) / 0.14);
      const top = this.screenY((i + 1) * BLOCK_H) - fall * bh * 3;
      const off = n > 4 ? Math.sin(this.time * 2.2 + i * 0.12) * sway * Math.pow(i / n, 2) * s * 0.35 : 0;
      const sq = fall > 0 || this.reduced ? 0 : Math.max(0, 1 - (this.time - b.landT - 0.14) / 0.16) * 0.16; // lands, squashes, stands
      this.drawBlock(g, this.worldX(b.cx) + off, top + bh * sq, b.w * s * (1 + sq * 0.5), bh * (1 - sq), b.type);
      if (i === n - 1 && n > 2 && fall === 0) flag(g, 'gelb', this.worldX(b.cx) + off - b.w * s * 0.3, top + 3, Math.max(22, bh * 1.3), this.reduced ? 0 : this.time);
    }
  }

  private drawSwinger(g: CanvasRenderingContext2D, W: number, s: number): void {
    const tw = this.tw, t = this.rel();
    // crane rail at the top
    g.fillStyle = '#D9B27C'; g.fillRect(0, edges.t + 4, W, 9);
    g.fillStyle = '#FBE2BE'; g.fillRect(0, edges.t + 4, W, 4);
    if (tw.over || t < tw.S || t > this.ctx.durationSec * 1000) return;
    const lv = this.levels[Math.min(tw.h, this.levels.length - 1)];
    const x = blockPos(lv, t - tw.S), sx = this.worldX(x);
    const appear = Math.min(1, (t - tw.S) / 160);
    const bh = BLOCK_H * s, bw = tw.w * s;
    const top = this.screenY(tw.h * BLOCK_H + BLOCK_H * 2.4) - (1 - appear) * 30;
    // rope + trolley
    const hk = Math.min(44, Math.max(16, (top - edges.t - 13) * 0.55)), ky = top - 12;
    g.strokeStyle = '#75595F'; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx, edges.t + 10); g.lineTo(sx, ky - hk * 0.8); g.moveTo(sx, ky); g.lineTo(sx - bw * 0.4, top + 2); g.moveTo(sx, ky); g.lineTo(sx + bw * 0.4, top + 2); g.stroke();
    stand(g, 'haken', sx, ky + 4, hk * 0.4, hk);
    g.fillStyle = '#75595F'; g.beginPath(); g.roundRect(sx - 15, edges.t + 2, 30, 13, 4); g.fill();
    this.drawBlock(g, sx, top, bw, bh, lv.type, appear);
    // aim guide: faint line down to the tower top
    const ty = this.screenY(tw.h * BLOCK_H);
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.setLineDash([4, 6]); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(sx - bw / 2, top + bh); g.lineTo(sx - bw / 2, ty); g.moveTo(sx + bw / 2, top + bh); g.lineTo(sx + bw / 2, ty); g.stroke(); g.setLineDash([]);
    if (t - tw.S < MIN_HOLD_MS) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(sx - bw / 2, top, bw, bh); }
  }

  private drawDebris(g: CanvasRenderingContext2D, s: number, dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt; if (d.life <= 0) { this.debris.splice(i, 1); continue; }
      d.vy -= 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
      g.save(); g.translate(this.worldX(d.x), this.screenY(d.y)); g.rotate(d.rot);
      this.drawBlock(g, 0, -BLOCK_H * s / 2, d.w * s, BLOCK_H * s, d.type, Math.min(1, d.life * 1.5));
      g.restore();
    }
  }

  private drawOthers(g: CanvasRenderingContext2D, W: number, H: number, s: number, dt: number): void {
    const players = this.ctx.players;
    let drawn = 0, above = 0;
    for (let i = 0; i < players.length; i++) {
      this.hd[i] += (this.hs[i] - this.hd[i]) * Math.min(1, dt * 5);
      if (i === this.myIdx || drawn > 7) continue;
      const y = this.screenY(this.hd[i] * BLOCK_H + BLOCK_H);
      const clamped = Math.max(edges.t + 128, Math.min(H - 14, y));
      const off = clamped !== y;
      if (off && y > H) continue;
      if (y < edges.t + 128) { // higher than the picture: one tidy column under the own number, not a pile
        const ay = edges.t + 136 + above++ * 26; if (ay > H - 20) continue;
        avatar(g, edges.l + 26, ay, 11, players[i].color, i % 4, players[i], false, this.time, 1); g.textAlign = 'left'; g.textBaseline = 'middle';
        outlinedText(g, `${Math.round(this.hs[i])}`, edges.l + 42, ay, 16, '#2B211C', '#FFF9EE'); drawn++; continue;
      }
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.setLineDash([6, 8]);
      g.beginPath(); g.moveTo(8, clamped); g.lineTo(W - OVERLAY.right * 0.2, clamped); g.stroke(); g.setLineDash([]);
      const ax = edges.l + 100 + (drawn & 3) * 44;
      avatar(g, ax, clamped, 11, players[i].color, i % 4, players[i], false, this.time, 0.9);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      outlinedText(g, `${Math.round(this.hs[i])}`, ax + 14, clamped, 15, '#2B211C', '#FFF9EE');
      drawn++;
    }
  }

  private drawHud(g: CanvasRenderingContext2D, W: number, H: number): void {
    const tw = this.tw;
    g.textAlign = 'left'; g.textBaseline = 'top';
    const big = document.documentElement.classList.contains('big');
    outlinedText(g, `${tw.h}`, edges.l + 14, 46, big ? 54 : 44, '#fff', '#0b0320', W - OVERLAY.right - 30);
    g.font = `800 ${big ? 18 : 15}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillText(tw.h === 1 ? 'Block' : 'Blöcke', edges.l + 16, big ? 104 : 94);
    if (tw.over) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      { const bw = Math.min(W - 80, 320), bx = (W - OVERLAY.right * 0.4) / 2 - bw / 2, by = H * 0.3 - 32; g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(bx, by + 5, bw, 112, 14); g.fill(); g.fillStyle = '#FFF9EE'; g.beginPath(); g.roundRect(bx, by, bw, 112, 14); g.fill(); g.fillStyle = '#FBE2BE'; g.beginPath(); g.moveTo(bx + bw - 26, by); g.lineTo(bx + bw, by + 26); g.lineTo(bx + bw - 26, by + 26); g.fill(); } // folded paper card
      outlinedText(g, 'Turm gekippt!', (W - OVERLAY.right * 0.4) / 2, H * 0.3, Math.min(34, W / 9), '#2B211C', '#FFF9EE', 260);
      const cx = (W - OVERLAY.right * 0.4) / 2; g.fillStyle = '#2B211C'; fitText(g, this.msg, cx, H * 0.3 + 36, 290, big ? 20 : 17, { weight: 700 }); // while waiting: provisional place by height and how many are still building
      const n = this.hs.length, building = this.hs.filter((_, i) => !(this.overMask & (1 << i))).length;
      const place = 1 + this.hs.filter((x) => x > tw.h).length;
      const wait = n > 1 ? `Platz ${place} von ${n} · ${building === 0 ? 'alle fertig' : building === 1 ? '1 baut noch' : `${building} bauen noch`}` : 'Warte auf die anderen …';
      fitText(g, wait, cx, H * 0.3 + 60, 290, big ? 20 : 17, { weight: 700 });
    } else if (this.rel() < 700 && this.tw.h === 0) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      outlinedText(g, 'Tippen = Block fallen lassen', (W - OVERLAY.right * 0.4) / 2, H * 0.3, Math.min(30, W / 13), '#fff', '#0b0320', W - 110);
    }
  }

  end(): void {
    this.alive = false;
    this.offs.forEach((f) => f()); this.offs = [];
    this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
    this.root?.remove();
  }
}
