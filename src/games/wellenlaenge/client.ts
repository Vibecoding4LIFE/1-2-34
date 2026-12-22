// Auf einer Wellenlänge client: a half round dial, the pointer follows the finger from left to right anywhere on the screen.
import { edges } from '../../ui/device';
import { LINE, BlattClient, CREAM, INK } from '../_arena/blatt';
import { BANDS, CLUE, GUESS, roundsFor, SHOW } from './logic';
import { SCALES } from './scales';

const RING = ['#F5C242', '#FFB46E', '#F285A8', '#B79BEA'];
export class WelleClient extends BlattClient {
  private r = -1; private p = CLUE; private rest = 0; private giver = -1; private c = 0; private word = ''; private lock: number[] = []; private z = -1; private ideas: string[] = []; private others: number[] = []; private gain: number[] = []; private x = 50; private shown = 50; private mine = false; private open = 0; private grab = 0; private ask = 0; private sent = 0; private secret = { r: -1, z: 0, i: [] as string[] };
  protected setup(): void {
    if (this.me < 0) return; this.finger((x, y) => { const b = this.hitBtn(x, y); if (b) { this.tap(b); this.grab = -1; } else if (this.can()) { this.grab = x; } else this.grab = -1; }, (x) => { if (this.grab < 0 || !this.can()) return; const o = this.x; this.x = Math.max(0, Math.min(100, this.x + ((x - this.grab) / (this.cw() * 0.62)) * 100)); this.grab = x; if (Math.floor(o / 4) !== Math.floor(this.x / 4)) this.ctx.audio.sfx('tick', { volume: 0.18, pitch: 0.8 + this.x / 100 }); });
    this.key((c, d) => { if (c === 'ArrowLeft' || c === 'ArrowRight') { if (d && this.can()) this.x = Math.max(0, Math.min(100, this.x + (c === 'ArrowLeft' ? -3 : 3))); return true; } if (c === 'Enter' || c === 'Space') { if (d) this.tap(this.giver === this.me ? 'go' : 'lock'); return true; } return false; });
  }
  hud(): string { return this.got ? `Runde ${this.r + 1} von ${roundsFor(this.n, this.ctx.durationSec)}` : ''; }
  private can(): boolean { return this.got && this.me >= 0 && this.me !== this.giver && this.p !== SHOW && !this.mine; }
  private tap(b: string): void {
    const a = this.ctx.audio; if (this.giver === this.me && this.p === CLUE) { a.sfx('stamp'); this.ctx.haptics(20); this.ctx.send(b === 'go' ? { r: this.r, go: 1 } : { r: this.r, w: Number(b.slice(1)) }); } else if (b === 'lock' && this.can()) { if (this.p !== GUESS) return; this.mine = true; a.sfx('stamp'); this.ctx.haptics(25); this.ctx.send({ r: this.r, x: this.x, l: 1 }); }
  }
  protected event(e: Record<string, unknown>): void { if (typeof e.z === 'number' && typeof e.r === 'number') this.secret = { r: e.r, z: e.z, i: Array.isArray(e.i) ? (e.i as string[]) : [] }; }
  protected snap(m: Record<string, unknown>): void {
    const r = m.r as number, p = m.p as number, a = this.ctx.audio; if (!Array.isArray(m.l)) return; if (r !== this.r) { this.r = r; this.x = this.shown = 50; this.mine = false; this.open = 0; this.z = -1; a.sfx('flip', { volume: 0.6 }); this.giver = m.v as number; if (this.giver === this.me) this.ctx.haptics([40, 40, 80]); this.ask = this.time + 1; }
    this.c = m.c as number; this.word = m.w as string; this.rest = (m.u as number) / 10; (m.l as number[]).forEach((v, i) => { if (v && !this.lock[i] && i !== this.me) a.sfx('tap', { volume: 0.3 }); }); this.lock = m.l as number[]; this.gain = m.g as number[]; if (p === SHOW) { this.z = m.z as number; this.others = m.x as number[]; }
    if (p !== this.p) { this.p = p; if (p === GUESS) { a.sfx('go', { volume: 0.5 }); this.ctx.haptics(20); } if (p === SHOW) { this.open = 0; a.sfx('unfold', { volume: 0.8 }); this.later(900, () => { const g = this.gain[this.me] ?? 0; a.sfx(g >= 5 ? 'win' : g > 0 ? 'score' : 'lose', { volume: 0.6 }); if (g >= 5) { this.party(this.cw() / 2, this.ch() * 0.5); this.ctx.haptics([30, 40, 90]); } }); } }
  }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    this.rest = Math.max(0, this.rest - dt); const S = SCALES[this.c], give = this.giver === this.me, top = edges.t + 6, bot = H - edges.b, known = give && this.secret.r === this.r; if (give && !known && this.time > this.ask) { this.ask = this.time + 1.5; this.ctx.send({ r: this.r, q: 1 }); } if (known && this.p !== SHOW) this.ideas = this.secret.i;
    if (this.can() && this.time > this.sent && this.p === GUESS) { this.sent = this.time + 0.4; this.ctx.send({ r: this.r, x: Math.round(this.x * 10) / 10 }); }
    this.folds(W, H, '#CFEAF9', '#BFE2F6', 86); const R = Math.min(W * 0.31, (bot - top) * 0.66, (bot - top) * 0.94 - 100), cx = W / 2, cy = top + (bot - top) * 0.06 + R + 16, ang = (v: number) => Math.PI + (v / 100) * Math.PI, z = this.p === SHOW ? this.z : known ? this.secret.z : -1; this.open = z >= 0 ? Math.min(1, this.open + dt * 1.6) : 0;
    const wedge = (a: number, b: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, b); g.closePath(); g.fill(); };
    g.fillStyle = 'rgba(40,60,90,.2)'; g.beginPath(); g.arc(cx, cy + 7, R + 12, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#B79BEA'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R + 12, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); wedge(Math.PI, 2 * Math.PI, R, CREAM);
    for (let k = 0; k < 10; k++) if (k & 1) wedge(ang(k * 10), ang(k * 10 + 10), R, '#FBEFDC');
    if (z >= 0) { const B = BANDS[this.diff]; for (let k = 3; k >= 0; k--) { const w = B[k] * this.open; g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, Math.PI, 0); g.closePath(); g.clip(); wedge(ang(z - w), ang(z + w), R, RING[k]); g.restore(); } if (this.open > 0.7) [0, 1, 2, 3].forEach((k) => { for (const s of k ? [-1, 1] : [1]) { const v = z + (s * (B[k] + (k ? B[k - 1] : -B[0]))) / 2; if (v > 1 && v < 99) this.plain(String([5, 3, 2, 1][k]), cx + Math.cos(ang(v)) * R * 0.87, cy + Math.sin(ang(v)) * R * 0.87, k ? 16 : 18); } }); }
    g.strokeStyle = LINE; g.lineWidth = 2; for (let k = 0; k <= 20; k++) { const a = ang(k * 5), q = k % 5 ? 0.96 : 0.92; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * R * q, cy + Math.sin(a) * R * q); g.stroke(); }
    // names of both ends
    const lw = Math.max(110, W / 2 - R - 24 - edges.l), ly = cy - 52; this.paper(edges.l + 8, ly, lw - 6, 46, '#A6DAF7', 12, 5, '#4E92C9'); this.plain(`◀ ${S.l}`, edges.l + 5 + lw / 2, ly + 23, 21, INK, lw - 22); this.paper(W - edges.r - lw - 2, ly, lw - 6, 46, '#F9BDB6', 12, 5, '#D0695E'); this.plain(`${S.r} ▶`, W - edges.r - 5 - lw / 2, ly + 23, 21, INK, lw - 22);
    this.shown += (this.x - this.shown) * Math.min(1, dt * 18);
    const hand = (v: number, c: string, r: number, w: number) => { const a = ang(v); g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = c; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -w); g.lineTo(r - 12, -w * 0.5); g.lineTo(r, 0); g.lineTo(r - 12, w * 0.5); g.lineTo(0, w); g.closePath(); g.fill(); g.stroke(); g.restore(); };
    if (this.p === SHOW) { const o = this.others.map((_, i) => i).filter((i) => i !== this.giver).sort((a, b) => this.others[a] - this.others[b]); let l = -99, lv = 0; o.forEach((i) => { const v = this.others[i]; lv = v - l < 9 ? lv + 1 : 0; l = v; const r = R * (0.72 - 0.17 * (lv % 4)); hand(v, this.ctx.players[i].color, r - 14, 3); this.face(i, cx + Math.cos(ang(v)) * r, cy + Math.sin(ang(v)) * r, 28, i === this.me ? '#FFD95E' : CREAM); }); }
    else if (!give && this.me >= 0) hand(this.shown, this.mine ? '#7FCF97' : '#F2685A', R * 0.95, 8);
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 15, Math.PI, 0); g.closePath(); g.fill();
    // lower part: who says what, buttons
    const y = cy + 20, h = bot - y, gv = this.name(this.giver);
    if (this.p === CLUE) {
      if (give) { this.plain('Sag laut EIN Wort, das genau hierher passt!', cx, y + 8, 20, INK, W - 30); const w = Math.min(210, (W - 60) / 3), bh = Math.min(50, h - 34), by = y + 24; this.button('go', 'Gesagt!', cx - w * 1.5 - 12, by, w, bh, '#A8E6BC', '#5FB57C'); this.ideas.forEach((t, k) => this.button(`w${k}`, `Zeig: ${t}`, cx - w / 2 + k * (w + 12), by, w, bh, CREAM, '#EBC993', 18)); }
      else { this.plain(`${gv} sucht ein Wort …`, cx, y + 14, 22); this.plain('Hör gut zu und denk mit!', cx, y + 42, 17, '#75595F'); }
    } else if (this.p === GUESS) {
      const said = this.word ? `„${this.word}“` : give ? 'Alle suchen deine Stelle' : `Wo liegt das Wort von ${gv}?`; if (give || this.me < 0) { this.text(said, cx, y + 16, 28, CREAM, INK, W * 0.9); } else { this.text(said, this.mine ? cx : cx - W * 0.17, y + 26, 26, CREAM, INK, W * 0.52); if (!this.mine) this.button('lock', 'Fertig!', cx + W * 0.13, y + 4, Math.min(200, W * 0.26), Math.min(50, h - 14), '#A8E6BC', '#5FB57C'); }
      const col = Math.max(3, Math.floor(lw / 34)); this.lock.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).forEach((i, k) => this.face(i, edges.l + 26 + (k % col) * 34, ly - 24 - Math.floor(k / col) * 34, 24, '#CDEFD8'));
    } else { const q = this.gain[this.me] ?? 0; this.text(this.me < 0 ? `Punkte für ${gv}: ${this.gain[this.giver]}` : `${this.word ? `„${this.word}“ · ` : ''}+${q} ${q === 1 ? 'Punkt' : 'Punkte'}`, cx, y + 16, 28, CREAM, INK, W * 0.9); }
    if (this.p !== SHOW && this.rest < 8) this.text(String(Math.ceil(this.rest)), W - edges.r - 40, top + 56, 34);
  }
}
