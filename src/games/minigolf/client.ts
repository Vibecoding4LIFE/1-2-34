// Minigolf client: runs the same lane physics, so balls roll smoothly and the own shot starts at once. Pull back anywhere.
import { drawFace } from '../../core/figure-canvas';
import { edges } from '../../ui/device';
import { preload, put } from '../../ui/floors';
import { BlattClient, CREAM, GOLD, INK } from '../_arena/blatt';
import { World } from '../_arena/physics';
import { Bahn, FH, FW, H as STEP, pickLanes, R, VMAX, DAMP, BRAKE, type Box } from './bahn';
import { forkRng } from '../../core/rng';
import { HOLE_R, INTRO, lanesFor, PLAY, SHOW, STILL } from './logic';

export class GolfClient extends BlattClient {
  private lanes: number[] = []; private bahn: Bahn | null = null; private lane = -1; private phase = INTRO; private left = 0; private st: number[] = []; private strokes: number[] = []; private order: number[] = []; private pts: number[] = []; private seq = 0; private mine = 0;
  private drag: [number, number, number, number] | null = null; private s = 18; private ox = 0; private oy = 0; private bumps: number[] = []; private ghost = new World(1); private keyA = 0; private keyP = 0; private keyOn = false;
  protected setup(): void {
    preload('baum_m', 'busch_o', 'blume_o', 'obj_08_stern'); const r = forkRng(this.ctx.seed, 'lanes'); this.lanes = pickLanes((a) => r.shuffle(a), lanesFor(this.ctx.durationSec)); this.ghost.add(0, 0, R, 1, DAMP, 0.86, 1, 1); this.ghost.wallFriction = 0.6; if (this.me < 0) return;
    this.finger((x, y) => { this.drag = [x, y, x, y]; }, (x, y) => { if (this.drag) { this.drag[2] = x; this.drag[3] = y; } }, (_x, _y, c) => { const q = this.pull(); this.drag = null; if (!c && q) this.shoot(q[0], q[1]); });
    this.key((c, d) => { if (c === 'ArrowLeft' || c === 'ArrowRight') { if (d) this.keyA += c === 'ArrowLeft' ? -0.12 : 0.12; return true; } if (c === 'Space') { if (d) { this.keyOn = true; this.keyP = 0; } else if (this.keyOn) { this.keyOn = false; this.shoot(this.keyA, Math.max(0.05, this.keyP)); } return true; } return false; });
  }
  hud(): string { return this.lane >= 0 ? `Bahn ${this.lane + 1}/${this.lanes.length}${this.me >= 0 ? ` · Schlag ${this.strokes[this.me] ?? 0}` : ''}` : ''; }
  /** Angle and power of the pull, null while too short. */
  private pull(): [number, number] | null { const q = this.drag; if (!q) return this.keyOn ? [this.keyA, Math.max(0.05, this.keyP)] : null; const dx = q[0] - q[2], dy = q[1] - q[3], d = Math.hypot(dx, dy); return d < 12 ? null : [Math.atan2(dy, dx), Math.min(1, Math.pow((d - 8) / Math.min(190, this.ch() * 0.48), 1.15))]; }
  private can(): boolean { return !!this.bahn && this.phase === PLAY && this.me >= 0 && this.st[this.me] === 1 && this.bahn.w.speed(this.me) < STILL; }
  private shoot(a: number, p: number): void { if (!this.can()) return; this.bahn!.shoot(this.me, a, Math.max(0.04, p)); this.mine = 0.3; this.strokes[this.me]++; this.ctx.send({ a: Math.round(a * 1000), p: Math.round(p * 100), n: ++this.seq }); this.ctx.audio.sfx('hit', { volume: 0.35 + p * 0.5, pitch: 1.5 - p * 0.4 }); this.ctx.haptics(10 + Math.round(p * 25)); }
  protected snap(m: Record<string, unknown>): void {
    const b = m.b as number[], a = this.ctx.audio, l = m.l as number, p = m.p as number, me = this.me; if (!Array.isArray(b) || b.length < this.n * 7) return;
    if (l !== this.lane) {
      this.lane = l; this.bahn = new Bahn(this.lanes[l], this.n, HOLE_R[this.diff - 1]); this.bahn.t = (m.m as number) / 100; this.ghost.segs = new Bahn(this.lanes[l], 1, 1, true).w.segs; this.drag = null; this.st = []; this.bumps = []; this.keyA = 0;
      this.bahn.onBump = (i, x, y) => { this.bumps.push(x, y, 0.3); a.sfx('pop', { volume: i === me ? 0.6 : 0.25, pitch: 1.3 }); }; this.bahn.onHit = (i, v, o) => { if (v > 3 && (i === me || o === me)) { a.sfx(o >= 0 ? 'click' : 'tap', { volume: Math.min(0.6, v / 30) }); if (o >= 0) this.ctx.haptics(8); } }; this.bahn.onPipe = (i) => a.sfx('whoosh', { volume: i === me ? 0.6 : 0.2 });
      if (p !== SHOW) { this.say(`Bahn ${l + 1}: ${this.bahn.plan.name}`, 1.7, true, this.ch() / 2); a.sfx('flip'); }
    }
    if (p !== this.phase) { this.phase = p; if (p === PLAY) a.sfx('go', { volume: 0.5 }); if (p === SHOW) { this.drag = null; a.sfx('score', { volume: 0.5 }); } }
    this.left = (m.u as number) / 10; const B = this.bahn!, w = B.w, t = (m.m as number) / 100; B.t += Math.abs(t - B.t) > 0.4 ? t - B.t : (t - B.t) * 0.2;
    for (let i = 0; i < this.n; i++) {
      const o = i * 7, x = b[o] / 50, y = b[o + 1] / 50, st = b[o + 4], old = this.st[i];
      if (st !== old) { if (st === 1) B.on(i, x, y); else B.off(i); if (old === 1) { const X = this.X(st ? w.x[i] : B.plan.hole[0]), Y = this.Y(st ? w.y[i] : B.plan.hole[1]); if (st === 0) { this.scraps.burst(X, Y, this.reduced ? 5 : 24, [this.ctx.players[i].color, CREAM, '#FFD95E']); a.sfx(i === me ? 'win' : 'coin', { volume: i === me ? 0.7 : 0.4 }); if (i === me) { this.ctx.haptics([30, 40, 90]); const s = b[o + 5], g = (m.s as number[])[i] - (this.pts[i] ?? 0); this.say(s === 1 ? `Ass! +${g}` : `Im Loch! +${g}`, 1.8, true); } } else { this.scraps.burst(X, Y, 14, ['#A6DAF7', CREAM]); a.sfx('splash', { volume: i === me ? 0.7 : 0.3 }); if (i === me) this.say('Platsch! Zurück', 1.1); } } this.st[i] = st; }
      if (st === 1 && !(i === me && this.mine > 0 && b[o + 6] < this.seq)) { const k = Math.hypot(w.x[i] - x, w.y[i] - y) > 3 ? 1 : 0.3; w.x[i] += (x - w.x[i]) * k; w.y[i] += (y - w.y[i]) * k; w.vx[i] += (b[o + 2] / 20 - w.vx[i]) * Math.max(k, 0.5); w.vy[i] += (b[o + 3] / 20 - w.vy[i]) * Math.max(k, 0.5); }
      if (!(i === me && b[o + 6] < this.seq && this.mine > 0)) this.strokes[i] = b[o + 5];
    }
    this.order = m.o as number[]; this.pts = (m.s as number[]).slice();
  }
  private X(x: number): number { return this.ox + x * this.s; } private Y(y: number): number { return this.oy + y * this.s; }
  protected draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void {
    const B = this.bahn!, w = B.w, P = B.plan, me = this.me; this.left = Math.max(0, this.left - dt); this.mine = Math.max(0, this.mine - dt); if (this.keyOn) this.keyP = Math.min(1, this.keyP + dt * 0.8); B.advance(Math.min(dt, 0.1));
    const top = edges.t + 10, s = this.s = Math.min((W - edges.l - edges.r - 28) / FW, (H - top - edges.b - 14) / FH); this.ox = edges.l + (W - edges.l - edges.r - FW * s) / 2; this.oy = top + (H - top - edges.b - 6 - FH * s) / 2;
    this.garden(g, W, H, s); const box = (b: Box, c: string, line = '') => { g.fillStyle = c; g.beginPath(); g.roundRect(this.X(b[0]), this.Y(b[1]), b[2] * s, b[3] * s, 7); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2.5; g.stroke(); } };
    for (const b of P.ice ?? []) { box(b, '#DDF1FB', '#A6DAF7'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < b[2] / 5; k++) { const x = this.X(b[0] + 1.5 + k * 5), y = this.Y(b[1] + b[3] * (0.25 + 0.5 * (k % 2))); g.moveTo(x, y); g.lineTo(x + 1.6 * s, y - 1.6 * s); } g.stroke(); }
    for (const b of P.sand ?? []) { box(b, '#F6DFA8', '#D9B27C'); g.fillStyle = '#D9B27C'; for (let k = 0; k < 14; k++) g.fillRect(this.X(b[0] + 0.4 + (b[2] - 0.9) * (((k * 0.618 + 0.1) % 1))), this.Y(b[1] + 0.4 + (b[3] - 0.9) * (((k * k * 0.37 + k * 0.23) % 1))), 3, 3); }
    for (const b of P.water ?? []) { box(b, '#7DBDF0', '#4E92C9'); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < Math.max(2, (b[2] * b[3]) / 14); k++) { const x = this.X(b[0] + 0.8 + ((k * 3.1) % Math.max(1, b[2] - 2))) + (this.reduced ? 0 : Math.sin(this.time * 1.5 + k) * 4), y = this.Y(b[1] + 1 + ((k * 1.9) % Math.max(1, b[3] - 1.6))); g.moveTo(x, y); g.lineTo(x + 7, y - 5); g.lineTo(x + 14, y); } g.stroke(); }
    for (const b of P.boost ?? []) { box(b as unknown as Box, '#FFE48C', '#D9A92E'); g.strokeStyle = '#C48A12'; g.lineWidth = 5; const f = this.reduced ? 0 : (this.time * 2) % 1; g.beginPath(); for (let k = 0; k < b[2] / 2 - 1; k++) { const x = this.X(b[0] + 0.7 + (k + f) * 2), y = this.Y(b[1] + b[3] / 2); g.moveTo(x, y - s * 0.7); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s * 0.7); } g.stroke(); }
    for (const q of P.pipe ?? []) { for (const [x, y, c, d] of [[q[0], q[1], '#8A6CC4', '#3F3354'], [q[2], q[3], '#B79BEA', '#6B558F']] as const) { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(this.X(x) + Math.cos(k * 0.785 + 0.39) * s * 1.55, this.Y(y) + Math.sin(k * 0.785 + 0.39) * s * 1.55); g.closePath(); g.fill(); g.stroke(); g.fillStyle = d; g.beginPath(); g.arc(this.X(x), this.Y(y), s, 0, 6.2832); g.fill(); g.stroke(); } }
    // hole with flag
    const hx = this.X(P.hole[0]), hy = this.Y(P.hole[1]), hr = HOLE_R[this.diff - 1] * s; g.fillStyle = 'rgba(255,249,238,.6)'; g.beginPath(); g.arc(hx, hy, hr * 1.9, 0, 6.2832); g.fill(); g.fillStyle = '#4B3A40'; g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, hr, 0, 6.2832); g.fill(); g.stroke();
    // walls
    for (const b of P.walls) { g.fillStyle = '#8D5F45'; g.beginPath(); g.roundRect(this.X(b[0]), this.Y(b[1]) + 4, b[2] * s, b[3] * s, 4); g.fill(); box(b, '#DDAA82', INK); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(this.X(b[0]) + 3, this.Y(b[1]) + 3, Math.max(2, b[2] * s * 0.3), b[3] * s - 6); }
    this.bumps = this.bumps.filter((_, k) => this.bumps[k - (k % 3) + 2] > 0); for (const q of P.bump ?? []) { let k = 0; for (let j = 0; j < this.bumps.length; j += 3) if (this.bumps[j] === q[0] && this.bumps[j + 1] === q[1]) k = Math.max(k, this.bumps[j + 2]); const r = q[2] * s * (1 + k * 0.5), x = this.X(q[0]), y = this.Y(q[1]); g.fillStyle = 'rgba(40,60,40,.25)'; g.beginPath(); g.arc(x + 2, y + 5, r, 0, 6.2832); g.fill(); g.fillStyle = '#F285A8'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.stroke(); g.fillStyle = CREAM; g.beginPath(); g.arc(x, y, r * 0.62, 0, 6.2832); g.fill(); g.stroke(); put(g, 'obj_08_stern', x, y, r * 0.85); } for (let j = 2; j < this.bumps.length; j += 3) this.bumps[j] -= dt;
    // aim
    const q = this.pull(); if (q && this.can()) this.aim(g, q[0], q[1], s); else if (q && this.drag && this.phase === PLAY && this.st[me] === 1) this.label('Warte, bis dein Ball liegt', W / 2, H - edges.b - 26);
    // balls
    for (let k = 0; k < this.n; k++) { const i = me >= 0 ? (k + me + 1) % this.n : k; if (this.st[i] !== 1) continue; const x = this.X(w.x[i]), y = this.Y(w.y[i]), r = R * s, p = this.ctx.players[i]; g.fillStyle = 'rgba(30,50,30,.28)'; g.beginPath(); g.ellipse(x + 2, y + r * 0.55, r, r * 0.6, 0, 0, 6.2832); g.fill(); if (i === me) { const a = this.can(); g.strokeStyle = a ? CREAM : 'rgba(255,249,238,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 6 + (a && !this.reduced ? Math.sin(this.time * 5) * 2 : 0), 0, 6.2832); g.stroke(); } g.fillStyle = p.color; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); for (let c = 0; c < 10; c++) g.lineTo(x + Math.cos(c * 0.6283) * r * 1.06, y + Math.sin(c * 0.6283) * r * 1.06); g.closePath(); g.fill(); g.stroke(); drawFace(g, p, x, y, r * 1.75); if (i === me) this.text('DU', x, y - r - 13, 14); }
    // moving parts stand above the balls
    for (const m of P.mill ?? []) { const x = this.X(m[0]), y = this.Y(m[1]); for (let k = 0; k < 4; k++) { const a = B.t * m[3] + (k * Math.PI) / 2; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(40,40,40,.18)'; g.fillRect(0, 2, m[2] * s, 8); g.fillStyle = k & 1 ? '#F58E84' : CREAM; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -3); g.lineTo(m[2] * s, -s * 0.34); g.lineTo(m[2] * s, s * 0.34); g.lineTo(0, 3); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, s * 0.6, 0, 6.2832); g.fill(); g.stroke(); }
    for (const m of P.gate ?? []) { const y = B.gateY(m, B.t); g.fillStyle = '#B79BEA'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.roundRect(this.X(m[0]) - s * 0.28, this.Y(y), s * 0.56, m[3] * s, 5); g.fill(); g.stroke(); }
    const wave = this.reduced ? 0 : Math.sin(this.time * 4) * 4; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx, hy - s * 3.4); g.stroke(); g.strokeStyle = CREAM; g.lineWidth = 3; g.stroke(); g.fillStyle = '#F2685A'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy - s * 3.4); g.lineTo(hx + s * 2, hy - s * 2.8 + wave); g.lineTo(hx, hy - s * 2.1); g.closePath(); g.fill(); g.stroke();
    if (this.phase === SHOW) this.board(g, W, H, top); else if (this.phase === PLAY && this.left < 6) this.text(String(Math.ceil(this.left)), W / 2, top + 26, 38); else if (this.phase === PLAY && me >= 0 && !this.drag && this.can() && this.strokes[me] === 0) this.label('Zurückziehen und loslassen', W / 2, H - edges.b - 26);
  }
  private aim(g: CanvasRenderingContext2D, a: number, p: number, s: number): void {
    const w = this.bahn!.w, x = this.X(w.x[this.me]), y = this.Y(w.y[this.me]), col = p < 0.4 ? '#7FCF97' : p < 0.75 ? '#FFD95E' : '#F2685A', o = this.ghost; o.x[0] = w.x[this.me]; o.y[0] = w.y[this.me]; o.vx[0] = Math.cos(a) * p * VMAX; o.vy[0] = Math.sin(a) * p * VMAX; const T = [70, 42, 22][this.diff - 1];
    for (let k = 1; k <= T; k++) { const v = Math.hypot(o.vx[0], o.vy[0]); if (v < 0.5) break; const f = Math.max(0, v - BRAKE * STEP) / v; o.vx[0] *= f; o.vy[0] *= f; o.step(STEP); if (k % 4 === 0) { g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(this.X(o.x[0]), this.Y(o.y[0]), Math.max(2.5, 5.5 - k * 0.045), 0, 6.2832); g.fill(); g.stroke(); } }
    const L = s * (1.4 + p * 5); g.save(); g.translate(x, y); g.rotate(a + Math.PI); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s * 0.9, -s * 0.22); g.lineTo(s * 0.9 + L, -s * (0.25 + p * 0.55)); g.lineTo(s * 0.9 + L, s * (0.25 + p * 0.55)); g.lineTo(s * 0.9, s * 0.22); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  private garden(g: CanvasRenderingContext2D, W: number, H: number, s: number): void {
    this.folds(W, H, '#BFE8C4', '#B2E0B8', 80); const x = this.X(0), y = this.Y(0), w = FW * s, h = FH * s, b = 9; g.fillStyle = '#8D5F45'; g.beginPath(); g.roundRect(x - b, y - b + 5, w + 2 * b, h + 2 * b, 12); g.fill(); g.fillStyle = '#C48B64'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - b, y - b, w + 2 * b, h + 2 * b, 12); g.fill(); g.stroke(); g.fillStyle = '#7CC98F'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
    g.fillStyle = '#87D19A'; const z = 3 * s; for (let j = 0; j < 6; j++) for (let i = 0; i < 14; i++) if ((i + j) & 1 && x + i * z < x + w) { const c = Math.min(z, x + w - (x + i * z) - 1); g.beginPath(); g.moveTo(x + i * z, y + j * z + 1); g.lineTo(x + i * z + c, y + j * z + 1); g.lineTo(x + i * z, y + (j + 1) * z - 1); g.closePath(); g.fill(); }
    const [tx, ty] = this.bahn!.plan.tee, c = Math.ceil(this.n / 4), r = Math.min(4, this.n); g.strokeStyle = 'rgba(255,249,238,.8)'; g.lineWidth = 3; g.setLineDash([8, 7]); g.beginPath(); g.roundRect(this.X(tx - c * 0.8 - 0.3), this.Y(ty - r * 0.8 - 0.3), (c * 1.6 + 0.6) * s, (r * 1.6 + 0.6) * s, 8); g.stroke(); g.setLineDash([]);
  }
  private board(g: CanvasRenderingContext2D, W: number, H: number, top: number): void {
    const m = this.order.slice(0, 5), h = 58 + Math.max(1, m.length) * 34, w = 330, x = W / 2 - w / 2, y = Math.max(top, top + (H - top - h) / 2); this.paper(x, y, w, h); this.plain(m.length ? 'Im Loch' : 'Niemand war im Loch', W / 2, y + 27, 22, INK, w - 30);
    m.forEach((i, k) => { const yy = y + 62 + k * 34, p = this.ctx.players[i]; drawFace(g, p, x + 34, yy, 24); this.plain(`${k + 1}. ${p.name}`, x + 56, yy, 18, INK, 170, 'left'); this.plain(this.strokes[i] === 1 ? 'Ass!' : `${this.strokes[i]} Schläge`, x + w - 18, yy, 16, '#75595F', 90, 'right'); });
  }
}
