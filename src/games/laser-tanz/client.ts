// Lasertanz client: folded stage at dusk, thin glowing beams computed from the shared beam functions.
import { put } from '../../ui/floors';
import type { ControlLayout } from '../../core/game-api';
import { edges } from '../../ui/device';
import { BODY, GHOST, type LaufSnap } from '../_arena/lauf';
import { CREAM, LaufClient } from '../_arena/lauf-client';
import type { World } from '../_arena/physics';
import { meta } from './meta';
import { beamSegs, GHOST_CD, HOP_CD, LINE, RING, ringR, stage0, stageAt, SWEEP, type Beam } from './logic';

export class LaserClient extends LaufClient {
  private beams: Beam[] = []; private fired = 0; private warned = 0; private zoom = 0;
  protected layout(): ControlLayout { return meta.controls; }
  private R(): number { return stageAt(this.ctx.players.length, this.ctx.durationSec, this.ht); }
  protected keepMine(w: World): void { const d = Math.hypot(w.x[0], w.y[0]) || 1, g = this.mine() === GHOST, m = g ? this.R() + 2.2 : this.R() - BODY * 0.7; if (g || d > m) { w.x[0] *= m / d; w.y[0] *= m / d; } }
  protected extra(m: LaufSnap & Record<string, unknown>): void {
    if (Array.isArray(m.b)) this.beams = (m.b as number[][]).map((q) => ({ id: q[0], k: q[1], a: q[2] / 100, b: q[3] / 100, c: q[4] / 100, t0: q[5] / 30, w: q[6] / 100, l: q[7] / 100, o: q[8] }));
    this.cdMax = this.mine() === GHOST ? GHOST_CD : HOP_CD;
  }
  protected onHurt(i: number): void { if (i === this.myIdx) this.say(this.hearts[i] <= 1 ? 'Du bist ein Geist: Schieß Strahlen!' : 'Autsch!', this.hearts[i] <= 1 ? 2.4 : 1.1); }
  protected onOther(): void { /* hops of others are visible, no ring */ }
  protected localAct(): void { this.ctx.audio.sfx(this.mine() === GHOST ? 'buzz' : 'jump', { volume: 0.5 }); }
  protected hudText(): string { return this.myIdx < 0 ? '' : this.mine() === GHOST ? 'Geist: Knopf = Strahl' : ''; }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), R = this.R(), n = this.ctx.players.length, top = edges.t + 10;
    const fit = Math.max(40, (H - top - edges.b - 8) / 2), want = Math.min(fit / (R + 1.6), (fit / (stage0(n) + 1.6)) * 1.22); this.zoom = this.zoom ? this.zoom + (want - this.zoom) * Math.min(1, dt * 2) : want;
    this.setView(0, 0, this.zoom, 0, W / 2, top + (H - top - edges.b) / 2 + 4); const s = this.vs, cx = this.vox, cy = this.voy;
    this.beginShake(dt); this.hall(g, W, H, cx, cy, s, R, stage0(n));
    // announcements under the figures, burning light above them
    for (const b of this.beams) { const u = this.ht - b.t0 - b.w; if (b.id > this.warned) { this.warned = b.id; this.ctx.audio.sfx('tick', { volume: 0.25, pitch: 1.5 }); } if (u < 0) this.beam(g, b, u, R, s, false); }
    this.people(dt, f, true);
    for (const b of this.beams) { const u = this.ht - b.t0 - b.w; if (u >= 0 && u < b.l) { if (b.id > this.fired) { this.fired = b.id; this.ctx.audio.sfx('buzz', { volume: 0.22, pitch: 1.7 }); } this.beam(g, b, u, R, s, true); } }
    g.restore(); this.drawNote(dt);
  }
  private hall(g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, s: number, R: number, R0: number): void {
    g.fillStyle = '#4B3C68'; g.fillRect(-20, -20, W + 40, H + 40);
    const tri = (c: string, ...q: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fill(); };
    tri('#54447A', 0, 0, W * 0.34, 0, 0, H * 0.8); tri('#443560', W, H, W * 0.62, H, W, H * 0.15); tri('#584980', W, 0, W * 0.7, 0, W, H * 0.4);
    // light towers at both sides
    for (const q of [-1, 1]) { const x = cx + q * Math.min(W * 0.42, (R0 + 7) * s), pulse = this.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(this.time * 4 + q); { g.save(); g.translate(x, H * 0.3); const sw = this.reduced ? 0 : Math.sin(this.time * 1.3 + q) * 0.4; g.fillStyle = `rgba(255,225,130,${0.1 + 0.1 * pulse})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(-q * W * 0.5, H * (0.5 + sw)); g.lineTo(-q * W * 0.42, H * (0.8 + sw)); g.closePath(); g.fill(); g.restore(); put(g, 'pd_lampe', x, H * 0.42, 74); g.fillStyle = `rgba(255,217,94,${0.16 + 0.16 * pulse})`; g.beginPath(); g.arc(x, H * 0.33, 40, 0, 6.2832); g.fill(); } }
    if (!this.reduced) for (let k = 0; k < 9; k++) { const u = 0.5 + 0.5 * Math.sin(this.time * 1.7 + k * 1.9); g.globalAlpha = 0.25 + 0.6 * u; put(g, 'obj_08_stern', W * (((k * 37) % 100) / 100), H * (0.16 + ((k * 23) % 62) / 100), 9 + 7 * u); g.globalAlpha = 1; }
    g.strokeStyle = 'rgba(255,249,238,.25)'; g.lineWidth = 2; g.setLineDash([6, 9]); g.beginPath(); g.arc(cx, cy, R0 * s, 0, 6.2832); g.stroke(); g.setLineDash([]);
    // stage: 14 folded segments with a cardboard edge
    g.fillStyle = '#2F2446'; g.beginPath(); g.arc(cx, cy + 9, (R + 0.35) * s, 0, 6.2832); g.fill(); put(g, 'pd_buehne', cx, cy + R * s * 0.03, R * s * 2.3);
    g.strokeStyle = '#D9C4F5'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R * s, 0, 6.2832); g.stroke(); g.strokeStyle = 'rgba(255,249,238,.2)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * s * 0.5, 0, 6.2832); g.stroke();
  }
  private beam(g: CanvasRenderingContext2D, b: Beam, u: number, R: number, s: number, on: boolean): void {
    const hue = b.o >= 0 ? this.ctx.players[b.o]?.color ?? '#A6DAF7' : b.k === RING ? '#8FE0FF' : b.k === LINE ? '#FF7F92' : '#FFD95E';
    g.beginPath();
    if (b.k === RING) { const r = Math.max(0.1, ringR(b, u, R)) * s; for (const q of [0, Math.PI]) { const a0 = b.a + q + b.c, a1 = b.a + q + Math.PI - b.c; g.moveTo(this.vox + Math.cos(a0) * r, this.voy + Math.sin(a0) * r); g.arc(this.vox, this.voy, r, a0, a1); } }
    else for (const q of beamSegs(b, u, R)) { g.moveTo(this.px(q[0], q[1]), this.py(q[0], q[1])); g.lineTo(this.px(q[2], q[3]), this.py(q[2], q[3])); }
    g.lineCap = 'round';
    if (!on) { // pale line that gets clearer until it burns
      const k = Math.min(1, 1 + u / b.w); g.globalAlpha = 0.35 + 0.5 * k; g.strokeStyle = CREAM; g.lineWidth = 2; g.setLineDash([9, 8]); g.stroke(); g.setLineDash([]);
      if (b.k === SWEEP) for (const q of beamSegs(b, u, R)) { const mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2, dx = -Math.sin(b.a), dy = Math.cos(b.a), z = 0.6 + 1.6 * k; g.fillStyle = hue; g.beginPath(); g.moveTo(this.px(mx + dx * (z + 1), my + dy * (z + 1)), this.py(mx + dx * (z + 1), my + dy * (z + 1))); g.lineTo(this.px(mx + dy * 0.7 + dx * z, my - dx * 0.7 + dy * z), this.py(mx + dy * 0.7 + dx * z, my - dx * 0.7 + dy * z)); g.lineTo(this.px(mx - dy * 0.7 + dx * z, my + dx * 0.7 + dy * z), this.py(mx - dy * 0.7 + dx * z, my + dx * 0.7 + dy * z)); g.closePath(); g.fill(); }
      g.globalAlpha = 1; return;
    }
    const fade = Math.min(1, (b.l - u) * 6); g.globalAlpha = 0.28 * fade; g.strokeStyle = hue; g.lineWidth = 13; g.stroke(); g.globalAlpha = 0.85 * fade; g.lineWidth = 5.5; g.stroke(); g.globalAlpha = fade; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    if (b.k === LINE) for (const q of beamSegs(b, u, R)) for (const e of [0, 2]) { g.fillStyle = hue; g.beginPath(); g.arc(this.px(q[e], q[e + 1]), this.py(q[e], q[e + 1]), 5, 0, 6.2832); g.fill(); }
  }
}
