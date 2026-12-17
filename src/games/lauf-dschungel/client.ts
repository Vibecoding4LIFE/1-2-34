// Lauf-Dschungel client: fixed 60 Hz local simulation (same code as the host), tap = jump / double jump, swipe down or the button = slide.
// Actions are flushed ~150 ms late so a swipe that starts with a tap can still retract the accidental jump. Other players are ghosts.

import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { FONT, Floats, avatar, outlinedText } from '../_arena/draw';
import { sprite } from '../../ui/floors';
import {
  ACT_JUMP, ACT_SLIDE, DT, HZ, INVULN_T, MIN_ACTION_GAP, STUMBLE_T, baseSpeed, cfgFor, cloneSim, makeObstacles, newSim, simSpeed, stepSim,
  type Cfg, type Obstacle, type Sim,
} from './logic';

interface Ghost { x: number; err: number; init: boolean; stumble: boolean }
interface Part { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number }
const FLUSH_TICKS = 9;
const SEND_MS = 300;

export class RunClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private g!: CanvasRenderingContext2D;
  private cw!: () => number;
  private ch!: () => number;
  private resizeCanvas: () => void = () => {};
  private timers: number[] = [];
  private offs: (() => void)[] = [];
  private alive = true;
  private obs: Obstacle[] = [];
  private cfg!: Cfg;
  private sim: Sim = newSim();
  private acts: number[] = [];
  private pend = 0;
  private lastActTick = -100;
  private saved: { sim: Sim; idx: number; ms: number } | null = null;
  private t0 = 0;
  private time = 0;
  private sent = 0; private lastSend = 0;
  private reduced = false; private lowQ = false;
  private myIdx = -1;
  private ghosts: Ghost[] = [];
  private place = 1;
  private parts: Part[] = [];
  private floats = new Floats();
  private shake = 0;
  private lastMilestone = 0;
  private slideBtn = { x: 0, y: 0, r: 0 };
  private msgT = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const cl = document.documentElement.classList;
    this.reduced = cl.contains('rm'); this.lowQ = cl.contains('q-low');
    this.cfg = cfgFor(ctx.speed);
    this.obs = makeObstacles(ctx.rng, ctx.difficulty, this.cfg);
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.ghosts = ctx.players.map(() => ({ x: 0, err: 0, init: false, stumble: false }));
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    if (!ctx.isSpectator) {
      const c = cv.canvas;
      let pid = -1, sx = 0, sy = 0, slid = false;
      const down = (e: PointerEvent) => {
        e.preventDefault();
        const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        const b = this.slideBtn;
        if (Math.hypot(px - b.x, py - b.y) < b.r * 1.15) { this.want(ACT_SLIDE); ctx.haptics(6); return; }
        if (pid >= 0) return;
        pid = e.pointerId; sx = e.clientX; sy = e.clientY; slid = false;
        this.want(ACT_JUMP);
      };
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pid || slid) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (dy > 26 && dy > Math.abs(dx) * 1.2) { slid = true; this.retractJump(); this.want(ACT_SLIDE); }
      };
      const up = (e: PointerEvent) => { if (e.pointerId === pid) pid = -1; };
      c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      const key = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); this.want(ACT_JUMP); }
        else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ShiftLeft') { e.preventDefault(); this.want(ACT_SLIDE); }
      };
      window.addEventListener('keydown', key);
      this.offs.push(() => { c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); window.removeEventListener('keydown', key); });
    }
  }

  start(): void {
    this.t0 = this.ctx.now();
    for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms));
  }
  hud(): string { return ''; }

  // ------------------------------------------------------------------ input
  private want(kind: number): void { if (this.alive) this.pend = kind === ACT_SLIDE ? kind : this.pend || kind; }

  /** A swipe usually begins with a pointerdown that already queued a jump: take that jump back if it is still unsent and young. */
  private retractJump(): void {
    if (this.pend === ACT_JUMP) { this.pend = 0; return; }
    const sv = this.saved;
    if (sv && sv.idx === this.acts.length - 1 && this.sent <= sv.idx && performance.now() - sv.ms < 160) {
      this.sim = sv.sim; this.acts.pop(); this.lastActTick = this.acts.length ? this.acts[this.acts.length - 1] >> 2 : -100; this.saved = null;
    }
  }

  // ------------------------------------------------------------------ simulation
  private advance(): void {
    const target = Math.floor(((this.ctx.now() - this.t0) / 1000) * HZ);
    let steps = 0;
    const s = this.sim;
    while (this.sim.tick < target && steps++ < 300) {
      const sm = this.sim;
      let act = 0;
      if (this.pend) {
        if (sm.tick - this.lastActTick >= MIN_ACTION_GAP) {
          act = this.pend; this.lastActTick = sm.tick; this.acts.push(sm.tick * 4 + act);
          if (act === ACT_JUMP) this.saved = { sim: cloneSim(sm), idx: this.acts.length - 1, ms: performance.now() };
          this.onAction(act);
        }
        this.pend = 0;
      }
      if (stepSim(sm, this.obs, this.cfg, act)) this.onCrash();
    }
    void s;
  }

  private onAction(act: number): void {
    const sm = this.sim, a = this.ctx.audio;
    if (act === ACT_JUMP) { a.sfx('jump', { volume: 0.5, pitch: sm.y > 0 ? 1.35 : 1 }); this.ctx.haptics(8); this.dust(this.sim.x, 0, 4); }
    else { a.sfx('whoosh', { volume: 0.4, pitch: 1.1 }); this.ctx.haptics(6); this.dust(this.sim.x, 0, 6); }
  }

  private onCrash(): void {
    const a = this.ctx.audio;
    a.sfx('hit', { volume: 0.7 }); a.sfx('buzz', { volume: 0.25, pitch: 0.8 }); this.ctx.haptics([40, 30, 70]);
    this.shake = this.reduced ? 0 : 0.35; this.msgT = 1;
    this.dust(this.sim.x, this.sim.y, this.reduced ? 4 : 14, '#ffd23f');
  }

  private flush(force = false): void {
    const sm = this.sim;
    let n = this.acts.length;
    while (n > 0 && (this.acts[n - 1] >> 2) > sm.tick - FLUSH_TICKS && !force) n--;
    const now = performance.now();
    if (!force && now - this.lastSend < SEND_MS) return;
    this.lastSend = now; this.sent = n;
    this.ctx.send({ a: this.acts.slice(0, n), k: sm.tick });
  }

  applySnapshot(snapshot: unknown): void {
    const s = snapshot as { x?: number[]; s?: number };
    if (!s || !Array.isArray(s.x)) return;
    let ahead = 0;
    s.x.forEach((v, i) => {
      const gh = this.ghosts[i]; if (!gh) return;
      const x = v / 10;
      if (!gh.init) { gh.x = x; gh.init = true; } else gh.err = x - gh.x;
      gh.stumble = !!((s.s ?? 0) >> i & 1);
      if (i !== this.myIdx && x > this.sim.x) ahead++;
    });
    this.place = 1 + ahead;
  }

  // ------------------------------------------------------------------ rendering
  private dust(x: number, y: number, n: number, c = 'rgba(255,255,255,.7)'): void {
    for (let k = 0; k < n && this.parts.length < 90; k++) this.parts.push({ x, y, vx: -1.5 + Math.random() * 3, vy: 1 + Math.random() * 2.5, life: 0.4 + Math.random() * 0.3, c, r: 0.08 + Math.random() * 0.1 });
  }

  render(dt: number): void {
    if (!this.alive) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.advance();
    this.flush();
    const g = this.g, W = this.cw(), H = this.ch(), sm = this.sim;
    const portrait = H > W;
    const scale = Math.min(80, W / 12.5, H / 6), gy = H * (portrait ? 0.74 : 0.78), px = W * 0.25;
    const frac = Math.min(1.2, ((this.ctx.now() - this.t0) / 1000) * HZ - sm.tick);
    const spec = this.ctx.isSpectator;
    const camX = spec ? this.ghosts.reduce((m, q) => (q.init && q.x > m ? q.x : m), 0) : sm.x + simSpeed(sm, this.cfg) * DT * Math.max(0, frac);
    const X = (m: number) => px + (m - camX) * scale;

    // milestones
    const m100 = Math.floor(sm.x / 100);
    if (m100 > this.lastMilestone) { this.lastMilestone = m100; this.ctx.audio.sfx('coin', { volume: 0.5, pitch: 1.2 }); this.floats.add(px, gy - scale * 3, `${m100 * 100} m`, '#ffe14a'); }
    this.ctx.audio.setIntensity(Math.min(1, baseSpeed(this.cfg, this.time) / this.cfg.vmax));

    g.save();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); g.translate((Math.random() - 0.5) * 10 * this.shake * 3, (Math.random() - 0.5) * 8 * this.shake * 3); }
    this.drawBackdrop(g, W, H, gy, scale, camX);
    this.drawGround(g, W, H, gy, scale, camX, X);
    this.drawObstacles(g, W, gy, scale, X);
    this.drawGhosts(g, dt, W, gy, scale, X);
    if (!spec) this.drawMe(g, px, gy, scale);
    // particles
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 6 * dt;
      g.globalAlpha = Math.min(1, p.life * 2.5); g.fillStyle = p.c; g.beginPath(); g.arc(X(p.x), gy - Math.max(0, p.y) * scale, p.r * scale, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.restore();
    this.floats.draw(g, dt, Math.max(18, Math.min(30, W / 16)));
    this.drawHud(g, W, H, gy, scale);
  }

  private drawBackdrop(g: CanvasRenderingContext2D, W: number, H: number, gy: number, scale: number, camX: number): void {
    const px = W * 0.25;
    const grd = g.createLinearGradient(0, 0, 0, gy);
    grd.addColorStop(0, '#0b4d3a'); grd.addColorStop(0.55, '#2f9d5a'); grd.addColorStop(1, '#b4e86a');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // sun glow
    g.fillStyle = 'rgba(255,240,150,.25)'; g.beginPath(); g.arc(W * 0.78, gy * 0.35, Math.min(W, gy) * 0.2, 0, 7); g.fill();
    // far hills
    g.fillStyle = '#1d6b45';
    g.beginPath(); g.moveTo(0, gy);
    for (let x = 0; x <= W + 40; x += 40) g.lineTo(x, gy - scale * (1.8 + 1.4 * Math.abs(((x + camX * scale * 0.08) % 330) / 165 - 1)));
    g.lineTo(W, gy); g.fill();
    // tree layers (parallax)
    for (let layer = 0; layer < (this.lowQ ? 1 : 2); layer++) {
      const f = layer === 0 ? 0.2 : 0.5, sp = layer === 0 ? 5.5 : 8.5;
      const off = camX * f, first = Math.floor((off - px / scale) / sp) - 1;
      for (let i = first; i < first + W / (sp * scale) + 4; i++) {
        const h = ((i * 2654435761) >>> 0) / 4294967296, x = px + (i * sp - off) * scale + h * sp * scale * 0.5;
        const th = scale * (layer === 0 ? 3.2 : 4.4) * (0.7 + h * 0.6);
        const tree = sprite(layer === 0 ? (h > 0.5 ? 'dsch_02_baum_gross' : 'dsch_01_baum_klein') : (h > 0.5 ? 'dsch_01_baum_klein' : 'dsch_03_busch'));
        if (tree) { const tw = th * (tree.naturalWidth / tree.naturalHeight); g.globalAlpha = layer === 0 ? 0.7 : 1; g.drawImage(tree, x - tw / 2, gy - th, tw, th); g.globalAlpha = 1; }
        else { g.fillStyle = '#7DB07A'; g.beginPath(); g.ellipse(x, gy - th * 0.78, scale * (0.9 + h * 0.5), th * 0.38, 0, 0, 7); g.fill(); }
      }
    }
    // hanging vines at the top
    g.strokeStyle = 'rgba(10,60,30,.7)'; g.lineWidth = Math.max(2, scale * 0.07);
    const v0 = Math.floor((camX * 0.9 - px / scale) / 3.1) - 1;
    for (let i = v0; i < v0 + W / (3.1 * scale) + 4; i++) {
      const h = ((i * 40503) >>> 0) % 1000 / 1000, x = px + (i * 3.1 - camX * 0.9) * scale, len = scale * (0.8 + h * 2.2);
      g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + Math.sin(this.time * 1.5 + i) * 5 * (this.reduced ? 0 : 1), len * 0.5, x, len); g.stroke();
    }
  }

  private drawGround(g: CanvasRenderingContext2D, W: number, H: number, gy: number, scale: number, camX: number, X: (m: number) => number): void {
    g.fillStyle = '#6b4a24'; g.fillRect(0, gy, W, H - gy);
    g.fillStyle = '#4fae3a'; g.fillRect(0, gy, W, Math.max(6, scale * 0.28));
    g.fillStyle = 'rgba(0,0,0,.14)';
    for (let m = Math.floor(camX / 1.7) * 1.7 - 8; m < camX + W / scale; m += 1.7) { const h = ((Math.floor(m / 1.7) * 2246822519) >>> 0) / 4294967296; g.fillRect(X(m), gy + scale * (0.45 + h * 1.4), scale * 0.5, scale * 0.14); }
    // pits cut the ground
    for (const o of this.obs) {
      if (o.type !== 2) continue;
      const x0 = X(o.x), x1 = X(o.x + o.w);
      if (x1 < -10 || x0 > W + 10) continue;
      const water = sprite('dsch_04_wasser');
      if (water) g.drawImage(water, x0, gy, x1 - x0, H - gy);
      else { g.fillStyle = '#9CCBF0'; g.fillRect(x0, gy, x1 - x0, H - gy); }
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let k = 0; k < 3; k++) g.fillRect(x0 + ((this.time * 20 + k * 40) % Math.max(10, x1 - x0)), gy + scale * 0.25, scale * 0.35, 3);
      g.font = `${Math.round(scale * 0.8)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
      g.fillText('🐊', (x0 + x1) / 2, gy + scale * 0.62 + Math.sin(this.time * 4 + o.x) * 2);
      // grass lips
      g.fillStyle = '#3a8a2c'; g.fillRect(x0 - 3, gy, 6, scale * 0.28); g.fillRect(x1 - 3, gy, 6, scale * 0.28);
    }
  }

  private drawObstacles(g: CanvasRenderingContext2D, W: number, gy: number, scale: number, X: (m: number) => number): void {
    const hc = document.documentElement.classList.contains('hc');
    g.lineJoin = 'round';
    for (const o of this.obs) {
      const x0 = X(o.x), w = o.w * scale;
      if (x0 + w < -20 || x0 > W + 20) continue;
      if (o.type === 0) {
        const h = scale * 1.0;
        g.fillStyle = '#8c8c9a'; g.strokeStyle = '#1a1030'; g.lineWidth = Math.max(2, scale * 0.07);
        g.beginPath(); g.moveTo(x0, gy); g.quadraticCurveTo(x0 - 2, gy - h * 0.9, x0 + w * 0.3, gy - h); g.quadraticCurveTo(x0 + w * 0.85, gy - h * 1.05, x0 + w, gy - h * 0.2); g.lineTo(x0 + w, gy); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#5faf4a'; g.beginPath(); g.ellipse(x0 + w * 0.35, gy - h * 0.92, w * 0.3, h * 0.1, -0.2, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(x0 + w * 0.5, gy - h * 0.7); g.lineTo(x0 + w * 0.6, gy - h * 0.35); g.stroke();
      } else if (o.type === 1) {
        const top = gy - scale * 1.55, bot = gy - scale * 0.9;
        g.strokeStyle = '#1f6b2c'; g.lineWidth = Math.max(2, scale * 0.07);
        for (const fx of [0.15, 0.85]) { g.beginPath(); g.moveTo(x0 + w * fx, 0); g.lineTo(x0 + w * fx, top + 4); g.stroke(); }
        g.fillStyle = '#8a5a2b'; g.strokeStyle = '#1a1030'; g.lineWidth = Math.max(2, scale * 0.07);
        g.beginPath(); g.roundRect(x0 - scale * 0.1, top, w + scale * 0.2, bot - top, scale * 0.18); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + (w * k) / 4, top + 3); g.lineTo(x0 + (w * k) / 4, bot - 3); g.stroke(); }
        g.fillStyle = '#ffd23f'; g.font = `900 ${Math.round(scale * 0.45)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('⬇', x0 + w / 2, (top + bot) / 2 + 1);
        g.fillStyle = '#3fbf4a'; g.beginPath(); g.ellipse(x0 - 2, top + 2, scale * 0.28, scale * 0.14, 0.5, 0, 7); g.ellipse(x0 + w + 2, top + 2, scale * 0.28, scale * 0.14, -0.5, 0, 7); g.fill();
      } else if (hc) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x0, gy, w, 4); }
    }
  }

  private drawGhosts(g: CanvasRenderingContext2D, dt: number, W: number, gy: number, scale: number, X: (m: number) => number): void {
    const pl = this.ctx.players, sm = this.sim, camRef = this.ctx.isSpectator ? this.ghosts.reduce((m, q) => (q.init && q.x > m ? q.x : m), 0) : sm.x;
    const edgeR = W - OVERLAY.right * 0.75, left: number[] = [], right: number[] = [];
    for (let i = 0; i < pl.length; i++) {
      const gh = this.ghosts[i];
      if (i === this.myIdx || !gh.init) continue;
      const v = baseSpeed(this.cfg, this.time) * (gh.stumble ? 0.6 : 1);
      const d = gh.err * Math.min(1, dt * 5); gh.err -= d; gh.x += v * dt + d;
      const x = X(gh.x), bob = Math.abs(Math.sin(this.time * 12 + i)) * scale * 0.12 * (this.reduced ? 0 : 1);
      if (x < -scale || x > W + scale) { (x < 0 ? left : right).push(i); continue; }
      const r = scale * 0.42;
      avatar(g, x, gy - r - bob, r, pl[i].color, i % 4, pl[i], false, this.time, 0.4);
      if (gh.stumble) { g.font = `${Math.round(scale * 0.4)}px ${FONT}`; g.textAlign = 'center'; g.fillText('💫', x, gy - r * 2.4 - bob); }
    }
    void sm;
    // off-screen markers: nearest few ahead and behind
    const mark = (list: number[], side: number) => {
      if (this.ctx.isSpectator && side < 0) return;
      list.sort((a, b) => (side > 0 ? this.ghosts[a].x - this.ghosts[b].x : this.ghosts[b].x - this.ghosts[a].x)).slice(0, 3).forEach((i, k) => {
        const mx = side > 0 ? edgeR - 14 : 18, my = gy - scale * 1.2 - k * 30, dist = Math.round(this.ghosts[i].x - camRef);
        avatar(g, mx, my, 11, pl[i].color, i % 4, pl[i], false, this.time, 0.7);
        g.textAlign = side > 0 ? 'right' : 'left'; g.textBaseline = 'middle';
        outlinedText(g, `${dist > 0 ? '+' : ''}${dist}`, side > 0 ? mx - 16 : mx + 16, my, 13);
      });
    };
    mark(left, -1); mark(right, 1);
  }

  private drawMe(g: CanvasRenderingContext2D, px: number, gy: number, scale: number): void {
    if (this.myIdx < 0) return;
    const sm = this.sim, me = this.ctx.players[this.myIdx];
    const r = scale * 0.5, sliding = sm.slide > 0 && sm.y < 0.3;
    const flick = sm.inv > 0 && !this.reduced && Math.floor(this.time * 14) % 2 === 0;
    const bob = sm.y <= 0 && !sliding ? Math.abs(Math.sin(this.time * 14)) * scale * 0.1 * (sm.stumble > 0 ? 0.4 : 1) : 0;
    const cy = gy - r - sm.y * scale - bob;
    g.save();
    g.globalAlpha = flick ? 0.45 : 1;
    if (sliding) { g.translate(px, gy - r * 0.62); g.scale(1.45, 0.62); avatar(g, 0, 0, r, me.color, this.myIdx % 4, me, true, this.time); }
    else {
      g.translate(px, cy); if (sm.stumble > 0 && !this.reduced) g.rotate(Math.sin(this.time * 18) * 0.25 * (sm.stumble / STUMBLE_T));
      const stretch = sm.y > 0 ? 1 + Math.min(0.18, Math.abs(sm.vy) * 0.015) : 1;
      g.scale(1 / Math.sqrt(stretch), stretch);
      avatar(g, 0, 0, r, me.color, this.myIdx % 4, me, true, this.time);
    }
    g.restore();
    if (sm.stumble > 0 && sm.inv > INVULN_T - 0.6) { g.font = `${Math.round(scale * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.fillText('💫', px, cy - r * 1.6); }
    // soft shadow
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(px, gy + 3, r * (1 - Math.min(0.5, sm.y * 0.2)), 4, 0, 0, 7); g.fill();
  }

  private drawHud(g: CanvasRenderingContext2D, W: number, H: number, gy: number, scale: number): void {
    const big = document.documentElement.classList.contains('big');
    g.textAlign = 'left'; g.textBaseline = 'top';
    if (!this.ctx.isSpectator) {
      outlinedText(g, `${Math.floor(this.sim.x)} m`, 12, 8, big ? 46 : 38, '#fff', '#0b0320', W - OVERLAY.right - 30);
      g.font = `800 ${big ? 18 : 15}px ${FONT}`; g.fillStyle = '#fff'; g.strokeStyle = '#0b0320'; g.lineWidth = 4;
      const t = `Platz ${this.place}/${this.ctx.players.length}`; g.strokeText(t, 14, big ? 58 : 50); g.fillText(t, 14, big ? 58 : 50);
    }
    if (!this.ctx.isSpectator) {
      const r = Math.max(26, Math.min(36, W / 12)), bx = r + 12, by = H - r - 14;
      this.slideBtn = { x: bx, y: by, r };
      g.fillStyle = 'rgba(11,3,32,.45)'; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(r * 0.9)}px ${FONT}`; g.fillText('⬇', bx, by - r * 0.1);
      g.font = `800 ${Math.round(r * 0.34)}px ${FONT}`; g.fillText('Rutschen', bx, by + r * 0.62);
    }
    if (this.time < 3.2 && !this.ctx.isSpectator) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      outlinedText(g, 'Tippen = Springen', (W - OVERLAY.right * 0.4) / 2 + 20, gy - scale * 4.2, Math.min(28, W / 13), '#fff', '#0b0320', W - 110);
      outlinedText(g, 'Wischen ⬇ = Rutschen', (W - OVERLAY.right * 0.4) / 2 + 20, gy - scale * 4.2 + 34, Math.min(22, W / 17), '#fff', '#0b0320', W - 110);
    }
    void this.msgT;
  }

  end(): void {
    this.alive = false;
    this.offs.forEach((f) => f()); this.offs = [];
    this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
    this.root?.remove();
  }
}
