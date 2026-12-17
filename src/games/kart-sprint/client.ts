// Kart-Sprint client: draws the track with kerbs, follows the own kart with a camera and a mini-map, interpolates the other karts from the
// host snapshots (_arena InterpBuffer) and predicts the own kart locally with the same physics step (light correction towards the host).

import type { ClientCtx, ClientGame } from '../../core/game-api';
import { createRng } from '../../core/rng';
import { OVERLAY } from '../../core/ranking';
import { mountControls, type Controls } from '../../input';
import { FONT, outlinedText } from '../_arena/draw';
import { InterpBuffer } from '../_arena/interp';
import { MAX_SPEED, SPIN_T, ITEM_NAMES, makeBoxes, newBody, speedFactor, stepBody, type Body } from './logic';
import { GRASS, TRACKS, buildTrack, pointAt, type Track } from './tracks';
import { drawFace } from '../../core/figure-canvas';
import { sprite } from '../../ui/floors';

const STRIDE = 7;   // x, y, vx, vy, angle, flags, d
const ROAD = ['#3c3f50', '#4a4036', '#5f7a96'];
const ITEM_EMOJI = ['', '🚀', '🍌', '🛡️'];
const SPARK = ['', '#66ccff', '#ffaa33', '#cc66ff'];
const wrapPi = (a: number): number => { a %= 6.283185307179586; return a > Math.PI ? a - 6.283185307179586 : a < -Math.PI ? a + 6.283185307179586 : a; };

interface Part { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number }

