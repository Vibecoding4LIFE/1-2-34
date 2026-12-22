// Kanonenduell client. Layout decision: the world is a RING (circumference 480..1200 units, one tower per player, 100 units
// apart for 12 players). The camera shows ~700 units around your own tower (so towers stay thumb-sized on a phone), a mini
// ring strip on top shows every tower + shell, and the camera follows your own shell in flight. Controls: slingshot drag on
// the canvas OR two big sliders + FEUER button (keyboard: arrows + space).
import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { drawFigure } from '../../core/figure-canvas';
import { sprite, put, stand, flag, strip } from '../../ui/floors';
import {
  A_MAX, A_MIN, HW, P_MAX, P_MIN, RH, ROWS, VMAX, groundTime, shellAt, towerX, windFor, wrap, ringLength, type DuelSnapshot,
} from './logic';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const STYLE_ID = 'kd-style';
const CSS = `
.kd-root{position:absolute;inset:0;display:flex;flex-direction:column;font-family:${FONT};color:#2B211C;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
.kd-view{position:relative;flex:1;min-height:0}
.kd-msg{position:absolute;left:0;padding:0 8px;overflow-wrap:anywhere;box-sizing:border-box;right:${OVERLAY.right}px;bottom:max(4px,env(safe-area-inset-bottom,0px));text-align:center;font-weight:900;font-size:clamp(20px,6.4vmin,34px);text-shadow:0 0 10px #FFF9EE,0 0 4px #FFF9EE;pointer-events:none}
`;

const h = (tag: string, cls?: string, text?: string): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const VIEW_W = 560;
const GROUND = 0.88, MIN_PULL = 16;
const VIEW_AIM = 215, VIEW_FLY = 345;      // world units above the ground: close while aiming, wide while the shells fly

interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number }
interface Pop { x: number; y: number; t: number; text: string }

