// Was faltet sich da? client. The picture lies on a sheet of 4 x 4 fields that opens by flaps: 1 field, 2, 4, 8, 16.
import { edges } from '../../ui/device';
import { preload, sprite } from '../../ui/floors';
import { LINE, BlattClient, CREAM, INK } from '../_arena/blatt';
import { OPEN, openTime, plan, SHOW, STEPS, type Bild } from './logic';
import { THINGS } from './things';

const BG = ['#F9D9E2', '#DDF1FB', '#CDEFD8', '#FFEFB0', '#E6DBF8'];
export class FaltClient extends BlattClient {
  private bilder: Bild[] = []; private r = 0; private p = -1; private t = 0; private len = 10; private e: number[] = []; private g2: number[] = []; private mine = -1; private step = 0;
  protected setup(): void { this.bilder = plan(this.ctx.seed, this.ctx.durationSec, this.diff, this.ctx.speed); this.len = openTime(this.diff, this.ctx.speed); preload(...this.bilder.map((b) => THINGS[b.thing][0])); if (this.me < 0) return; this.finger((x, y) => { const b = this.hitBtn(x, y); if (b) this.choose(Number(b)); }); this.key((c, d) => { const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (k < 0) return false; if (d) this.choose(k); return true; }); }
  hud(): string { return this.got ? `Bild ${this.r + 1} von ${this.bilder.length}` : ''; }
  private choose(o: number): void { if (this.p !== OPEN || this.t < 0 || this.mine >= 0) return; this.mine = o; this.ctx.send({ r: this.r, o }); this.ctx.audio.sfx('stamp', { volume: 0.6 }); this.ctx.haptics(20); }
  protected snap(m: Record<string, unknown>): void {
    const r = m.r as number, p = m.p as number, e = m.e as number[], a = this.ctx.audio; if (!Array.isArray(e)) return; const t = (m.t as number) / 100; if (r !== this.r || this.p < 0) { this.r = r; this.mine = -1; this.step = 0; this.t = t; } if (Math.abs(t - this.t) > 0.35 || p !== this.p) this.t = t;
    if (p === OPEN && this.p === OPEN) e.forEach((v, i) => { if (v >= 0 && !((this.e[i] ?? -1) >= 0) && i !== this.me) a.sfx('tap', { volume: 0.25 }); }); this.g2 = m.g as number[];
    if (p !== this.p) { if (p === SHOW && this.p >= 0) { const g = this.g2[this.me] ?? 0; a.sfx(this.me < 0 || g > 0 ? 'score' : 'error', { volume: 0.7 }); if (g > 0) { this.ctx.haptics([25, 40, 60]); this.party(this.cw() * 0.27, this.ch() * 0.5); } } this.p = p; } this.e = e;
  }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    this.t += dt; const b = this.bilder[this.r], top = edges.t + 8, S = Math.min(H - top - edges.b - 24, W * 0.42), x0 = edges.l + (W * 0.5 - S) / 2, y0 = top + (H - top - edges.b - S) / 2 - 2, show = this.p === SHOW; this.folds(W, H, '#FBE2BE', '#F7D7AA', 84);
    this.sheet(g, b, x0, y0, S, show ? this.len : Math.max(0, this.t));
    // answers
    const bx = W * 0.52, bw = W - edges.r - bx - 14, gap = 12, bh = Math.min(66, (H - top - edges.b - 5 * gap - 6) / 4), by = top + (H - top - edges.b - 4 * (bh + gap)) / 2;
    b.options.forEach((o, k) => { const right = o === b.thing, y = by + k * (bh + gap), c = show ? (right ? ['#A8E6BC', '#5FB57C'] : this.mine === k ? ['#F9BDB6', '#D0695E'] : [CREAM, '#EBC993']) : this.mine === k ? ['#FFD95E', '#D9A92E'] : [CREAM, '#EBC993']; this.button(String(k), THINGS[o][1], bx, y, bw, bh, c[0], c[1], 24, show ? right || this.mine === k : this.t >= 0 && (this.mine < 0 || this.mine === k)); if (show && (right || this.mine === k)) this.tick(bx + 24, y + bh / 2, 9, right); if (show) { const who = this.e.map((v, i) => (v === k ? i : -1)).filter((i) => i >= 0); who.forEach((i, j) => this.face(i, bx + bw - 20 - j * Math.min(26, (bw * 0.5) / Math.max(1, who.length)), y + bh - 4, 26, i === this.me ? '#FFD95E' : CREAM)); } });
    if (!show) { if (this.t < 0) this.text('Was faltet sich da?', x0 + S / 2, y0 + S * 0.2, 26, CREAM, INK, S); this.e.forEach((v, i) => { if (v >= 0 && i !== this.me) this.face(i, x0 - 6, y0 + 14 + i * Math.min(28, S / this.n), 22, '#CDEFD8'); }); }
    else if (this.me >= 0) { const q = this.g2[this.me] ?? 0; this.text(q > 0 ? `+${q}` : this.mine < 0 ? 'Zu spät!' : q < 0 ? `Daneben! ${q}`.replace('-', '−') : 'Daneben!', x0 + S / 2, y0 + 30, 34); }
  }
  /** Which fields are open after `k` flaps: [x, y, w, h] in fields, plus the side the last flap opened to. */
  private rect(b: Bild, k: number): [number, number, number, number, number] { let x = b.cell % 4, y = b.cell >> 2, w = 1, h = 1, s = 0; for (let i = 0; i < k; i++) { const horiz = (i + b.turn) % 2 === 0; if (horiz) { const left = w === 1 ? x % 2 === 1 : x >= 2; s = left ? 0 : 1; if (left) x -= w; w *= 2; } else { const up = h === 1 ? y % 2 === 1 : y >= 2; s = up ? 2 : 3; if (up) y -= h; h *= 2; } } return [x, y, w, h, s]; }
  private sheet(g: CanvasRenderingContext2D, b: Bild, X: number, Y: number, S: number, t: number): void {
    const z = S / 4, per = this.len / (STEPS + 0.35), k = Math.min(STEPS, Math.floor(t / per)), u = k >= 1 ? Math.min(1, (t - k * per) / 0.55) : 1, old = this.rect(b, Math.max(0, k - 1)), now = this.rect(b, k); if (k > this.step) { this.step = k; this.ctx.audio.sfx('unfold', { volume: 0.55, pitch: 1.2 - k * 0.08 }); }
    g.fillStyle = 'rgba(120,80,40,.12)'; g.strokeStyle = 'rgba(120,80,40,.4)'; g.lineWidth = 2; g.setLineDash([6, 7]); g.beginPath(); g.roundRect(X, Y, S, S, 6); g.fill(); g.stroke(); g.setLineDash([]);
    this.part(g, b, X, Y, z, k === 0 || u >= 1 ? now : old); if (k > 0 && u < 1) {
      const e = 1 - (1 - u) ** 2, f = Math.cos((1 - e) * Math.PI), side = now[4], hor = side < 2, nx = side === 0 ? now[0] : side === 1 ? old[0] + old[2] : now[0], ny = side === 2 ? now[1] : side === 3 ? old[1] + old[3] : now[1], flap: [number, number, number, number, number] = [nx, ny, old[2], old[3], 0], ax = X + (side === 1 ? nx * z : (nx + old[2]) * z), ay = Y + (side === 3 ? ny * z : (ny + old[3]) * z);
      g.save(); g.translate(hor ? ax : 0, hor ? 0 : ay); g.scale(hor ? f : 1, hor ? 1 : f); g.translate(hor ? -ax : 0, hor ? 0 : -ay); if (f > 0) this.part(g, b, X, Y, z, flap); else { g.fillStyle = '#EBC993'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.rect(X + flap[0] * z, Y + flap[1] * z, flap[2] * z, flap[3] * z); g.fill(); g.stroke(); } g.restore(); }
  }
  private part(g: CanvasRenderingContext2D, b: Bild, X: number, Y: number, z: number, q: [number, number, number, number, number]): void {
    const x = X + q[0] * z, y = Y + q[1] * z, w = q[2] * z, h = q[3] * z, S = z * 4, im = sprite(THINGS[b.thing][0]); g.save(); g.fillStyle = 'rgba(80,50,30,.25)'; g.fillRect(x + 2, y + 6, w, h); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = BG[b.thing % 5]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + S, Y); g.lineTo(X, Y + S); g.closePath(); g.fill();
    if (im) { const f = (S * 0.88) / Math.max(im.width, im.height); g.drawImage(im, X + S / 2 - (im.width * f) / 2, Y + S / 2 - (im.height * f) / 2, im.width * f, im.height * f); } g.strokeStyle = 'rgba(80,50,30,.2)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(X + i * z, Y); g.lineTo(X + i * z, Y + S); g.moveTo(X, Y + i * z); g.lineTo(X + S, Y + i * z); } g.stroke(); g.restore(); g.strokeStyle = LINE; g.lineWidth = 2.5; g.strokeRect(x, y, w, h);
  }
}
