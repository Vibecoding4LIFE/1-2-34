// Straße frei! client: lanes run from top to bottom, everybody hops to the right. Own steps are shown at once (prediction).
import { createSwipe } from '../../input';
import { edges } from '../../ui/device';
import { preload, put } from '../../ui/floors';
import { drawRunner, preloadRunner } from '../../ui/runner';
import { BlattClient, CREAM, GOLD, INK } from '../_arena/blatt';
import { AUTO, BUS, DX, DY, GRASS, LASTER, RAIL, RENNER, RIVER, ROAD, ROWS, SHIELD, STAR, Street, WING, type Lane } from './logic';

const PAINT = [['#F285A8', '#C95E82'], ['#7DBDF0', '#4E92C9'], ['#FFB46E', '#D98A3F'], ['#A8E6BC', '#5FB57C'], ['#B79BEA', '#8A6CC4']];
interface P { l: number; y: number; st: number; fl: number; dx: number; dy: number; hop: number; fx: number; fy: number; flat: number; face: number }
export class StrasseClient extends BlattClient {
  private street!: Street; private p: P[] = []; private pend: { s: number; n: number; t: number }[] = []; private seq = 0; private wc = 0; private rate = 1; private cam = -3; private camV = 0; private ca = -3; private taken = new Set<number>(); private pts: number[] = []; private bell = 0;
  protected setup(): void {
    this.street = new Street(this.ctx.seed, this.diff, this.ctx.speed); preloadRunner(); preload('auto_0', 'auto_1', 'auto_2', 'auto_3', 'auto_4', 'auto_5', 'kart_0', 'kart_4', 'baum_m', 'baum_r', 'busch_o', 'stein_o', 'blume_o', 'obj_08_stern', 'item_03_schild', 'obj_19_stoppuhr');
    if (this.me < 0) return; this.onEnd(createSwipe(this.canvas, { minDist: 18, maxMs: 900, onSwipe: (d) => this.step(d === 'right' ? 0 : d === 'left' ? 1 : d === 'up' ? 2 : 3), onTap: () => this.step(0) }));
    this.key((c, down) => { const s = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].indexOf(c), w = ['KeyD', 'KeyA', 'KeyW', 'KeyS'].indexOf(c), k = c === 'Space' ? 0 : Math.max(s, w); if (k < 0) return false; if (down) this.step(k); return true; });
  }
  hud(): string { return this.me >= 0 && this.got ? 'Wischen = 1 Schritt' : ''; }
  private step(s: number): void { const p = this.p[this.me]; if (!this.got || !p || p.st || this.pend.length > 2) return; this.pend.push({ s, n: ++this.seq, t: 0 }); this.ctx.send({ s, n: this.seq }); this.ctx.audio.sfx('jump', { volume: 0.3, pitch: 1 + Math.random() * 0.15 }); this.ctx.haptics(8); }
  /** Own place = place on the host plus the steps it has not seen yet. */
  private want(i: number): [number, number] { const p = this.p[i]; let l = p.l, y = p.y; if (i === this.me && !p.st) for (const q of this.pend) { const a = l + DX[q.s]; let b = y + DY[q.s]; if (this.street.get(Math.max(0, a)).t !== RIVER) b = Math.round(b); if (a >= 0 && b > -0.4 && b < ROWS - 0.6 && !this.street.solid(a, b)) { l = a; y = b; } } return [l, y]; }
  protected snap(m: Record<string, unknown>): void {
    const e = m.e as number[], a = this.ctx.audio; if (!Array.isArray(e) || e.length < this.n * 6) return; const w = (m.w as number) / 100; if (!this.got || Math.abs(w - this.wc) > 0.4) this.wc = w; else this.wc += (w - this.wc) * 0.15; if (m.r && this.rate === 1) { a.sfx('powerup', { pitch: 0.6 }); this.say('Der Verkehr schläft ein!', 1.6); } this.rate = m.r ? 0.3 : 1;
    const c = (m.c as number) / 20; if (!this.got) this.cam = this.ca = c; this.camV = c;
    for (let i = 0; i < this.n; i++) {
      const o = i * 6, l = e[o], y = e[o + 1] / 16; let p = this.p[i]; if (!p) { p = { l, y, st: 0, fl: 0, dx: l, dy: y, hop: 0, fx: l, fy: y, flat: 0, face: 1 }; this.p[i] = p; }
      if (e[o + 2] && !p.st) { const wet = this.street.get(p.l).t === RIVER; p.flat = 0.001; if (i === this.me) { a.sfx(wet ? 'splash' : 'hit'); this.ctx.haptics([80, 40, 80]); this.shake = this.reduced ? 0 : 0.28; this.say(p.l < c ? 'Zu langsam!' : wet ? 'Platsch!' : 'Plattgefahren!', 1.2); } else a.sfx('pop', { volume: 0.3, pitch: 0.7 }); this.scraps.burst(this.X(p.dx), this.Y(p.dy), this.reduced ? 4 : 14, wet ? ['#A6DAF7', CREAM] : [this.ctx.players[i].color, CREAM]); }
      if (!e[o + 2] && p.st) { p.dx = l; p.dy = y; p.fx = l; p.fy = y; p.flat = 0; }
      if ((p.fl & 2) && !(e[o + 4] & 2) && !e[o + 2]) { a.sfx('buzz', { volume: 0.4 }); this.scraps.burst(this.X(l), this.Y(y), 10, ['#7DBDF0', CREAM]); }
      if (i === this.me) { while (this.pend.length && this.pend[0].n <= e[o + 3]) this.pend.shift(); if (e[o + 2]) this.pend.length = 0; const s = e[o + 5]; if (this.pts.length && s - this.pts[i] >= 3) { this.floats.add(this.X(l), this.Y(y) - 40, `+${s - this.pts[i]}`, '#FFD95E'); a.sfx('coin', { volume: 0.7 }); this.ctx.haptics(15); } if ((e[o + 4] & 2) && !(p.fl & 2)) { a.sfx('powerup', { volume: 0.6 }); this.say('Schild!', 1); } }
      if (l - p.l > 2 && !p.st) a.sfx('whoosh', { volume: i === this.me ? 0.7 : 0.25 }); p.l = l; p.y = y; p.st = e[o + 2]; p.fl = e[o + 4]; this.pts[i] = e[o + 5];
    }
    this.taken = new Set(m.i as number[]);
  }
  private z = 40; private oy = 0;
  private X(l: number): number { return edges.l + (l - this.ca + 0.5) * this.z; }
  private Y(y: number): number { return this.oy + (y + 0.5) * this.z; }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    this.wc += dt * this.rate; this.pend.forEach((q) => (q.t += dt)); while (this.pend.length && this.pend[0].t > 1.2) this.pend.shift();
    const top = edges.t - 2; this.z = Math.max((H - top) / (ROWS + 0.5), (W - edges.l) / 21); this.oy = top + (H - top - this.z * ROWS) / 2; this.cam += (this.camV - this.cam) * Math.min(1, dt * 3); this.ca = this.cam; const z = this.z, a = Math.floor(this.cam - edges.l / z) - 1, b = a + Math.ceil(W / z) + 3;
    for (let l = a; l <= b; l++) this.lane(g, l, H, z);
    for (let l = a; l <= b; l++) if (l >= 0) this.things(g, l, z);
    // figures: from top to bottom
    const o = this.p.map((_, i) => i).sort((p, q) => this.p[p].dy - this.p[q].dy);
    for (const i of o) {
      const p = this.p[i], [l, y] = this.want(i); if (Math.abs(l - p.fx) + Math.abs(y - p.fy) > 0.6) { p.hop = 1; if (l !== p.fx) p.face = l > p.fx ? 1 : -1; } p.fx = l; p.fy = y;
      const k = Math.min(1, dt * (Math.abs(l - p.dx) > 2 ? 7 : 20)); p.dx += (l - p.dx) * k; p.dy += (y - p.dy) * k; p.hop = Math.max(0, p.hop - dt * 6); const x = this.X(p.dx), yy = this.Y(p.dy) + z * 0.34, u = z * 0.68;
      if (p.st) { p.flat = Math.min(1, p.flat + dt * 5); const wet = this.street.get(p.l).t === RIVER; g.save(); g.globalAlpha = wet ? 1 - p.flat : 0.9; g.translate(x, yy); g.scale(1 + p.flat * 0.5, 1 - p.flat * 0.8); drawRunner(g, this.ctx.players[i], 0, 0, u, 'sit', 0); g.restore(); continue; }
      const h = Math.sin(Math.min(1, p.hop) * Math.PI) * z * 0.4; g.fillStyle = 'rgba(40,25,30,.26)'; g.beginPath(); g.ellipse(x, yy, z * 0.3, z * 0.13, 0, 0, 6.2832); g.fill();
      if (i === this.me) { g.strokeStyle = CREAM; g.lineWidth = 4; g.beginPath(); g.ellipse(x, yy, z * 0.42, z * 0.2, 0, 0, 6.2832); g.stroke(); }
      g.save(); g.globalAlpha = p.fl & 1 ? 0.6 + 0.3 * Math.sin(this.time * 18) : 1; g.translate(x, yy - h); g.scale(p.face, 1); drawRunner(g, this.ctx.players[i], 0, 0, u, p.hop > 0.1 ? 'air' : 'stand', 0); g.restore();
      if (p.fl & 2) { g.strokeStyle = '#4E92C9'; g.fillStyle = 'rgba(166,218,247,.35)'; g.lineWidth = 3; g.beginPath(); for (let c = 0; c < 6; c++) g.lineTo(x + Math.cos(c * 1.0472) * z * 0.62, yy - h - z * 0.42 + Math.sin(c * 1.0472) * z * 0.72); g.closePath(); g.fill(); g.stroke(); }
      if (i === this.me) this.text('DU', x, yy - h - u * 1.72, 14);
    }
    // the pushing edge: a paper roller comes from the left
    const ex = Math.max(0, this.X(this.cam) - z * 0.5); g.fillStyle = 'rgba(245,142,132,.35)'; g.fillRect(-20, 0, ex + 20, H); g.fillStyle = '#F58E84'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - 14, -10); for (let y = -10; y < H + 30; y += 22) { g.lineTo(ex + 8, y + 11); g.lineTo(ex - 4, y + 22); } g.lineTo(ex - 14, H + 20); g.closePath(); g.fill(); g.stroke();
    if (this.rate < 1) { g.fillStyle = 'rgba(183,155,234,.16)'; g.fillRect(0, 0, W, H); }
  }
  private lane(g: CanvasRenderingContext2D, l: number, H: number, z: number): void {
    const x = this.X(l) - z / 2, q: Lane = l < 0 ? { t: GRASS, block: 255, item: 0 } as Lane : this.street.get(l), w = z + 0.7;
    if (q.t === GRASS) { g.fillStyle = l & 1 ? '#BFE8C4' : '#B2E0B8'; g.fillRect(x, 0, w, H); g.fillStyle = 'rgba(255,255,255,.2)'; for (let y = 0; y < ROWS; y += 2) { const yy = this.oy + (y + (l & 1)) * z; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.lineTo(x, yy + z); g.closePath(); g.fill(); } }
    else if (q.t === ROAD) { g.fillStyle = '#8F88A3'; g.fillRect(x, 0, w, H); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x, H * 0.7); g.closePath(); g.fill(); const nx = this.street.get(l + 1).t, pv = l > 0 ? this.street.get(l - 1).t : 0; g.fillStyle = CREAM; if (nx === ROAD) for (let y = -0.25; y < ROWS + 1; y++) g.fillRect(x + z - 2, this.oy + y * z, 4, z * 0.5); if (nx !== ROAD) g.fillRect(x + z - 5, 0, 3, H); if (pv !== ROAD) g.fillRect(x + 3, 0, 3, H); }
    else if (q.t === RIVER) { g.fillStyle = '#8CCBF0'; g.fillRect(x, 0, w, H); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2.5; for (let y = 0; y < 7; y++) { const yy = (((y * 1.4 * z + q.v * this.wc * z * 0.8) % (9.8 * z)) + 9.8 * z) % (9.8 * z); g.beginPath(); g.moveTo(x + z * 0.25, yy); g.lineTo(x + z * 0.42, yy + 6); g.lineTo(x + z * 0.6, yy); g.stroke(); } }
    else { g.fillStyle = '#E3CBA2'; g.fillRect(x, 0, w, H); g.fillStyle = '#A9784F'; for (let y = -0.4; y < ROWS + 1; y += 0.5) g.fillRect(x + z * 0.12, this.oy + y * z, z * 0.76, z * 0.18); g.fillStyle = '#75708A'; g.fillRect(x + z * 0.24, 0, 5, H); g.fillRect(x + z * 0.68, 0, 5, H); }
  }
  private things(g: CanvasRenderingContext2D, l: number, z: number): void {
    const q = this.street.get(l), x = this.X(l); if (q.t === GRASS) for (let r = 0; r < ROWS; r++) if (q.block & (1 << r)) { const y = this.Y(r), k = (l * 7 + r * 3) % 5; g.fillStyle = 'rgba(40,60,40,.22)'; g.beginPath(); g.ellipse(x + 2, y + z * 0.24, z * 0.44, z * 0.24, 0, 0, 6.2832); g.fill(); put(g, k < 2 ? 'baum_m' : k === 2 ? 'baum_r' : k === 3 ? 'busch_o' : 'stein_o', x, y, z * (k > 2 ? 0.86 : 1.02)); }
    if (q.item && !this.taken.has(l)) { const y = this.Y(q.row) + (this.reduced ? 0 : Math.sin(this.time * 3 + l) * 2.5); g.fillStyle = 'rgba(255,249,238,.75)'; g.strokeStyle = q.item === STAR ? GOLD : '#8A6CC4'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, z * 0.42, 0, 6.2832); g.fill(); g.stroke(); if (q.item === WING) { g.fillStyle = '#B79BEA'; g.strokeStyle = INK; g.lineWidth = 2; for (const s of [-0.24, 0.02]) { g.beginPath(); g.moveTo(x + s * z, y - z * 0.22); g.lineTo(x + (s + 0.24) * z, y); g.lineTo(x + s * z, y + z * 0.22); g.closePath(); g.fill(); g.stroke(); } } else put(g, q.item === STAR ? 'obj_08_stern' : q.item === SHIELD ? 'item_03_schild' : 'obj_19_stoppuhr', x, y, z * 0.62); }
    if (q.t === RAIL) { const w = this.street.warned(l, this.wc), on = w && Math.floor(this.time * 7) % 2 === 0; if (w && this.time > this.bell) { this.bell = this.time + 0.3; this.ctx.audio.sfx('tick', { volume: 0.3, pitch: 1.6 }); } for (const y of [this.oy + 12, this.oy + ROWS * z - 12]) { g.fillStyle = '#75595F'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(x - z * 0.46, y - 9, z * 0.92, 18, 6); g.fill(); g.stroke(); for (const s of [-1, 1]) { g.fillStyle = w && (s > 0) === on ? '#F2685A' : '#4B3A40'; g.beginPath(); g.arc(x + s * z * 0.22, y, 6, 0, 6.2832); g.fill(); g.stroke(); } } if (w) { g.fillStyle = 'rgba(242,104,90,.2)'; g.fillRect(x - z / 2, 0, z, this.ch()); } }
    if (q.t === GRASS) return; const up = q.v < 0;
    this.street.cars(l, this.wc).forEach((p, k) => { const y = this.Y(p); g.save(); g.translate(x, y); g.rotate(up ? -Math.PI / 2 : Math.PI / 2); this.vehicle(g, q, z, (l * 3 + k) % 5, k); g.restore(); });
  }
  /** Drawn driving to the right, `q.len` fields long. */
  private vehicle(g: CanvasRenderingContext2D, q: Lane, z: number, c: number, k: number): void {
    const L = q.len * z, w = z * 0.8, [hell, dunkel] = PAINT[c]; g.strokeStyle = INK; g.lineWidth = 2.2;
    const box = (x: number, y: number, a: number, b: number, col: string, r = 5) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); g.stroke(); };
    if (q.t === RIVER) { g.fillStyle = 'rgba(40,80,120,.25)'; g.fillRect(-L / 2 + 3, -w * 0.38, L, w * 0.95); box(-L / 2, -w * 0.45, L, w * 0.9, '#C48B64', 9); g.fillStyle = '#DDAA82'; g.fillRect(-L / 2 + 7, -w * 0.36, L - 14, w * 0.2); g.strokeStyle = '#8D5F45'; g.beginPath(); for (const s of [0.05, 0.28]) { g.moveTo(-L * 0.36, w * s); g.lineTo(L * 0.3, w * s); } g.stroke(); g.fillStyle = '#F0CBA2'; g.strokeStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * (L / 2 - 5), 0, 6, w * 0.43, 0, 0, 6.2832); g.fill(); g.stroke(); } return; }
    g.fillStyle = 'rgba(40,25,30,.25)'; g.beginPath(); g.roundRect(-L / 2 + 3, -w / 2 + 5, L, w, 8); g.fill();
    if (q.t === RAIL) { for (let i = 0; i < 4; i++) { const a = L / 4, x = -L / 2 + i * a; box(x + 2, -w * 0.52, a - 5, w * 1.04, i === 3 ? '#F58E84' : ['#FFD95E', '#A8E6BC', '#A6DAF7'][q.kind], 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 8, -w * 0.42, a - 18, w * 0.22); for (let j = 0; j < 4; j++) box(x + a * (0.14 + j * 0.2), -w * 0.1, a * 0.12, w * 0.3, '#5F6E8C', 2); } box(L / 2 - z * 0.7, -w * 0.3, z * 0.35, w * 0.6, '#5F6E8C', 4); return; }
    if (q.kind === AUTO) { put(g, `auto_${(c + k) % 6}`, 0, 0, L); return; }
    if (q.kind === RENNER) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); for (const s of [-0.3, 0, 0.3]) { g.moveTo(-L / 2 - 4, w * s); g.lineTo(-L / 2 - z * 0.7, w * s); } g.stroke(); put(g, c & 1 ? 'kart_4' : 'kart_0', 0, 0, L); return; }
    for (const s of [-1, 1]) for (const x of [-0.32, 0.3]) box(x * L - 6, s * w * 0.48 - 4, 14, 8, '#4B4458', 3);
    if (q.kind === LASTER) { box(-L / 2, -w / 2, L * 0.66, w, hell, 5); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-L / 2 + 3, -w / 2 + 3); g.lineTo(L * 0.14, -w / 2 + 3); g.lineTo(-L / 2 + 3, w * 0.35); g.closePath(); g.fill(); g.strokeStyle = dunkel; g.beginPath(); for (const s of [-0.3, -0.12, 0.06]) { g.moveTo(L * s, -w / 2 + 4); g.lineTo(L * s, w / 2 - 4); } g.stroke(); g.strokeStyle = INK; box(L * 0.19, -w * 0.44, L * 0.29, w * 0.88, CREAM, 7); box(L * 0.34, -w * 0.34, L * 0.08, w * 0.68, '#5F6E8C', 3); }
    else if (q.kind === BUS) { box(-L / 2, -w / 2, L, w, '#FFD95E', 8); box(-L * 0.42, -w * 0.3, L * 0.66, w * 0.6, '#FFEFB0', 5); g.fillStyle = '#F5C242'; for (let i = 0; i < 3; i++) g.fillRect(-L * 0.36 + i * L * 0.2, -w * 0.18, L * 0.12, w * 0.36); box(L * 0.31, -w * 0.4, L * 0.1, w * 0.8, '#5F6E8C', 4); }
    else { box(-L * 0.42, -w * 0.62, L * 0.36, w * 0.24, '#4B4458', 4); box(-L * 0.42, w * 0.38, L * 0.36, w * 0.24, '#4B4458', 4); box(-L * 0.1, -w * 0.22, L * 0.55, w * 0.44, '#A8E6BC', 6); box(-L * 0.42, -w * 0.38, L * 0.42, w * 0.76, '#5FB57C', 6); box(-L * 0.32, -w * 0.24, L * 0.22, w * 0.48, '#5F6E8C', 4); box(L * 0.2, -4, 8, 8, INK, 4); }
  }
}
