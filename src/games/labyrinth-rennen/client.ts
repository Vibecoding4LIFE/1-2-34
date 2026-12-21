// Labyrinth-Rennen client: the maze is fitted (and rotated 90° if that gives bigger cells) into the screen. Swipe / drag, arrows or a stick
// set a direction; the runner then auto-runs along corridors and bends and stops at junctions. Other players are small shaped dots.

import { paperContext } from '../../ui/paperize';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { mountControls, type Controls } from '../../input';
import { FONT, outlinedText } from '../_arena/draw';
import { DX, DY, cellAt, cellsPerSec, encodePath, generateMaze, mazeDims, opposite, route, type Maze } from './logic';
import { drawFigure } from '../../core/figure-canvas';

interface Ghost { route: number[]; f: number; cell: number }
const ROT1 = [3, 0, 1, 2];       // screen direction -> maze direction when the maze is rotated 90° clockwise
const SEND_MS = 350;

export class MazeClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private g!: CanvasRenderingContext2D;
  private cv!: HTMLCanvasElement;
  private cw!: () => number;
  private ch!: () => number;
  private resizeCanvas: () => void = () => {};
  private timers: number[] = [];
  private offs: (() => void)[] = [];
  private controls: Controls | null = null;
  private alive = true;
  private maze!: Maze;
  private cps = 6;
  private t0 = 0;
  private time = 0;
  private lowQ = false;
  // runner
  private cell = 0; private from = 0; private to = -1; private dir = -1; private p = 0; private ld = -1; private want = -1;
  private moves: number[] = [];
  private ret = false;          // walking back to the cell we just left: arriving there records no step
  private trail: number[] = [];
  private sent = 0; private lastSend = 0;
  private finishedAt = 0;
  // others
  private myIdx = -1;
  private ghosts: Ghost[] = [];
  private snapCells: number[] = [];
  private finMask = 0;
  private place = 1;
  // layout cache
  private off: HTMLCanvasElement | null = null;
  private key = '';
  private lay = { rot: 0, s: 20, ox: 0, oy: 0 };
  private bump = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const cl = document.documentElement.classList;
    this.lowQ = cl.contains('q-low');
    const { cols, rows } = mazeDims(ctx.difficulty, ctx.players.length);
    this.maze = generateMaze(ctx.rng, cols, rows);
    this.cps = cellsPerSec(ctx.speed);
    this.cell = this.maze.start;
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.ghosts = ctx.players.map(() => ({ route: [this.maze.start], f: 0, cell: this.maze.start }));
    this.snapCells = ctx.players.map(() => this.maze.start);
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.cv = cv.canvas; this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    if (!ctx.isSpectator) {
      // drag anywhere = virtual stick: fires when the finger moved far enough, then re-anchors (continuous steering)
      let id = -1, sx = 0, sy = 0;
      const c = cv.canvas;
      const down = (e: PointerEvent) => { if (id < 0) { id = e.pointerId; sx = e.clientX; sy = e.clientY; } };
      const move = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.hypot(dx, dy) < 20) return;
        this.screenDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
        sx = e.clientX; sy = e.clientY;
      };
      const up = (e: PointerEvent) => { if (e.pointerId === id) id = -1; };
      c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      this.offs.push(() => { c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); });
      let sd = -1;
      this.controls = mountControls(el, ctx, { kind: ['keys'], hint: '' }, {
        onSwipe: (d) => this.screenDir(d === 'up' ? 0 : d === 'right' ? 1 : d === 'down' ? 2 : 3),
        onStick: (x, y) => {
          if (Math.hypot(x, y) < 0.6) { sd = -1; return; }
          const d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0);
          if (d !== sd) { sd = d; this.screenDir(d); }
        },
      }, { touchUi: false });
    }
  }

  start(): void {
    this.t0 = this.ctx.now();
    for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms));
  }
  hud(): string {
    if (this.finishedAt) return `Im Ziel! Platz ${this.place}`;
    return `Platz ${this.place}/${this.ctx.players.length} · noch ${this.maze.dist[this.cell]} Felder`;
  }
  private rel(): number { return this.ctx.now() - this.t0; }

  // ------------------------------------------------------------------ input / movement
  private screenDir(sd: number): void {
    if (!this.alive || this.finishedAt) return;
    const d = this.lay.rot ? ROT1[sd] : sd;
    this.want = d;
    // reversing mid-corridor is allowed immediately
    if (this.to >= 0 && d === opposite(this.dir)) { const t = this.from; this.from = this.to; this.to = t; this.dir = d; this.p = 1 - this.p; this.ret = !this.ret; this.want = -1; }
  }

  private canGo(c: number, d: number): boolean { return d >= 0 && !!(this.maze.open[c] & (1 << d)); }

  private next(): void {
    const m = this.maze, c = this.cell;
    if (this.want >= 0 && this.canGo(c, this.want)) { this.go(this.want); this.want = -1; return; }
    if (this.want >= 0) { this.want = -1; this.bump = 0.15; this.ctx.haptics(8); }
    if (this.ld < 0) return;
    const exits: number[] = [];
    for (let d = 0; d < 4; d++) if (this.canGo(c, d) && d !== opposite(this.ld)) exits.push(d);
    if (exits.length === 1) this.go(exits[0]);
    else if (exits.length === 0 && this.canGo(c, opposite(this.ld)) && c !== m.start) this.go(opposite(this.ld));
  }
  private go(d: number): void {
    const m = this.maze, x = this.cell % m.cols, y = (this.cell / m.cols) | 0;
    this.from = this.cell; this.to = cellAt(m, x + DX[d], y + DY[d]); this.dir = d; this.p = 0;
  }

  private step(dt: number): void {
    if (this.finishedAt) return;
    if (this.to < 0) { this.next(); if (this.to < 0) return; }
    this.p += dt * this.cps;
    let guard = 0;
    while (this.p >= 1 && guard++ < 4) {
      this.p -= 1;
      this.cell = this.to; this.ld = this.dir;
      if (this.ret) this.ret = false; else { this.moves.push(this.dir); this.trail.push(this.cell); }
      this.to = -1;
      if (this.cell === this.maze.goal) { this.finish(); return; }
      this.next();
      if (this.to < 0) { this.p = 0; break; }
    }
  }

  private finish(): void {
    this.finishedAt = Math.round(this.rel());
    this.flush(true);
    this.ctx.audio.sfx('win'); this.ctx.haptics([30, 40, 30, 40, 120]);
  }

  private flush(force = false): void {
    if (this.moves.length === this.sent) return;
    const now = performance.now();
    if (!force && now - this.lastSend < SEND_MS) return;
    this.lastSend = now; this.sent = this.moves.length;
    this.ctx.send({ p: encodePath(this.moves), t: Math.round(this.rel()) });
  }

  applySnapshot(snapshot: unknown): void {
    const s = snapshot as { c?: number[]; f?: number };
    if (!s || !Array.isArray(s.c)) return;
    const n = this.maze.cols * this.maze.rows;
    s.c.forEach((c, i) => {
      if (!(c >= 0 && c < n) || !this.ghosts[i]) return;
      this.snapCells[i] = c;
      const gh = this.ghosts[i], last = gh.route[gh.route.length - 1];
      if (c !== last) {
        const r = route(this.maze, last, c);
        if (gh.route.length + r.length > 80) { gh.route = [c]; gh.f = 0; } else for (let k = 1; k < r.length; k++) gh.route.push(r[k]);
      }
    });
    this.finMask = s.f ?? 0;
    // own place: finish order is not in the snapshot, so use distance to goal (finished players count as 0)
    const d = (i: number) => ((this.finMask >> i) & 1 ? -1 : this.maze.dist[this.snapCells[i]]);
    const mine = this.finishedAt ? -1 : this.maze.dist[this.cell];
    let pl = 1;
    for (let i = 0; i < this.snapCells.length; i++) if (i !== this.myIdx && d(i) < mine) pl++;
    this.place = pl;
  }

  // ------------------------------------------------------------------ layout + static layer
  private layout(): void {
    const W = this.cw(), H = this.ch(), m = this.maze, mr = 0, pad = 6;
    const aw = W - mr - pad * 2, ah = H - pad * 2;
    const s0 = Math.min(aw / m.cols, ah / m.rows), s1 = Math.min(aw / m.rows, ah / m.cols);
    const rot = s1 > s0 * 1.05 ? 1 : 0, s = Math.floor(Math.max(s0, rot ? s1 : s0));
    const mw = (rot ? m.rows : m.cols) * s, mh = (rot ? m.cols : m.rows) * s;
    const key = `${W}x${H}`;
    if (key === this.key && rot === this.lay.rot) return;
    this.key = key;
    this.lay = { rot, s, ox: pad + (aw - mw) / 2, oy: pad + (ah - mh) / 2 };
    this.buildStatic(W, H);
  }

  /** Apply the maze->screen transform on a context. */
  private tf(g: CanvasRenderingContext2D, dpr = 1): void {
    const { rot, s, ox, oy } = this.lay, m = this.maze;
    if (rot) g.setTransform(0, s * dpr, -s * dpr, 0, (ox + m.rows * s) * dpr, oy * dpr);
    else g.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
  }

  private buildStatic(W: number, H: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const off = this.off ?? document.createElement('canvas');
    off.width = Math.max(1, Math.round(W * dpr)); off.height = Math.max(1, Math.round(H * dpr));
    this.off = off;
    const g = paperContext(off.getContext('2d')!, () => [off.width, off.height]), m = this.maze, s = this.lay.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bg = g.createRadialGradient(off.width / 2, off.height / 2, 10, off.width / 2, off.height / 2, Math.max(off.width, off.height) * 0.7);
    bg.addColorStop(0, '#1a0f45'); bg.addColorStop(1, '#070316');
    g.fillStyle = bg; g.fillRect(0, 0, off.width, off.height);
    this.tf(g, dpr);
    // floor tiles
    g.fillStyle = 'rgba(120,90,255,.07)';
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if ((x + y) & 1) g.fillRect(x, y, 1, 1);
    g.fillStyle = 'rgba(60,255,160,.22)'; g.fillRect(m.start % m.cols, (m.start / m.cols) | 0, 1, 1);
    // walls
    g.beginPath();
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const o = m.open[y * m.cols + x];
      if (!(o & 1)) { g.moveTo(x, y); g.lineTo(x + 1, y); }
      if (!(o & 8)) { g.moveTo(x, y); g.lineTo(x, y + 1); }
      if (y === m.rows - 1 && !(o & 4)) { g.moveTo(x, y + 1); g.lineTo(x + 1, y + 1); }
      if (x === m.cols - 1 && !(o & 2)) { g.moveTo(x + 1, y); g.lineTo(x + 1, y + 1); }
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const hc = document.documentElement.classList.contains('hc');
const passes: [number, string][] = hc ? [[0.14, '#2B211C']] : this.lowQ ? [[0.16, '#D9B27C']] : [[0.3, 'rgba(117,89,95,.16)'], [0.2, '#D9B27C'], [0.08, '#FFF1DC']]; // card strips standing on the floor
    for (const [w, c] of passes) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    void s;
  }

  // ------------------------------------------------------------------ render
  private pos(c: number): [number, number] { return [(c % this.maze.cols) + 0.5, ((c / this.maze.cols) | 0) + 0.5]; }

  /** The maze is turned on wide screens; heads and signs stay upright. */
  private upright(g: CanvasRenderingContext2D, x: number, y: number, draw: () => void): void { g.save(); g.translate(x, y); if (this.lay.rot) g.rotate(-Math.PI / 2); draw(); g.restore(); }

  render(dt: number): void {
    if (!this.alive) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.step(dt);
    this.flush();
    this.layout();
    const g = this.g, W = this.cw(), H = this.ch(), m = this.maze, s = this.lay.s;
    const d = this.cv.width / W;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    if (this.off) g.drawImage(this.off, 0, 0, W, H);
    // dynamic layer in maze space
    g.save();
    this.tf(g, d);
    // trail
    if (this.trail.length > 1) {
      g.strokeStyle = this.ctx.players[this.myIdx]?.color ?? '#fff'; g.globalAlpha = 0.28; g.lineWidth = 0.14; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); const [sx, sy] = this.pos(m.start); g.moveTo(sx, sy);
      for (let i = Math.max(0, this.trail.length - 160); i < this.trail.length; i++) { const [x, y] = this.pos(this.trail[i]); g.lineTo(x, y); }
      g.stroke(); g.globalAlpha = 1;
    }
    // start ring + goal
    const [stx, sty] = this.pos(m.start); g.strokeStyle = '#A8E6BC'; g.lineWidth = 0.08; g.beginPath(); g.arc(stx, sty, 0.34, 0, 7); g.stroke();
    const [gx, gy] = this.pos(m.goal), pulse = 1 + Math.sin(this.time * 5) * 0.08;
    g.fillStyle = 'rgba(245,194,66,.35)'; g.beginPath(); g.arc(gx, gy, 0.62 * pulse, 0, 7); g.fill();
    g.strokeStyle = '#F285A8'; g.lineWidth = 0.1; g.beginPath(); g.arc(gx, gy, 0.4 * pulse, 0, 7); g.stroke();
    g.font = `${0.62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; this.upright(g, gx, gy, () => g.fillText('🏁', 0, 0.04));
    // exits hint while standing still at a junction
    if (this.to < 0 && !this.finishedAt && !this.ctx.isSpectator) {
      const [cx, cy] = this.pos(this.cell); g.fillStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(this.time * 6)})`;
      for (let d = 0; d < 4; d++) if (this.canGo(this.cell, d)) {
        const ax = cx + DX[d] * 0.55, ay = cy + DY[d] * 0.55; g.beginPath(); g.moveTo(ax + DX[d] * 0.16, ay + DY[d] * 0.16); g.lineTo(ax - DY[d] * 0.14, ay + DX[d] * 0.14); g.lineTo(ax + DY[d] * 0.14, ay - DX[d] * 0.14); g.closePath(); g.fill();
      }
    }
    // others
    const pl = this.ctx.players;
    for (let i = 0; i < pl.length; i++) {
      if (i === this.myIdx) continue;
      const gh = this.ghosts[i];
      if (gh.route.length > 1) { gh.f += dt * Math.min(14, this.cps * (1 + gh.route.length * 0.25)); while (gh.f >= 1 && gh.route.length > 1) { gh.f -= 1; gh.route.shift(); } if (gh.route.length === 1) gh.f = 0; }
      const [ax, ay] = this.pos(gh.route[0]), [bx, by] = this.pos(gh.route[Math.min(1, gh.route.length - 1)]);
      this.shape(g, ax + (bx - ax) * gh.f, ay + (by - ay) * gh.f, 0.27, pl[i].color, i);
    }
    // me
    if (this.myIdx >= 0) {
      let mx: number, my: number;
      const [ax, ay] = this.pos(this.to >= 0 ? this.from : this.cell);
      if (this.to >= 0) { const [bx, by] = this.pos(this.to); mx = ax + (bx - ax) * this.p; my = ay + (by - ay) * this.p; } else { mx = ax; my = ay; }
      if (this.bump > 0) { this.bump -= dt; mx += (Math.random() - 0.5) * 0.06; }
      const me = pl[this.myIdx];
      g.strokeStyle = '#fff'; g.globalAlpha = 0.5 + 0.3 * Math.sin(this.time * 8); g.lineWidth = 0.07; g.beginPath(); g.arc(mx, my, 0.5, 0, 7); g.stroke(); g.globalAlpha = 1;
      this.upright(g, mx, my, () => drawFigure(g, me, 0, 0, 0.36));
    }
    g.restore();
    g.setTransform(d, 0, 0, d, 0, 0);
    if (this.finishedAt) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      outlinedText(g, 'Geschafft!', W / 2, H * 0.5, Math.min(48, W / 8), '#A8E6BC', '#0b0320', W - 100);
      outlinedText(g, `${(this.finishedAt / 1000).toFixed(1).replace('.', ',')} s`, W / 2, H * 0.5 + Math.min(40, W / 10), Math.min(28, W / 13), '#fff', '#0b0320', W - 100);
      outlinedText(g, `Platz ${this.place} von ${this.ctx.players.length}`, W / 2, H * 0.5 + Math.min(40, W / 10) + 34, 20, '#FFD95E', '#0b0320', W - 100);
    }
    void s;
  }

  /** Per-player shape (circle / square / triangle / diamond) so colour is never the only cue. */
  private shape(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, i: number): void {
    g.fillStyle = color; g.strokeStyle = '#0b0320'; g.lineWidth = 0.07; g.beginPath();
    switch (i & 3) {
      case 0: g.arc(x, y, r, 0, 7); break;
      case 1: g.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
      case 2: g.moveTo(x, y - r * 1.1); g.lineTo(x + r * 1.05, y + r * 0.8); g.lineTo(x - r * 1.05, y + r * 0.8); g.closePath(); break;
      default: g.moveTo(x, y - r * 1.15); g.lineTo(x + r * 1.1, y); g.lineTo(x, y + r * 1.15); g.lineTo(x - r * 1.1, y); g.closePath();
    }
    g.fill(); g.stroke();
  }

  end(): void {
    this.alive = false;
    this.controls?.destroy(); this.controls = null;
    this.offs.forEach((f) => f()); this.offs = [];
    this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
    this.root?.remove(); this.off = null;
  }
}
