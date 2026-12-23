// Base class for the shared-world arena clients: canvas + resize, joystick/button input (quantised, throttled,
// reliable cumulative counters), snapshot interpolation, light prediction of the own avatar and a world->screen view
// with quarter-turn rotation (long rinks are drawn vertically on portrait phones). Contains no exports of GameModule.
import { edges } from '../../ui/device';
import type { ClientCtx, ClientGame, ControlLayout } from '../../core/game-api';
import { mountControls, type Controls } from '../../input';
import { quantStick } from './input';
import { InterpBuffer } from './interp';
import { Predictor, World } from './physics';
import { FONT, outlinedText } from './draw';

export abstract class ArenaClient implements ClientGame {
  protected ctx!: ClientCtx;
  protected root!: HTMLElement;
  protected g!: CanvasRenderingContext2D;
  protected cw: () => number = () => 1;
  protected ch: () => number = () => 1;
  protected buf!: InterpBuffer;
  protected pred: Predictor | null = null;
  protected myIdx = -1;
  protected reduced = false;
  protected time = 0;
  protected alive = true;
  protected got = false;
  protected tmp!: Float64Array;
  // view: screen = o + s * M * (world - c), M = [[a, b], [c, d]] (quarter turn)
  protected vs = 1; protected vox = 0; protected voy = 0; protected vcx = 0; protected vcy = 0;
  protected va = 1; protected vb = 0; protected vc = 0; protected vd = 1;
  // input
  protected stickX = 0; protected stickY = 0;        // world space, -1..1
  private sx = 0; private sy = 0;                    // last sent ints
  private rawX = 0; private rawY = 0;                // screen space
  /** Aiming stick: world direction while it is pulled. */
  protected aimX = 0; protected aimY = 0; protected aiming = false;
  private rawAX = 0; private rawAY = 0; private shotU = 0; private shotV = 0; private spent = false;
  protected counterA = 0;
  private lastSend = 0;
  private sendTimer = 0;
  private controls: Controls | null = null;
  private resizeCanvas: () => void = () => {};
  private timers: number[] = [];
  /** Test/debug counters. */
  stats = { snaps: 0, sends: 0 };

