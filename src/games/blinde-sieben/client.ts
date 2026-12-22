// Blinde 7 Sekunden client: big paper clock, a sheet folds over it, press anywhere. The result is a time line with faces.
import { edges } from '../../ui/device';
import { drawRunner, preloadRunner } from '../../ui/runner';
import { LINE, BlattClient, CREAM, GOLD, INK } from '../_arena/blatt';
import { FALSE_BEAT, LEAVES, PARADE, plan, READY, RUN, SHOW, type Runde } from './logic';

const fmt = (ms: number): string => (ms / 1000).toFixed(2).replace('.', ',');
export class SiebenClient extends BlattClient {
  private rounds: Runde[] = []; private r = 0; private p = -1; private zero = 0; private e: number[] = []; private gain: number[] = []; private mine = -1; private showT = 0; private beat = 0; private cover = 0; private last = 9;
  protected setup(): void { this.rounds = plan(this.ctx.seed, this.ctx.durationSec, this.diff); preloadRunner(this.ctx.players); if (this.me < 0) return; this.finger(() => this.press()); this.key((c, d) => { if (c !== 'Space' && c !== 'Enter') return false; if (d) this.press(); return true; }); }
  hud(): string { return this.got ? `Runde ${this.r + 1} von ${this.rounds.length}` : ''; }
  private el(): number { return this.ctx.now() - this.zero; }
  private press(): void { const t = this.el(); if (!this.got || this.p === SHOW || t < 300 || this.mine >= 0 || t > (this.rounds[this.r].goal + 3) * 1000) return; this.mine = t; this.ctx.send({ r: this.r, t: Math.round(t) }); this.ctx.audio.sfx('stamp', { volume: 0.8 }); this.ctx.haptics(40); this.scraps.burst(this.cw() / 2, this.ch() * 0.8, this.reduced ? 5 : 18, [CREAM, '#FFD95E', '#F285A8']); }
  protected snap(m: Record<string, unknown>): void {
    const r = m.r as number, p = m.p as number, e = m.e as number[], a = this.ctx.audio; if (!Array.isArray(e)) return; if (r !== this.r || this.p < 0) { this.r = r; this.mine = -1; this.cover = 0; this.last = 9; this.beat = 0; }
    this.zero = m.z as number; if (p === RUN && this.e.length) e.forEach((v, i) => { if (v >= 0 && this.e[i] < 0 && i !== this.me) a.sfx('tap', { volume: 0.25 }); });
    if (p !== this.p) { if (p === SHOW) { this.showT = 0; a.sfx('unfold', { volume: 0.7 }); } if (p === READY) a.sfx('flip', { volume: 0.5 }); this.p = p; } this.e = e; this.gain = m.g as number[];
    if (p === SHOW && this.me >= 0) this.mine = e[this.me];
  }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    const q = this.rounds[this.r], t = this.el(), top = edges.t + 4, cx = W / 2, run = this.p !== SHOW && t >= 0; this.folds(W, H, '#D8CCF3', '#CDBEEE', 90); if (this.p === SHOW) { this.result(dt, g, W, H, top, q); return; }
    const k = Math.ceil(-t / 1000); if (t < 0 && k !== this.last && k <= 2) { this.last = k; this.ctx.audio.sfx('countdown', { volume: 0.5 }); } if (run && this.last !== 0) { this.last = 0; this.ctx.audio.sfx('go', { volume: 0.7 }); }
    const hidden = run && t > q.hide * 1000; if (hidden && this.cover === 0) this.ctx.audio.sfx('fold', { volume: 0.7 }); this.cover = hidden ? Math.min(1, this.cover + dt * 2.6) : 0;
    if (run && !hidden && Math.floor(t / 1000) > this.beat) { this.beat++; this.ctx.audio.sfx('tick', { volume: 0.45 }); } if (hidden && q.trick === FALSE_BEAT && t / 1000 > this.beat) { this.beat = t / 1000 + 0.62 + 0.36 * Math.sin(t / 700); this.ctx.audio.sfx('tick', { volume: 0.5, pitch: 0.8 + Math.random() * 0.5 }); }
    if (hidden && q.trick === PARADE) this.ctx.players.forEach((p, i) => { const x = ((t * 0.12 * (1 + (i % 3) * 0.35) + i * 170) % (W + 160)) - 80; drawRunner(g, p, x, H - edges.b - 8, H * 0.15, 'run', t / 600 + i * 0.3); });
    // the sheet with the clock
    const w = Math.min(430, W * 0.56), h = Math.min(170, (H - top) * 0.42), x = cx - w / 2, y = top + (H - top) * 0.13; this.text(`Drück genau bei ${fmt(q.goal * 1000)}`, cx, top + (H - top) * 0.055 + 8, 26, CREAM, INK, W * 0.7); this.paper(x, y + 12, w, h, CREAM, 18, 8); if (this.cover < 0.55) this.plain(t < 0 ? (k > 2 ? 'Bereit?' : String(k)) : fmt(t), cx, y + 14 + h / 2, Math.min(92, h * 0.6), INK, w - 30);
    if (this.cover > 0) { const c = this.cover, s = c < 0.5 ? 1 - c * 2 : (c - 0.5) * 2; g.save(); g.beginPath(); g.roundRect(x - 4, y, w + 8, h + 26, 18); g.clip(); g.fillStyle = c < 0.5 ? '#EBC993' : '#B79BEA'; g.strokeStyle = LINE; g.lineWidth = 2.5; const hh = h * s; g.beginPath(); if (c < 0.5) g.rect(x, y + 12 - hh * 0.02, w, hh * 0.25); else g.roundRect(x, y + 12, w, hh, 18); g.fill(); g.stroke(); if (c >= 0.5) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x + w * 0.7, y + 12); g.lineTo(x, y + 12 + hh); g.closePath(); g.fill(); } g.restore(); if (c >= 1) { this.text('?', cx, y + 16 + h / 2, Math.min(110, h * 0.72)); } }
    if (hidden && q.trick === LEAVES) for (let i = 0; i < 26; i++) { const v = t * (0.07 + (i % 5) * 0.018), X = (i * 97 + Math.sin(t / 500 + i) * 40 + W) % W, Y = (v + i * 61) % (H + 60) - 30; g.save(); g.translate(X, Y); g.rotate(t / 400 + i); g.fillStyle = ['#A8E6BC', '#FFB46E', '#F285A8', '#A6DAF7'][i % 4]; g.strokeStyle = LINE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15, 0); g.lineTo(0, -9); g.lineTo(17, 0); g.lineTo(0, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    // big button, the whole screen counts
    const by = y + h + 38, bh = Math.max(56, Math.min(92, H - edges.b - by - 48)); if (this.me >= 0) { if (this.mine >= 0) this.label('Gedrückt! Mal sehen, wie genau …', cx, by + bh / 2, '#CDEFD8', 20); else this.button('go', run ? 'JETZT!' : 'Warte …', cx - 150, by, 300, bh, '#FFD95E', '#D9A92E', 36, true); }
    const d = this.e.map((v, i) => (v >= 0 || (i === this.me && this.mine >= 0) ? i : -1)).filter((i) => i >= 0), z = Math.min(34, (W * 0.8) / Math.max(1, this.n)); d.forEach((i, j) => this.face(i, cx + (j - (d.length - 1) / 2) * z, H - edges.b - 22, 26, '#CDEFD8'));
  }
  private result(dt: number, g: CanvasRenderingContext2D, W: number, H: number, top: number, q: Runde): void {
    this.showT += dt; const goal = q.goal * 1000, span = 2200, x0 = W / 2, sc = (W * 0.42) / span, y = top + (H - top) * 0.6, u = Math.min(1, this.showT / 0.9), ease = 1 - (1 - u) ** 3; const me = this.me, err = me >= 0 && this.mine >= 0 ? this.mine - goal : NaN;
    this.text(me < 0 ? `Ziel: ${fmt(goal)}` : Number.isNaN(err) ? 'Nicht gedrückt!' : `${fmt(this.mine)}`, W / 2, top + (H - top) * 0.14, 56); if (me >= 0) this.text(Number.isNaN(err) ? '+0' : Math.abs(err) <= 50 ? `Volltreffer! +${this.gain[me]}` : `${fmt(Math.abs(err))} s zu ${err < 0 ? 'früh' : 'spät'} · +${this.gain[me]}`, W / 2, top + (H - top) * 0.28, 24, CREAM, INK, W * 0.8);
    g.fillStyle = '#EBC993'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(W * 0.05, y + 4, W * 0.9, 16, 8); g.fill(); g.stroke(); for (let ms = -2000; ms <= 2000; ms += 500) { g.fillStyle = INK; g.fillRect(x0 + ms * sc - 1, y + 7, 2, 10); this.plain(fmt(goal + ms).slice(0, -1), x0 + ms * sc, y + 38, 16); }
    g.fillStyle = GOLD; g.beginPath(); g.roundRect(x0 - 50 * sc - 4, y - 4, 100 * sc + 8, 32, 6); g.fill(); g.stroke(); const order = this.e.map((_, i) => i).filter((i) => this.e[i] >= 0).sort((a, b) => Math.abs(this.e[a] - goal) - Math.abs(this.e[b] - goal)), used: [number, number][] = [], sub = top + (H - top) * 0.28 + 32, rows = Math.max(1, Math.floor((y - 24 - sub) / 31) + 1);
    for (const i of order.slice().reverse()) { const d = Math.max(-span, Math.min(span, this.e[i] - goal)) * ease, x = x0 + d * sc; let lv = 0, fx = x; const free = (X: number, l: number) => !used.some(([a, b]) => b === l && Math.abs(a - X) < 33); for (let k = 0; k < 40; k++) { lv = k % rows; const c = Math.floor(k / rows); fx = x + (c % 2 ? 1 : -1) * Math.ceil(c / 2) * 34; if (free(fx, lv)) break; } used.push([fx, lv]); const yy = y - 24 - lv * 31; g.strokeStyle = 'rgba(43,33,28,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, yy); g.lineTo(x, y + 4); g.stroke(); this.face(i, fx, yy, 27, i === me ? CREAM : i === order[0] ? GOLD : '#F1E6FB'); }
    if (order.length && this.showT > 0.9) this.label(`Am nächsten: ${this.name(order[0])} mit ${fmt(this.e[order[0]])}`, W / 2, H - edges.b - 26);
  }
}
