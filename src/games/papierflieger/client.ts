// Papierflieger client: local 60 Hz simulation (same code as the host), hold anywhere = climb, let go = dive. The others fly as see-through planes.
import { LINE } from '../_arena/blatt';
import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { drawFigure } from '../../core/figure-canvas';
import { DISPLAY, Floats, outlinedText, PARTY, Scraps } from '../_arena/draw';
import { preload, put, strip, flag } from '../../ui/floors';
import { cfgFor, DT, EV_GROUND, EV_LIFT, EV_RING, EV_STAR, EV_STORM, HZ, INVULN_T, makeCourse, MAX_ACTIONS, MIN_GAP, newSim, stepSim, STORM_R, TOP, V_MAX, type Cfg, type Item, type Sim } from './logic';

interface Other { x: number; y: number; tx: number; ty: number; f: number; tilt: number; init: boolean }
const INK = '#2B211C', CREAM = '#FFF9EE';
const shades = new Map<string, string>();
function shade(hex: string, f: number): string {
  const k = hex + f; let v = shades.get(k);
  if (!v) { const n = parseInt(hex.slice(1), 16) || 0; v = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1))).join(',')})`; shades.set(k, v); }
  return v;
}

export class FlyClient implements ClientGame {
  private ctx!: ClientCtx; private root!: HTMLElement; private g!: CanvasRenderingContext2D;
  private cw!: () => number; private ch!: () => number; private resizeCanvas: () => void = () => {};
  private timers: number[] = []; private offs: (() => void)[] = [];
  private alive = true; private reduced = false; private started = false;
  private items: Item[] = []; private cfg!: Cfg; private sim: Sim = newSim(); private used = new Set<number>();
  private acts: number[] = []; private held = false; private lastChange = -100; private lastSend = 0; private sent = 0;
  private t0 = 0; private time = 0; private me = -1; private others: Other[] = []; private place = 1; private end_ = 0;
  private chips = new Scraps(); private floats = new Floats(); private shake = 0; private tilt = 0; private note = { text: '', t: 0 };
  private trail: number[] = []; private combo = 0; private liftSnd = 0; private mile = 0; private touched = false;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx; this.reduced = document.documentElement.classList.contains('rm');
    this.cfg = cfgFor(ctx.speed); this.items = makeCourse(ctx.rng, ctx.difficulty); this.end_ = Math.round(ctx.durationSec * HZ);
    this.me = ctx.isSpectator ? -1 : ctx.players.findIndex((p) => p.id === ctx.me);
    this.others = ctx.players.map(() => ({ x: 0, y: 7, tx: 0, ty: 7, f: 0, tilt: 0, init: false }));
    this.root = document.createElement('div'); this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;'; el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root); this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    preload('obj_08_stern');
    if (this.me < 0) return;
    const c = cv.canvas; let pid = -1;
    const down = (e: PointerEvent) => { e.preventDefault(); pid = e.pointerId; this.held = this.touched = true; };
    const up = (e: PointerEvent) => { if (e.pointerId === pid) { pid = -1; this.held = false; } };
    const key = (e: KeyboardEvent) => { if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'KeyW') return; e.preventDefault(); if (!e.repeat) { this.held = e.type === 'keydown'; this.touched = true; } };
    const blur = () => { pid = -1; this.held = false; };
    c.addEventListener('pointerdown', down);
    for (const ev of ['pointerup', 'pointercancel'] as const) window.addEventListener(ev, up);
    window.addEventListener('keydown', key); window.addEventListener('keyup', key); window.addEventListener('blur', blur);
    this.offs.push(() => { c.removeEventListener('pointerdown', down); for (const ev of ['pointerup', 'pointercancel'] as const) window.removeEventListener(ev, up); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); window.removeEventListener('blur', blur); });
  }
  start(): void { this.started = true; this.t0 = this.ctx.now(); for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms)); }
  hud(): string { return this.me >= 0 ? `Platz ${this.place}/${this.ctx.players.length}` : ''; }

  // ------------------------------------------------------------------ simulation
  private advance(): void {
    const target = Math.min(this.end_, Math.floor(((this.ctx.now() - this.t0) / 1000) * HZ)), s = this.sim;
    for (let n = 0; s.tick < target && n < 300; n++) {
      const want = this.held ? 1 : 0;
      if (want !== Math.max(0, s.hold) && s.tick - this.lastChange >= MIN_GAP && this.acts.length < MAX_ACTIONS) {
        s.hold = want; this.lastChange = s.tick; this.acts.push(s.tick * 2 + want);
        if (want) this.ctx.audio.sfx('paper', { volume: 0.35, pitch: 1.2 });
      }
      const oi = s.oi, got = s.got, ev = stepSim(s, this.items, this.cfg);
      if (ev & (EV_STAR | EV_RING | EV_STORM)) { const now = s.got, sh = s.oi - oi; for (let b = 0; b < 30; b++) if (now & (1 << b) && !((got >>> (b + sh)) & 1)) this.used.add(s.oi + b); }
      if (ev) this.onEvent(ev);
    }
  }
  private sx = 0; private sy = 0;     // where the own plane was drawn last (for effects)
  private onEvent(ev: number): void {
    const a = this.ctx.audio, s = this.sim, few = this.reduced;
    if (ev & EV_STAR) { this.combo++; a.sfx('coin', { volume: 0.5, pitch: 1 + Math.min(8, this.combo) * 0.06 }); this.ctx.haptics(8); this.chips.fx('glitzer', this.sx, this.sy, 84); }
    if (ev & EV_RING) { a.sfx('powerup', { volume: 0.7 }); a.sfx('whoosh', { volume: 0.7, pitch: 1.2 }); this.ctx.haptics([15, 20, 40]); this.chips.fx('welle', this.sx, this.sy, 130); this.chips.burst(this.sx, this.sy, few ? 4 : 12, PARTY, 180); this.floats.add(this.sx + 20, this.sy - 34, 'Schub!', '#FFD95E'); }
    if (ev & EV_STORM) { this.combo = 0; a.sfx('hit', { volume: 0.8 }); a.sfx('buzz', { volume: 0.5, pitch: 0.8 }); this.ctx.haptics([50, 30, 80]); this.shake = few ? 0 : 0.4; this.note = { text: 'Durchgerüttelt!', t: 1 }; this.chips.fx('blitz', this.sx, this.sy, 70); this.chips.fx('rauch', this.sx, this.sy, 110); this.chips.burst(this.sx, this.sy, few ? 3 : 14, ['#B79BEA', '#FFD95E'], 200); }
    if (ev & EV_GROUND) { this.combo = 0; a.sfx('stamp', { volume: 0.7 }); this.ctx.haptics([30, 20, 30]); this.shake = few ? 0 : 0.2; this.chips.fx('rauch', this.sx, this.sy, 90); if (s.bumps === 1) this.note = { text: 'Nicht zu tief!', t: 1.2 }; }
    if (ev & EV_LIFT && this.time > this.liftSnd) { this.liftSnd = this.time + 0.9; a.sfx('unfold', { volume: 0.6, pitch: 1.3 }); }
  }
  private flush(): void {
    const now = performance.now(), fresh = this.acts.length !== this.sent;
    if (now - this.lastSend < (fresh ? 110 : 300)) return;
    this.lastSend = now; this.sent = this.acts.length; this.ctx.send({ a: this.acts, k: this.sim.tick });
  }
  applySnapshot(raw: unknown): void {
    const p = (raw as { p?: number[] })?.p; if (!Array.isArray(p)) return;
    let ahead = 0;
    this.others.forEach((o, i) => {
      const x = p[i * 3] / 10, y = p[i * 3 + 1] / 10; if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      o.tx = x; o.ty = y; o.f = p[i * 3 + 2]; if (!o.init) { o.x = x; o.y = y; o.init = true; }
      if (i !== this.me && x > this.sim.x) ahead++;
    });
    this.place = 1 + ahead;
  }

  // ------------------------------------------------------------------ rendering
  render(dt: number): void {
    if (!this.alive) return;
    dt = Math.min(dt, 0.05); this.time += dt;
    if (this.started && this.me >= 0) { this.advance(); this.flush(); }
    const g = this.g, W = this.cw(), H = this.ch(), s = this.sim, ground = 30 + edges.b;
    if (H < 120 || W < 120) return;                                           // the canvas has no size yet while the screen folds open
    const u = (H - ground - edges.t - 16) / TOP, gy = H - ground, px = edges.l + W * 0.24;
    const frac = this.started && s.tick < this.end_ ? Math.max(0, Math.min(1.5, ((this.ctx.now() - this.t0) / 1000) * HZ - s.tick)) * DT : 0;
    const lead = this.others.reduce((m, o) => (o.init && o.x > m ? o.x : m), 0), cam = this.me < 0 ? lead - 6 : s.x + s.vx * frac;
    const X = (x: number) => px + (x - cam) * u, Y = (y: number) => gy - y * u;
    const m100 = Math.floor(s.x / 100); if (m100 > this.mile) { this.mile = m100; this.floats.add(px + 40, Y(TOP * 0.72), `${m100 * 100} m`, '#FFD95E'); this.ctx.audio.sfx('score', { volume: 0.5 }); }
    this.ctx.audio.setIntensity(Math.min(1, s.vx / V_MAX));

    g.clearRect(0, 0, W, H);
    g.save();
    if (this.shake > 0) { this.shake -= dt; g.translate(Math.sin(this.time * 38) * this.shake * 16, Math.cos(this.time * 31) * this.shake * 12); }
    this.sky(g, W, H, gy, u, cam);
    this.hills(g, W, H, gy, u, cam);
    // far away: balloons drift slowly, wind socks stand on the hills
    for (let k = 0; k < 3; k++) { const L = W + 220, q = ((k * 331 - cam * u * 0.12 * (1 + k * 0.2)) % L + L) % L - 110; g.globalAlpha = 0.85; put(g, 'pc_ballon', q, H * (0.24 + k * 0.1) + (this.reduced ? 0 : Math.sin(this.time * 0.8 + k * 2) * 8), 30 + k * 8); g.globalAlpha = 1; }
    for (let k = 0; k < 2; k++) { const L = W + 260, q = ((k * 610 + 300 - cam * u * 0.6) % L + L) % L - 130; flag(g, 'windsack', q, gy + 4, 62, this.reduced ? 0 : this.time + k); }
    const x0 = cam - (px / u) - 9, x1 = cam + (W - px) / u + 3;
    for (let i = 0; i < this.items.length; i++) { const it = this.items[i]; if (it.x < x0) continue; if (it.x > x1) break; if (it.k === 3) this.updraft(g, X(it.x), it.w * u, gy, u); }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i]; if (it.x < x0) continue; if (it.x > x1) break;
      if (it.k === 0 && !this.used.has(i)) { const r = u * 0.95 * (this.reduced ? 1 : 1 + Math.sin(this.time * 5 + i) * 0.06); if (!strip(g, 'pa_stern', 8, this.reduced ? 0 : this.time * 5.5 + i * 3, X(it.x), Y(it.y), r * 1.9)) { g.fillStyle = '#FFD95E'; g.beginPath(); g.arc(X(it.x), Y(it.y), r * 0.6, 0, 7); g.fill(); } }
      else if (it.k === 1) this.ring(g, X(it.x), Y(it.y), u, false, this.used.has(i));
      else if (it.k === 2) this.storm(g, X(it.x), Y(it.y), u * (STORM_R + 0.15), i);
    }
    // the others
    this.others.forEach((o, i) => {
      if (!o.init || i === this.me) return;
      const vx = (o.tx - o.x) * 5, py = o.y; o.x += (this.cfg.cruise + vx) * dt * (this.started ? 1 : 0); if (Math.abs(o.tx - o.x) > 8) o.x = o.tx; o.y += (o.ty - o.y) * Math.min(1, dt * 7);
      o.tilt += (Math.max(-0.6, Math.min(0.6, (o.y - py) / Math.max(dt, 0.001) * 0.07)) - o.tilt) * Math.min(1, dt * 8);
      const x = X(o.x), y = Y(o.y), p = this.ctx.players[i];
      if (x > W - 14 && this.me >= 0) { g.globalAlpha = 0.9; drawFigure(g, p, W - 20 - edges.r, y, 12); g.globalAlpha = 1; return; } // already out of sight ahead: head on the edge
      if (x < -40) return;
      g.globalAlpha = this.me < 0 ? 1 : 0.78; this.plane(g, x, y, u * 0.95, -o.tilt, p.color, p, 0); g.globalAlpha = 1;
    });
    if (this.me >= 0) {
      this.tilt += (-s.nose * 0.55 - this.tilt) * Math.min(1, dt * 12);
      const y = Y(Math.max(0, Math.min(TOP, s.y + s.vy * frac))), wob = s.stun > 0 ? Math.sin(this.time * 16) * 0.3 : 0; this.sx = px; this.sy = y;
      this.trail.push(cam, s.y); if (this.trail.length > 56) this.trail.splice(0, 2);
      const n = this.trail.length / 2; g.fillStyle = s.boost > 0 ? '#FFD95E' : CREAM;
      for (let k = 0; k < n; k += 3) { const r = (k / n) * u * (s.boost > 0 ? 0.3 : 0.17); g.globalAlpha = (k / n) * 0.8; const tx = X(this.trail[k * 2]) - u * 0.9, ty = Y(this.trail[k * 2 + 1]); g.beginPath(); g.moveTo(tx - r, ty); g.lineTo(tx, ty - r); g.lineTo(tx + r, ty); g.lineTo(tx, ty + r); g.fill(); }
      g.globalAlpha = s.inv > 0 && s.inv < INVULN_T && Math.floor(this.time * 12) % 2 ? 0.55 : 1;
      const me = this.ctx.players[this.me]; this.plane(g, px, y, u * 1.2, this.tilt + wob, me.color, me, s.boost); g.globalAlpha = 1;
    }
    for (let i = 0; i < this.items.length; i++) { const it = this.items[i]; if (it.x < x0) continue; if (it.x > x1) break; if (it.k === 1) this.ring(g, X(it.x), Y(it.y), u, true, this.used.has(i)); }
    this.chips.draw(g, dt);
    g.restore();
    this.floats.draw(g, dt, 24);
    this.panel(g, dt, W, H);
  }

  private panel(g: CanvasRenderingContext2D, dt: number, W: number, H: number): void {
    g.textBaseline = 'middle'; g.textAlign = 'left';
    if (this.me >= 0) {
      const s = this.sim, x = edges.l + 14, y = edges.t + 20;
      outlinedText(g, `${Math.floor(s.x)} m`, x, y, 32, INK, CREAM);
      const w = 104, k = Math.min(1, (s.vx - 3) / (V_MAX - 3));                // speed: the bar that decides whether you can climb
      g.fillStyle = '#D9B27C'; g.beginPath(); g.roundRect(x - 2, y + 20, w + 4, 15, 7); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.roundRect(x - 2, y + 18, w + 4, 15, 7); g.fill();
      g.fillStyle = s.vx < 6 ? '#F58E84' : s.boost > 0 ? '#FFD95E' : '#7FCF97'; g.beginPath(); g.roundRect(x, y + 20, Math.max(8, w * k), 11, 5); g.fill();
      g.fillStyle = INK; g.font = `400 11px ${DISPLAY}`; g.fillText('Tempo', x + 6, y + 26);
    }
    g.textAlign = 'center';
    if (this.note.t > 0) { this.note.t -= dt; g.globalAlpha = Math.min(1, this.note.t * 3); outlinedText(g, this.note.text, W / 2, H * 0.3, 28, INK, CREAM, W * 0.7); g.globalAlpha = 1; }
    else if (this.me >= 0 && !this.touched) outlinedText(g, 'Halten = steigen, loslassen = Sturzflug', W / 2, H * 0.3, 26, INK, CREAM, W * 0.8);
  }

  /** Folded paper dart, nose to the right, the pilot's head looks out of the fold. */
  private plane(g: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string, who: Parameters<typeof drawFigure>[1], boost: number): void {
    const poly = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * r, p[i + 1] * r); g.closePath(); g.fill(); };
    g.save(); g.translate(x, y); g.rotate(rot);
    g.strokeStyle = CREAM; g.lineWidth = r * 0.26; g.lineJoin = 'round'; g.beginPath(); for (const [a, b] of [[1.55, 0.08], [-1.3, -0.62], [-1.02, 0], [-1.45, 0.42], [-0.9, 0.36], [-0.75, 0.78]]) g.lineTo(a * r, b * r); g.closePath(); g.stroke(); // paper edge: stands out from the sky
    if (boost > 0) { const f = 1 + Math.sin(this.time * 16) * 0.2; poly('#FFB46E', -1.1, -0.1, -2.1 * f, 0.12, -1.1, 0.34); poly('#FFD95E', -1.1, 0, -1.6 * f, 0.12, -1.1, 0.24); }
    poly(shade(color, 0.7), 1.55, 0.08, -1.05, 0.12, -0.75, 0.78);          // keel
    poly(shade(color, 0.86), 1.55, 0.08, -1.3, -0.62, -1.0, 0.02);          // far wing
    drawFigure(g, who, -0.2 * r, -0.52 * r, r * 0.6);
    poly(color, 1.55, 0.08, -1.45, 0.42, -1.0, 0.0, -0.2, -0.06);           // near wing
    poly(shade(color, 1.45), 1.55, 0.08, -1.0, 0.0, -0.2, -0.06);           // lit fold
    g.restore();
  }
  /** Paper ring seen from the side; back half first, front half over the planes. */
  private ring(g: CanvasRenderingContext2D, x: number, y: number, u: number, front: boolean, used: boolean): void {
    const ry = u * 2.1, rx = u * 0.85; g.globalAlpha = used ? 0.35 : 1;
    const N = 12, a0 = front ? -Math.PI / 2 : Math.PI / 2;                    // front = right half
    for (let i = 0; i < N; i++) {
      const a = a0 + (i / N) * Math.PI, b = a0 + ((i + 1) / N) * Math.PI, q = 0.78;
      g.fillStyle = i % 2 ? (front ? '#F285A8' : '#D46F90') : (front ? CREAM : '#EBC993');
      g.beginPath(); g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); g.lineTo(x + Math.cos(b) * rx, y + Math.sin(b) * ry); g.lineTo(x + Math.cos(b) * rx * q * 0.7, y + Math.sin(b) * ry * q); g.lineTo(x + Math.cos(a) * rx * q * 0.7, y + Math.sin(a) * ry * q); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
  /** Violet storm cloud out of folded facets with a yellow bolt: shape and sign warn, not only the colour. */
  private storm(g: CanvasRenderingContext2D, x: number, y: number, r: number, id: number): void {
    const bob = this.reduced ? 0 : Math.sin(this.time * 2 + id) * r * 0.05; g.save(); g.translate(x, y + bob);
    const poly = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * r, p[i + 1] * r); g.closePath(); g.fill(); };
    poly('#F5C242', 0.12, 0.35, -0.3, 0.95, 0, 0.92, -0.18, 1.4, 0.42, 0.78, 0.12, 0.8, 0.42, 0.35);
    poly('#8F78C4', -1.15, 0.1, -0.85, -0.5, -0.3, -0.95, 0.4, -0.9, 0.95, -0.45, 1.2, 0.12, 0.85, 0.6, -0.8, 0.6);
    poly('#B79BEA', -0.85, -0.5, -0.3, -0.95, 0.4, -0.9, 0.1, -0.15, -0.5, 0); poly('#A389DB', 0.4, -0.9, 0.95, -0.45, 1.2, 0.12, 0.1, -0.15); poly('#CDB9F2', -0.85, -0.5, -0.3, -0.95, -0.15, -0.45);
    poly('#7D67B3', -1.15, 0.1, -0.5, 0, 0.1, -0.15, 0.85, 0.6, -0.8, 0.6);
    g.fillStyle = INK; for (const e of [-0.32, 0.28]) { g.beginPath(); g.ellipse(e * r, 0.12 * r, 0.09 * r, 0.12 * r, 0, 0, 7); g.fill(); }
    g.strokeStyle = LINE; g.lineWidth = Math.max(2, r * 0.07); g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.5 * r, -0.12 * r); g.lineTo(-0.2 * r, 0); g.moveTo(0.46 * r, -0.12 * r); g.lineTo(0.16 * r, 0); g.stroke();
    g.restore();
  }
  /** Updraft: pale column with arrows that wander upwards. */
  private updraft(g: CanvasRenderingContext2D, x: number, w: number, gy: number, u: number): void {
    const gr = g.createLinearGradient(0, gy, 0, 0); gr.addColorStop(0, 'rgba(255,249,238,.75)'); gr.addColorStop(1, 'rgba(255,249,238,.12)');
    g.fillStyle = gr; g.fillRect(x, 0, w, gy);
    g.fillStyle = '#5FB97C'; const step = u * 2.6, off = this.reduced ? 0 : (this.time * u * 4) % step;
    for (let y = gy - off; y > -step; y -= step) for (const q of [0.3, 0.7]) { const cx = x + w * q, cy = y - (q > 0.5 ? step / 2 : 0), a = u * 0.5; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(cx, cy - a); g.lineTo(cx + a, cy + a * 0.3); g.lineTo(cx + a * 0.45, cy + a * 0.3); g.lineTo(cx, cy - a * 0.25); g.lineTo(cx - a * 0.45, cy + a * 0.3); g.lineTo(cx - a, cy + a * 0.3); g.closePath(); g.fill(); }
    g.globalAlpha = 1;
  }
  /** Sky folded from wide paper strips, a sun and slow clouds. Everything moves with the flight, nothing stands still behind it. */
  private sky(g: CanvasRenderingContext2D, W: number, H: number, gy: number, u: number, cam: number): void {
    const tones = ['#A6DAF7', '#B5E0F7', '#C6E7F6', '#D9EEF3', '#EDF4EC', '#FFF3DC'], n = tones.length, h = gy / n;
    g.fillStyle = tones[0]; g.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 1; i < n; i++) { g.fillStyle = tones[i]; const k = i & 1 ? 1 : -1; g.beginPath(); g.moveTo(-20, i * h + k * h * 0.35); g.lineTo(W * 0.5, i * h - k * h * 0.2); g.lineTo(W + 20, i * h + k * h * 0.3); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.fill(); }
    const sx = W * 0.8, sy = gy * 0.27, r = u * 1.15;
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + (this.reduced ? 0 : this.time * 0.05); g.fillStyle = i & 1 ? '#FFE99A' : '#FFF1BF'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * r * 1.45, sy + Math.sin(a) * r * 1.45); g.lineTo(sx + Math.cos(a + 0.5236) * r, sy + Math.sin(a + 0.5236) * r); g.fill(); }
    const step = 9 * u, off = cam * u * 0.1, n0 = Math.floor(off / step);
    for (let i = n0 - 1; i * step - off < W + step; i++) {
      const q = ((i * 7919) % 5 + 5) % 5, x = i * step - off + q * u * 0.7, y = gy * (0.12 + q * 0.11), s = u * (0.75 + q * 0.13);
      const poly = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(x + p[k] * s, y + p[k + 1] * s); g.closePath(); g.fill(); };
      poly('#FFF9EE', -2, 0.5, -1.3, -0.4, -0.4, -1, 0.6, -0.7, 1.4, -0.3, 2.1, 0.5); poly('#EAF1F3', -0.4, -1, 0.6, -0.7, 0.3, 0.5, -0.7, 0.5); poly('#DCE9EF', 1.4, -0.3, 2.1, 0.5, 0.3, 0.5);
    }
  }
  /** Two rows of folded hills (parallax) and the meadow. */
  private hills(g: CanvasRenderingContext2D, W: number, H: number, gy: number, u: number, cam: number): void {
    for (const [f, w, h, a, b] of [[0.18, 9, 3.4, '#C9D9F2', '#B5C9EA'], [0.42, 6.5, 2, '#BFE3C4', '#A6D3AE']] as const) {
      const ww = w * u, off = ((cam * u * f) % ww + ww) % ww, n0 = Math.floor((cam * u * f) / ww);
      for (let i = -1; i * ww - off < W + ww; i++) { const x = i * ww - off, k = Math.abs(n0 + i) % 3, hh = h * u * (0.75 + k * 0.16); g.fillStyle = a; g.beginPath(); g.moveTo(x - ww * 0.2, gy); g.lineTo(x + ww * 0.5, gy - hh); g.lineTo(x + ww * 0.56, gy); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x + ww * 0.5, gy - hh); g.lineTo(x + ww * 1.2, gy); g.lineTo(x + ww * 0.55, gy); g.fill(); }
    }
    g.fillStyle = '#C9E3A0'; g.fillRect(0, gy, W, H - gy); const s = u * 3, o = ((cam * u) % (s * 2) + s * 2) % (s * 2);
    g.fillStyle = '#B7D68C'; for (let x = -o; x < W + s; x += s * 2) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x + s, gy); g.lineTo(x + s * 0.5, H); g.lineTo(x - s * 0.5, H); g.fill(); }
    g.fillStyle = '#A8E6BC'; g.fillRect(0, gy - 3, W, 5);
  }
  end(): void { this.alive = false; this.timers.forEach(clearTimeout); this.offs.forEach((f) => f()); this.root.remove(); }
}
