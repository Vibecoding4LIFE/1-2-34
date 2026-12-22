// Schleimspur client: heads are predicted between snapshots (the own one with the joystick, same rule as the host) and
// every body follows the numbered path nodes: predicted ones first, then eased onto the host's exact nodes.

import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { fitText } from '../../core/text-fit';
import { mountControls, type Controls } from '../../input';
import { layout } from './controls';
import { arenaSize, baseSpeed, BOOST, decode, NODE, START_LEN, steer, wrap, type WormView } from './logic';
import { drawFigure } from '../../core/figure-canvas';
import { preload, put } from '../../ui/floors';
import { DISPLAY } from '../_arena/draw';

interface CS {
  alive: boolean; ghost: boolean; turbo: boolean; magnet: boolean; boosting: boolean; gen: number;
  len: number; score: number; respawn: number; energy: number;
  host: WormView | null; snapT: number;
  px: number; py: number; a: number; dist: number;            // drawn head
  nodes: Map<number, { x: number; y: number; tx: number; ty: number }>; // by node number
}
interface Part { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number }
interface Float { x: number; y: number; text: string; life: number; c: string }

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const VIEW_CELLS = 14;                    // cells along the short side of the screen; the map is several screens large
const MAX_CELL_PX = 44;
const POWERS = [
  { name: 'Turbo!', col: '#FFB46E', icon: '⚡' }, { name: 'Magnet!', col: '#F285A8', icon: '🧲' },
  { name: 'Geist: durch alles durch!', col: '#B79BEA', icon: '👻' }, { name: 'Festmahl! +15', col: '#FFD95E', icon: '⭐' },
];
const shades = new Map<string, string>();
/** The same paper colour in shadow: used for edges and folds instead of a black outline. */
function shade(hex: string, f = 0.76): string {
  const k = hex + f; let v = shades.get(k);
  if (!v) { const n = parseInt(hex.slice(1, 7), 16); v = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c * f)).join(',')})`; shades.set(k, v); }
  return v;
}

export class SchleimClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private g!: CanvasRenderingContext2D;
  private cw!: () => number;
  private ch!: () => number;
  private controls: Controls | null = null;
  private alive = true;
  private resizeCanvas: () => void = () => {};
  private resizeTimers: number[] = [];
  private size = 0;
  private sn: CS[] = [];
  private pickups: number[] = [];
  private items: number[] = [];
  private banner = { text: '', t: 0, col: '#FFD95E' };
  private left = 0;
  private duration = 60;
  private time = 0;
  private got = false;
  private myIdx = -1;
  private sx = 0; private sy = 0; private hold = false;       // joystick (-1..1), boost button
  private sent = ''; private lastSend = 0; private sendTimer = 0;
  private parts: Part[] = [];
  private floats: Float[] = [];
  private camX = 0;
  private camY = 0;
  private shake = 0;
  private reduced = false;
  /** Test/debug counters. */
  stats = { snaps: 0, keyframes: 0 };

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.duration = ctx.durationSec;
    this.reduced = document.documentElement.classList.contains('rm');
    this.size = arenaSize(ctx.players.length);
    preload('blume_o', 'busch_o', 'stein_o');
    this.camX = this.camY = this.size / 2;
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    this.sn = ctx.players.map(() => ({ alive: false, ghost: false, turbo: false, magnet: false, boosting: false, gen: 0, len: START_LEN, score: 0, respawn: 0, energy: 1, host: null, snapT: 0, px: 0, py: 0, a: 0, dist: 0, nodes: new Map() }));
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);

    if (!ctx.isSpectator) {
      this.controls = mountControls(el, ctx, layout, {
        onStick: (x, y) => { this.sx = x; this.sy = y; this.send(false); },
        onButton: (id, down) => {
          if (id !== 'a') return;
          this.hold = down; this.send(true);
          if (down && (this.sn[this.myIdx]?.energy ?? 0) > 0.15) { ctx.audio.sfx('whoosh', { volume: 0.4, pitch: 1.2 }); ctx.haptics(12); }
        },
      });
    }
  }

  start(): void {
    // The stage animates in with a CSS transform and createCanvas measures getBoundingClientRect(): re-measure once it settled.
    for (const ms of [0, 250, 600, 1200]) this.resizeTimers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms));
  }
  hud(): string { return ''; }

  // ---------------------------------------------------------------- input
  /** Only changes are sent, at most every 50 ms (the last state always arrives). */
  private send(now: boolean): void {
    if (!this.alive) return;
    const m = { x: Math.round(this.sx * 16), y: Math.round(this.sy * 16), b: this.hold ? 1 : 0 }, k = `${m.x},${m.y},${m.b}`, t = performance.now();
    if (k === this.sent) return;
    if (!now && t - this.lastSend < 50) { if (!this.sendTimer) this.sendTimer = window.setTimeout(() => { this.sendTimer = 0; this.send(true); }, 50 - (t - this.lastSend)); return; }
    this.sent = k; this.lastSend = t;
    this.ctx.send(m);
  }

  // ---------------------------------------------------------------- snapshots
  applySnapshot(snapshot: unknown): void {
    const s = snapshot as { t: number; k: number; u: number[]; i?: number[]; s: number[][] };
    if (!s || !Array.isArray(s.s)) return;
    this.got = true;
    this.stats.snaps++;
    if (s.k) this.stats.keyframes++;
    this.left = s.t;
    this.pickups = s.u; this.items = Array.isArray(s.i) ? s.i : [];
    const now = performance.now();
    s.s.forEach((a, i) => {
      const c = this.sn[i];
      if (!c) return;
      if (!(a[0] & 1)) {
        c.score = a[2]; c.respawn = a[3] ?? 0;
        if (c.alive) this.onDeath(i, c);
        c.alive = c.ghost = c.boosting = false; c.host = null; c.gen = a[1];
        return;
      }
      const v = decode(a), fresh = !c.alive || v.gen !== c.gen, had = [c.turbo, c.magnet, c.ghost];
      if (fresh) { if (c.alive && v.gen !== c.gen) this.onDeath(i, c); c.nodes.clear(); c.px = v.x; c.py = v.y; c.a = v.a; c.dist = v.dist; if (i === this.myIdx) this.ctx.audio.sfx('go', { volume: 0.5 }); }
      Object.assign(c, { alive: true, gen: v.gen, ghost: v.ghost, turbo: v.turbo, magnet: v.magnet, boosting: v.boosting, len: v.len, score: v.score, energy: v.energy, host: v, snapT: now });
      if (i === this.myIdx && !fresh) [c.turbo, c.magnet, c.ghost].forEach((on, q) => { if (on && !had[q]) this.gotPower(q); });
      v.nodes.forEach(([x, y], j) => { const n = c.nodes.get(v.last - j); if (n) { n.tx = x; n.ty = y; } else c.nodes.set(v.last - j, { x, y, tx: x, ty: y }); });
    });
  }

  /** Move a drawn head for one frame and leave path nodes behind it. */
  private advance(c: CS, i: number, dt: number, now: number): void {
    const h = c.host; if (!h) return;
    const v = this.speedNow() * (c.boosting ? BOOST : 1), age = Math.min(0.35, (now - c.snapT) / 1000), mine = i === this.myIdx;
    if (mine) c.a = steer(c.a, this.sx, this.sy, dt);
    c.a = wrap(c.a + wrap(h.a - c.a) * Math.min(1, dt * (mine ? 1.5 : 10)));
    c.px += Math.cos(c.a) * v * dt; c.py += Math.sin(c.a) * v * dt; c.dist += v * dt;
    // pull towards where the host's head must be by now
    const tx = h.x + Math.cos(c.a) * v * age, ty = h.y + Math.sin(c.a) * v * age, off = Math.hypot(tx - c.px, ty - c.py), k = off > 4 ? 1 : Math.min(1, dt * (mine ? 5 : 9));
    c.px += (tx - c.px) * k; c.py += (ty - c.py) * k; c.dist += (h.dist + v * age - c.dist) * k;
    const lim = this.size - 0.5; c.px = Math.max(-0.5, Math.min(lim, c.px)); c.py = Math.max(-0.5, Math.min(lim, c.py));
    const top = Math.floor(c.dist / NODE), low = Math.floor((c.dist - c.len) / NODE) - 2;
    if (!c.nodes.has(top)) c.nodes.set(top, { x: c.px, y: c.py, tx: c.px, ty: c.py });
    const e = Math.min(1, dt * 9);
    for (const [q, n] of c.nodes) { if (q < low) c.nodes.delete(q); else { n.x += (n.tx - n.x) * e; n.y += (n.ty - n.y) * e; } }
  }

  private gotPower(k: number): void {
    this.banner = { text: POWERS[k].name, t: 1.6, col: POWERS[k].col };
    this.ctx.audio.sfx('powerup', { volume: 0.7 }); this.ctx.haptics([20, 20, 40]);
    const me = this.sn[this.myIdx]; if (me) this.splat(me.px, me.py, POWERS[k].col, this.reduced ? 5 : 18);
  }

  private lastScore = 0;

  private onDeath(i: number, c: CS): void {
    const col = this.ctx.players[i]?.color ?? '#A8E6BC';
    this.splat(c.px, c.py, col, this.reduced ? 6 : 26);
    if (i === this.myIdx) { this.ctx.audio.sfx('explode', { volume: 0.8 }); this.ctx.haptics([60, 30, 120]); this.shake = this.reduced ? 0 : 0.4; this.floatAt(c.px, c.py - 1, '-5', '#F58E84'); }
    else if (this.visible(c.px, c.py)) this.ctx.audio.sfx('pop', { volume: 0.2, pitch: 0.8 });
  }

  private speedNow(): number { return baseSpeed(this.ctx.speed, 1 - this.left / Math.max(1, this.duration), this.ctx.difficulty); }

  private splat(x: number, y: number, c: string, n: number): void {
    for (let k = 0; k < n && this.parts.length < 200; k++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 8; this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.6, c: k % 3 ? c : '#ffffff', r: 0.15 + Math.random() * 0.25 }); }
  }
  private floatAt(x: number, y: number, text: string, c: string): void { if (this.floats.length < 20) this.floats.push({ x, y, text, c, life: 1 }); }
  private visible(x: number, y: number): boolean {
    const cp = this.cellPx();
    return Math.abs(x - this.camX) * cp < this.cw() / 2 + cp && Math.abs(y - this.camY) * cp < this.ch() / 2 + cp;
  }

  private cellPx(): number { return Math.min(MAX_CELL_PX, Math.min(this.cw(), this.ch()) / Math.min(this.size, VIEW_CELLS)); }

  // ---------------------------------------------------------------- render
  render(dt: number): void {
    if (!this.alive) return;
    this.time += dt;
    const g = this.g, W = this.cw(), H = this.ch(), size = this.size;
    g.lineJoin = 'round';
    const cp = this.cellPx();
    const now = performance.now();

    this.sn.forEach((c, i) => { if (c.alive) this.advance(c, i, Math.min(dt, 0.1), now); });
    // score feedback
    const me = this.sn[this.myIdx];
    if (me) {
      if (me.score > this.lastScore && this.lastScore >= 0 && me.alive && this.got) {
        const d = me.score - this.lastScore;
        if (d >= 14) this.banner = { text: POWERS[3].name, t: 1.4, col: POWERS[3].col };
        if (d >= 4) { this.ctx.audio.sfx('coin', { volume: 0.6 }); this.ctx.haptics(15); this.floatAt(me.px, me.py - 1, `+${d}`, '#FFD95E'); }
      }
      this.lastScore = me.score;
    }

    // camera
    const follow = me?.alive ? me : this.sn.reduce((b, c) => (c.alive && c.score >= (b?.score ?? -1) ? c : b), null as CS | null);
    const viewW = W / cp, viewH = H / cp;
    const tx = follow ? follow.px + 0.5 : size / 2, ty = follow ? follow.py + 0.5 : size / 2;
    const clampCam = (v: number, view: number) => (view >= size ? size / 2 : Math.min(size - view / 2, Math.max(view / 2, v)));
    const k = Math.min(1, dt * 7);
    this.camX += (clampCam(tx, viewW) - this.camX) * k; this.camY += (clampCam(ty, viewH) - this.camY) * k;
    const ox = W / 2 - this.camX * cp, oy = H / 2 - this.camY * cp;

    // background
    g.fillStyle = '#071d17'; g.fillRect(0, 0, W, H);
    g.save();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); g.translate((Math.random() - 0.5) * 12 * this.shake * 2, (Math.random() - 0.5) * 12 * this.shake * 2); }
    g.translate(ox, oy);
    this.drawFloor(g, cp, W, H, size);
    // drops: folded paper gems
    for (const p of this.pickups) {
      const cx = p % size, cy = (p / size) | 0;
      if (!this.visible(cx, cy)) continue;
      const x = (cx + 0.5) * cp, y = (cy + 0.5) * cp, r = cp * (0.52 + (this.reduced ? 0 : 0.04 * Math.sin(this.time * 5 + p)));
      g.fillStyle = 'rgba(117,89,95,.16)'; g.beginPath(); g.ellipse(x, y + r * 1.05, r * 0.8, r * 0.28, 0, 0, 7); g.fill();
      g.strokeStyle = '#75595F'; g.lineWidth = Math.max(2.5, r * 0.3); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x - r * 0.8, y); g.lineTo(x, y + r); g.lineTo(x + r * 0.8, y); g.closePath(); g.stroke();
      g.fillStyle = '#FFD95E'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x - r * 0.8, y); g.lineTo(x, y + r); g.closePath(); g.fill();
      g.fillStyle = '#F5C242'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y); g.lineTo(x, y + r); g.closePath(); g.fill();
      g.fillStyle = '#FFF9EE'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x - r * 0.8, y); g.lineTo(x, y - r * 0.15); g.closePath(); g.fill();
    }
    // power-ups: a coloured paper badge with an icon
    for (let q = 0; q + 1 < this.items.length; q += 2) {
      const cx = this.items[q] % size, cy = (this.items[q] / size) | 0, pw = POWERS[this.items[q + 1]];
      if (!pw || !this.visible(cx, cy)) continue;
      const x = (cx + 0.5) * cp, y = (cy + 0.5) * cp + (this.reduced ? 0 : Math.sin(this.time * 3 + q) * cp * 0.08), r = cp * 0.95;
      const hex = (rr: number, oy2: number) => { g.beginPath(); for (let a = 0; a < 6; a++) { const t = a * Math.PI / 3 - Math.PI / 2; g.lineTo(x + Math.cos(t) * rr, y + oy2 + Math.sin(t) * rr); } g.closePath(); };
      g.fillStyle = shade(pw.col); hex(r, cp * 0.14); g.fill();
      g.fillStyle = pw.col; hex(r, 0); g.fill();
      g.fillStyle = '#FFF9EE'; hex(r * 0.74, 0); g.fill();
      g.fillStyle = '#2B211C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(cp * 0.95)}px ${FONT}`; g.fillText(pw.icon, x, y);
    }

    // trails then heads (own on top)
    const order = this.sn.map((_, i) => i).sort((a, b) => (a === this.myIdx ? 1 : 0) - (b === this.myIdx ? 1 : 0));
    for (const i of order) if (this.sn[i].alive) this.drawBody(i, cp);
    for (const i of order) if (this.sn[i].alive) this.drawHead(i, cp);

    // particles + floats (world space)
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
      g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.beginPath(); g.arc((p.x + 0.5) * cp, (p.y + 0.5) * cp, p.r * cp, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; f.life -= dt; f.y -= dt * 1.6;
      if (f.life <= 0) { this.floats.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, f.life * 2); g.textAlign = 'center'; g.fillStyle = f.c;
      fitText(g, f.text, (f.x + 0.5) * cp, (f.y + 0.5) * cp, 120, Math.max(16, cp * 1.3), { stroke: '#0b0320', lineWidth: 4, family: FONT, minPx: 12 });
    }
    g.globalAlpha = 1;
    g.restore();

    g.save(); g.translate(edges.l, edges.t); this.drawOverlay(W - edges.l - edges.r, H - edges.t, me); g.restore();
  }

  /** Body = smooth curve from the head through the path nodes, cut to `len`. */
  private drawBody(i: number, cp: number): void {
    const c = this.sn[i], g = this.g;
    const pts: number[] = [c.px + 0.5, c.py + 0.5];
    let remain = c.len, lx = c.px, ly = c.py;
    for (let k = Math.floor((c.dist - 0.35) / NODE); remain > 0 && k >= 0; k--) {
      const n = c.nodes.get(k); if (!n) continue;           // lost packet: bridge the hole
      const seg = Math.hypot(n.x - lx, n.y - ly); if (seg < 0.05) continue;
      if (seg >= remain) { const f = remain / seg; pts.push(lx + (n.x - lx) * f + 0.5, ly + (n.y - ly) * f + 0.5); break; }
      pts.push(n.x + 0.5, n.y + 0.5); remain -= seg; lx = n.x; ly = n.y;
    }
    if (pts.length < 4) return;
    const col = this.ctx.players[i]?.color ?? '#A8E6BC';
    const w = cp;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = c.ghost ? 0.4 + 0.2 * Math.sin(this.time * 20) : 1;
    const m = pts.length;
    const path = () => {
      g.beginPath(); g.moveTo(pts[0] * cp, pts[1] * cp);
      for (let k = 2; k < m - 2; k += 2) g.quadraticCurveTo(pts[k] * cp, pts[k + 1] * cp, (pts[k] + pts[k + 2]) / 2 * cp, (pts[k + 1] + pts[k + 3]) / 2 * cp);
      g.lineTo(pts[m - 2] * cp, pts[m - 1] * cp);
    };
    const dark = shade(col);
    if (c.boosting && !this.reduced) { path(); g.strokeStyle = 'rgba(255,180,110,.45)'; g.lineWidth = w * (1.35 + 0.12 * Math.sin(this.time * 24)); g.stroke(); }
    g.save(); g.translate(0, w * 0.13); path(); g.strokeStyle = 'rgba(117,89,95,.22)'; g.lineWidth = w * 0.98; g.stroke(); g.restore();
    path(); g.strokeStyle = '#75595F'; g.lineWidth = w * 0.98 + 3; g.stroke();
    path(); g.strokeStyle = dark; g.lineWidth = w * 0.98; g.stroke();
    path(); g.strokeStyle = col; g.lineWidth = w * 0.8; g.stroke();
    // folds: one crease per cell, so the body reads as a pleated paper strip
    g.lineCap = 'butt'; path(); g.setLineDash([w * 0.1, w * 0.9]); g.strokeStyle = dark; g.lineWidth = w * 0.8; g.stroke(); g.setLineDash([]); g.lineCap = 'round';
    // pattern (colour-blind safe): 0 plain, 1 dashes, 2 dots, 3 dark bands
    const pat = i % 4;
    if (pat !== 0) {
      path();
      if (pat === 1) { g.setLineDash([w * 0.7, w * 0.7]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = w * 0.26; }
      else if (pat === 2) { g.setLineDash([0.1, w * 0.85]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w * 0.34; }
      else { g.setLineDash([w * 0.35, w * 0.65]); g.strokeStyle = dark; g.lineWidth = w * 0.8; g.lineCap = 'butt'; }
      g.stroke(); g.setLineDash([]); g.lineCap = 'round';
    }
    g.globalAlpha = 1;
  }

  private drawHead(i: number, cp: number): void {
    const c = this.sn[i], g = this.g, p = this.ctx.players[i];
    const x = (c.px + 0.5) * cp, y = (c.py + 0.5) * cp;
    const r = cp * 1.0;
    g.globalAlpha = c.ghost ? 0.5 : 1;
    if (i === this.myIdx) { g.strokeStyle = '#2B211C'; g.lineWidth = Math.max(2, cp * 0.14); g.globalAlpha = 0.5 + 0.4 * Math.sin(this.time * 8); g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.stroke(); g.globalAlpha = c.ghost ? 0.5 : 1; }
    const figure = cp >= 11 && !!p;
    if (!figure) { g.fillStyle = p?.color ?? '#A8E6BC'; g.strokeStyle = '#0b0320'; g.lineWidth = Math.max(2, cp * 0.14); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
    const dx = Math.cos(c.a), dy = Math.sin(c.a);
    if (figure && p) { drawFigure(g, p, x, y, r * 0.95); }
    else { // eyes
      g.fillStyle = '#fff';
      for (const s of [-1, 1]) { g.beginPath(); g.arc(x + dx * r * 0.35 - dy * s * r * 0.4, y + dy * r * 0.35 + dx * s * r * 0.4, r * 0.26, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  /** Meadow of folded paper squares (only the visible part), with flat flowers and a cardboard wall around the map. */
  private drawFloor(g: CanvasRenderingContext2D, cp: number, W: number, H: number, size: number): void {
    const T = 4, x0 = Math.max(0, Math.floor((this.camX - W / 2 / cp) / T)), x1 = Math.min(Math.ceil(size / T), Math.ceil((this.camX + W / 2 / cp) / T));
    const y0 = Math.max(0, Math.floor((this.camY - H / 2 / cp) / T)), y1 = Math.min(Math.ceil(size / T), Math.ceil((this.camY + H / 2 / cp) / T));
    const edge = Math.max(8, cp * 0.7), full = size * cp;
    g.fillStyle = '#BF9355'; g.fillRect(-edge, -edge, full + edge * 2, full + edge * 2 + 6);
    g.fillStyle = '#D9B27C'; g.fillRect(-edge, -edge, full + edge * 2, full + edge * 2);
    g.fillStyle = '#E3F3DC'; g.fillRect(0, 0, full, full);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const px = x * T * cp, py = y * T * cp, w = Math.min(T, size - x * T) * cp, h = Math.min(T, size - y * T) * cp;
      g.fillStyle = (x + y) & 1 ? '#D3ECD0' : '#DCF0D7'; g.fillRect(px, py, w, h);
      g.fillStyle = (x + y) & 1 ? '#CBE7C9' : '#E6F5E0'; g.beginPath(); if (x & 1) { g.moveTo(px, py); g.lineTo(px + w, py + h); g.lineTo(px, py + h); } else { g.moveTo(px + w, py); g.lineTo(px + w, py + h); g.lineTo(px, py + h); } g.fill();
      const r = (x * 73 + y * 151) % 11;
      if (r === 3) { g.globalAlpha = 0.45; put(g, 'blume_o', px + w * 0.3, py + h * 0.6, cp * 1.3); g.globalAlpha = 1; }
    }
  }

  /** Small map: walls, power-ups, every snake head. */
  private drawMap(W: number): void {
    const g = this.g, m = 78, x = W - m - 12, y = 10, k = m / this.size;
    g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(x - 4, y - 4, m + 8, m + 10, 9); g.fill();
    g.fillStyle = '#FFF9EE'; g.beginPath(); g.roundRect(x - 4, y - 4, m + 8, m + 8, 9); g.fill();
    g.fillStyle = '#DCF0D7'; g.fillRect(x, y, m, m);
    g.strokeStyle = 'rgba(117,89,95,.45)'; g.lineWidth = 1.5; const cp = this.cellPx(), vw = Math.min(this.size, W / cp), vh = Math.min(this.size, this.ch() / cp);
    g.strokeRect(x + Math.max(0, this.camX - vw / 2) * k, y + Math.max(0, this.camY - vh / 2) * k, vw * k, vh * k);
    for (let q = 0; q + 1 < this.items.length; q += 2) { g.fillStyle = POWERS[this.items[q + 1]]?.col ?? '#FFD95E'; g.fillRect(x + (this.items[q] % this.size) * k - 1.5, y + ((this.items[q] / this.size) | 0) * k - 1.5, 4, 4); }
    this.sn.forEach((c, i) => { if (!c.alive) return; const me = i === this.myIdx; g.fillStyle = '#2B211C'; g.beginPath(); g.arc(x + c.px * k, y + c.py * k, me ? 5 : 3.6, 0, 7); g.fill(); g.fillStyle = this.ctx.players[i]?.color ?? '#A8E6BC'; g.beginPath(); g.arc(x + c.px * k, y + c.py * k, me ? 3.6 : 2.5, 0, 7); g.fill(); });
  }

  private drawOverlay(W: number, H: number, me: CS | undefined): void {
    const g = this.g;
    g.lineJoin = 'round';
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    this.drawMap(W);
    if (this.banner.t > 0) { this.banner.t -= 1 / 60; g.globalAlpha = Math.min(1, this.banner.t * 3); g.textAlign = 'center'; g.fillStyle = '#2B211C'; fitText(g, this.banner.text, W / 2, H * 0.22, W * 0.6, 32, { stroke: '#FFF9EE', lineWidth: 9, family: DISPLAY }); g.globalAlpha = 1; g.textAlign = 'left'; }
    // own stats (top-left of the game area)
    if (me && !this.ctx.isSpectator) {
      g.fillStyle = '#fff';
      const t = `⭐ ${me.score}   📏 ${me.alive ? Math.round(me.len) : '–'}`;
      fitText(g, t, 12, 26, Math.max(80, W - 110), 17, { stroke: '#0b0320', lineWidth: 5, family: FONT, minPx: 12 });
    }
    // boost energy: a paper bar under the stats
    if (me?.alive && !this.ctx.isSpectator) {
      const bw = 120, x = 14, y = 38, full = me.turbo ? 1 : me.energy;
      g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(x - 3, y - 3, bw + 6, 20, 9); g.fill();
      g.fillStyle = '#FFF9EE'; g.beginPath(); g.roundRect(x - 3, y - 3, bw + 6, 17, 8); g.fill();
      if (full > 0.03) { g.fillStyle = full < 0.2 ? '#F58E84' : '#FFB46E'; g.beginPath(); g.roundRect(x, y, bw * full, 11, 5); g.fill(); g.fillStyle = 'rgba(255,249,238,.45)'; g.fillRect(x + 4, y + 2, Math.max(0, bw * full - 8), 3); }
      g.font = `14px ${FONT}`; g.fillStyle = '#2B211C'; g.fillText('⚡', x + bw + 10, y + 12);
    }
    g.textAlign = 'center';
    if (!this.got) { g.fillStyle = '#fff'; fitText(g, 'Gleich geht\'s los …', W / 2, H / 2, W - 24, 22, { family: FONT }); return; }
    if (me && !me.alive && !this.ctx.isSpectator) {
      g.fillStyle = '#FFD95E';
      const t = me.respawn > 0 ? `Zurück in ${me.respawn} …` : 'Gleich zurück …';
      fitText(g, t, W / 2, H * 0.4, W - 24, Math.min(44, Math.max(28, W * 0.1)), { stroke: '#0b0320', lineWidth: 8, family: FONT });
      g.fillStyle = '#fff';
      fitText(g, 'Crash! -5 Punkte', W / 2, H * 0.4 + 30, W - 24, 17, { stroke: '#0b0320', lineWidth: 5, family: FONT });
    } else if (me?.alive && me.ghost) {
      g.fillStyle = '#fff';
      fitText(g, 'Geist-Modus: kurz unverwundbar', W / 2, H * 0.3, W - 24, 17, { stroke: '#0b0320', lineWidth: 5, family: FONT, minPx: 13 });
    }
  }

  end(): void {
    this.alive = false;
    this.resizeTimers.forEach(clearTimeout);
    clearTimeout(this.sendTimer);
    this.controls?.destroy();
    this.root.remove();
  }
}
