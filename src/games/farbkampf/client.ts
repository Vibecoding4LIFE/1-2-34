// Farbkampf client: paints the same splats on the same grid as the host, folded-paper look on an off-screen wall.
import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { drawFigure } from '../../core/figure-canvas';
import { DISPLAY, outlinedText, Scraps, teamBadge } from '../_arena/draw';
import { assignTeams, TEAM_COLORS } from '../_arena/team-match';
import { BONUS_LIFE, BUCKET, H, outline, paintSplat, refill, ROLLER, RUSH_S, TANK, W } from './logic';

const PX = 12;                                   // off-screen pixels per cell
const COLORS = ['#F285A8', '#A6DAF7', '#FFD95E', '#A8E6BC', '#B79BEA', '#FFB46E', '#F58E84', '#7DBDF0', '#7FCF97', '#D9B27C', '#F5C242', '#FBE2BE'];
const tones = new Map<string, string>();
function tone(hex: string, f: number): string {
  const k = hex + f; let v = tones.get(k);
  if (!v) { const n = parseInt(hex.slice(1), 16); v = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1))).join(',')})`; tones.set(k, v); }
  return v;
}

export class FarbClient implements ClientGame {
  private ctx!: ClientCtx; private root!: HTMLElement; private g!: CanvasRenderingContext2D;
  private cw!: () => number; private ch!: () => number; private resizeCanvas: () => void = () => {};
  private timers: number[] = [];
  private off: () => void = () => {};
  private alive = true; private got = false; private reduced = false; private rush = false;
  private me = -1; private team: number[] | null = null; private colors: string[] = [];
  private wall = document.createElement('canvas'); private wg!: CanvasRenderingContext2D;
  private grid = new Uint8Array(W * H);
  private last = 0; private tapN = 0; private time = 0; private left = 99;
  private area: number[] = []; private shown: number[] = []; private ink = TANK; private inkMax = 0;
  private bonus: number[] = []; private fills: string[] = []; private hit = new Map<number, number>(); private born = new Map<number, number>();
  private pops: { x: number; y: number; by: number; t: number; big: boolean }[] = [];
  private pending: { x: number; y: number; t: number }[] = [];
  private chips = new Scraps(); private shake = 0; private deny = 0;
  private note = { text: '', t: 0 };

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx; this.reduced = document.documentElement.classList.contains('rm');
    this.root = document.createElement('div'); this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;'; el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root); this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    this.me = ctx.isSpectator ? -1 : ctx.players.findIndex((p) => p.id === ctx.me);
    this.team = ctx.settings?.teamMode ? assignTeams(ctx.players, true) : null;
    if (this.team) this.colors = TEAM_COLORS;
    else { // own head colour when nobody else has it, otherwise the next free one
      const used = new Set<string>();
      ctx.players.forEach((p) => { let c = COLORS.find((q) => q.toLowerCase() === p.color?.toLowerCase()) ?? ''; if (!c || used.has(c)) c = ''; if (c) used.add(c); this.colors.push(c); });
      this.colors = this.colors.map((c) => { if (c) return c; const f = COLORS.find((q) => !used.has(q)) ?? COLORS[0]; used.add(f); return f; });
    }
    this.area = this.colors.map(() => 0); this.shown = this.area.slice();
    this.wall.width = W * PX; this.wall.height = H * PX; this.wg = this.wall.getContext('2d')!; this.blankWall();
    if (this.me >= 0) {
      const down = (e: PointerEvent) => { e.preventDefault(); const r = cv.canvas.getBoundingClientRect(); this.tap((e.clientX - r.left) / r.width * this.cw(), (e.clientY - r.top) / r.height * this.ch()); };
      cv.canvas.addEventListener('pointerdown', down); this.off = () => cv.canvas.removeEventListener('pointerdown', down);
    }
  }
  start(): void { for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms)); }

  private view(): { x: number; y: number; s: number } { const t = edges.t + 30, h = this.ch() - t - 42 - edges.b, s = Math.min((this.cw() - 18) / W, h / H); return { s, x: (this.cw() - W * s) / 2, y: t + (h - H * s) / 2 }; }
  private tap(px: number, py: number): void {
    const v = this.view(), x = (px - v.x) / v.s, y = (py - v.y) / v.s;
    if (x < 0 || y < 0 || x > W || y > H || !this.got || this.left <= 0) return;
    if (this.ink < 1) { this.deny = 0.35; this.ctx.audio.sfx('miss', { volume: 0.35 }); this.ctx.haptics([10, 20, 10]); return; }
    this.ink -= 1; this.pending.push({ x, y, t: 0.6 });
    this.ctx.send({ n: ++this.tapN, x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 });
    this.ctx.audio.sfx('splash', { volume: 0.5, pitch: 0.9 + Math.random() * 0.3 }); this.ctx.haptics(14);
  }

  applySnapshot(raw: unknown): void {
    const s = raw as { t: number; m: number; p: number[]; a: number[]; i: number[]; b: number[]; f: string[]; r: number; g: string };
    if (!s || !Array.isArray(s.p) || typeof s.m !== 'number' || (this.got && s.m < this.last)) return;
    const first = !this.got; this.got = true; this.left = s.t; this.area = s.a;
    for (let q = 0; q + 3 < s.p.length; q += 4) {
      const n = s.p[q]; if (n <= this.last) continue;
      const by = s.p[q + 1] >> 2, k = s.p[q + 1] & 3, x = s.p[q + 2] / 2, y = s.p[q + 3] / 2, o = this.team ? this.team[by] : by;
      paintSplat(this.grid, { n, k, x, y }, o + 1); this.drawSplat(n, k, x, y, this.colors[o]);
      if (first) continue;
      if (this.pops.length < 30) this.pops.push({ x, y, by, t: 0, big: k > 0 });
      if (by === this.me && k === 0) this.pending.shift();
      if (k > 0) {
        const mine = by === this.me; this.note = { text: k === BUCKET ? 'Farbeimer!' : 'Farbrolle!', t: 1.2 };
        this.ctx.audio.sfx('splash', { volume: mine ? 1 : 0.5, pitch: 0.6 }); if (mine) { this.ctx.audio.sfx('powerup', { volume: 0.6 }); this.ctx.haptics([30, 20, 70]); }
        this.shake = this.reduced ? 0 : 0.3;
      }
      const v = this.view(); this.chips.fx('klecks', v.x + x * v.s, v.y + y * v.s, k ? 190 : 92, this.colors[o]); this.chips.burst(v.x + x * v.s, v.y + y * v.s, this.reduced ? 2 : k ? 16 : 4, [this.colors[o], '#FFF9EE'], k ? 240 : 130);
    }
    this.last = s.m;
    // one row per snapshot: repair whatever was lost
    if (typeof s.g === 'string' && s.g.length === W) for (let x = 0; x < W; x++) {
      const o = parseInt(s.g[x], 36), c = s.r * W + x;
      if (this.grid[c] !== o) { this.grid[c] = o; this.wg.fillStyle = o ? this.colors[o - 1] ?? '#FFF9EE' : '#FFF9EE'; this.wg.fillRect(x * PX, s.r * PX, PX, PX); }
    }
    if (this.me >= 0) { const host = s.i[this.me] / 10 - this.pending.length; if (Math.abs(host - this.ink) > 0.5) this.ink = Math.max(0, host); }
    s.f.forEach((f, q) => { // a drop went in: higher tone the fuller it is
      const id = s.b[q * 5], at = this.bonus.indexOf(id), old = at >= 0 && at % 5 === 0 ? this.fills[at / 5].length : 0;
      if (first || f.length <= old) return;
      this.hit.set(id, this.time); this.ctx.audio.sfx('pop', { volume: 0.7, pitch: 0.9 + f.length / s.b[q * 5 + 4] });
    });
    this.bonus = s.b; this.fills = s.f;
    for (let q = 0; q + 4 < s.b.length; q += 5) if (!this.born.has(s.b[q])) { this.born.set(s.b[q], this.time); if (!first) { this.ctx.audio.sfx('pop', { volume: 0.9, pitch: 1.3 }); this.ctx.haptics(12); } }
    if (s.t <= RUSH_S && !this.rush && !first) { this.rush = true; this.note = { text: 'Endspurt! Doppelte Farbe!', t: 2 }; this.ctx.audio.sfx('go', { volume: 0.7 }); }
    else if (s.t <= RUSH_S) this.rush = true;
  }

  private blankWall(): void {
    const g = this.wg, T = 10; g.fillStyle = '#FFF9EE'; g.fillRect(0, 0, W * PX, H * PX);
    for (let y = 0; y < H / T; y++) for (let x = 0; x < W / T; x++) {
      g.fillStyle = (x + y) & 1 ? '#FBF1DF' : '#FFFDF6'; g.beginPath();
      const a = x * T * PX, b = y * T * PX, q = T * PX; if (x & 1) { g.moveTo(a, b); g.lineTo(a + q, b + q); g.lineTo(a, b + q); } else { g.moveTo(a + q, b); g.lineTo(a + q, b + q); g.lineTo(a, b + q); } g.fill();
    }
  }
  /** Folded paper star: flat colour with lit and shaded facets, exactly the outline that counts. */
  private drawSplat(n: number, k: number, x: number, y: number, col: string): void {
    const g = this.wg, p = outline(n, k, x, y).map((v) => v * PX), m = p.length / 2, cx = x * PX, cy = y * PX;
    const path = () => { g.beginPath(); for (let i = 0; i < m; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.closePath(); };
    path(); g.fillStyle = col; g.fill();
    g.save(); path(); g.clip();
    if (k === ROLLER) { for (let i = 0; i < 10; i++) { g.fillStyle = tone(col, i & 1 ? 1.22 : 0.95); g.beginPath(); g.moveTo(i * 10 * PX, p[1]); g.lineTo((i + 1) * 10 * PX, p[1]); g.lineTo((i + (i & 1 ? 0 : 1)) * 10 * PX, p[5]); g.fill(); } }
    else for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, mx = (p[i * 2] + p[j * 2]) / 2 - cx, my = (p[i * 2 + 1] + p[j * 2 + 1]) / 2 - cy, light = (-mx - my) / (Math.hypot(mx, my) || 1);
      g.fillStyle = tone(col, light > 0 ? 1 + light * 0.28 : 1 + light * 0.1); g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[i * 2], p[i * 2 + 1]); g.lineTo(p[j * 2], p[j * 2 + 1]); g.closePath(); g.fill();
    }
    path(); g.strokeStyle = tone(col, 0.82); g.lineWidth = 3; g.stroke();
    g.restore();
  }

  render(dt: number): void {
    if (!this.alive) return;
    this.time += dt;
    const g = this.g, cw = this.cw(), ch = this.ch(), v = this.view(), ww = W * v.s, hh = H * v.s;
    this.ink = Math.min(TANK, this.ink + dt * refill(this.ctx.speed, this.ctx.difficulty) * (this.rush ? 2 : 1));
    g.clearRect(0, 0, cw, ch);
    this.drawBar(g, dt, cw);
    g.save();
    if (this.shake > 0) { this.shake -= dt; g.translate(Math.sin(this.time * 38) * this.shake * 18, Math.cos(this.time * 31) * this.shake * 12); }
    // cardboard frame + wall
    g.fillStyle = '#BF9355'; g.beginPath(); g.roundRect(v.x - 7, v.y - 5, ww + 14, hh + 16, 10); g.fill();
    g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(v.x - 7, v.y - 7, ww + 14, hh + 14, 10); g.fill();
    g.drawImage(this.wall, v.x, v.y, ww, hh);
    // own splats that are still on their way to the host
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i]; p.t -= dt; if (p.t <= 0) { this.pending.splice(i, 1); continue; }
      g.globalAlpha = 0.6; g.fillStyle = this.colors[this.team ? this.team[this.me] : this.me]; g.beginPath(); g.arc(v.x + p.x * v.s, v.y + p.y * v.s, 3.6 * v.s * Math.min(1, (0.6 - p.t) * 12 + 0.4), 0, 6.2832); g.fill(); g.globalAlpha = 1;
    }
    // who painted: the head pops up on the fresh splat
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i], pl = this.ctx.players[p.by]; p.t += dt; if (p.t > 0.7 || !pl) { this.pops.splice(i, 1); continue; }
      const k = Math.min(1, p.t * 8), r = v.s * (p.big ? 4 : 2) * (k + Math.sin(k * Math.PI) * 0.25); g.globalAlpha = Math.min(1, (0.7 - p.t) * 5);
      drawFigure(g, pl, v.x + p.x * v.s, v.y + p.y * v.s, r); g.globalAlpha = 1;
    }
    this.chips.draw(g, dt);
    // always on top of paint and heads, otherwise nobody finds them
    for (let q = 0; q + 4 < this.bonus.length; q += 5) this.drawBonus(g, this.bonus[q], this.bonus[q + 1], v.x + this.bonus[q + 2] * v.s, v.y + this.bonus[q + 3] * v.s, v.s, this.bonus[q + 4], this.fills[q / 5] ?? '');
    g.restore();
    if (this.me >= 0) this.drawInk(g, dt, cw, ch);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.note.t > 0) { this.note.t -= dt; g.globalAlpha = Math.min(1, this.note.t * 3); outlinedText(g, this.note.text, cw / 2, v.y + hh * 0.18, 30, '#2B211C', '#FFF9EE', ww * 0.8); g.globalAlpha = 1; }
    else if (this.got && this.tapN === 0 && this.me >= 0 && this.left > 0 && this.time < 4) outlinedText(g, 'Tippe auf die Wand!', cw / 2, v.y + hh / 2, 30, '#2B211C', '#FFF9EE', ww * 0.8);
    if (!this.got) outlinedText(g, 'Gleich geht’s los …', cw / 2, ch / 2, 24, '#2B211C', '#FFF9EE', cw - 40);
  }

  /** Big round paper token with an ink rim (the splats are pastel stars, so round and dark stands out). It drops onto the wall and
   *  sends out rings. Every drop colours one field of the rim and raises the paint inside; the last drop wins it. */
  private drawBonus(g: CanvasRenderingContext2D, id: number, k: number, x: number, y: number, s: number, need: number, fill: string): void {
    const age = this.time - (this.born.get(id) ?? 0), life = BONUS_LIFE[this.ctx.difficulty - 1], left = Math.max(0, 1 - age / life), fall = this.reduced ? 1 : Math.min(1, age / 0.45);
    const r = Math.max(26, s * 4.4), n = fill.length, rest = need - n, since = this.time - (this.hit.get(id) ?? -9), own = (q: number) => this.colors[parseInt(fill[q], 36)] ?? '#FFD95E', circle = (q: number) => { g.beginPath(); g.arc(0, 0, q, 0, 6.2832); };
    g.save(); g.translate(x, y);
    // where it lands + rings that keep calling
    if (fall < 1) { g.strokeStyle = '#2B211C'; g.lineWidth = 3; g.setLineDash([7, 6]); circle(r * (1.7 - fall * 0.6)); g.stroke(); g.setLineDash([]); }
    else if (!this.reduced) for (const o of [0, 0.5]) { const w = (age * 0.75 + o) % 1; g.globalAlpha = 1 - w; g.strokeStyle = '#FFF9EE'; g.lineWidth = 7; circle(r * (1.05 + w * 0.75)); g.stroke(); g.strokeStyle = '#2B211C'; g.lineWidth = 2.5; g.stroke(); }
    g.globalAlpha = 1;
    const bounce = fall < 1 ? 0 : Math.max(0, 1 - (age - 0.45) * 4) * Math.sin((age - 0.45) * 22) * 0.16, hop = this.reduced ? 0 : Math.max(0, Math.sin(age * 3.4)) * r * 0.12;
    const blink = left < 0.25 && !this.reduced ? 0.92 + Math.sin(age * 16) * 0.08 : 1;
    g.fillStyle = 'rgba(80,50,30,.28)'; g.beginPath(); g.ellipse(0, r * 1.02, r * (0.5 + fall * 0.45), r * 0.24, 0, 0, 6.2832); g.fill();
    g.translate(0, -(1 - fall) * (1 - fall) * r * 7 - hop); const jolt = !this.reduced && since < 0.25 ? 1 + Math.sin(since / 0.25 * Math.PI) * 0.18 : 1; g.scale((1 + bounce) * blink * jolt, (1 - bounce) * blink * jolt);
    g.fillStyle = '#FFF9EE'; circle(r * 1.16); g.fill(); g.fillStyle = '#2B211C'; circle(r * 1.06); g.fill();
    // rim: one field per drop, in the colour of whoever threw it
    for (let q = 0; q < need; q++) {
      const a = -1.5708 + q / need * 6.2832, gap = 0.07;
      g.strokeStyle = q < n ? own(q) : 'rgba(255,249,238,.45)'; g.lineWidth = r * 0.24; g.beginPath(); g.arc(0, 0, r * 0.92, a + gap, a + 6.2832 / need - gap); g.stroke();
    }
    g.fillStyle = '#FFF9EE'; circle(r * 0.78); g.fill();
    if (n) { // paint level inside, in the colour of the last thrower
      const top = r * 0.78 * (1 - 2 * n / need); g.save(); circle(r * 0.78); g.clip(); g.fillStyle = tone(own(n - 1), 1.25);
      g.beginPath(); g.moveTo(-r, r); g.lineTo(-r, top); for (let q = 0; q <= 6; q++) g.lineTo(-r + q * r / 3, top + (q % 2 ? 1 : -1) * r * 0.05 * (this.reduced ? 1 : Math.sin(this.time * 5))); g.lineTo(r, r); g.fill(); g.restore();
    }
    const col = k === BUCKET ? '#F58E84' : '#7DBDF0', dark = tone(col, 0.82), hi = tone(col, 1.3), u = r * 0.5;
    const poly = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * u, p[i + 1] * u); g.closePath(); g.fill(); };
    if (k === BUCKET) {
      g.strokeStyle = '#75595F'; g.lineWidth = u * 0.12; g.beginPath(); g.arc(0, -u * 0.45, u * 0.72, Math.PI, 0); g.stroke();
      poly('#EBC993', -0.85, -0.45, 0, -0.45, 0, 1, -0.6, 1); poly('#D9B27C', 0.85, -0.45, 0, -0.45, 0, 1, 0.6, 1);
      poly(hi, -0.95, -0.7, 0.2, -0.7, -0.2, -0.3, -0.95, -0.3); poly(col, 0.2, -0.7, 0.95, -0.7, 0.95, -0.3, -0.2, -0.3); poly(dark, 0.1, -0.3, 0.5, -0.3, 0.42, 0.35, 0.22, 0.35);
    } else {
      poly(hi, -0.95, -0.85, 0.7, -0.85, 0.7, -0.5, -0.95, -0.5); poly(dark, -0.95, -0.5, 0.7, -0.5, 0.7, -0.18, -0.95, -0.18);
      g.strokeStyle = '#75595F'; g.lineWidth = u * 0.13; g.lineJoin = 'round'; g.beginPath(); g.moveTo(u * 0.7, -u * 0.5); g.lineTo(u, -u * 0.5); g.lineTo(u, u * 0.1); g.lineTo(0, u * 0.1); g.lineTo(0, u * 0.35); g.stroke();
      poly('#EBC993', -0.17, 0.3, 0, 0.3, 0, 1.1, -0.17, 1.1); poly('#D9B27C', 0, 0.3, 0.17, 0.3, 0.17, 1.1, 0, 1.1);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (fall >= 1) outlinedText(g, rest === 1 ? 'Letzter!' : `noch ${rest}`, 0, r * 1.2, Math.max(14, r * (rest === 1 ? 0.6 : 0.48)), '#2B211C', rest === 1 ? '#FFD95E' : '#FFF9EE');
    g.restore();
  }

  /** Who owns how much: one strip across the top, heads (or team signs) sit on their part. */
  private drawBar(g: CanvasRenderingContext2D, dt: number, cw: number): void {
    const x0 = 14 + edges.l, w = cw - 28 - edges.l - edges.r, y = edges.t + 4, h = 18, tot = W * H;
    g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(x0 - 4, y - 3, w + 8, h + 9, 9); g.fill();
    g.fillStyle = '#FFF9EE'; g.beginPath(); g.roundRect(x0 - 4, y - 4, w + 8, h + 8, 9); g.fill();
    const order = this.colors.map((_, i) => i); if (!this.team) order.sort((a, b) => this.area[b] - this.area[a] || a - b);
    let x = x0;
    order.forEach((o, rank) => {
      this.shown[o] += ((this.area[o] ?? 0) - this.shown[o]) * Math.min(1, dt * 8);
      const bw = this.shown[o] / tot * w; if (bw < 0.5) return;
      const sx = this.team && rank === 1 ? x0 + w - bw : x;                    // teams push from both ends
      g.fillStyle = this.colors[o]; g.fillRect(sx, y, bw, h); g.fillStyle = tone(this.colors[o], 1.35); g.fillRect(sx, y, bw, h * 0.35);
      if (bw > 26) {
        if (this.team) teamBadge(g, sx + 12, y + h / 2, 6, o, this.colors[o]); else drawFigure(g, this.ctx.players[o], sx + 12, y + h / 2, 10);
        if (bw > 58) { g.fillStyle = '#2B211C'; g.font = `900 13px ${DISPLAY}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${Math.round(this.shown[o] / tot * 100)} %`, sx + 25, y + h / 2 + 1); }
      }
      x += bw;
    });
  }
  /** Paint left: five drops under the wall. */
  private drawInk(g: CanvasRenderingContext2D, dt: number, cw: number, ch: number): void {
    this.deny = Math.max(0, this.deny - dt); this.inkMax += (this.ink - this.inkMax) * Math.min(1, dt * 14);
    const col = this.colors[this.team ? this.team[this.me] : this.me], step = 34, y = ch - 18 - edges.b, x0 = cw / 2 - step * 2 + (this.deny > 0 ? Math.sin(this.deny * 31) * 5 : 0);
    g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(x0 - 24, y - 14, step * 4 + 48, 31, 14); g.fill(); g.fillStyle = this.deny > 0 ? '#FAC9C3' : '#FFF9EE'; g.beginPath(); g.roundRect(x0 - 24, y - 14, step * 4 + 48, 28, 14); g.fill();
    for (let i = 0; i < TANK; i++) {
      const f = Math.max(0, Math.min(1, this.inkMax - i)), x = x0 + i * step, drop = () => { g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y + 1); g.lineTo(x + 5, y + 9); g.lineTo(x - 5, y + 9); g.lineTo(x - 8, y + 1); g.closePath(); };
      g.fillStyle = '#EBDCC4'; drop(); g.fill();
      if (f > 0) { g.save(); drop(); g.clip(); g.fillStyle = f >= 1 ? col : tone(col, 1.35); g.fillRect(x - 9, y + 9 - 20 * f, 18, 20 * f); if (f >= 1) { g.fillStyle = tone(col, 0.85); g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y + 1); g.lineTo(x + 5, y + 9); g.lineTo(x, y + 9); g.fill(); } g.restore(); }
    }
  }
  hud(): string { return this.rush && this.left > 0 ? 'Endspurt!' : ''; }
  end(): void { this.alive = false; this.timers.forEach(clearTimeout); this.off(); this.root.remove(); }
}
