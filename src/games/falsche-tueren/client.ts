// Falsche Türen client: a long paper corridor seen from above, the camera follows you to the right.
import { LINE } from '../_arena/blatt';
import type { ControlLayout } from '../../core/game-api';
import { edges } from '../../ui/device';
import { stand, put, sprite, flag } from '../../ui/floors';
import { drawFace } from '../../core/figure-canvas';
import { BODY, F_STUN, LAUF_STRIDE, tempo, type LaufSnap } from '../_arena/lauf';
import { CREAM, INK, LaufClient } from '../_arena/lauf-client';
import type { World } from '../_arena/physics';
import { doorsFor, halfH, laneH, OPEN_HALF, wallsFor, wallX } from './logic';
import { meta } from './meta';

const DOOR = ['#F285A8', '#7DBDF0', '#FFD95E', '#8FDCA8', '#B79BEA'];
export class TuerenClient extends LaufClient {
  private D = 4; private HH = 12; private K = 10; private open: number[] = []; private bad: number[] = []; private peek = -1; private done: number[] = []; private cam = 0; private swing = new Map<number, number>(); private wasStun = false; private place = 0;
  protected layout(): ControlLayout { return meta.controls; }
  protected setup(): void { const n = this.ctx.players.length; this.D = doorsFor(n); this.HH = halfH(n); this.K = wallsFor(this.ctx.durationSec * tempo(this.ctx.speed)); }
  private y(d: number): number { return -this.HH + laneH * (d + 0.5); }
  protected keepMine(w: World): void {
    const H = this.HH - BODY * 0.8; w.y[0] = Math.max(-H, Math.min(H, w.y[0]));
    for (let k = 0; k < this.K; k++) { const wx = wallX(k), d = Math.max(0, Math.min(this.D - 1, Math.floor((w.y[0] + this.HH) / laneH))); if (w.x[0] > wx - BODY * 0.8 && w.x[0] < wx && !((this.open[k] ?? 0) & (1 << d) && Math.abs(w.y[0] - this.y(d)) < OPEN_HALF)) w.x[0] = wx - BODY * 0.8; }
  }
  protected extra(m: LaufSnap & Record<string, unknown>): void {
    const o = m.o as number[], b = m.b as number[], q = m.q as number, d = m.d as number[]; if (!Array.isArray(o) || !Array.isArray(b) || !Array.isArray(d)) return;
    if (this.got) for (let k = 0; k < o.length; k++) { const x = this.px(wallX(k), 0); if (x < -50 || x > this.cw() + 50) continue; const no = o[k] & ~(this.open[k] ?? 0), nb = b[k] & ~(this.bad[k] ?? 0); for (let j = 0; j < this.D; j++) { if (no & (1 << j)) { this.scraps.burst(x, this.py(0, this.y(j)), this.reduced ? 5 : 16, [DOOR[j], CREAM], 220); this.ctx.audio.sfx('unfold', { volume: 0.5 }); } if (nb & (1 << j)) { this.floats.add(x - 30, this.py(0, this.y(j)) - 20, 'BONK!', '#F58E84'); this.ctx.audio.sfx('hit', { volume: 0.4 }); } } }
    this.open = o; this.bad = b; if (q >= 0 && q !== this.peek) this.ctx.audio.sfx('tick', { volume: 0.2, pitch: 1.8 }); this.peek = q;
    const me = this.myIdx; if (me >= 0) { const st = (m.e[me * LAUF_STRIDE + 4] & F_STUN) !== 0; if (st && !this.wasStun) { this.ctx.haptics([60, 30, 60]); this.shake = this.reduced ? 0 : 0.2; } this.wasStun = st; if (d[me] && !this.done[me] && this.got) { this.place = d.filter(Boolean).length; this.say(`Im Ziel! Platz ${this.place}`, 3, true); this.ctx.audio.sfx('win'); this.party(this.cw() / 2, this.ch() / 2); } }
    this.done = d;
  }
  protected hudText(): string { const me = this.myIdx; if (me < 0 || !this.got) return ''; const x = this.pred?.x ?? 0; let k = 0; while (k < this.K && x > wallX(k)) k++; return this.done[me] ? '' : `Wand ${Math.min(k + 1, this.K)} von ${this.K}`; }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), top = edges.t + 22, s = (H - top - edges.b - 6) / (2 * this.HH + 1.4), vw = W / s;
    let tx = this.myIdx >= 0 ? f[this.myIdx * LAUF_STRIDE] : 0; if (this.myIdx < 0) for (let i = 0; i < this.buf.count; i++) tx = Math.max(tx, f[i * LAUF_STRIDE]);
    const want = Math.max(vw / 2 - 1.5, Math.min(wallX(this.K) + 14 - vw / 2, tx + vw * 0.14)); this.cam = this.cam ? this.cam + (want - this.cam) * Math.min(1, dt * 6) : want;
    this.setView(this.cam, 0, s, 0, W / 2, top + (H - top - edges.b) / 2 + 3); this.beginShake(dt); this.floorOf(g, W, H, s);
    for (let k = 0; k < this.K; k++) if (Math.abs(wallX(k) - this.cam) < vw / 2 + 3) this.wall(g, k, s, dt);
    this.goal(g, s); this.people(dt, f, false); g.restore(); this.bar(g, W, f); this.drawNote(dt);
  }
  private floorOf(g: CanvasRenderingContext2D, W: number, H: number, s: number): void {
    g.fillStyle = '#CFE8C8'; g.fillRect(-20, -20, W + 40, H + 40); const y0 = this.py(0, -this.HH), y1 = this.py(0, this.HH), q = laneH;
    g.fillStyle = '#FCEBD2'; g.fillRect(-20, y0, W + 40, y1 - y0);
    const a = Math.floor((this.cam - W / s / 2) / q) - 1, b = a + Math.ceil(W / s / q) + 2;
    for (let i = a; i <= b; i++) for (let j = 0; j < this.D; j++) { const x = this.px(i * q, 0), y = y0 + j * q * s, z = q * s; g.fillStyle = (i + j) & 1 ? '#F8E0BE' : '#FFF3E0'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + z, y); g.lineTo(x, y + z); g.closePath(); g.fill(); }
    g.fillStyle = '#D9B27C'; g.fillRect(-20, y0 - 9, W + 40, 9); g.fillRect(-20, y1, W + 40, 9); g.fillStyle = INK; g.fillRect(-20, y0 - 11, W + 40, 2.5); g.fillRect(-20, y1 + 9, W + 40, 2.5);
    const sx = this.px(8, 0); g.strokeStyle = CREAM; g.lineWidth = 6; g.setLineDash([13, 9]); g.beginPath(); g.moveTo(sx, y0); g.lineTo(sx, y1); g.stroke(); g.setLineDash([]);
  }
  private wall(g: CanvasRenderingContext2D, k: number, s: number, dt: number): void {
    const x = this.px(wallX(k), 0), t = 1.5 * s, y0 = this.py(0, -this.HH), y1 = this.py(0, this.HH); g.lineJoin = 'round'; g.strokeStyle = LINE; g.lineWidth = 2.5;
    g.fillStyle = 'rgba(80,50,30,.18)'; g.fillRect(x + t * 0.5, y0, 7, y1 - y0);
    for (let j = 0; j <= this.D; j++) { const a = j === 0 ? y0 : this.py(0, this.y(j - 1) + OPEN_HALF), b = j === this.D ? y1 : this.py(0, this.y(j) - OPEN_HALF); g.fillStyle = 'rgba(90,55,40,.18)'; g.fillRect(x - t / 2 + 5, a + 4, t, b - a); if (!put(g, 'pa_wand', x, (a + b) / 2, t * 1.05, (b - a) * 1.02)) { g.fillStyle = '#D9B27C'; g.fillRect(x - t / 2, a, t, b - a); } }
    for (let j = 0; j < this.D; j++) {
      const bit = 1 << j, a = this.py(0, this.y(j) - OPEN_HALF), h = 2 * OPEN_HALF * s, c = (j + k * 2) % 5, op = (this.open[k] ?? 0) & bit, key = k * 8 + j;
      if (op) { const w = Math.min(1, (this.swing.get(key) ?? 0) + dt * (this.reduced ? 20 : 5)); this.swing.set(key, w); const e = 1 - (1 - w) * (1 - w); g.fillStyle = 'rgba(255,217,94,.32)'; g.beginPath(); g.moveTo(x - t, a); g.lineTo(x + 3.4 * s, a - 6); g.lineTo(x + 3.4 * s, a + h + 6); g.lineTo(x - t, a + h); g.closePath(); g.fill();
        for (const [py, q] of [[a, 1], [a + h, -1]] as const) { g.save(); g.translate(x, py); g.rotate(-q * e * 1.5); g.fillStyle = 'rgba(90,55,40,.2)'; g.fillRect(-t * 0.3 + 4, q > 0 ? 3 : -h / 2 + 3, t * 0.6, h / 2); const im = sprite(`pa_tuer_${c}`); if (im) g.drawImage(im, 0, q > 0 ? 0 : im.naturalHeight / 2, im.naturalWidth, im.naturalHeight / 2, -t * 0.42, q > 0 ? 0 : -h / 2, t * 0.84, h / 2); g.restore(); } continue; }
      const bad = (this.bad[k] ?? 0) & bit, shine = this.peek === key; if (shine) { g.fillStyle = 'rgba(255,217,94,.75)'; g.beginPath(); g.moveTo(x - t * 0.4, a + 2); g.lineTo(x - 2.6 * s, a - 5); g.lineTo(x - 2.6 * s, a + h + 5); g.lineTo(x - t * 0.4, a + h - 2); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(90,55,40,.2)'; g.fillRect(x - t * 0.62 + 5, a + 4, t * 1.24, h); if (!put(g, `pa_tuer_${c}`, x, a + h / 2, t * 1.38, h * 1.02)) { g.fillStyle = DOOR[c]; g.fillRect(x - t * 0.62, a, t * 1.24, h); }
      if (bad) { g.strokeStyle = CREAM; g.lineWidth = 7; g.beginPath(); g.moveTo(x - t * 0.42, a + h * 0.3); g.lineTo(x + t * 0.42, a + h * 0.7); g.moveTo(x + t * 0.42, a + h * 0.3); g.lineTo(x - t * 0.42, a + h * 0.7); g.stroke(); g.strokeStyle = LINE; g.lineWidth = 3; g.stroke(); g.lineWidth = 2.5; }
    }
  }
  private goal(g: CanvasRenderingContext2D, s: number): void {
    { const fx = this.px(wallX(this.K) + 2, 0); if (fx < this.cw() + 40) for (const q of [-1, 1]) flag(g, 'ziel', fx + 6, this.py(0, q * this.HH * 0.72) + 20, 58, this.reduced ? 0 : this.time + q); }
    const x = this.px(wallX(this.K) + 2, 0); if (x > this.cw() + 40) return; const y0 = this.py(0, -this.HH), h = 2 * this.HH * s, q = h / Math.round(h / 16);
    for (let i = 0; i < h / q - 0.01; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) & 1 ? INK : CREAM; g.fillRect(x + j * q, y0 + i * q, q, q); }
    for (let i = 0; i < 4; i++) stand(g, i & 1 ? 'blume' : 'busch_l', x + 4 * s + (i % 2) * 3.5 * s, y0 + (i + 0.8) * h / 4, 2.4 * s);
  }
  /** Everybody's way as heads on a thin strip. */
  private bar(g: CanvasRenderingContext2D, W: number, f: Float64Array): void {
    const x0 = edges.l + 120, w = W - edges.r - 230 - edges.l, y = edges.t + 9, L = wallX(this.K) + 2; g.fillStyle = CREAM; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.roundRect(x0, y - 5, w, 10, 5); g.fill(); g.stroke();
    for (let i = 0; i < this.buf.count; i++) if (i !== this.myIdx) drawFace(g, this.ctx.players[i], x0 + w * Math.min(1, f[i * LAUF_STRIDE] / L), y, 17); if (this.myIdx >= 0) drawFace(g, this.ctx.players[this.myIdx], x0 + w * Math.min(1, f[this.myIdx * LAUF_STRIDE] / L), y, 24);
  }
}
