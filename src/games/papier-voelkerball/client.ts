// Papierball-Völkerball client: gym floor with two halves, crumpled paper balls with a trail, team disc under every figure.
import type { ControlLayout } from '../../core/game-api';
import { edges } from '../../ui/device';
import { outlinedText } from '../_arena/draw';
import { BODY, DOWN, LAUF_STRIDE, type LaufSnap } from '../_arena/lauf';
import { CREAM, INK, LaufClient } from '../_arena/lauf-client';
import type { World } from '../_arena/physics';
import { CATCH_CD, FX, FY } from './logic';
import { meta } from './meta';

const COL = ['#7DBDF0', '#F58E84'];
interface BV { x: number; y: number; tx: number; ty: number; vx: number; vy: number; h: number; f: number; rot: number }
export class VoelkerClient extends LaufClient {
  private team: number[] = []; private balls: BV[] = []; private grab: number[] = []; private pts: number[] = []; private face: number[] = []; private set = 0; private over1 = false;
  protected layout(): ControlLayout { return meta.controls; }
  protected setup(): void { this.cdMax = CATCH_CD; }
  private hasBall(): boolean { return this.balls.some((b) => b.h === this.myIdx); }
  protected keepMine(w: World): void { const t = this.team[this.myIdx] ?? 0; w.x[0] = Math.max(t ? BODY : -FX + BODY, Math.min(t ? FX - BODY : -BODY, w.x[0])); w.y[0] = Math.max(-FY + BODY, Math.min(FY - BODY, w.y[0])); }
  protected disc(i: number): string { return COL[this.team[i] ?? 0]; }
  protected onOther(): void { /* balls make their own sound */ }
  protected localAct(): void { if (this.hasBall()) this.cdLocal = 0.4; else this.ctx.audio.sfx('flutter', { volume: 0.3 }); }
  protected extra(m: LaufSnap & Record<string, unknown>): void {
    const t = m.m as number[], b = m.b as number[][], s = m.s as number[], me = this.myIdx, a = this.ctx.audio; if (!Array.isArray(t) || !Array.isArray(b) || !Array.isArray(s)) return;
    if (this.team.length && !(this.over1 && !m.z)) t.forEach((v, i) => { if (v !== this.team[i]) { a.sfx(i === me ? 'error' : 'pop', { volume: i === me ? 0.8 : 0.45 }); if (i === me) { this.ctx.haptics([70, 30, 70]); this.shake = this.reduced ? 0 : 0.25; this.say(v ? 'Seitenwechsel! Du bist jetzt rot' : 'Seitenwechsel! Du bist jetzt blau', 1.7); } } });
    if (me >= 0 && this.pts.length && s[me] > this.pts[me] && this.pred) { this.floats.add(this.px(this.pred.x, this.pred.y), this.py(this.pred.x, this.pred.y) - 60, `+${s[me] - this.pts[me]}`, '#FFD95E'); a.sfx('score', { volume: 0.7 }); this.ctx.haptics(25); }
    b.forEach((q, k) => { const x = q[0] / 8, y = q[1] / 8; let v = this.balls[k]; if (!v) { v = { x, y, tx: x, ty: y, vx: 0, vy: 0, h: -1, f: 0, rot: k }; this.balls[k] = v; } if (q[5] && !v.f) a.sfx('whoosh', { volume: v.h === me ? 0.6 : 0.25, pitch: 1.1 }); if (!q[5] && v.f) { a.sfx('paper', { volume: 0.4 }); this.scraps.burst(this.px(x, y), this.py(x, y), this.reduced ? 3 : 9, [CREAM, '#EBC993'], 170); } if (q[4] === me && v.h !== me) a.sfx('click', { volume: 0.4 }); v.tx = x; v.ty = y; v.vx = q[2] / 2; v.vy = q[3] / 2; v.h = q[4]; v.f = q[5]; });
    const o = m.o as number; if (o > this.set) { this.set = o; this.say('Alle auf einer Seite! +3', 1.7, true); a.sfx('win', { volume: 0.7 }); this.party(this.cw() / 2, this.ch() / 2); }
    if (this.over1 && !m.z) { this.say('Neue Teams!', 1.4, true); a.sfx('go', { volume: 0.5 }); this.pred?.snap(); } this.over1 = !!m.z; this.team = t; this.grab = m.q as number[]; this.pts = s; this.face = (m.f as number[]).map((v) => v / 16); this.cdMax = this.hasBall() ? 0.45 : CATCH_CD;
  }
  protected hudText(): string { const me = this.myIdx; return me < 0 || !this.got ? '' : this.hasBall() ? 'Knopf = werfen' : 'Knopf = fangen'; }
  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), S = LAUF_STRIDE, me = this.myIdx; this.fitView(0, 0, FX + 0.6, FY + 0.6, 0, 4, edges.b + 4, edges.t + 8); const s = this.vs; this.beginShake(dt); this.gym(g, W, H, s);
    const c = [0, 0]; this.team.forEach((t) => c[t]++); g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.5; outlinedText(g, String(c[0]), this.px(-FX / 2, 0), this.py(0, 0), 110, '#FFFFFF', '#5E9CCB'); outlinedText(g, String(c[1]), this.px(FX / 2, 0), this.py(0, 0), 110, '#FFFFFF', '#D0695E'); g.globalAlpha = 1;
    if (me >= 0 && this.hasBall() && this.pred) { const a = Math.hypot(this.stickX, this.stickY) > 0.3 ? Math.atan2(this.stickY, this.stickX) : this.team[me] ? Math.PI : 0; g.strokeStyle = 'rgba(43,33,28,.55)'; g.lineWidth = 3; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(this.px(this.pred.x, 0) + Math.cos(a) * s * 2.4, this.py(0, this.pred.y) + Math.sin(a) * s * 2.4); g.lineTo(this.px(this.pred.x, 0) + Math.cos(a) * s * 9, this.py(0, this.pred.y) + Math.sin(a) * s * 9); g.stroke(); g.setLineDash([]); }
    for (let i = 0; i < this.buf.count; i++) if (this.grab[i]) { const x = this.px(f[i * S], 0), y = this.py(0, f[i * S + 1]); g.strokeStyle = CREAM; g.fillStyle = 'rgba(255,249,238,.4)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - s * 0.6, s * 2.6, 0, 6.2832); g.fill(); g.stroke(); }
    this.balls.forEach((b) => { if (b.h >= 0) return; b.tx += b.vx * dt; b.ty += b.vy * dt; const k = Math.min(1, dt * 16); b.x += b.vx * dt + (b.tx - b.x - b.vx * dt) * k; b.y += b.vy * dt + (b.ty - b.y - b.vy * dt) * k; b.rot += Math.hypot(b.vx, b.vy) * dt * 0.5; });
    this.balls.forEach((b, k) => { if (b.h < 0 && !b.f) this.ball(g, b, k, s, 0); });
    this.people(dt, f, false);
    this.balls.forEach((b, k) => { if (b.h >= 0) { const o = b.h * S, a = b.h === me && Math.hypot(this.stickX, this.stickY) > 0.25 ? Math.atan2(this.stickY, this.stickX) : this.face[b.h] ?? 0; if ((this.st[b.h] & 3) === DOWN) return; b.x = f[o] + Math.cos(a) * 1.5; b.y = f[o + 1] + Math.sin(a) * 1.1; this.ball(g, b, k, s, 1.3); } else if (b.f) this.ball(g, b, k, s, 1.1); });
    g.restore(); this.drawNote(dt);
  }
  private ball(g: CanvasRenderingContext2D, b: BV, k: number, s: number, up: number): void {
    const x = this.px(b.x, 0), y = this.py(0, b.y) - up * s, r = s * 0.92; g.fillStyle = 'rgba(60,40,30,.22)'; g.beginPath(); g.ellipse(x, this.py(0, b.y) + r * 0.6, r * 0.9, r * 0.4, 0, 0, 6.2832); g.fill();
    if (b.f) { g.strokeStyle = k === 0 ? 'rgba(245,194,66,.6)' : 'rgba(255,255,255,.75)'; g.lineWidth = r * 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - b.vx * s * 0.09, y - b.vy * s * 0.09); g.stroke(); }
    g.save(); g.translate(x, y); g.rotate(b.rot); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = k === 0 ? '#F5C242' : '#FFF9EE'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i * 6.2832) / 9, q = r * (i % 2 ? 0.86 : 1.06); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = k === 0 ? '#FFE48C' : '#E9D8BC'; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.8, -r * 0.3); g.lineTo(r * 0.45, r * 0.65); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,64,56,.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-r * 0.7, -r * 0.2); g.lineTo(0, 0); g.lineTo(-r * 0.2, r * 0.7); g.moveTo(0, 0); g.lineTo(r * 0.2, -r * 0.8); g.stroke(); g.restore();
  }
  private gym(g: CanvasRenderingContext2D, W: number, H: number, s: number): void {
    g.fillStyle = '#D9B27C'; g.fillRect(-20, -20, W + 40, H + 40); g.fillStyle = '#CFA56C'; for (let i = 0; i < W / 60 + 1; i++) { g.beginPath(); g.moveTo(i * 60, 0); g.lineTo(i * 60 + 60, 0); g.lineTo(i * 60, H); g.closePath(); g.fill(); }
    const x0 = this.px(-FX, 0), x1 = this.px(FX, 0), m = this.px(0, 0), y0 = this.py(0, -FY), y1 = this.py(0, FY), z = 4.5 * s; g.fillStyle = 'rgba(80,50,30,.25)'; g.fillRect(x0 - 2, y0 + 6, x1 - x0 + 4, y1 - y0 + 2);
    for (const [a, b, c, d] of [[x0, m, '#BFE2F8', '#AED7F2'], [m, x1, '#FBD0C6', '#F6BFB4']] as const) { g.save(); g.beginPath(); g.rect(a, y0, b - a, y1 - y0); g.clip(); g.fillStyle = c; g.fillRect(a, y0, b - a, y1 - y0); g.fillStyle = d; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) & 1) { g.beginPath(); g.moveTo(a + i * z, y0 + j * z); g.lineTo(a + (i + 1) * z, y0 + j * z); g.lineTo(a + i * z, y0 + (j + 1) * z); g.closePath(); g.fill(); } g.restore(); }
    g.strokeStyle = CREAM; g.lineWidth = 5; g.strokeRect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10); g.beginPath(); g.moveTo(m, y0); g.lineTo(m, y1); g.stroke(); g.beginPath(); g.arc(m, (y0 + y1) / 2, 4 * s, 0, 6.2832); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
}
