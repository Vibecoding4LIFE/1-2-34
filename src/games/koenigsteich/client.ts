// Königsteich client: interpolated bodies, light prediction of the own body, zoom camera that follows the shrinking floe.
import { put, strip } from '../../ui/floors';
import { edges } from '../../ui/device';
import type { ControlLayout } from '../../core/game-api';
import { ArenaClient } from '../_arena/client-base';
import { dq, POS_Q, VEL_Q } from '../_arena/codec';
import { avatar, FONT, outlinedText } from '../_arena/draw';
import { OVERLAY } from '../../core/ranking';
import { InterpBuffer } from '../_arena/interp';
import { Predictor, World } from '../_arena/physics';
import { meta } from './meta';
import { ALIVE, DASH_CD, DASH_V, DASHING, FALLING, GHOST, R_BODY, STRIDE, ICE, dashDir, driveBody, GHOST_RANGE } from './logic';

interface Fx { x: number; y: number; t: number; kind: 0 | 1 | 2 }   // 0 splash ring, 1 dash puff, 2 gust

export class KoenigClient extends ArenaClient {
  private R = 20; private Rt = 20; private viewR = 30;
  private prevSt: number[] = [];
  private fx: Fx[] = [];
  private cdLocal = 0;
  private lastSpeed = 0;
  private seen = 0;
  private shake = 0;

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    this.prevSt = this.ctx.players.map(() => -1);
    return new InterpBuffer(this.ctx.players.length, STRIDE);
  }
  protected makePredictor(): Predictor | null {
    return this.myIdx < 0 ? null : new Predictor([], R_BODY, 1, ICE[this.ctx.difficulty - 1], 0.85, 1, 1);
  }
  protected drive(w: World, dt: number): void {
    const st = this.prevSt[this.myIdx];
    if (st === GHOST) driveBody(w, 0, this.stickX, this.stickY, dt, 36, 13);
    else driveBody(w, 0, this.stickX, this.stickY, dt);
  }
  protected predActive(): boolean { const st = this.prevSt[this.myIdx] & 3; return st === ALIVE || st === GHOST; }

  protected parse(s: unknown, into: Float64Array): number {
    const m = s as { k?: number; t?: number; r?: number; e?: number[] };
    if (!Array.isArray(m.e) || typeof m.k !== 'number' || m.e.length < this.buf.count * STRIDE) return -1;
    const e = m.e, n = this.buf.count;
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      into[o] = dq(e[o], POS_Q); into[o + 1] = dq(e[o + 1], POS_Q); into[o + 2] = dq(e[o + 2], VEL_Q); into[o + 3] = dq(e[o + 3], VEL_Q);
      into[o + 4] = e[o + 4]; into[o + 5] = e[o + 5] / 10;
    }
    this.Rt = dq(m.r ?? 0, POS_Q);
    if (!this.seen) { this.R = this.Rt; this.seen = 1; }
    // events from state edges (use the raw snapshot, not the delayed interpolation: good enough for sounds)
    for (let i = 0; i < n; i++) {
      const st = e[i * STRIDE + 4], pv = this.prevSt[i];
      if (pv >= 0) {
        if ((st & 3) === FALLING && (pv & 3) === ALIVE) this.onFall(i, into[i * STRIDE], into[i * STRIDE + 1]);
        if ((st & DASHING) && !(pv & DASHING) && i !== this.myIdx) { this.fx.push({ x: into[i * STRIDE], y: into[i * STRIDE + 1], t: 0, kind: 1 }); if (this.near(into, i)) this.ctx.audio.sfx('whoosh', { volume: 0.25, pitch: 1.2 }); }
      }
      this.prevSt[i] = st;
    }
    if (this.myIdx >= 0) {
      const o = this.myIdx * STRIDE, sp = Math.hypot(into[o + 2], into[o + 3]);
      if (sp - this.lastSpeed > 9 && (e[o + 4] & 3) === ALIVE) { this.ctx.audio.sfx('hit', { volume: 0.6 }); this.ctx.haptics(25); this.shake = this.reduced ? 0 : 0.2; }
      this.lastSpeed = sp;
      if (into[o + 5] > 0) this.cdLocal = into[o + 5]; else if (this.cdLocal > 0 && this.cdLocal < 0.2) this.cdLocal = 0;
    }
    return m.k;
  }

  private near(f: Float64Array, i: number): boolean {
    if (this.myIdx < 0) return true;
    const a = this.myIdx * STRIDE, b = i * STRIDE;
    return Math.hypot(f[a] - f[b], f[a + 1] - f[b + 1]) < 14;
  }

  private onFall(i: number, x: number, y: number): void {
    this.fx.push({ x, y, t: 0, kind: 0 });
    if (i === this.myIdx) { this.ctx.audio.sfx('splash', { volume: 0.9 }); this.ctx.audio.sfx('lose', { volume: 0.4 }); this.ctx.haptics([60, 40, 120]); }
    else this.ctx.audio.sfx('splash', { volume: 0.3, pitch: 1.2 });
  }

  protected onAction(): void {
    const me = this.myIdx, st = this.prevSt[me] & 3;
    if (me < 0) return;
    if (st === ALIVE && this.cdLocal <= 0 && this.pred) {
      const w = this.pred.w;
      const [ux, uy] = dashDir(this.stickX, this.stickY, w.vx[0], w.vy[0], w.x[0], w.y[0]);
      w.vx[0] += ux * DASH_V; w.vy[0] += uy * DASH_V; this.cdLocal = DASH_CD;
      this.ctx.audio.sfx('whoosh', { volume: 0.5 }); this.ctx.haptics(12);
      this.fx.push({ x: w.x[0], y: w.y[0], t: 0, kind: 1 });
    } else if (st === GHOST && this.cdLocal <= 0) {
      this.cdLocal = 3.5; this.ctx.audio.sfx('buzz', { volume: 0.3, pitch: 1.6 });
      if (this.pred) this.fx.push({ x: this.pred.x, y: this.pred.y, t: 0, kind: 2 });
    }
  }

  protected hudText(): string {
    const n = this.buf.count; let alive = 0;
    for (let i = 0; i < n; i++) if ((this.prevSt[i] & 3) === ALIVE) alive++;
    return `🧊 ${alive} auf dem Eis`;
  }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), n = this.buf.count;
    this.cdLocal = Math.max(0, this.cdLocal - dt);
    this.R += (this.Rt - this.R) * Math.min(1, dt * 4);
    // camera: zoom to the floe, keep a margin for ghosts
    const wantR = Math.max(this.R + 2.8, 8);
    this.viewR += (wantR - this.viewR) * Math.min(1, dt * 2.5);
    const s = Math.max(1, Math.min(26, Math.min(W, H - edges.t) / (2 * this.viewR))); // never negative while the page is still being laid out
    this.setView(0, 0, s, 0, W / 2, edges.t + (H - edges.t) / 2);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);

    // water
    const wg = g.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, '#8CCBEE'); wg.addColorStop(1, '#6FB4DE');
    g.fillStyle = wg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.1)'; for (let yy = 0; yy * 84 < H; yy++) for (let xx = 0; xx * 84 < W; xx++) if ((xx + yy) & 1) { g.beginPath(); g.moveTo(xx * 84, yy * 84); g.lineTo(xx * 84 + 84, yy * 84); g.lineTo(xx * 84, yy * 84 + 84); g.closePath(); g.fill(); }
    // fish swim past in the cold water
    if (!this.reduced) for (let k = 0; k < 5; k++) { const v = 26 + k * 7, L = W + 160, u = (this.time * v + k * 211) % L, back = k & 1, fx = back ? W + 80 - u : u - 80, fy = H * (0.2 + 0.17 * k) + Math.sin(this.time * 1.1 + k) * 12; g.save(); g.globalAlpha = 0.85; g.translate(fx, fy); g.scale(back ? -1 : 1, 1); strip(g, 'pc_fisch', 6, this.time * 8 + k, 0, 0, 40 + k * 4); g.restore(); }
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    const cx = this.px(0, 0), cy = this.py(0, 0), R = this.R * s;
    if (!document.documentElement.classList.contains('q-low')) {
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx, cy, R + (6 + ((this.time * 8 + k * 14) % 42)) * s * 0.35, 0, 6.2832); g.stroke(); }
    }
    // floe
    const gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.75, '#d5f1ff'); gr.addColorStop(1, '#A6DAF7');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.fill();
    g.strokeStyle = '#A6DAF7'; g.lineWidth = Math.max(3, s * 0.5); g.stroke();
    // cracks
    g.strokeStyle = 'rgba(90,150,190,.35)'; g.lineWidth = 1.5; g.beginPath();
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; g.moveTo(cx + Math.cos(a) * R * 0.15, cy + Math.sin(a) * R * 0.15); g.lineTo(cx + Math.cos(a + 0.2) * R * 0.55, cy + Math.sin(a + 0.2) * R * 0.55); g.lineTo(cx + Math.cos(a - 0.1) * R * 0.92, cy + Math.sin(a - 0.1) * R * 0.92); }
    g.stroke();
    if (!document.documentElement.classList.contains('hc')) { g.fillStyle = 'rgba(40,90,130,.25)'; g.beginPath(); g.ellipse(cx, cy + R * 0.1, R * 1.05, R * 1.03, 0, 0, 6.2832); g.fill(); put(g, 'pd_scholle', cx, cy + R * 0.02, R * 2.3 * 1.0); }
    // danger rim (dashed, not colour only)
    g.setLineDash([s * 0.9, s * 0.7]); g.strokeStyle = 'rgba(255,90,90,.75)'; g.lineWidth = Math.max(2, s * 0.22);
    g.beginPath(); g.arc(cx, cy, Math.max(2, R - s * 1.1), 0, 6.2832); g.stroke(); g.setLineDash([]);

    // bodies: ghosts first, then living, me on top
    const rad = R_BODY * s;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < n; i++) {
        const o = i * STRIDE, st = f[o + 4] | 0, kind = st & 3;
        const want = kind === GHOST ? 0 : i === this.myIdx ? 2 : 1;
        if (want !== pass) continue;
        const p = this.ctx.players[i];
        const x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]);
        if (kind === GHOST) {
          const bob = Math.sin(this.time * 3 + i) * 2;
          avatar(g, x, y + bob, rad * 0.9, p.color, i % 4, '👻', i === this.myIdx, this.time, 0.45);
        } else if (kind === FALLING) {
          const k = Math.max(0, 1 - this.fallProgress(i, o, f));
          avatar(g, x, y, rad * (0.35 + 0.65 * k), p.color, i % 4, p, false, this.time, 0.3 + 0.7 * k);
        } else {
          if (st & DASHING) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = rad * 0.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - f[o + 2] * s * 0.07, y - f[o + 3] * s * 0.07); g.stroke(); }
          avatar(g, x, y, rad, p.color, i % 4, p, i === this.myIdx, this.time);
          if (st & DASHING) { g.strokeStyle = '#FFD95E'; g.lineWidth = Math.max(2, rad * 0.2); g.beginPath(); g.arc(x, y, rad * 1.25, 0, 6.2832); g.stroke(); }
        }
        if (i === this.myIdx && kind !== FALLING) this.drawCd(x, y, rad, kind === GHOST);
      }
    }
    // effects
    for (let k = this.fx.length - 1; k >= 0; k--) {
      const e = this.fx[k]; e.t += dt;
      const life = e.kind === 0 ? 0.9 : 0.4;
      if (e.t > life) { this.fx.splice(k, 1); continue; }
      const u = e.t / life, x = this.px(e.x, e.y), y = this.py(e.x, e.y);
      g.globalAlpha = 1 - u;
      g.strokeStyle = e.kind === 2 ? '#B79BEA' : '#ffffff'; g.lineWidth = Math.max(2, s * 0.35 * (1 - u));
      g.beginPath(); g.arc(x, y, (e.kind === 0 ? 1.2 + u * 3.5 : e.kind === 2 ? GHOST_RANGE * u : 1 + u * 1.8) * s, 0, 6.2832); g.stroke();
      g.globalAlpha = 1;
    }
    g.restore();

    // overlay
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const me = this.myIdx;
    if (me >= 0) {
      const st = this.prevSt[me] & 3;
      if (st === GHOST) outlinedText(g, 'Eisgeist: 💨 pustet Gegner weg', (W - OVERLAY.right) / 2, edges.t + 18, 16, '#2B211C', '#FFF9EE', W - OVERLAY.right - 24);
      else if (st === FALLING) outlinedText(g, 'Platsch!', W / 2, H * 0.3, 40, '#FFD95E');
    }
    g.font = `16px ${FONT}`;
  }

  private fallProgress(i: number, o: number, f: Float64Array): number {
    // distance beyond the edge as a stand-in for sink progress
    const d = Math.hypot(f[o], f[o + 1]) - this.R;
    return Math.min(1, Math.max(0, d / 3));
  }

  private drawCd(x: number, y: number, rad: number, ghost: boolean): void {
    const g = this.g, max = ghost ? 3.5 : DASH_CD;
    const r = rad * 1.65;
    g.lineWidth = Math.max(3, rad * 0.22); g.lineCap = 'round';
    g.strokeStyle = 'rgba(11,3,32,.5)'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke();
    const ready = this.cdLocal <= 0;
    g.strokeStyle = ready ? '#A8E6BC' : '#FFD95E';
    g.beginPath(); g.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * (ready ? 1 : 1 - this.cdLocal / max)); g.stroke();
  }
}
