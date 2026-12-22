// Keks-Ritzer client: a big cookie in a tin, the needle follows the finger with its offset, so the finger never hides the line.
import { edges } from '../../ui/device';
import { BlattClient, CREAM, GOLD, INK } from '../_arena/blatt';
import { forkRng } from '../../core/rng';
import { LIVES, Ritzer, TOL } from './logic';
import { plan, SAMPLES, SHAPES } from './shapes';

export class KeksClient extends BlattClient {
  private plan: number[] = []; private k = 0; private z!: Ritzer; private broken = 0; private e: number[] = []; private last: [number, number, number] | null = null; private sent = 0; private dirty = false; private pause = 0; private out = 0; private cracks: number[][] = []; private hold = false; private R = 130; private cx = 0; private cy = 0; private hiss = 0; private keys = new Set<string>();
  protected setup(): void {
    const r = forkRng(this.ctx.seed, 'kekse'); this.plan = plan((a) => r.shuffle(a)); this.fresh(); if (this.me < 0) return;
    this.finger((x, y) => { this.hold = true; this.last = [x, y, performance.now()]; }, (x, y) => { if (!this.last) return; const t = performance.now(); this.scratch((x - this.last[0]) / this.R, (y - this.last[1]) / this.R, Math.min(0.1, (t - this.last[2]) / 1000)); this.last = [x, y, t]; }, () => { this.hold = false; this.last = null; });
    this.key((c, d) => { if (!c.startsWith('Arrow')) return false; if (d) this.keys.add(c); else this.keys.delete(c); return true; });
  }
  private fresh(): void { this.z = new Ritzer(this.plan[Math.min(this.k, this.plan.length - 1)], this.diff); this.cracks = []; this.out = 0; }
  hud(): string { return this.got ? `Keks ${Math.min(this.k + 1, this.plan.length)} von ${this.plan.length}` : ''; }
  private scratch(dx: number, dy: number, dt: number): void {
    if (!this.got || this.pause > 0 || this.k >= this.plan.length || this.me < 0) return; const z = this.z, p0 = z.p, x = z.x, y = z.y, ev = z.move(dx, dy, dt), a = this.ctx.audio;
    if (z.p > p0) { this.dirty = true; if (this.time > this.hiss) { this.hiss = this.time + 0.09; a.sfx('paper', { volume: 0.18, pitch: 1.5 + z.heat }); this.scraps.burst(this.cx + z.x * this.R, this.cy + z.y * this.R, 2, ['#E3B778', '#C98F52'], 60, 20); } }
    if (ev === 'crack' || ev === 'broken') { this.addCrack(x, y); a.sfx(ev === 'broken' ? 'explode' : 'hit', { volume: 0.7 }); this.ctx.haptics(ev === 'broken' ? [90, 40, 120] : 60); this.shake = this.reduced ? 0 : 0.22; this.dirty = true; this.say(ev === 'broken' ? 'Zerbrochen! Neuer Keks' : z.cracks === LIVES - 1 ? 'Knacks! Letzte Chance' : 'Knacks!', 1, false, this.cy); this.last = null; if (ev === 'broken') { this.scraps.burst(this.cx, this.cy, this.reduced ? 10 : 50, ['#E3B778', '#C98F52', '#F3D3A0'], 260); this.pause = 1; this.broken++; this.push(true); } }
    if (ev === 'done') { this.push(true); a.sfx('win', { volume: 0.7 }); this.ctx.haptics([30, 40, 90]); this.say(z.cracks ? 'Geschafft!' : 'Perfekt!', 1.2, true); this.party(this.cx, this.cy); this.pause = 1.1; this.out = 0.001; this.last = null; }
  }
  private addCrack(x: number, y: number): void { const q = [x, y], a = Math.atan2(y, x) + (Math.random() - 0.5); let px = x, py = y; for (let i = 0; i < 6; i++) { const b = a + (i % 2 ? 0.6 : -0.6); px += Math.cos(b) * 0.2; py += Math.sin(b) * 0.2; if (Math.hypot(px, py) > 1.18) break; q.push(px, py); } this.cracks.push(q); }
  private push(now = false): void { if (!now && this.time < this.sent) return; this.sent = this.time + 0.2; this.dirty = false; const z = this.z; this.ctx.send(z.broken ? { k: this.k, p: 0, c: 0, b: this.broken } : { k: this.k, p: z.p, c: z.cracks, b: this.broken }); }
  protected snap(m: Record<string, unknown>): void {
    const e = m.e as number[]; if (!Array.isArray(e) || e.length < this.n * 5) return;
    for (let i = 0; i < this.n; i++) if (this.e.length && i !== this.me && e[i * 5] > this.e[i * 5]) { this.ctx.audio.sfx('coin', { volume: 0.3 }); if (this.note.t <= 0) this.say(`${this.name(i)} ist fertig!`, 1.2); }
    this.e = e.slice(); if (this.me < 0) { this.k = Math.max(...this.ctx.players.map((_, i) => e[i * 5])); if (this.z.shape !== this.plan[Math.min(this.k, 4)]) this.fresh(); }
    else if (e[this.me * 5] === this.k && this.z.done && this.pause <= 0) { this.push(true); } // the last message was too early for the host: again
  }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    const z = this.z, me = this.me; z.cool(dt); if (this.keys.size && this.pause <= 0) { const v = 0.75 * dt, k = this.keys; this.hold = true; this.scratch(((k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0)) * v, ((k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0)) * v, dt); }
    if (this.dirty) this.push(); if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { if (this.z.done) { this.k++; this.broken = 0; } if (this.k < this.plan.length) this.fresh(); } }
    this.folds(W, H, '#F9D9E2', '#F6CDD9', 78); const top = edges.t + 6, R = this.R = Math.min((H - top - edges.b - 14) / 2 / 1.24, W * 0.2), cx = this.cx = W / 2, cy = this.cy = top + (H - top - edges.b) / 2;
    // tin
    g.fillStyle = 'rgba(80,40,50,.2)'; g.beginPath(); g.arc(cx, cy + 7, R * 1.24, 0, 6.2832); g.fill(); g.fillStyle = '#A6DAF7'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R * 1.24, 0, 6.2832); g.fill(); g.stroke(); g.fillStyle = '#DDF1FB'; g.beginPath(); g.arc(cx, cy, R * 1.15, 0, 6.2832); g.fill();
    if (this.k >= this.plan.length) { this.text('Alle Kekse!', cx, cy - 12, 34); this.plain('Schau den anderen zu', cx, cy + 24, 18); } else { const s = this.pause > 0 && z.broken ? Math.max(0, this.pause) : 1; g.save(); g.translate(cx, cy); g.scale(0.6 + 0.4 * s, 0.6 + 0.4 * s); g.globalAlpha = z.broken ? s : 1; this.cookie(g, R, z, me >= 0); g.restore(); g.globalAlpha = 1; }
    if (me >= 0 && this.pause <= 0 && this.k < this.plan.length) this.needle(g, cx + z.x * R, cy + z.y * R, R, z);
    this.others(g, W, H, top, R); if (me >= 0 && this.time < 7 && z.p < 12 && this.pause <= 0) this.label('Zieh irgendwo: Die Nadel folgt', cx, H - edges.b - 22);
  }
  private path(g: CanvasRenderingContext2D, k: number, R: number, a: number, b: number): void { const q = SHAPES[k].pts; g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(q[i * 2] * R, q[i * 2 + 1] * R); }
  private cookie(g: CanvasRenderingContext2D, R: number, z: Ritzer, own: boolean): void {
    const edge = (r: number) => { g.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, q = r * (1 + (i % 2 ? 0.018 : -0.012)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
    g.fillStyle = '#B87B42'; edge(R * 1.1); g.save(); g.translate(0, 5); g.fill(); g.restore(); g.fillStyle = '#E3B778'; g.strokeStyle = INK; g.lineWidth = 2.5; edge(R * 1.1); g.fill(); g.stroke(); const bake = g.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.1); bake.addColorStop(0, 'rgba(184,115,51,0)'); bake.addColorStop(1, 'rgba(168,98,40,.6)'); g.fillStyle = bake; edge(R * 1.08); g.fill(); g.fillStyle = 'rgba(255,240,208,.5)'; g.beginPath(); g.moveTo(-R * 0.8, -R * 0.65); g.lineTo(R * 0.35, -R * 0.98); g.lineTo(-R * 0.9, R * 0.4); g.closePath(); g.fill();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = R * 1.02 * Math.sqrt((i + 0.6) / 26); g.fillStyle = i % 3 ? '#D09A5B' : '#F6DDB2'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 2.6 : 2, 0, 6.2832); g.fill(); }
    if (this.out > 0) { this.out = Math.min(1, this.out + 0.05); const s = 1 + this.out * 0.12; this.path(g, z.shape, R, 0, SAMPLES); g.fillStyle = '#A86B35'; g.fill(); g.save(); g.translate(0, -this.out * 10); g.scale(s, s); this.path(g, z.shape, R, 0, SAMPLES); g.closePath(); g.fillStyle = '#F6D79F'; g.strokeStyle = INK; g.lineWidth = 3; g.fill(); g.stroke(); g.save(); g.clip(); // icing and sprinkles as a reward
      const ice = ['#F9BDD0', '#CDEFD8', '#DDF1FB', '#E6DBF8', '#FFEFB0'][z.shape % 5]; g.scale(0.84, 0.84); this.path(g, z.shape, R, 0, SAMPLES); g.closePath(); g.fillStyle = ice; g.fill(); g.lineWidth = 1.5; g.stroke(); g.clip(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = R * Math.sqrt(i / 46); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(i * 1.7); g.fillStyle = ['#F2685A', '#B79BEA', '#FFB46E', '#4E92C9'][i % 4]; g.beginPath(); g.roundRect(-5, -2, 10, 4, 2); g.fill(); g.restore(); } g.restore(); g.restore(); return; }
    // allowed strip, line, scratched groove
    g.lineCap = g.lineJoin = 'round'; this.path(g, z.shape, R, 0, SAMPLES); if (own) { g.strokeStyle = 'rgba(255,249,238,.42)'; g.lineWidth = TOL[this.diff - 1] * R * 1.7; g.stroke(); } g.strokeStyle = '#8D5A2B'; g.lineWidth = 3; g.setLineDash([7, 8]); g.stroke(); g.setLineDash([]);
    if (own && z.p > 0) { this.path(g, z.shape, R, 0, z.p); g.strokeStyle = '#7A4A20'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#4E2E12'; g.lineWidth = 4; g.stroke(); }
    const q = SHAPES[z.shape].pts; g.fillStyle = '#7FCF97'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(q[0] * R, q[1] * R, 8, 0, 6.2832); g.fill(); g.stroke();
    if (own && z.p < SAMPLES - 14) { const i = Math.min(SAMPLES - 1, z.p + 12), a = Math.atan2(q[i * 2 + 3] - q[i * 2 - 1], q[i * 2 + 2] - q[i * 2 - 2]); g.save(); g.translate(q[i * 2] * R, q[i * 2 + 1] * R); g.rotate(a); g.fillStyle = CREAM; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -8); g.lineTo(-6, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    for (const c of this.cracks) for (const [col, w] of [['#F6DDB2', 6], [INK, 3]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < c.length; i += 2) g.lineTo(c[i] * R, c[i + 1] * R); g.stroke(); }
  }
  private needle(g: CanvasRenderingContext2D, x: number, y: number, R: number, z: Ritzer): void {
    const h = z.heat; if (h > 0.02) { g.strokeStyle = 'rgba(43,33,28,.35)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 25, 0, 6.2832); g.stroke(); g.strokeStyle = h > 0.65 ? '#F2685A' : GOLD; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 25, -1.571, -1.571 + h * 6.2832); g.stroke(); if (h > 0.6) this.text('Langsam!', x, y - 44, 18, CREAM, '#B3372B'); }
    const l = R * 0.72, d = this.hold ? 0 : 7; g.save(); g.translate(x + d, y - d); g.rotate(0.72); g.fillStyle = '#DCD7E4'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(-4, -l * 0.5); g.lineTo(4, -l * 0.5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#F285A8'; g.beginPath(); g.roundRect(-8, -l, 16, l * 0.52, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-4, -l + 6, 4, l * 0.36); g.restore();
  }
  /** What the others are doing: small cookies at both sides, live. */
  private others(g: CanvasRenderingContext2D, W: number, H: number, top: number, R: number): void {
    const L = this.ctx.players.map((_, i) => i).filter((i) => i !== this.me).sort((a, b) => (this.e[b * 5 + 4] ?? 0) - (this.e[a * 5 + 4] ?? 0)), room = W / 2 - R * 1.3 - edges.l, per = Math.ceil(L.length / 2), cols = per > 3 ? 2 : 1, rows = Math.ceil(per / cols), cw = Math.min(room / cols, 150), rh = Math.min(96, (H - top - edges.b - 6) / rows), r = Math.min(cw * 0.3, rh * 0.36);
    L.forEach((i, q) => { const side = q % 2, j = q >> 1, col = j % cols, row = Math.floor(j / cols), x = side ? W - edges.r - cw * (col + 0.5) - 4 : edges.l + cw * (col + 0.5) + 4, y = top + (H - top - edges.b) / 2 + (row - (rows - 1) / 2) * rh, k = this.e[i * 5] ?? 0, p = this.e[i * 5 + 1] ?? 0, c = this.e[i * 5 + 2] ?? 0; const s = this.plan[Math.min(k, this.plan.length - 1)];
      g.save(); g.translate(x + r * 0.25, y); g.fillStyle = '#E3B778'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fill(); g.stroke(); if (k < this.plan.length) { this.path(g, s, r * 0.82, 0, SAMPLES); g.strokeStyle = '#B87B42'; g.lineWidth = 1.5; g.stroke(); if (p > 0) { this.path(g, s, r * 0.82, 0, Math.min(SAMPLES, p)); g.strokeStyle = '#4E2E12'; g.lineWidth = 4; g.stroke(); } } g.restore(); if (k >= this.plan.length) this.tick(x + r * 0.25, y, r * 0.5);
      for (let q = 0; q < c; q++) this.tick(x + r * 0.25 + (q - 0.5) * 12, y + r * 0.9, 5, false); this.face(i, x - r * 1.0, y - r * 0.55, r * 0.95); this.plain(`${k + 1 > this.plan.length ? this.plan.length : k + 1}/${this.plan.length}`, x - r * 1.05, y + r * 0.5, 16); });
  }
}