  protected abstract layout(): ControlLayout;
  protected abstract makeBuffer(): InterpBuffer;
  /** Decode the snapshot into `into` (entity records) and keep extras in fields. Return the host tick or -1 when junk. */
  protected abstract parse(s: unknown, into: Float64Array): number;
  protected abstract draw(dt: number, f: Float64Array): void;
  protected setup(): void { /* optional */ }
  protected makePredictor(): Predictor | null { return null; }
  /** Applies the player's input to the predictor body (same rule as the host). */
  protected drive(_w: World, _dt: number): void { /* optional */ }
  protected predActive(): boolean { return true; }
  protected onAction(): void { /* optional local feedback */ }
  protected hudText(): string { return ''; }
  hud(): string { return this.hudText(); }

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.reduced = document.documentElement.classList.contains('rm');
    this.root = document.createElement('div');
    this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;';
    el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root);
    this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    this.myIdx = ctx.isSpectator ? -1 : ctx.players.findIndex((p) => p.id === ctx.me);
    this.buf = this.makeBuffer();
    this.tmp = new Float64Array(this.buf.count * this.buf.stride);
    this.setup();
    this.pred = this.makePredictor();
    if (!ctx.isSpectator) {
      this.controls = mountControls(el, ctx, this.layout(), {
        onStick: (x, y) => { this.rawX = x; this.rawY = y; this.updateStick(); },
        onButton: (id, down) => { if (down && id === 'a') { this.shotU = this.shotV = 0; this.press(); } },
        onAim: (x, y, ph) => this.onAim(x, y, ph),
      });
    }
  }

  start(): void {
    // The stage animates in with a CSS transform: re-measure once it settled.
    for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms));
  }

  // ------------------------------------------------------------------ input
  /** Call when the view rotation changed so the stick keeps pointing the right way. */
  protected updateStick(): void {
    this.stickX = this.va * this.rawX + this.vc * this.rawY;
    this.stickY = this.vb * this.rawX + this.vd * this.rawY;
    if (this.aiming) this.updateAim();
    const [qx, qy] = quantStick(this.stickX, this.stickY);
    if (qx !== this.sx || qy !== this.sy) this.flush(false);
  }
  /** True = the aiming stick acts at once on touch, there is nothing to aim (catching). */
  protected actsAtOnce(): boolean { return false; }
  private onAim(x: number, y: number, ph: 'down' | 'move' | 'up'): void {
    if (ph === 'down') { this.spent = this.actsAtOnce(); this.aiming = false; this.rawAX = this.rawAY = 0; if (this.spent) { this.shotU = this.shotV = 0; this.press(); } return; }
    if (this.spent) { if (ph === 'up') this.spent = false; return; }
    if (ph === 'move') { this.rawAX = x; this.rawAY = y; this.updateAim(); return; }
    if (Number.isFinite(x)) { [this.shotU, this.shotV] = this.aiming ? quantStick(this.aimX, this.aimY) : [0, 0]; this.press(); }
    this.aiming = false; this.rawAX = this.rawAY = 0;
  }
  private updateAim(): void {
    const x = this.va * this.rawAX + this.vc * this.rawAY, y = this.vb * this.rawAX + this.vd * this.rawAY, l = Math.hypot(x, y);
    this.aiming = l > 0.25; if (this.aiming) { this.aimX = x / l; this.aimY = y / l; }
  }
  protected press(): void {
    if (!this.alive || this.ctx.isSpectator) return;
    this.counterA++;
    this.onAction();
    this.flush(true);
  }
  private flush(now: boolean): void {
    const t = performance.now();
    if (!now && t - this.lastSend < 66) {
      if (!this.sendTimer) this.sendTimer = window.setTimeout(() => { this.sendTimer = 0; if (this.alive) this.flush(true); }, 66 - (t - this.lastSend));
      return;
    }
    this.lastSend = t;
    const [qx, qy] = quantStick(this.stickX, this.stickY);
    this.sx = qx; this.sy = qy;
    this.stats.sends++;
    this.ctx.send(this.counterA > 0 ? this.shotU || this.shotV ? { x: qx, y: qy, a: this.counterA, u: this.shotU, v: this.shotV } : { x: qx, y: qy, a: this.counterA } : { x: qx, y: qy });
  }

  // ------------------------------------------------------------------ snapshots
  applySnapshot(snapshot: unknown): void {
    if (!snapshot || typeof snapshot !== 'object') return;
    const tick = this.parse(snapshot, this.tmp);
    if (tick < 0) return;
    const now = performance.now();
    this.got = true; this.stats.snaps++;
    this.buf.push(tick, this.tmp, now);
    if (this.pred && this.myIdx >= 0) {
      const s = this.buf.stride, o = this.myIdx * s;
      const age = Math.min(0.4, Math.max(0, this.buf.age(now) / 1000));
      const T = this.tmp;
      this.pred.setTarget(T[o] + T[o + 2] * age, T[o + 1] + T[o + 3] * age, T[o + 2], T[o + 3]);
    }
  }

  // ------------------------------------------------------------------ view
  /** screen = o + s*M*(w-c); rot = quarter turns clockwise (0..3). */
  protected setView(cx: number, cy: number, s: number, rot: number, ox = this.cw() / 2, oy = this.ch() / 2): void {
    const k = ((rot % 4) + 4) % 4;
    this.va = k === 0 ? 1 : k === 2 ? -1 : 0; this.vb = k === 1 ? -1 : k === 3 ? 1 : 0;
    this.vc = k === 1 ? 1 : k === 3 ? -1 : 0; this.vd = k === 0 ? 1 : k === 2 ? -1 : 0;
    this.vs = s; this.vcx = cx; this.vcy = cy; this.vox = ox; this.voy = oy;
    this.updateStick();
  }
  /** Fit a world rectangle (half sizes hw, hh around cx, cy) into the canvas. */
  protected fitView(cx: number, cy: number, hw: number, hh: number, rot: number, pad = 6, padBottom = pad, padTop = edges.t + 4): void {
    const odd = rot % 2 !== 0;
    const w = (odd ? hh : hw) * 2, h = (odd ? hw : hh) * 2;
    const aw = Math.max(10, this.cw() - pad * 2), ah = Math.max(10, this.ch() - padTop - padBottom);
    this.setView(cx, cy, Math.min(aw / w, ah / h), rot, this.cw() / 2, padTop + ah / 2);
  }
  protected px(x: number, y: number): number { return this.vox + this.vs * (this.va * (x - this.vcx) + this.vb * (y - this.vcy)); }
  protected py(x: number, y: number): number { return this.voy + this.vs * (this.vc * (x - this.vcx) + this.vd * (y - this.vcy)); }
  /** Screen-space vector (px/s for world units/s) of a world vector. */
  protected svx(vx: number, vy: number): number { return (this.va * vx + this.vb * vy) * this.vs; }
  protected svy(vx: number, vy: number): number { return (this.vc * vx + this.vd * vy) * this.vs; }
  /** Screen angle of a world angle. */
  protected sang(a: number): number {
    const dx = Math.cos(a), dy = Math.sin(a);
    return Math.atan2(this.vc * dx + this.vd * dy, this.va * dx + this.vb * dy);
  }
  protected beginWorld(): void {
    const g = this.g, s = this.vs;
    g.save();
    g.transform(s * this.va, s * this.vc, s * this.vb, s * this.vd,
      this.vox - s * (this.va * this.vcx + this.vb * this.vcy), this.voy - s * (this.vc * this.vcx + this.vd * this.vcy));
  }
  protected endWorld(): void { this.g.restore(); }

  // ------------------------------------------------------------------ frame
  render(dt: number): void {
    if (!this.alive) return;
    this.time += dt;
    const now = performance.now();
    if (!this.buf.ready || !this.buf.sample(now)) { this.drawWaiting(); return; }
    const f = this.buf.out;
    if (this.pred && this.myIdx >= 0) {
      this.pred.step(dt, (w, d) => this.drive(w, d));
      if (this.predActive()) { const o = this.myIdx * this.buf.stride; f[o] = this.pred.x; f[o + 1] = this.pred.y; f[o + 2] = this.pred.vx; f[o + 3] = this.pred.vy; }
    }
    this.draw(dt, f);
  }

  protected drawWaiting(): void {
    const g = this.g, W = this.cw(), H = this.ch();
    g.fillStyle = '#0b1530'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    outlinedText(g, 'Gleich geht’s los …', W / 2, H / 2, 22, '#fff', '#0b0320', W - 30);
    g.font = `16px ${FONT}`;
  }

  end(): void {
    this.alive = false;
    this.timers.forEach(clearTimeout);
    if (this.sendTimer) clearTimeout(this.sendTimer);
    this.controls?.destroy();
    this.root.remove();
  }
}
