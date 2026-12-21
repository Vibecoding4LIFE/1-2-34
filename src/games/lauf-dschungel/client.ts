// Lauf-Dschungel client: fixed 60 Hz local simulation (same code as the host), tap = jump / double jump, swipe down or the button = slide.
// Actions are flushed ~150 ms late so a swipe that starts with a tap can still retract the accidental jump. Other players are ghosts.

import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { FONT, Floats, avatar, outlinedText, shadow } from '../_arena/draw';
import { preload, put, sprite, stand } from '../../ui/floors';
import { drawRunner, preloadRunner } from '../../ui/runner';
import {
  ACT_JUMP, ACT_SLIDE, DT, HZ, INVULN_T, MIN_ACTION_GAP, STUMBLE_T, baseSpeed, cfgFor, cloneSim, makeObstacles, newSim, simSpeed, stepSim,
  type Cfg, type Obstacle, type Sim, DJUMP_V, TALL_H,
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
  private slideBtn = { x: 0, y: 0, r: 0 }; private jumpBtn = { x: 0, y: 0, r: 0 };
  private press = { jump: 0, slide: 0 };     // 1 right after a press, fades out (button feedback)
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
    preloadRunner(); preload('saeule', 'stein', 'stamm', 'haenge', 'krokodil', 'busch_l', 'farn', 'blume');
    if (!ctx.isSpectator) {
      const c = cv.canvas;
      let pid = -1, sx = 0, sy = 0, slid = false;
      const down = (e: PointerEvent) => {
        e.preventDefault();
        const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        const b = this.slideBtn;
        if (Math.hypot(px - edges.l - b.x, py - edges.t - b.y) < b.r * 1.15) { this.want(ACT_SLIDE); ctx.haptics(6); return; }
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
    if (act === ACT_JUMP) this.press.jump = 1; else this.press.slide = 1;
    if (act === ACT_JUMP) { a.sfx('jump', { volume: 0.5, pitch: sm.y > 0 ? 1.35 : 1 }); this.ctx.haptics(8); this.dust(this.sim.x, 0, 4); }
    else { a.sfx('whoosh', { volume: 0.4, pitch: 1.1 }); this.ctx.haptics(6); this.dust(this.sim.x, 0, 6); }
  }

  private onCrash(): void {
    const a = this.ctx.audio;
    a.sfx('hit', { volume: 0.7 }); a.sfx('buzz', { volume: 0.25, pitch: 0.8 }); this.ctx.haptics([40, 30, 70]);
    this.shake = this.reduced ? 0 : 0.35; this.msgT = 1;
    this.dust(this.sim.x, this.sim.y, this.reduced ? 4 : 14, '#F5C242');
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
  private dust(x: number, y: number, n: number, c = 'rgba(255,249,238,.85)'): void {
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
    if (m100 > this.lastMilestone) { this.lastMilestone = m100; this.ctx.audio.sfx('coin', { volume: 0.5, pitch: 1.2 }); this.floats.add(px, gy - scale * 3, `${m100 * 100} m`, '#FFD95E'); }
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
    g.save(); g.translate(edges.l, edges.t); this.drawHud(g, W - edges.l - edges.r, H - edges.t, gy - edges.t, scale); g.restore();
  }

  private drawBackdrop(g: CanvasRenderingContext2D, W: number, H: number, gy: number, scale: number, camX: number): void {
    const px = W * 0.25;
    const grd = g.createLinearGradient(0, 0, 0, gy);
    grd.addColorStop(0, '#0b4d3a'); grd.addColorStop(0.55, '#2f9d5a'); grd.addColorStop(1, '#A8E6BC');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // one calm far layer behind a light haze, one low layer right behind the path: whatever you must react to stands out
    for (let layer = 0; layer < (this.lowQ ? 1 : 2); layer++) {
      const f = layer === 0 ? 0.2 : 0.55, sp = layer === 0 ? 4.2 : 6.5;
      const off = camX * f, first = Math.floor((off - px / scale) / sp) - 1;
      for (let i = first; i < first + W / (sp * scale) + 4; i++) {
        const h = ((i * 2654435761) >>> 0) / 4294967296, x = px + (i * sp - off) * scale + h * sp * scale * 0.5;
        if (layer === 0) { const t = sprite(h > 0.5 ? 'dsch_02_baum_gross' : 'dsch_01_baum_klein'); if (t) { const th = scale * (3 + h * 1.4); g.globalAlpha = 0.5; g.drawImage(t, x - (th * t.naturalWidth) / t.naturalHeight / 2, gy - th, (th * t.naturalWidth) / t.naturalHeight, th); g.globalAlpha = 1; } }
        else { g.globalAlpha = 0.8; stand(g, h > 0.6 ? 'busch_l' : h > 0.25 ? 'farn' : 'blume', x, gy + 3, scale * (0.8 + h * 0.4)); g.globalAlpha = 1; }
      }
      if (layer === 0) { const hz = g.createLinearGradient(0, gy - scale * 3, 0, gy); hz.addColorStop(0, 'rgba(255,249,238,0)'); hz.addColorStop(1, 'rgba(255,249,238,.6)'); g.fillStyle = hz; g.fillRect(0, gy - scale * 3, W, scale * 3); }
    }
  }

  private drawGround(g: CanvasRenderingContext2D, W: number, H: number, gy: number, scale: number, camX: number, X: (m: number) => number): void {
    const edge = Math.max(8, scale * 0.26), fold = scale * 1.7;
    g.fillStyle = '#D9B27C'; g.fillRect(0, gy, W, H - gy);
    for (let m = Math.floor(camX / 3.4) * 3.4 - 6.8; m < camX + W / scale; m += 3.4) { const x = X(m); g.fillStyle = 'rgba(255,249,238,.16)'; g.beginPath(); g.moveTo(x, H); g.lineTo(x + fold * 0.7, gy); g.lineTo(x + fold * 1.4, H); g.fill(); }
    g.fillStyle = '#7FCF97'; g.fillRect(0, gy, W, edge); g.fillStyle = '#A8E6BC'; g.fillRect(0, gy, W, edge * 0.45);
    // pits cut the ground
    for (const o of this.obs) {
      if (o.type !== 2) continue;
      const x0 = X(o.x), x1 = X(o.x + o.w);
      if (x1 < -10 || x0 > W + 10) continue;
      const water = sprite('dsch_04_wasser');
      if (water) g.drawImage(water, x0, gy, x1 - x0, H - gy);
      else { g.fillStyle = '#A6DAF7'; g.fillRect(x0, gy, x1 - x0, H - gy); }
      const cw = Math.min((x1 - x0) * 0.8, scale * 1.5);
      put(g, 'krokodil', (x0 + x1) / 2, gy + scale * 0.62 + (this.reduced ? 0 : Math.sin(this.time * 3 + o.x) * 3), cw);
      g.fillStyle = '#7FCF97'; g.fillRect(x0 - 4, gy, 5, scale * 0.4); g.fillRect(x1 - 1, gy, 5, scale * 0.4);
    }
  }

  private drawObstacles(g: CanvasRenderingContext2D, W: number, gy: number, scale: number, X: (m: number) => number): void {
    const hc = document.documentElement.classList.contains('hc');
    g.lineJoin = 'round';
    for (const o of this.obs) {
      const x0 = X(o.x), w = o.w * scale;
      if (x0 + w < -20 || x0 > W + 20) continue;
      // pictures are drawn exactly over the collision box: STONE_H high, the hanging trunk ends at head height of a slide
      if (o.type === 0) {
        shadow(g, x0 + w / 2, gy + 4, w * 0.65, 5);
        const h = scale * 0.98;
        stand(g, o.w > 1.15 || Math.floor(o.x * 7) % 3 === 0 ? 'stamm' : 'stein', x0 + w / 2, gy + 3, Math.max(w * 1.12, scale * 0.95), h);
      } else if (o.type === 3) {
        shadow(g, x0 + w / 2, gy + 4, w * 0.8, 6);
        const h = scale * TALL_H;
        if (!stand(g, 'saeule', x0 + w / 2, gy + 3, w * 1.25, h)) { g.fillStyle = '#B79BEA'; g.fillRect(x0, gy - h, w, h); }
        g.fillStyle = '#FFF9EE'; const ax = x0 + w / 2, as = scale * 0.17;
        for (const q of [0, 1]) { const ay = gy - h - as * (1.4 + q * 1.5); g.beginPath(); g.moveTo(ax - as, ay + as * 0.7); g.lineTo(ax + as, ay + as * 0.7); g.lineTo(ax, ay - as * 0.7); g.fill(); }
      } else if (o.type === 1) {
        const bw = w + scale * 0.5, bot = gy - scale * 0.9, im = sprite('haenge'), bh = im ? bw * (im.naturalHeight / im.naturalWidth) : scale;
        g.strokeStyle = '#6FB58B'; g.lineWidth = Math.max(3, bw * 0.05); g.beginPath(); for (const fx of [0.215, 0.79]) { g.moveTo(x0 + w / 2 + bw * (fx - 0.5), 0); g.lineTo(x0 + w / 2 + bw * (fx - 0.5), bot - bh + 3); } g.stroke();
        stand(g, 'haenge', x0 + w / 2, bot, bw);
        g.fillStyle = '#FFF9EE'; g.beginPath(); const ax = x0 + w / 2, ay = bot - bh * 0.24, as = scale * 0.13; g.moveTo(ax - as, ay - as * 0.7); g.lineTo(ax + as, ay - as * 0.7); g.lineTo(ax, ay + as); g.fill();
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
      const x = X(gh.x);
      if (x < -scale || x > W + scale) { (x < 0 ? left : right).push(i); continue; }
      g.globalAlpha = 0.45; drawRunner(g, pl[i], x, gy + 2, scale * 0.85, 'run', gh.x / 2.6); g.globalAlpha = 1;
      if (gh.stumble) { g.font = `${Math.round(scale * 0.4)}px ${FONT}`; g.textAlign = 'center'; g.fillText('💫', x, gy - scale * 1.6); }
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
    const u = scale * 0.98, sliding = sm.slide > 0 && sm.y < 0.3, y = gy + 2 - sm.y * scale;
    shadow(g, px, gy + 4, scale * 0.42 * (1 - Math.min(0.5, sm.y * 0.2)), 5);
    g.save();
    if (sm.inv > 0 && !this.reduced && Math.floor(this.time * 14) % 2 === 0) g.globalAlpha = 0.45;
    g.translate(px, y);
    if (sm.stumble > 0 && !this.reduced) g.rotate(Math.sin(this.time * 18) * 0.2 * (sm.stumble / STUMBLE_T));
    else if (sm.y > 0 && !this.reduced) { g.rotate(Math.max(-0.16, Math.min(0.16, -sm.vy * 0.018))); const st = 1 + Math.min(0.08, Math.abs(sm.vy) * 0.008); g.scale(1 / st, st); }
    drawRunner(g, me, 0, 0, u, sliding ? 'slide' : sm.y > 0 ? 'air' : 'run', sm.x / 2.6);
    g.restore();
    // second jump: a paper ring stays behind for a moment
    if (sm.air2 && sm.vy > 2 && !this.reduced) { g.strokeStyle = 'rgba(255,249,238,.9)'; g.lineWidth = 4; g.beginPath(); g.ellipse(px, y + (DJUMP_V - sm.vy) * 5, u * (0.35 + (DJUMP_V - sm.vy) * 0.07), u * 0.12, 0, 0, 7); g.stroke(); }
    if (sm.stumble > 0 && sm.inv > INVULN_T - 0.6) { g.font = `${Math.round(scale * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.fillText('💫', px, y - scale * 1.75); }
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
      const r = Math.max(40, Math.min(56, W / 13)), by = H - r - 14;
      this.slideBtn = { x: r + 16, y: by, r }; this.jumpBtn = { x: W - r - 16, y: by, r };
      const me = this.ctx.players[this.myIdx];
      for (const [b, col, edge, pose, label, k] of [[this.slideBtn, '#A6DAF7', '#7DBDF0', 'slide', 'Rutschen', 'slide'], [this.jumpBtn, '#FFD95E', '#F5C242', 'air', 'Springen', 'jump']] as const) {
        const on = this.press[k]; this.press[k] = Math.max(0, on - 0.09);
        const y = b.y + on * 5;
        g.fillStyle = 'rgba(117,89,95,.25)'; g.beginPath(); g.ellipse(b.x, b.y + 9, r, r * 0.96, 0, 0, 7); g.fill();
        const oct = (rr: number, yy: number) => { g.beginPath(); for (let a = 0; a < 8; a++) { const t = (a + 0.5) * Math.PI / 4; g.lineTo(b.x + Math.cos(t) * rr, yy + Math.sin(t) * rr); } g.closePath(); g.fill(); };
        g.fillStyle = edge; oct(r * 1.04, b.y + 6); g.fillStyle = col; oct(r * 1.04, y); g.fillStyle = '#FFF9EE'; oct(r * 0.82, y);
        if (me) drawRunner(g, me, b.x, y + r * (pose === 'slide' ? 0.3 : 0.32), r * 0.72, pose, 0);
        g.fillStyle = '#2B211C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(r * 0.27)}px ${FONT}`; g.fillText(label, b.x, y + r * 0.55);
      }
    }
    if (this.time < 3.2 && !this.ctx.isSpectator) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      outlinedText(g, 'Springen – in der Luft nochmal!', (W - OVERLAY.right * 0.4) / 2 + 20, 22, Math.min(28, W / 13), '#fff', '#0b0320', W - 110);
      outlinedText(g, 'Säule = Doppelsprung, Ast = Rutschen', (W - OVERLAY.right * 0.4) / 2 + 20, 56, Math.min(22, W / 17), '#fff', '#0b0320', W - 110);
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