export class KartClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private cv!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private cw!: () => number;
  private ch!: () => number;
  private resizeCanvas: () => void = () => {};
  private controls: Controls | null = null;
  private timers: number[] = [];
  private alive = true;
  private tr!: Track;
  private path!: Path2D;
  private boxes: { x: number; y: number }[] = [];
  private decor: { x: number; y: number; e: string; s: number }[] = [];
  private buf!: InterpBuffer;
  private tmp!: Float64Array;
  private n = 0;
  private myIdx = -1;
  private laps = 3;
  // snapshot state
  private got = false;
  private cd = 0; private cd0 = 0; private cdShown = -1; private goT = 0;
  private boxMask = ~0;
  private bananas: number[] = [];
  private ranks: number[] = [];
  private flags: number[] = [];
  private dist: number[] = [];
  private raceT = 0;
  // own kart (predicted)
  private me: Body | null = null;
  private predict = true;
  // input
  private steer = 0; private drift = false; private useCnt = 0;
  private sent = { s: 0, d: 0, u: 0 }; private lastSend = 0;
  // view
  private camX = 0; private camY = 0; private camInit = false;
  private time = 0;
  private parts: Part[] = [];
  private shake = 0;
  private reduced = false; private lowQ = false; private hc = false;
  private lastItem = 0; private lastLap = 0; private lastSpin = false; private lastBoost = false; private finishShown = false;
  private wrongT = 0;
  private myFinished = false;
  private pColors: string[] = [];

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const cl = document.documentElement.classList;
    this.reduced = cl.contains('rm'); this.lowQ = cl.contains('q-low'); this.hc = cl.contains('hc');
    const idx = ctx.rng.int(0, TRACKS.length - 1);
    this.tr = buildTrack(idx);
    this.boxes = makeBoxes(this.tr, ctx.rng);
    this.laps = ctx.durationSec >= 50 ? 3 : 2;
    this.n = ctx.players.length;
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.pColors = ctx.players.map((p) => p.color);
    this.buf = new InterpBuffer(this.n, STRIDE); this.buf.angle = [4]; this.buf.lerp = [6];
    this.tmp = new Float64Array(this.n * STRIDE);
    this.flags = new Array(this.n).fill(0); this.dist = new Array(this.n).fill(0); this.ranks = ctx.players.map((_, i) => i);
    const tr = this.tr;
    this.path = new Path2D();
    for (let i = 0; i < tr.n; i++) { if (i) this.path.lineTo(tr.x[i], tr.y[i]); else this.path.moveTo(tr.x[i], tr.y[i]); }
    this.path.closePath();
    this.buildDecor(idx);
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.cv = cv.canvas; this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    if (!ctx.isSpectator) {
      this.controls = mountControls(el, ctx, ctx_meta_controls, {
        onStick: (x) => { this.steer = Math.round(Math.max(-1, Math.min(1, x)) * 4) / 4; },
        onButton: (id, down) => {
          if (id === 'drift') this.drift = down;
          else if (id === 'item' && down) { this.useCnt++; ctx.haptics(8); }
        },
      });
    }
  }

  start(): void { for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms)); }
  hud(): string { return ''; }

  private buildDecor(idx: number): void {
    const tr = this.tr, rng = createRng(1000 + idx), out = this.decor;
    const lim = tr.hw + GRASS + 70;
    for (let k = 0; k < 400 && out.length < 90; k++) {
      const x = tr.min[0] - 420 + rng.next() * (tr.max[0] - tr.min[0] + 840), y = tr.min[1] - 420 + rng.next() * (tr.max[1] - tr.min[1] + 840);
      let ok = true;
      for (let i = 0; i < tr.n; i += 2) if (Math.hypot(tr.x[i] - x, tr.y[i] - y) < lim) { ok = false; break; }
      if (ok) out.push({ x, y, e: rng.pick(tr.def.decor), s: 34 + rng.next() * 30 });
    }
  }

  // ------------------------------------------------------------------ network
  applySnapshot(snapshot: unknown): void {
    const s = snapshot as { k: number; g: number; t: number; c: number[][]; b: number[]; o: number; r: number[] };
    if (!s || !Array.isArray(s.c) || s.c.length !== this.n) return;
    const e = this.tmp;
    s.c.forEach((c, i) => {
      const a = c[2] / 100, v = c[3], o = i * STRIDE;
      e[o] = c[0]; e[o + 1] = c[1]; e[o + 2] = Math.cos(a) * v; e[o + 3] = Math.sin(a) * v; e[o + 4] = a; e[o + 5] = c[4]; e[o + 6] = c[5];
      this.flags[i] = c[4]; this.dist[i] = c[5];
    });
    this.buf.push(s.k, e, performance.now());
    this.got = true;
    if (s.g > 0 && this.cd0 === 0) this.cd0 = s.g;
    this.cd = s.g; this.raceT = s.t / 10; this.bananas = s.b; this.boxMask = s.o; this.ranks = s.r;
    this.reconcile(s.c[this.myIdx]);
  }

  /** Pull the predicted own kart towards the host's state (snap when far apart, smooth otherwise). */
  private reconcile(c: number[] | undefined): void {
    if (!c) return;
    const a = c[2] / 100, v = c[3], f = c[4];
    const lead = 0.06;                                   // assumed one-way latency: the host state is already a bit old
    const sx = c[0] + Math.cos(a) * v * lead, sy = c[1] + Math.sin(a) * v * lead;
    this.myFinished = !!(f & 16);
    if (!this.me) { this.me = newBody(sx, sy, a, 0); this.me.cap = speedFactor(this.ctx.speed); this.me.vx = Math.cos(a) * v; this.me.vy = Math.sin(a) * v; this.camX = sx; this.camY = sy; return; }
    const me = this.me;
    if (f & 8 && me.spin <= 0) { me.spin = SPIN_T * 0.9; me.driftOn = false; }
    if (f & 2 && me.boostT < 0.25) me.boostT = 0.3;
    const err = Math.hypot(sx - me.x, sy - me.y);
    if (err > 110 || (f & 8) || this.myFinished) { me.x = sx; me.y = sy; me.a = a; me.vx = Math.cos(a) * v; me.vy = Math.sin(a) * v; }
    else {
      me.x += (sx - me.x) * 0.22; me.y += (sy - me.y) * 0.22;
      me.a += wrapPi(a - me.a) * 0.12;
      const mv = Math.hypot(me.vx, me.vy); if (mv > 1) { const k = 1 + ((v - mv) / mv) * 0.15; me.vx *= k; me.vy *= k; }
    }
  }

  // ------------------------------------------------------------------ frame
  private sendInput(): void {
    const s = Math.round(this.steer * 4), d = this.drift ? 1 : 0, u = this.useCnt;
    if (s === this.sent.s && d === this.sent.d && u === this.sent.u) return;
    const now = performance.now();
    if (now - this.lastSend < 55) return;
    this.lastSend = now; this.sent = { s, d, u };
    this.ctx.send({ s, d, u });
  }

  render(dt: number): void {
    if (!this.alive) return;
    dt = Math.min(dt, 0.05); this.time += dt;
    const g = this.g, W = this.cw(), H = this.ch(), tr = this.tr;
    const now = performance.now();
    if (!this.got) { g.fillStyle = TRACKS[tr.idx].ground; g.fillRect(0, 0, W, H); this.text(g, 'Gleich geht’s los …', W / 2, H / 2, 22); return; }

    // own kart prediction
    const racing = this.cd <= 0;
    const me = this.me;
    if (me && !this.ctx.isSpectator && racing && this.predict && !this.myFinished) {
      this.sendInput();
      let left = dt;
      while (left > 1e-4) {
        const h = Math.min(left, 1 / 30); left -= h;
        stepBody(me, tr, this.steer, this.drift, h, {
          driftBoost: (lv) => { this.ctx.audio.sfx('whoosh', { volume: 0.5, pitch: 1 + lv * 0.15 }); this.ctx.haptics([10, 20]); this.burst(me.x, me.y, SPARK[lv], 10); },
          driftStart: () => { this.ctx.audio.sfx('tick', { volume: 0.3, pitch: 1.4 }); },
          wall: (v) => { if (v > 120) { this.ctx.audio.sfx('hit', { volume: 0.3, pitch: 0.7 }); this.ctx.haptics(15); this.shake = this.reduced ? 0 : 0.18; } },
        });
      }
    }
    this.buf.sample(now);
    const out = this.buf.out;

    // events from flags
    this.events();

    // camera
    let fx: number, fy: number, fa: number, fv: number;
    if (me && !this.ctx.isSpectator) { fx = me.x; fy = me.y; fa = me.a; fv = Math.hypot(me.vx, me.vy); }
    else { const lead = this.ranks.indexOf(0), o = Math.max(0, lead) * STRIDE; fx = out[o]; fy = out[o + 1]; fa = out[o + 4]; fv = Math.hypot(out[o + 2], out[o + 3]); }
    const look = 0.22 * Math.min(fv, 420), tx = fx + Math.cos(fa) * look, ty = fy + Math.sin(fa) * look;
    if (!this.camInit) { this.camX = tx; this.camY = ty; this.camInit = true; }
    const k = Math.min(1, dt * 6);
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
    const z = Math.max(0.42, Math.min(1.5, Math.min(W, H) / 450)) * (1 - 0.14 * Math.min(1, fv / (MAX_SPEED * 1.4)));
    const ox = W / 2, oy = H * 0.46;
    const d = this.cv.width / W;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = TRACKS[tr.idx].ground; g.fillRect(0, 0, W, H);
    g.save();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); g.translate((Math.random() - 0.5) * 12 * this.shake * 3, (Math.random() - 0.5) * 12 * this.shake * 3); }
    g.setTransform(d * z, 0, 0, d * z, d * (ox - this.camX * z), d * (oy - this.camY * z));
    // visible world rect (for culling)
    const vx0 = this.camX - ox / z - 80, vx1 = this.camX + (W - ox) / z + 80, vy0 = this.camY - oy / z - 80, vy1 = this.camY + (H - oy) / z + 80;
    this.drawTrack(g, tr, vx0, vx1, vy0, vy1);
    this.drawPickups(g, vx0, vx1, vy0, vy1);
    // karts (others first, own on top)
    for (let i = 0; i < this.n; i++) {
      if (i === this.myIdx && me && !this.ctx.isSpectator && this.predict && !this.myFinished) continue;
      const o = i * STRIDE;
      if (out[o] < vx0 || out[o] > vx1 || out[o + 1] < vy0 || out[o + 1] > vy1) continue;
      this.drawKart(g, out[o], out[o + 1], out[o + 4], i, this.flags[i], i === this.myIdx);
    }
    if (me && !this.ctx.isSpectator && this.predict && !this.myFinished) this.drawKart(g, me.x, me.y, me.a, this.myIdx, this.flags[this.myIdx] | (me.driftOn ? 1 | (this.driftLv(me) << 7) : 0) | (me.boostT > 0 ? 2 : 0) | (me.spin > 0 ? 8 : 0), true);
    this.updateParts(g, dt);
    g.restore();
    g.setTransform(d, 0, 0, d, 0, 0);
    this.drawHud(g, W, H, me);
  }

  private driftLv(b: Body): number { return b.driftT >= 2 ? 3 : b.driftT >= 1.2 ? 2 : b.driftT >= 0.6 ? 1 : 0; }

  private events(): void {
    const a = this.ctx.audio, mf = this.flags[this.myIdx] ?? 0;
    if (this.cd > 0) {
      const num = Math.max(1, Math.ceil((3 * this.cd) / Math.max(1, this.cd0)));
      if (num !== this.cdShown) { this.cdShown = num; a.sfx('countdown', { volume: 0.6, pitch: 0.9 + (3 - num) * 0.08 }); this.ctx.haptics(10); }
    } else if (this.cdShown !== 0) { this.cdShown = 0; this.goT = 1; a.sfx('go', { volume: 0.7 }); this.ctx.haptics([30, 30, 60]); }
    if (this.goT > 0) this.goT -= 1 / 60;
    if (this.myIdx < 0) return;
    const item = (mf >> 5) & 3;
    if (item && !this.lastItem) { a.sfx('powerup', { volume: 0.6 }); this.ctx.haptics(12); }
    this.lastItem = item;
    const spin = !!(mf & 8);
    if (spin && !this.lastSpin) { a.sfx('hit', { volume: 0.8 }); a.sfx('buzz', { volume: 0.3, pitch: 0.8 }); this.ctx.haptics([60, 30, 90]); this.shake = this.reduced ? 0 : 0.35; }
    this.lastSpin = spin;
    const boost = !!(mf & 2);
    if (boost && !this.lastBoost && !(this.me && this.me.driftT === 0 && this.me.boostT > 0.3)) a.sfx('whoosh', { volume: 0.5 });
    this.lastBoost = boost;
    const lap = Math.floor((this.dist[this.myIdx] ?? 0) / this.tr.len) + 1;
    if (lap > this.lastLap && this.lastLap > 0 && lap <= this.laps) { a.sfx('coin', { volume: 0.6 }); this.ctx.haptics([15, 25, 15]); }
    this.lastLap = Math.max(this.lastLap, lap);
    if ((mf & 16) && !this.finishShown) { this.finishShown = true; a.sfx('win'); this.ctx.haptics([30, 40, 30, 40, 100]); }
    a.setIntensity(Math.min(1, 0.2 + (this.raceT / Math.max(20, this.ctx.durationSec)) * 0.8));
  }

  // ------------------------------------------------------------------ drawing: world
  private drawTrack(g: CanvasRenderingContext2D, tr: Track, vx0: number, vx1: number, vy0: number, vy1: number): void {
    const def = TRACKS[tr.idx];
    g.lineJoin = 'round'; g.lineCap = 'butt';
    // decor first (below the track)
    for (const d of this.decor) {
      if (d.x < vx0 || d.x > vx1 || d.y < vy0 || d.y > vy1) continue;
      g.font = `${d.s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
      g.fillText(d.e, d.x, d.y);
    }
    g.setLineDash([]);
    g.strokeStyle = '#BF9355'; g.lineWidth = 2 * (tr.hw + GRASS + 16); g.stroke(this.path);              // barrier base
    g.strokeStyle = this.hc ? '#fff' : '#F1D6A8'; g.lineWidth = 2 * (tr.hw + GRASS + 16); g.setLineDash([22, 26]); g.stroke(this.path); g.setLineDash([]);
    g.strokeStyle = def.grass; g.lineWidth = 2 * (tr.hw + GRASS); g.stroke(this.path);                  // slow grass strip
    g.strokeStyle = '#e23b3b'; g.lineWidth = 2 * (tr.hw + 16); g.stroke(this.path);                     // kerbs
    g.strokeStyle = '#ffffff'; g.setLineDash([26, 26]); g.stroke(this.path); g.setLineDash([]);
    g.strokeStyle = this.hc ? ROAD[tr.idx] : '#D8CBB8'; g.lineWidth = 2 * tr.hw; g.stroke(this.path);                        // asphalt
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 4; g.setLineDash([30, 44]); g.stroke(this.path); g.setLineDash([]);
    // start / finish line
    const p = pointAt(tr, 0);
    g.save(); g.translate(p.x, p.y); g.rotate(p.a);
    const cols = 10, cw = (2 * tr.hw) / cols;
    for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) { g.fillStyle = (r + c) & 1 ? '#111' : '#fff'; g.fillRect(-14 + r * 14, -tr.hw + c * cw, 14, cw); }
    g.restore();
  }

  private drawPickups(g: CanvasRenderingContext2D, vx0: number, vx1: number, vy0: number, vy1: number): void {
    const t = this.time;
    this.boxes.forEach((b, i) => {
      if (b.x < vx0 || b.x > vx1 || b.y < vy0 || b.y > vy1) return;
      const active = !!((this.boxMask >> i) & 1);
      g.save(); g.translate(b.x, b.y); g.rotate(t * (active ? 1.5 : 0.3) + i);
      g.globalAlpha = active ? 1 : 0.25;
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#1a1030'; g.lineWidth = 4; g.beginPath(); g.roundRect(-19, -19, 38, 38, 8); g.fill(); g.stroke();
      g.rotate(-(t * (active ? 1.5 : 0.3) + i)); g.fillStyle = '#1a1030'; g.font = `900 26px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 2);
      g.restore();
    });
    g.font = `30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
    for (let i = 0; i + 1 < this.bananas.length; i += 2) { const x = this.bananas[i], y = this.bananas[i + 1]; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; g.fillText('🍌', x, y); }
  }

  private drawKart(g: CanvasRenderingContext2D, x: number, y: number, a: number, i: number, f: number, isMe: boolean): void {
    const p = this.ctx.players[i]; if (!p) return;
    const spin = !!(f & 8), boost = !!(f & 2), shield = !!(f & 4), drift = !!(f & 1), fin = !!(f & 16);
    g.save(); g.translate(x, y); g.rotate(a);
    // boost flame
    if (boost) { g.fillStyle = Math.floor(this.time * 30) & 1 ? '#ffd23f' : '#ff7a1a'; g.beginPath(); g.moveTo(-22, -7); g.lineTo(-44 - Math.random() * 10, 0); g.lineTo(-22, 7); g.closePath(); g.fill(); }
    // wheels
    g.fillStyle = '#15121f';
    for (const [wx, wy] of [[-14, -15], [-14, 11], [12, -15], [12, 11]]) g.fillRect(wx, wy, 11, 5);
    // chassis
    g.fillStyle = p.color; g.strokeStyle = '#0b0320'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-22, -12, 44, 24, 8); g.fill(); g.stroke();
    // colour-blind pattern on the hood
    g.save(); g.beginPath(); g.roundRect(-22, -12, 44, 24, 8); g.clip(); g.fillStyle = 'rgba(255,255,255,.75)'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
    const pat = i & 3;
    if (pat === 1) { g.fillRect(-22, -2, 44, 4); }
    else if (pat === 2) { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-10 + k * 9, k & 1 ? -6 : 6, 2.6, 0, 7); g.fill(); } }
    else if (pat === 3) { for (let k = 0; k < 5; k++) g.fillRect(-20 + k * 9, (k & 1) ? -12 : 0, 5, 12); }
    g.restore();
    // nose
    g.fillStyle = '#0b0320'; g.fillRect(16, -5, 6, 10);
    g.restore();
    // cockpit with emoji, upright
    g.save(); g.translate(x, y);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.strokeStyle = '#0b0320'; g.lineWidth = 2.5; g.stroke();
    drawFace(g, p, 0, 1, 18);
    if (isMe) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = 0.55 + 0.35 * Math.sin(this.time * 8); g.beginPath(); g.arc(0, 0, 28, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (shield) { g.strokeStyle = '#7fe0ff'; g.fillStyle = 'rgba(127,224,255,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 30 + Math.sin(this.time * 9) * 2, 0, 7); g.fill(); g.stroke(); g.font = `14px ${FONT}`; g.fillStyle = '#000'; g.fillText('🛡️', 0, -34); }
    if (spin) { g.font = `18px ${FONT}`; g.fillText('💫', 0, -32); }
    if (fin) { g.font = `16px ${FONT}`; g.fillText('🏁', 0, -32); }
    g.restore();
    // drift sparks
    if (drift) {
      const lv = (f >> 7) & 3, c = lv ? SPARK[lv] : '#dddddd';
      for (let k = 0; k < (this.lowQ ? 1 : 2); k++) this.parts.length < 160 && this.parts.push({ x: x - Math.cos(a) * 20 + (k ? -Math.sin(a) : Math.sin(a)) * 12, y: y - Math.sin(a) * 20 + (k ? Math.cos(a) : -Math.cos(a)) * 12, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.3 + 0.1 * lv, c, r: 2.5 + lv });
    }
  }

  private burst(x: number, y: number, c: string, n: number): void { for (let k = 0; k < n && this.parts.length < 160; k++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 160; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4, c, r: 3 }); } }
  private updateParts(g: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life * 4); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ drawing: HUD
  private text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill = '#fff'): void { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, s, x, y, size, fill, '#0b0320', Math.max(100, g.canvas.clientWidth - 110)); }

  private drawHud(g: CanvasRenderingContext2D, W: number, H: number, me: Body | null): void {
    const big = document.documentElement.classList.contains('big');
    const mf = this.flags[this.myIdx] ?? 0;
    // mini-map (top-left)
    const tr = this.tr, mw = Math.min(110, W * 0.28), bw = tr.max[0] - tr.min[0], bh = tr.max[1] - tr.min[1], ms = Math.min((mw - 12) / bw, (mw * 0.72 - 12) / bh), mh = bh * ms + 12;
    const mx = 8, my = 8, cx0 = mx + 6 - tr.min[0] * ms + (mw - 12 - bw * ms) / 2, cy0 = my + 6 - tr.min[1] * ms;
    const mapImg = sprite('kar_02_minikarte');
    if (mapImg) g.drawImage(mapImg, mx, my, mw, mh); else { g.fillStyle = 'rgba(255,246,230,.85)'; g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.fill(); }
    g.strokeStyle = '#6B5A6E'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= tr.n; i += 3) { const j = i % tr.n; const px = cx0 + tr.x[j] * ms, py = cy0 + tr.y[j] * ms; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath(); g.stroke();
    const o = this.buf.out;
    for (let i = 0; i < this.n; i++) {
      const isMe = i === this.myIdx;
      const px = cx0 + (isMe && me && this.predict && !this.myFinished ? me.x : o[i * STRIDE]) * ms, py = cy0 + (isMe && me && this.predict && !this.myFinished ? me.y : o[i * STRIDE + 1]) * ms;
      this.shape(g, px, py, isMe ? 5 : 3.6, this.pColors[i], i);
      if (isMe) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, 7, 0, 7); g.stroke(); }
    }
    // place + lap (top centre-left)
    const ref = this.myIdx >= 0 && !this.ctx.isSpectator ? this.myIdx : Math.max(0, this.ranks.indexOf(0));
    const place = (this.ranks[ref] ?? 0) + 1, lap = Math.min(this.laps, Math.max(1, Math.floor((this.dist[ref] ?? 0) / this.tr.len) + 1));
    g.textAlign = 'left'; g.textBaseline = 'top';
    outlinedText(g, `${place}.`, mx + mw + 10, 6, big ? 48 : 40);
    g.font = `800 ${big ? 18 : 15}px ${FONT}`; g.fillStyle = '#fff'; g.strokeStyle = '#0b0320'; g.lineWidth = 4;
    const lt = `Runde ${lap}/${this.laps}`; g.strokeText(lt, mx + mw + 12, big ? 68 : 56); g.fillText(lt, mx + mw + 12, big ? 68 : 56);
    if (!this.ctx.isSpectator) {
      // item slot
      const item = (mf >> 5) & 3, ix = mx, iy = my + mh + 8, isz = 58;
      const slot = sprite('kar_01_item_feld');
      if (slot) g.drawImage(slot, ix, iy, isz + 18, isz); else { g.fillStyle = 'rgba(255,246,230,.85)'; g.beginPath(); g.roundRect(ix, iy, isz + 18, isz, 12); g.fill(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (item) { g.font = `30px ${FONT}`; g.fillStyle = '#000'; g.fillText(ITEM_EMOJI[item], ix + (isz + 18) / 2, iy + 22); g.font = `800 13px ${FONT}`; g.fillStyle = '#fff'; g.fillText(ITEM_NAMES[item], ix + (isz + 18) / 2, iy + 46); }
      else { g.font = `700 12px ${FONT}`; g.fillStyle = 'rgba(43,33,28,.55)'; g.fillText('kein Item', ix + (isz + 18) / 2, iy + isz / 2); }
    }
    // drift charge (bars, not only colour)
    if (me && me.driftOn) {
      const lv = this.driftLv(me);
      for (let k = 0; k < 3; k++) { g.fillStyle = k < lv ? SPARK[lv] : 'rgba(255,255,255,.25)'; g.fillRect(W / 2 - 40 + k * 28, H * 0.46 + 52, 24, 8); }
    }
    // countdown / go / finish / wrong way
    if (this.cd > 0) this.text(g, String(this.cdShown), (W - OVERLAY.right * 0.4) / 2, H * 0.3, 96, '#ffd23f');
    else if (this.goT > 0) this.text(g, 'LOS!', (W - OVERLAY.right * 0.4) / 2, H * 0.3, 80, '#7dff9a');
    if (this.myFinished) { this.text(g, 'Im Ziel!', (W - OVERLAY.right * 0.4) / 2, H * 0.3, 54, '#7dff9a'); this.text(g, `Platz ${place}`, (W - OVERLAY.right * 0.4) / 2, H * 0.3 + 48, 30); }
    if (me && this.cd <= 0 && !this.myFinished) {
      const t = this.tr, i = me.seg, along = me.vx * t.tx[i] + me.vy * t.ty[i];
      this.wrongT = along < -30 ? this.wrongT + 1 / 60 : 0;
      if (this.wrongT > 1) this.text(g, '↻ Falsche Richtung!', (W - OVERLAY.right * 0.4) / 2, H * 0.3, 28, '#ff7a8a');
    }
  }

  private shape(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, i: number): void {
    g.fillStyle = color; g.strokeStyle = '#0b0320'; g.lineWidth = 1.5; g.beginPath();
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
    this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
    this.root?.remove();
  }
}

const ctx_meta_controls = {
  kind: ['joystick', 'buttons', 'keys'] as ('joystick' | 'buttons' | 'keys')[],
  buttons: [{ id: 'drift', label: 'Drift' }, { id: 'item', label: 'Item' }],
  hint: '',
};