export class DuelClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement; private view!: HTMLElement;
  private styleEl: HTMLStyleElement | null = null;
  private g!: CanvasRenderingContext2D; private W = () => 1; private H = () => 1;
  private offs: (() => void)[] = [];
  private msgEl!: HTMLElement;
  private zoom = VIEW_AIM; private shotsFired = 0;
  private n = 0; private C = 480; private me = -1;
  private snap: DuelSnapshot | null = null;
  private a = 62; private p = 72;
  private sentR = 0; private sentAt = 0; private dirty = false; private locked = false; private lockedR = 0;
  private cx = 0;
  private hpBefore: number[] = []; private flightR = 0; private impacted = new Set<number>();
  private dispHp: number[] = [];
  private parts: Part[] = []; private pops: Pop[] = [];
  private time = 0; private shake = 0; private flash = 0;
  private rm = false; private low = false; private hc = false;
  /** Slingshot: where the finger went down (x0, y0) and where it is now. */
  private drag: { x0: number; y0: number; x: number; y: number } | null = null;
  private lastMsg = '';
  private windSeen = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.n = ctx.players.length; this.C = ringLength(this.n);
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.cx = this.me >= 0 ? towerX(this.me, this.n) : this.C / 2;
    this.dispHp = ctx.players.map(() => ROWS);
    const cl = document.documentElement.classList;
    this.rm = cl.contains('rm'); this.low = cl.contains('q-low'); this.hc = cl.contains('hc');
    this.styleEl = document.createElement('style'); this.styleEl.id = STYLE_ID; this.styleEl.textContent = CSS; document.head.append(this.styleEl);
    this.root = h('div', 'kd-root'); this.view = h('div', 'kd-view');
    this.msgEl = h('div', 'kd-msg'); this.view.append(this.msgEl);
    this.root.append(this.view); el.append(this.root);
    const cv = ctx.createCanvas(this.view);
    this.g = cv.ctx; this.W = cv.width; this.H = cv.height;
    cv.canvas.style.touchAction = 'none';
    cv.canvas.style.position = 'absolute'; cv.canvas.style.inset = '0';
    this.view.insertBefore(cv.canvas, this.msgEl);

    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => {
        const st = e.shiftKey ? 5 : 1;
        if (e.key === 'ArrowLeft') this.setAim(this.a + st, this.p);
        else if (e.key === 'ArrowRight') this.setAim(this.a - st, this.p);
        else if (e.key === 'ArrowUp') this.setAim(this.a, this.p + 2 * st);
        else if (e.key === 'ArrowDown') this.setAim(this.a, this.p - 2 * st);
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.doFire(); }
      };
      window.addEventListener('keydown', key);
      const c = cv.canvas;
      const pd = (e: PointerEvent) => { if (!this.canAim()) return; c.setPointerCapture?.(e.pointerId); this.drag = { x0: e.offsetX, y0: e.offsetY, x: e.offsetX, y: e.offsetY }; };
      const pm = (e: PointerEvent) => { if (!this.drag) return; this.drag.x = e.offsetX; this.drag.y = e.offsetY; this.dragAim(); };
      const pu = () => { const d = this.drag; this.drag = null; if (d && Math.hypot(d.x - d.x0, d.y - d.y0) >= MIN_PULL) this.doFire(); };   // a short tap cancels
      const pc = () => { this.drag = null; };
      c.addEventListener('pointerdown', pd); c.addEventListener('pointermove', pm); c.addEventListener('pointerup', pu); c.addEventListener('pointercancel', pc);
      this.offs.push(() => { window.removeEventListener('keydown', key); c.removeEventListener('pointerdown', pd); c.removeEventListener('pointermove', pm); c.removeEventListener('pointerup', pu); c.removeEventListener('pointercancel', pc); });
    }
  }

  start(): void { /* the host clock drives everything */ }
  hud(): string { return ''; }   // round + wind are drawn in the canvas

  private canAim(): boolean { return !this.ctx.isSpectator && !!this.snap && this.snap.ph === 1 && !this.locked && this.me >= 0 && (this.snap.hp[this.me] ?? 0) > 0; }
  private setAim(a: number, p: number): void { this.a = clamp(Math.round(a), A_MIN, A_MAX); this.p = clamp(Math.round(p), P_MIN, P_MAX); this.dirty = true; }
  private muzzleScreen(): { x: number; y: number; s: number; gy: number } {
    const s = this.scale(), gy = this.H() * GROUND;
    const hp = this.dispHp[this.me] ?? ROWS;
    return { x: this.W() / 2 + wrap(towerX(this.me, this.n) - this.cx, this.C) * s, y: gy - (hp * RH + 8) * s, s, gy };
  }
  private dragAim(): void {
    if (!this.drag || this.me < 0) return;
    const dx = this.drag.x0 - this.drag.x, dy = this.drag.y - this.drag.y0, len = Math.hypot(dx, dy);      // pull back = shoot the other way
    if (len < MIN_PULL) return;
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < 0) ang = dx >= 0 ? A_MIN : A_MAX;
    const before = this.p;
    this.setAim(ang, (len / (Math.min(this.W(), this.H()) * 0.42)) * 100);
    if (Math.floor(before / 10) !== Math.floor(this.p / 10)) { this.ctx.haptics(4); this.ctx.audio.sfx('tick', { volume: 0.15, pitch: 0.7 + this.p / 120 }); }
  }
  private doFire(): void {
    if (!this.canAim() || !this.snap) return;
    this.locked = true; this.shotsFired++; this.lockedR = this.snap.r;
    this.ctx.send({ r: this.snap.r, a: this.a, p: this.p, f: 1 });
    this.ctx.audio.sfx('click'); this.ctx.haptics(15);
  }
  private scale(): number { return Math.min(this.W() / VIEW_W, (this.H() * GROUND - 46 - edges.t) / this.zoom); }

  applySnapshot(s: unknown): void {
    const sn = s as DuelSnapshot;
    if (!sn || !Array.isArray(sn.hp)) return;
    const prev = this.snap; this.snap = sn;
    if (sn.ph === 1 && (!prev || prev.r !== sn.r || prev.ph !== 1)) {
      this.locked = false; this.dispHp = sn.hp.slice(); this.drag = null; this.dirty = true;
      this.ctx.audio.sfx('countdown', { pitch: 1.3, volume: 0.6 });
    }
    if (sn.ph === 2 && sn.sh && this.flightR !== sn.r) {
      this.flightR = sn.r; this.impacted.clear();
      this.hpBefore = sn.hp.slice(); for (const sh of sn.sh) if (sh[4] >= 0) this.hpBefore[sh[4]]++;
      this.dispHp = this.hpBefore.slice();
      this.ctx.audio.sfx('whoosh', { pitch: 1.1, volume: 0.7 });
    }
    if (sn.ph >= 3) this.dispHp = sn.hp.slice();
    if (sn.ph === 0 && !prev) this.dispHp = sn.hp.slice();
    if (sn.ph >= 1) this.windSeen = sn.w;
  }

  private bangs: { x: number; y: number; t: number; s: number }[] = [];
  private burst(x: number, y: number, n: number, col: string, spd = 90): void {
    const k = this.low ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, v = spd * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 30, life: 0, max: 0.5 + Math.random() * 0.5, c: col, r: 1.5 + Math.random() * 2.5 }); }
    if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260);
  }

  private flight(now: number): void {
    const sn = this.snap!;
    if (sn.ph !== 2 || !sn.sh) return;
    const t = (now - sn.t) / 1000;
    let hits = 0;
    sn.sh.forEach((sh, i) => {
      if (this.impacted.has(i) || t * 1000 < sh[3]) return;
      this.impacted.add(i);
      const mz = { x: towerX(sh[0], this.n), y: (this.hpBefore[sh[0]] ?? ROWS) * RH + 8 };
      const pos = shellAt(mz, { a: sh[1], p: sh[2] }, sn.w, sh[3] / 1000);
      const hit = sh[4];
      const ix = pos.x, iy = Math.max(0, pos.y);
      this.burst(ix, iy, hit >= 0 ? 16 : 9, hit >= 0 ? '#FFB46E' : '#a0764a');
      this.bangs.push({ x: ix, y: iy, t: 0, s: hit >= 0 ? 120 : 64 });
      if (hit >= 0) {
        this.dispHp[hit] = Math.max(0, this.dispHp[hit] - 1);
        this.pops.push({ x: ix, y: iy + 30, t: 0, text: '−1' });
        if (hits++ < 3) this.ctx.audio.sfx('hit', { pitch: 0.9 + Math.random() * 0.3, volume: 0.8 });
        if (hit === this.me) { this.flash = 1; this.shake = 1; this.ctx.audio.sfx('explode', { volume: 0.7 }); this.ctx.haptics([50, 30, 70]); this.pops[this.pops.length - 1].text = '💢 −1'; }
        if (sh[0] === this.me) { this.ctx.audio.sfx('score'); this.ctx.haptics(25); this.pops[this.pops.length - 1].text = '🎯 Treffer!'; }
      } else if (sh[0] === this.me) { this.ctx.audio.sfx('splash', { volume: 0.5 }); }
    });
  }

  render(dt: number): void {
    if (!this.snap) { this.drawBase(dt, performance.now() / 1000); return; }
    this.time += dt;
    const now = this.ctx.now(), sn = this.snap;
    this.flight(now);
    // sending
    if (this.canAim() && (this.dirty || this.sentR !== sn.r) && performance.now() - this.sentAt > 90) {
      this.sentAt = performance.now(); this.dirty = false; this.sentR = sn.r;
      this.ctx.send({ r: sn.r, a: this.a, p: this.p, f: 0 });
    }
    if (this.locked && sn.ph === 1 && this.lockedR !== sn.r) { this.locked = false; }
    // camera: follow my shell during the flight, otherwise my tower
    let target = this.me >= 0 ? towerX(this.me, this.n) : this.C / 2;
    if (sn.ph === 2 && sn.sh && this.me >= 0) {
      const mine = sn.sh.findIndex((s, i) => s[0] === this.me && !this.impacted.has(i));
      if (mine >= 0) { const sh = sn.sh[mine]; const t = (now - sn.t) / 1000; target = shellAt({ x: towerX(this.me, this.n), y: (this.hpBefore[this.me] ?? ROWS) * RH + 8 }, { a: sh[1], p: sh[2] }, sn.w, Math.max(0, t)).x; }
    }
    this.cx += wrap(target - this.cx, this.C) * Math.min(1, dt * (sn.ph === 2 ? 5 : 3));
    this.zoom += ((sn.ph === 2 ? VIEW_FLY : VIEW_AIM) - this.zoom) * (this.rm ? 1 : Math.min(1, dt * 4));
    this.drawBase(dt, this.time);
    this.message(now);
  }

  private message(now: number): void {
    const sn = this.snap!; let m = '';
    const dead = this.me >= 0 && sn.hp[this.me] <= 0;
    if (sn.ph === 0) m = 'Kanonen laden …';
    else if (sn.ph === 1) { const left = Math.max(0, sn.t + sn.m - now); m = this.shotsFired === 0 && !dead && !this.ctx.isSpectator ? 'Ziehen, zielen, loslassen!' : now - sn.t < 900 ? `Runde ${sn.r}` : dead ? 'Dein Turm ist gefallen, schau zu!' : this.locked ? 'Bereit! Warte auf die anderen …' : left < 2500 ? 'Schnell, zielen!' : ''; }
    else if (sn.ph === 4) m = 'Schluss!';
    if (m !== this.lastMsg) { this.lastMsg = m; this.msgEl.textContent = m; }
  }

  // ------------------------------------------------------------------ drawing
  private drawBase(dt: number, time: number): void {
    const g = this.g, W = this.W(), H = this.H();
    const sn = this.snap, s = this.scale(), gy = H * GROUND;
    g.save();
    if (this.shake > 0 && !this.rm) { this.shake = Math.max(0, this.shake - dt * 3); g.translate((Math.random() - 0.5) * 8 * this.shake, (Math.random() - 0.5) * 8 * this.shake); }
    // sky
    const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, this.hc ? '#000' : '#CFE6F5'); sky.addColorStop(0.6, this.hc ? '#111' : '#EADFF6'); sky.addColorStop(1, this.hc ? '#222' : '#FDE8CF');
    g.fillStyle = sky; g.fillRect(-10, -10, W + 20, gy + 10);
    if (!this.hc) {
      g.fillStyle = '#FFD95E'; g.beginPath(); g.arc(W * 0.78 - (wrap(this.cx, this.C) * s * 0.05), gy - 90 * s - 40, 24, 0, 6.2832); g.fill();
      // folded hills (parallax): each one has a lit and a shaded side
      for (const [f, sp, hh, a, b] of [[0.18, 230, 74, '#DCCDF2', '#CDBBE9'], [0.38, 170, 46, '#CBE9CF', '#B7DDBE']] as [number, number, number, string, string][]) {
        const off = (((this.cx * s * f) % sp) + sp) % sp;
        for (let x = -sp - off; x < W + sp; x += sp) { g.fillStyle = a; g.beginPath(); g.moveTo(x - sp * 0.15, gy); g.lineTo(x + sp * 0.42, gy - hh); g.lineTo(x + sp * 0.55, gy); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x + sp * 0.42, gy - hh); g.lineTo(x + sp * 1.1, gy); g.lineTo(x + sp * 0.55, gy); g.fill(); }
      }
    }
    // ground
    const meadow = this.hc ? null : sprite('kan_01_wiese');
    if (meadow) g.drawImage(meadow, -10, gy - 6, W + 20, H - gy + 16);
    else { g.fillStyle = this.hc ? '#222' : '#8FCB7E'; g.fillRect(-10, gy, W + 20, H - gy + 10); g.fillStyle = this.hc ? '#fff' : '#6FB062'; g.fillRect(-10, gy, W + 20, 5); }
    if (!sn) { g.restore(); return; }
    const sx = (x: number) => W / 2 + wrap(x - this.cx, this.C) * s;
    const sy = (y: number) => gy - y * s;
    // wind streaks
    const w = sn.r ? (sn.ph >= 1 ? sn.w : this.windSeen) : windFor(0, 0);
    if (!this.rm && !this.low) { g.strokeStyle = '#ffffff55'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = ((i * 97 + time * w * 6 * s + 400) % (W + 60) + (W + 60)) % (W + 60) - 30, y = 70 + ((i * 53) % 140); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.6, y); g.stroke(); } }
    // towers
    for (let i = 0; i < this.n; i++) this.drawTower(g, i, sx(towerX(i, this.n)), gy, s, time, sn);
    // aim preview
    if (this.canAim()) this.drawPreview(g, s, sx, sy, sn);
    // shells
    if (sn.ph === 2 && sn.sh) {
      const t = (this.ctx.now() - sn.t) / 1000;
      sn.sh.forEach((sh, i) => {
        if (this.impacted.has(i) || t < 0) return;
        const mz = { x: towerX(sh[0], this.n), y: (this.hpBefore[sh[0]] ?? ROWS) * RH + 8 };
        const pl = this.ctx.players[sh[0]];
        for (let k = 1; k <= 4; k++) { const tp = shellAt(mz, { a: sh[1], p: sh[2] }, sn.w, Math.max(0, t - k * 0.045)); g.globalAlpha = 0.5 - k * 0.1; g.fillStyle = '#fff'; g.beginPath(); g.arc(sx(tp.x), sy(tp.y), Math.max(1.5, 4 * s - k * 0.4), 0, 6.2832); g.fill(); }
        g.globalAlpha = 1;
        const p = shellAt(mz, { a: sh[1], p: sh[2] }, sn.w, t);
        g.fillStyle = '#75595F'; g.strokeStyle = pl?.color ?? '#fff'; g.lineWidth = sh[0] === this.me ? 3 : 2;
        g.beginPath(); g.arc(sx(p.x), sy(p.y), Math.max(4, 6 * s), 0, 6.2832); g.fill(); g.stroke();
        if (sh[0] === this.me) { g.fillStyle = '#fff'; g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.strokeStyle = '#FFF9EE'; g.lineWidth = 4; g.strokeText('▼', sx(p.x), sy(p.y) - 12); g.fillText('▼', sx(p.x), sy(p.y) - 12); }
      });
    }
    // particles + popups
    this.bangs = this.bangs.filter((q) => q.t < 0.46); for (const q of this.bangs) { strip(g, 'pa_knall', 7, q.t * 15, sx(q.x), sy(q.y), q.s); q.t += dt; }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life += dt; if (p.life > p.max) { this.parts.splice(i, 1); continue; }
      p.vy -= 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = 1 - p.life / p.max; g.fillStyle = p.c; g.beginPath(); g.arc(sx(p.x), sy(Math.max(0, p.y)), p.r, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i]; p.t += dt; if (p.t > 1.1) { this.pops.splice(i, 1); continue; }
      g.globalAlpha = 1 - p.t / 1.1; g.font = `900 ${this.low ? 18 : 22}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#0b0320'; g.strokeText(p.text, sx(p.x), sy(p.y) - p.t * 40); g.fillStyle = '#fff'; g.fillText(p.text, sx(p.x), sy(p.y) - p.t * 40);
    }
    g.globalAlpha = 1;
    { g.save(); g.translate(edges.l, edges.t); this.drawMini(g, W - edges.l - edges.r, s, sn, time); g.restore(); }
    { g.save(); g.translate(edges.l, edges.t); this.drawWind(g, sn, W - edges.l - edges.r, gy, time); g.restore(); }
    if (this.flash > 0 && !this.rm) { g.fillStyle = `rgba(255,60,40,${this.flash * 0.3})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 3); }
    g.restore();
  }

  private drawTower(g: CanvasRenderingContext2D, i: number, x: number, gy: number, s: number, time: number, sn: DuelSnapshot): void {
    const W = this.W(); if (x < -60 || x > W + 60) return;
    const pl = this.ctx.players[i]; const hp = this.dispHp[i] ?? ROWS; const w = HW * 2 * s, bh = RH * s;
    const mine = i === this.me;
    for (let r = 0; r < hp; r++) {
      const y = gy - (r + 1) * bh;
      if (!this.hc && put(g, 'block_2', x, y + bh / 2, w * 1.06, bh * 1.04, 0, pl.color)) continue;
      g.fillStyle = pl.color; g.fillRect(x - w / 2, y, w, bh);
      g.fillStyle = r % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.18)'; g.fillRect(x - w / 2, y, w, bh);
      this.pattern(g, i % 4, x - w / 2, y, w, bh);
      g.strokeStyle = '#0b0320'; g.lineWidth = this.hc ? 3 : 1.6; g.strokeRect(x - w / 2, y, w, bh);
    }
    if (hp > 0) {
      // cannon: barrel angle = my live aim, others show their shot angle during flight, else a lazy idle pose
      const top = gy - hp * bh;
      let ang = 70 + 8 * Math.sin(time * 1.3 + i);
      if (mine) ang = this.a; else if ((sn.ph === 2 || sn.ph === 3) && sn.sh) { const sh = sn.sh.find((q) => q[0] === i); if (sh) ang = sh[1]; }
      const rad = (ang * Math.PI) / 180, bl = Math.max(11, 24 * s);
      put(g, 'rohr', x + Math.cos(rad) * bl * 0.4, top - 4 * s - Math.sin(rad) * bl * 0.4, bl * 1.9, 0, -rad + 0.09, pl.color);
      g.fillStyle = '#75595F'; g.beginPath(); g.arc(x, top + 1, Math.max(6, 10 * s), Math.PI, 0); g.fill();
      flag(g, i & 1 ? 'gelb' : i & 2 ? 'blau' : 'rot', x + w * 0.42, top + 4, Math.max(20, w * 0.8), this.rm ? 0 : time * (0.7 + Math.abs(sn.w) * 0.02) + i);
      // avatar + marks
      const ar = Math.max(11, 15 * s * 1.1), ay = top - bl - ar - 6;
      drawFigure(g, pl, x, ay, ar * 0.95);
      if (mine) { g.fillStyle = '#fff'; g.font = `900 14px ${FONT}`; g.textAlign = 'center'; g.strokeStyle = '#FFF9EE'; g.lineWidth = 4; g.strokeText('DU ▼', x, ay - ar - 8); g.fillText('DU ▼', x, ay - ar - 8); }
      if (sn.ph === 1 && sn.k[i]) { g.fillStyle = '#7FCF97'; g.strokeStyle = '#0b0320'; g.lineWidth = 3; g.font = `900 16px ${FONT}`; g.strokeText('✔', x + ar + 6, ay - ar * 0.5); g.fillText('✔', x + ar + 6, ay - ar * 0.5); }
    } else {
      stand(g, 'turm_k', x, gy + 3, Math.max(44, w * 1.8));
    }
  }

  private pattern(g: CanvasRenderingContext2D, k: number, x: number, y: number, w: number, h2: number): void {
    if (k === 0 || w < 8) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h2); g.clip(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.fillStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1.5;
    if (k === 1) { for (let d = -h2; d < w; d += 6) { g.beginPath(); g.moveTo(x + d, y + h2); g.lineTo(x + d + h2, y); g.stroke(); } }
    else if (k === 2) { for (let a = 3; a < w; a += 7) for (let b = 3; b < h2; b += 7) { g.beginPath(); g.arc(x + a, y + b, 1.3, 0, 6.2832); g.fill(); } }
    else { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h2); g.moveTo(x + w, y); g.lineTo(x, y + h2); g.stroke(); }
    g.restore();
  }

  private drawPreview(g: CanvasRenderingContext2D, s: number, sx: (x: number) => number, sy: (y: number) => number, sn: DuelSnapshot): void {
    if (this.me < 0) return;
    const mz = { x: towerX(this.me, this.n), y: (this.dispHp[this.me] ?? ROWS) * RH + 8 };
    const tEnd = Math.min(groundTime(mz, { a: this.a, p: this.p }), 1.7);
    g.fillStyle = '#fff';
    const k = this.low ? 0.24 : 0.12;
    for (let t = k; t < tEnd; t += k) { const p = shellAt(mz, { a: this.a, p: this.p }, sn.w, t); g.globalAlpha = 1 - t / (tEnd + 0.4); g.beginPath(); g.arc(sx(p.x), sy(p.y), Math.max(2.2, 3.4 * s * 1.3), 0, 6.2832); g.fill(); }
    g.globalAlpha = 1;
    const m = this.muzzleScreen(), max = Math.min(this.W(), this.H()) * 0.42;
    let px = 0, py = 0, demo = false;
    if (this.drag) { px = this.drag.x - this.drag.x0; py = this.drag.y - this.drag.y0; }
    else if (this.shotsFired === 0) { demo = true; const c = this.rm ? 1 : Math.min(1, (this.time % 2) / 1.1); px = -max * 0.5 * c; py = max * 0.32 * c; }   // first round: show the gesture
    const len = Math.hypot(px, py);
    if (len > 4) {
      const f = Math.min(1, max / len), hx = m.x + px * f, hy = Math.min(this.H() - 14, m.y + py * f), pw = Math.min(1, len / max);
      const col = pw > 0.8 ? '#F58E84' : pw > 0.45 ? '#FFB46E' : '#7FCF97', nx = -(hy - m.y) / len, ny = (hx - m.x) / len, w = 9 - pw * 4;
      g.globalAlpha = demo ? 0.55 : 1;
      g.fillStyle = col; g.beginPath(); g.moveTo(m.x + nx * w, m.y + ny * w); g.lineTo(hx + nx * 3, hy + ny * 3); g.lineTo(hx - nx * 3, hy - ny * 3); g.lineTo(m.x - nx * w, m.y - ny * w); g.closePath(); g.fill();
      g.fillStyle = '#D9B27C'; g.beginPath(); g.arc(hx, hy + 3, 17, 0, 6.2832); g.fill(); g.fillStyle = '#FFF9EE'; g.beginPath(); g.arc(hx, hy, 17, 0, 6.2832); g.fill();
      g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(hx, hy, 13, -Math.PI / 2, -Math.PI / 2 + 6.2832 * pw); g.stroke();
      if (!demo) { g.fillStyle = '#2B211C'; g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(pw * 100)), hx, hy + 1); g.textBaseline = 'alphabetic'; }
      g.globalAlpha = 1;
    }
    void VMAX;
  }

  private drawMini(g: CanvasRenderingContext2D, W: number, s: number, sn: DuelSnapshot, time: number): void {
    const x0 = 14, x1 = W - OVERLAY.right - 6, y = 20, len = Math.max(40, x1 - x0);
    const mx = (x: number) => x0 + (((x % this.C) + this.C) % this.C) / this.C * len;
    const band = sprite('kan_05_windband');
    if (band) g.drawImage(band, x0 - 8, y - 14, len + 16, 30); else { g.fillStyle = '#FBE2BEcc'; g.beginPath(); g.roundRect(x0 - 8, y - 14, len + 16, 30, 10); g.fill(); }
    g.strokeStyle = '#6B5A6E88'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y + 8); g.lineTo(x1, y + 8); g.stroke();
    // view window
    const half = (W / s / 2); g.strokeStyle = '#2B211C'; g.lineWidth = 2;
    const a = mx(this.cx - half), b = mx(this.cx + half);
    if (half * 2 < this.C) { g.beginPath(); if (a <= b) g.rect(a, y - 10, b - a, 24); else { g.rect(a, y - 10, x1 - a, 24); g.rect(x0, y - 10, b - x0, 24); } g.stroke(); }
    for (let i = 0; i < this.n; i++) {
      const hp = this.dispHp[i] ?? ROWS, pl = this.ctx.players[i], x = mx(towerX(i, this.n));
      g.globalAlpha = hp > 0 ? 1 : 0.35; g.fillStyle = pl.color; g.strokeStyle = '#0b0320'; g.lineWidth = 1.5;
      g.fillRect(x - 3, y + 8 - hp * 2.4 - 1, 6, hp * 2.4 + 1); g.strokeRect(x - 3, y + 8 - hp * 2.4 - 1, 6, hp * 2.4 + 1);
      if (i === this.me) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x - 4, y - 18); g.lineTo(x + 4, y - 18); g.fill(); }
    }
    g.globalAlpha = 1;
    if (sn.ph === 2 && sn.sh) {
      const t = (this.ctx.now() - sn.t) / 1000;
      sn.sh.forEach((sh, i) => { if (this.impacted.has(i)) return; const p = shellAt({ x: towerX(sh[0], this.n), y: (this.hpBefore[sh[0]] ?? ROWS) * RH + 8 }, { a: sh[1], p: sh[2] }, sn.w, t); g.fillStyle = this.ctx.players[sh[0]]?.color ?? '#fff'; g.beginPath(); g.arc(mx(p.x), y - 2 + Math.sin(time * 20 + i) * 0.5, 3, 0, 6.2832); g.fill(); });
    }
  }

  private drawWind(g: CanvasRenderingContext2D, sn: DuelSnapshot, W: number, gy: number, time: number): void {
    const w = sn.ph >= 1 ? sn.w : 0;
    const x = 40, y = 52;
    g.textBaseline = 'alphabetic';
    const wb = sprite('kan_05_windband');
    if (wb) g.drawImage(wb, x - 30, y - 15, 164, 32); else { g.fillStyle = '#FBE2BEcc'; g.beginPath(); g.roundRect(x - 30, y - 14, 164, 30, 10); g.fill(); }
    g.fillStyle = '#2B211C'; g.font = `900 16px ${FONT}`; g.textAlign = 'left'; g.fillText(sn.r ? `R${sn.r} Wind` : 'Wind', x - 22, y + 6);
    { g.save(); g.translate(x + (w >= 0 ? 144 : 192), y + 20); g.scale(w >= 0 ? 1 : -1, 1); flag(g, 'windsack', 0, 0, 46, this.rm ? 0 : time * (0.4 + Math.abs(w) * 0.05)); g.restore(); }
    const dir = w >= 0 ? 1 : -1, L = Math.min(30, 6 + Math.abs(w) * 0.7);
    const sway = this.rm ? 0 : Math.sin(time * 4) * 1.5;
    g.strokeStyle = '#2B211C'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 82 - dir * L / 2, y + sway * 0); g.lineTo(x + 82 + dir * L / 2, y); g.stroke();
    g.beginPath(); g.moveTo(x + 82 + dir * L / 2, y); g.lineTo(x + 82 + dir * (L / 2 - 8), y - 6 + sway); g.moveTo(x + 82 + dir * L / 2, y); g.lineTo(x + 82 + dir * (L / 2 - 8), y + 6 - sway); g.stroke(); g.lineCap = 'butt';
    g.font = `900 16px ${FONT}`; g.textAlign = 'right'; g.fillText(String(Math.abs(w)), x + 126, y + 6);
    void W; void gy;
  }

  end(): void {
    this.offs.forEach((f) => f()); this.offs = [];
    this.styleEl?.remove();
    this.root?.remove();
  }
}
