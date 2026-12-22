// Farbinsel client: folded islands with cliffs, water with little waves, a flag sign that calls the next island.
import { LINE } from '../_arena/blatt';
import type { ControlLayout } from '../../core/game-api';
import { edges } from '../../ui/device';
import { stand, put, strip } from '../../ui/floors';
import { GHOST, type LaufSnap } from '../_arena/lauf';
import { CREAM, INK, LaufClient } from '../_arena/lauf-client';
import type { World } from '../_arena/physics';
import { CALL, centre, hexA, keepOn, NOT, RUN, SIGN, SINK } from './logic';
import { meta } from './meta';

const TOP = ['#F285A8', '#FFB46E', '#8FDCA8', '#B79BEA', '#7DBDF0', '#FFD95E', '#FFF9EE'], SIDE = ['#C95E82', '#D98B45', '#5FB57C', '#8A6CC4', '#4E92C9', '#D9AE2E', '#D9C7A6'];
const NAME = ['Rosa', 'Orange', 'Grün', 'Lila', 'Blau', 'Gelb', 'Weiß'];

export class InselClient extends LaufClient {
  private a = 5; private p = RUN; private leftS = 0; private kind = 0; private mask = 0; private col = [0, 1, 2, 3, 4, 5, 6]; private size = 1; private dep = [0, 0, 0, 0, 0, 0, 0]; private tick = 0; private callT = 3;
  protected layout(): ControlLayout { return meta.controls; }
  protected setup(): void { this.a = hexA(this.ctx.players.length); }
  protected keepMine(w: World): void { if (this.mine() === GHOST) return; const [x, y] = keepOn(w.x[0], w.y[0], this.a); w.x[0] = x; w.y[0] = y; }
  protected extra(m: LaufSnap & Record<string, unknown>): void {
    const p = m.p as number, old = this.p; this.leftS = (m.l as number) / 100; this.kind = m.q as number; this.mask = m.m as number; this.size = (m.z as number) / 100; if (Array.isArray(m.c)) this.col = m.c as number[];
    this.cdMax = this.mine() === GHOST ? 3 : 1.6;
    if (p !== old) { this.p = p; if (p === CALL) { this.callT = this.leftS; this.tick = 0; this.ctx.audio.sfx('go', { volume: 0.7 }); this.ctx.haptics(25); } else if (p === SINK) { this.ctx.audio.sfx('splash', { volume: 0.6 }); this.shake = this.reduced ? 0 : 0.12; } else if (this.mine() !== GHOST) this.ctx.audio.sfx('unfold', { volume: 0.5 }); }
  }
  protected onHurt(i: number): void { if (i === this.myIdx) this.say(this.hearts[i] > 1 ? 'Platsch!' : 'Platsch! Letztes Herz!', 1.2); }
  protected hudText(): string { return this.mine() === GHOST ? 'Geist: Puste sie ins Wasser!' : ''; }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), a = this.a; this.leftS = Math.max(0, this.leftS - dt);
    this.fitView(0, 0.5, 3.5 * a + 1, 1.78 * a + 1.4, 0, 4, edges.b + 2, edges.t + 46); const s = this.vs;
    this.beginShake(dt); this.sea(g, W, H);
    const sinking = this.p === SINK, order = [0, 1, 2, 3, 4, 5, 6];
    for (const k of order) { const safe = (this.mask & (1 << k)) !== 0, want = sinking && !safe ? 1 : 0; this.dep[k] += (want - this.dep[k]) * Math.min(1, dt * (want ? 5 : 7)); }
    for (const k of order) this.island(g, k, s);
    this.people(dt, f, true); g.restore();
    this.sign(g, W); this.drawNote(dt, H - edges.b - 30);
  }
  private sea(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = '#9AD3F2'; g.fillRect(-20, -20, W + 40, H + 40); const q = 74;
    for (let y = 0; y * q < H; y++) for (let x = 0; x * q < W; x++) { g.fillStyle = (x + y) & 1 ? '#8CCBEE' : '#A9DBF6'; g.beginPath(); g.moveTo(x * q, y * q); g.lineTo((x + 1) * q, y * q); g.lineTo(x * q, (y + 1) * q); g.closePath(); g.fill(); }
    if (!this.reduced) for (let k = 0; k < 3; k++) { const u = (this.time * 0.3 + k * 0.37) % 1; if (u > 0.42) continue; const a = u / 0.42, x = k === 1 ? W * 0.9 : W * (0.12 + k * 0.38) + a * 60, y = k === 1 ? H * 0.34 : H - 14 - k * 4; g.save(); g.translate(x + a * 46, y - Math.sin(a * Math.PI) * 46); g.rotate((a - 0.5) * 2); strip(g, 'pc_fisch', 6, this.time * 14, 0, 0, 40); g.restore(); }
    g.strokeStyle = 'rgba(255,249,238,.75)'; g.lineWidth = 3; g.lineCap = 'round'; const t = this.reduced ? 0 : this.time;
    for (let i = 0; i < 16; i++) { const x = ((i * 157 + t * 14) % (W + 60)) - 30, y = 60 + ((i * 89) % Math.max(60, H - 70)); g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x, y - 6); g.lineTo(x + 11, y); g.stroke(); }
  }
  private hex(g: CanvasRenderingContext2D, x: number, y: number, r: number): void { g.beginPath(); for (let i = 0; i < 6; i++) { const q = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g.closePath(); }
  private island(g: CanvasRenderingContext2D, k: number, s: number): void {
    const d = this.dep[k], c = this.col[k]; if (d > 0.97) return;
    const safe = (this.mask & (1 << k)) !== 0, z = safe && this.p === SINK ? this.size : 1, [cx, cy] = centre(k, this.a), warn = this.p === CALL && this.leftS < 0.7 && !safe && !this.reduced ? Math.sin(this.time * 50 + k) * 2 : 0;
    const x = this.px(cx, cy) + warn, y = this.py(cx, cy) + d * 26, r = (this.a - 0.13) * s * z * (1 - d * 0.12), h = 13 * (1 - d);
    g.globalAlpha = 1 - d; g.lineJoin = 'round';
    if (!put(g, `pa_insel_${c}`, x, y + r * 0.13 * (1 - d), r * 2.17)) {
    g.fillStyle = SIDE[c]; this.hex(g, x, y + h, r); g.fill(); g.fillStyle = TOP[c]; this.hex(g, x, y, r); g.fill();
    g.save(); this.hex(g, x, y, r); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - r, y - r * 0.5); g.lineTo(x, y - r); g.lineTo(x + r * 0.87, y - r * 0.5); g.closePath(); g.fill(); g.fillStyle = 'rgba(80,40,40,.09)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 0.87, y - r * 0.5); g.lineTo(x + r * 0.87, y + r * 0.5); g.lineTo(x, y + r); g.closePath(); g.fill(); g.restore();
    }
    this.mark(g, c, x, y, r * 0.36, 'rgba(255,249,238,.85)', SIDE[c]);
    if (k === 0 || k === 6) stand(g, k ? 'busch_l' : 'farn', x + r * (k ? 0.6 : -0.6), y - r * 0.18, r * 0.36);
    g.globalAlpha = 1;
  }
  /** Seven signs, so that nobody needs to see the colours. */
  private mark(g: CanvasRenderingContext2D, c: number, x: number, y: number, r: number, fill: string, line: string): void {
    g.beginPath(); const P = (...q: number[]) => { for (let i = 0; i < q.length; i += 2) g.lineTo(x + q[i] * r, y + q[i + 1] * r); g.closePath(); };
    if (c === 0) P(0, 0.95, -1, -0.1, -0.85, -0.7, -0.4, -0.85, 0, -0.45, 0.4, -0.85, 0.85, -0.7, 1, -0.1);
    else if (c === 1) g.arc(x, y, r * 0.88, 0, 6.2832);
    else if (c === 2) P(0, -1, 0.98, 0.8, -0.98, 0.8);
    else if (c === 3) { g.arc(x, y, r * 0.95, 0.7, 5.58); g.quadraticCurveTo(x - r * 0.15, y, x + Math.cos(0.7) * r * 0.95, y + Math.sin(0.7) * r * 0.95); g.closePath(); }
    else if (c === 4) P(0, -1.05, 0.72, 0.25, 0.45, 0.85, -0.45, 0.85, -0.72, 0.25);
    else if (c === 5) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i & 1 ? 0.45 : 1.05; g.lineTo(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); }
    else P(-0.8, -0.8, 0.8, -0.8, 0.8, 0.8, -0.8, 0.8);
    g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = Math.max(2, r * 0.12); g.stroke();
  }
  /** The flag: what to look for, with a bar that runs out. */
  private sign(g: CanvasRenderingContext2D, W: number): void {
    if (this.p === RUN || !this.mask) return;
    const not = this.kind === NOT, list = [0, 1, 2, 3, 4, 5, 6].filter((k) => not !== ((this.mask & (1 << k)) !== 0)).map((k) => this.col[k]), secret = this.kind === SIGN;
    const word = this.p === SINK ? 'Festhalten!' : not ? `NICHT ${NAME[list[0]]}!` : secret ? 'Dieses Zeichen!' : list.map((c) => NAME[c]).join(' + ') + '!';
    g.font = '400 27px "Titan One", system-ui, sans-serif'; const bw = g.measureText(word).width + 40 + list.length * 44, x = W / 2 - bw / 2, y = edges.t + 2, h = 46;
    g.fillStyle = not ? '#F58E84' : CREAM; g.strokeStyle = LINE; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, bw, h, 13); g.fill(); g.stroke();
    list.forEach((c, i) => { const cx = x + 32 + i * 44, cy = y + h / 2 - 2; g.fillStyle = secret ? CREAM : TOP[c]; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(cx - 18, cy - 18, 36, 36, 9); g.fill(); g.stroke(); this.mark(g, c, cx, cy, 11, secret ? '#75595F' : CREAM, INK); if (not) { g.strokeStyle = LINE; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 17, cy + 17); g.lineTo(cx + 17, cy - 17); g.stroke(); } });
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = INK; g.font = '400 27px "Titan One", system-ui, sans-serif'; g.fillText(word, x + 18 + list.length * 44, y + h / 2);
    if (this.p === CALL) { const k = Math.min(1, this.leftS / Math.max(0.1, this.callT)); g.fillStyle = 'rgba(43,33,28,.2)'; g.beginPath(); g.roundRect(x + 8, y + h + 5, bw - 16, 9, 5); g.fill(); g.fillStyle = k < 0.35 ? '#F2685A' : '#4FA86C'; g.beginPath(); g.roundRect(x + 8, y + h + 5, Math.max(9, (bw - 16) * k), 9, 5); g.fill(); const q = Math.ceil(this.leftS / 0.5); if (q !== this.tick && this.leftS < 1.5) { this.tick = q; this.ctx.audio.sfx('tick', { volume: 0.4, pitch: 1.2 }); } }
    g.textAlign = 'center';
  }
}
