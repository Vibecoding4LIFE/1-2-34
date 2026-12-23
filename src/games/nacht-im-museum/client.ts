// Nacht im Museum client: camera follows you through the dark museum; the torch is a real light cone cut out of the dark.
import { LINE } from '../_arena/blatt';
import type { ControlLayout } from '../../core/game-api';
import { drawContoured } from '../../core/contour';
import { edges } from '../../ui/device';
import { put, sprite, strip } from '../../ui/floors';
import { outlinedText } from '../_arena/draw';
import { LAUF_STRIDE, MAXV, type LaufSnap } from '../_arena/lauf';
import { CREAM, INK, LaufClient } from '../_arena/lauf-client';
import { BODY, DAMP } from '../_arena/lauf';
import { Predictor } from '../_arena/physics';
import { CAGE, CONE, goldFor, HX, HY, INTRO, KINDS, lit, PLAY, RANGE, ray, REVEAL, roundsFor, segsFor, SLOW, thingsFor, WALLS, type Thing } from './logic';
import { meta } from './meta';

export class MuseumClient extends LaufClient {
  private things: Thing[] = []; private gold: Thing[] = []; private round = -1; private phase = INTRO; private rest = 0; private guard = -1; private ang = 0; private angT = 0; private dis: number[] = []; private jail: number[] = []; private heat: number[] = []; private taken = 0; private pts: number[] = [];
  private cx = 0; private cy = 0; private dark = document.createElement('canvas'); private seen: boolean[] = []; private beat = 0; private label2 = '';
  protected layout(): ControlLayout { return meta.controls; }
  protected setup(): void { this.things = thingsFor(this.ctx.seed); this.cdMax = 0.45; }
  protected makePredictor(): Predictor | null { return this.myIdx < 0 ? null : new Predictor(segsFor(this.things), BODY, 1, DAMP, 0.4, 1, 1); }
  private get isGuard(): boolean { return this.guard === this.myIdx && this.myIdx >= 0; }
  protected top(): number { return this.phase !== PLAY || this.jail[this.myIdx] ? 0 : this.isGuard ? MAXV * 0.94 : this.dis[this.myIdx] >= 0 ? SLOW : MAXV; }
  protected localAct(): void { this.ctx.audio.sfx(this.isGuard ? 'whoosh' : 'fold', { volume: 0.5 }); if (this.isGuard && this.pred) this.ring(this.pred.x + Math.cos(this.ang) * 2, this.pred.y + Math.sin(this.ang) * 2); }
  protected onOther(): void { /* nobody hears a disguise */ }
  protected extra(m: LaufSnap & Record<string, unknown>): void {
    const r = m.r as number, p = m.p as number, me = this.myIdx, a = this.ctx.audio;
    if (r !== this.round) { this.round = r; this.gold = goldFor(this.ctx.seed, r, this.ctx.players.length, this.things); this.taken = 0; this.guard = m.u as number; this.say(this.isGuard ? 'Du bist der Wächter!' : `Wächter: ${this.ctx.players[this.guard]?.name ?? ''}`, 2.4, true); a.sfx(this.isGuard ? 'powerup' : 'unfold', { volume: 0.6 }); this.ctx.haptics(this.isGuard ? [40, 40, 80] : 20); this.jail = []; this.cx = this.cy = 0; this.moved = false; }
    this.guard = m.u as number; this.rest = (m.l as number) / 10; this.angT = (m.a as number) / 32; this.cdMax = this.isGuard ? 0.9 : 0.45;
    if (p !== this.phase) { this.phase = p; if (p === PLAY) a.sfx('go', { volume: 0.6 }); if (p === REVEAL) { a.sfx('score', { volume: 0.6 }); this.say('Licht an!', 1.6, true); } }
    const j = m.j as number[], d = m.d as number[], c = m.c as number, s = m.s as number[]; if (!Array.isArray(j) || !Array.isArray(d) || !Array.isArray(s)) return;
    if (this.jail.length) j.forEach((v, i) => { if (v && !this.jail[i]) { if (i === me) { a.sfx('error'); this.ctx.haptics([80, 40, 80]); this.say('Erwischt! Hoffentlich holt dich einer raus', 2.4); } else { a.sfx(this.isGuard ? 'score' : 'pop', { volume: 0.5 }); if (this.isGuard) this.say(`${this.ctx.players[i]?.name} erwischt! +3`, 1.5); } } else if (!v && this.jail[i] && p === PLAY) { a.sfx('powerup', { volume: 0.5 }); this.say(i === me ? 'Frei! Lauf!' : 'Der Käfig ist offen!', 1.4); } });
    if (c !== this.taken) { for (let k = 0; k < this.gold.length; k++) if ((c & ~this.taken) & (1 << k)) { const x = this.px(this.gold[k].x, this.gold[k].y), y = this.py(this.gold[k].x, this.gold[k].y); if (this.pred && me >= 0 && !this.isGuard && s[me] > (this.pts[me] ?? 0) && Math.hypot(this.pred.x - this.gold[k].x, this.pred.y - this.gold[k].y) < 6) { this.floats.add(x, y - 26, this.gold[k].k ? '+3' : '+1', '#FFD95E'); a.sfx('coin', { volume: 0.7, pitch: 1 + Math.random() * 0.15 }); this.ctx.haptics(12); } } }
    this.jail = j; this.dis = d; this.heat = m.m as number[]; this.taken = c; this.pts = s;
  }
  private moved = false;
  protected hudText(): string { return this.label2; }

  protected look(i: number, x: number, y: number, r: number): boolean {
    if (i !== this.myIdx && !this.seen[i]) return true;
    if ((this.dis[i] ?? -1) < 0) return false;
    this.exhibit(this.g, this.dis[i], x, y, r * 2.05); if (i === this.myIdx) { this.g.textAlign = 'center'; this.g.textBaseline = 'middle'; outlinedText(this.g, 'DU', x, y - r * 2.1 < edges.t + 16 ? y + r * 1.9 : y - r * 2.1, 14, INK, CREAM); }
    return true;
  }
  private exhibit(g: CanvasRenderingContext2D, k: number, x: number, y: number, w: number): void { const n = KINDS[k], im = sprite(n); if (!im) return; const f = Math.min(w / im.width, (w * 1.15) / im.height), a = im.width * f, b = im.height * f; g.fillStyle = 'rgba(30,20,40,.25)'; g.beginPath(); g.ellipse(x, y + w * 0.38, w * 0.52, w * 0.2, 0, 0, 6.2832); g.fill(); drawContoured(g, im, x - a / 2, y + w * 0.45 - b, a, b); }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), S = LAUF_STRIDE, me = this.myIdx, n = this.buf.count, gu = this.guard; this.rest = Math.max(0, this.rest - dt);
    const s = Math.max(H / 27, W / 62), foc = me >= 0 ? me : gu; let q = this.isGuard && Math.hypot(this.stickX, this.stickY) > 0.2 ? Math.atan2(this.stickY, this.stickX) : this.angT; q -= this.ang; q -= Math.round(q / 6.28319) * 6.28319; this.ang += Math.max(-7 * dt, Math.min(7 * dt, q)) * (this.isGuard ? 1 : 1.2);
    const hw = W / s / 2, hh = (H - edges.t) / s / 2, tx = Math.max(-HX - 2 + hw, Math.min(HX + 2 - hw, f[foc * S] + (this.isGuard ? Math.cos(this.ang) * 5 : 0))), ty = Math.max(-HY - 1.6 + hh, Math.min(HY + 1.6 - hh, f[foc * S + 1] + (this.isGuard ? Math.sin(this.ang) * 3 : 0))), k = this.moved ? Math.min(1, dt * 6) : 1; this.moved = true;
    this.cx += ((hw > HX + 2 ? 0 : tx) - this.cx) * k; this.cy += (ty - this.cy) * k; this.setView(this.cx, this.cy, s, 0, W / 2, edges.t + (H - edges.t) / 2);
    const gx = gu >= 0 ? f[gu * S] : 0, gy = gu >= 0 ? f[gu * S + 1] : 0, light = this.phase !== PLAY;
    for (let i = 0; i < n; i++) { const x = f[i * S], y = f[i * S + 1]; this.seen[i] = light || i === gu || i === me || me < 0 || !!this.jail[i] || (this.isGuard ? lit(gx, gy, this.ang, x, y, this.ctx.difficulty) || Math.hypot(x - gx, y - gy) < 3 : lit(gx, gy, this.ang, x, y, this.ctx.difficulty) || Math.hypot(x - f[foc * S], y - f[foc * S + 1]) < 11); }
    this.beginShake(dt); this.rooms(g, s, W, H);
    this.gold.forEach((c, i) => { if (this.taken & (1 << i)) return; const x = this.px(c.x, c.y), y = this.py(c.x, c.y) + (this.reduced ? 0 : Math.sin(this.time * 3 + i) * 2.5); g.fillStyle = 'rgba(255,217,94,.28)'; g.beginPath(); g.arc(x, y, s * 1.5, 0, 6.2832); g.fill(); if (c.k) put(g, 'pa_krone', x, y, s * 2.7); else strip(g, 'pa_muenze', 8, this.reduced ? 0 : this.time * 8 + i * 3, x, y, s * 2.1); });
    for (const t of this.things) this.exhibit(g, t.k, this.px(t.x, t.y), this.py(t.x, t.y), BODY * s * 2.05);
    this.people(dt, f, false); this.cage(g, s);
    if (!light) this.night(g, W, H, s, gx, gy, me >= 0 ? f[me * S] : gx, me >= 0 ? f[me * S + 1] : gy);
    if (gu >= 0 && (this.isGuard || !light)) { const x = this.px(gx, gy) + Math.cos(this.ang) * s * 1.6, y = this.py(gx, gy) + Math.sin(this.ang) * s * 1.1 - s; g.save(); g.translate(x, y); g.rotate(this.ang); g.fillStyle = '#75595F'; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, -4); g.lineTo(5, -4); g.lineTo(11, -8); g.lineTo(11, 8); g.lineTo(5, 4); g.lineTo(-9, 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#FFD95E'; g.fillRect(10, -7, 4, 14); g.restore(); }
    g.restore();
    if (gu >= 0 && gu !== me && !light) this.arrow(g, W, H, gx, gy);
    this.info(g, dt, W, H); this.drawNote(dt);
  }
  private rooms(g: CanvasRenderingContext2D, s: number, W: number, H: number): void {
    g.fillStyle = '#5A4A63'; g.fillRect(-20, -20, W + 40, H + 40); const x0 = this.px(-HX, 0), y0 = this.py(0, -HY), z = 4 * s;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 17; x++) { const px = x0 + x * z, py = y0 + y * z; if (px > W || py > H || px < -z || py < -z) continue; const w = Math.min(z, this.px(HX, 0) - px); g.fillStyle = (x + y) & 1 ? '#E9CFA6' : '#F3DFBD'; g.fillRect(px, py, w + 0.6, z + 0.6); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + w, py); g.lineTo(px, py + z); g.closePath(); g.fill(); }
    const rug = (x: number, y: number, w: number, h: number, c: string, d: string) => { g.fillStyle = d; g.beginPath(); g.roundRect(this.px(x - w, 0), this.py(0, y - h), 2 * w * s, 2 * h * s, 8); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(this.px(x - w, 0) + 6, this.py(0, y - h) + 6, 2 * w * s - 12, 2 * h * s - 12, 6); g.fill(); };
    rug(0, 0, 9, 7, '#F2A9BF', '#C95E82'); rug(-22.5, -10, 7, 5.5, '#B9DFF5', '#4E92C9'); rug(22.5, -10, 7, 5.5, '#C9ECD5', '#5FB57C'); rug(-22.5, 10, 7, 5.5, '#D7C6F2', '#8A6CC4'); rug(22.5, 10, 7, 5.5, '#FFE9A6', '#D9AE2E');
    const bar = (a: number, b: number, c: number, d: number) => { const t = 0.55 * s, x = this.px(Math.min(a, c), 0) - t, y = this.py(0, Math.min(b, d)) - t, w = Math.abs(c - a) * s + 2 * t, h = Math.abs(d - b) * s + 2 * t; g.fillStyle = '#8D5F45'; g.fillRect(x, y + 5, w, h); g.fillStyle = '#C48B64'; g.fillRect(x, y, w, h); g.fillStyle = '#DDAA82'; g.fillRect(x, y, w, Math.min(h, t * 0.8)); g.strokeStyle = LINE; g.lineWidth = 2; g.strokeRect(x, y, w, h); };
    bar(-HX, -HY - 0.5, HX, -HY - 0.5); bar(-HX - 0.5, -HY, -HX - 0.5, HY); bar(HX + 0.5, -HY, HX + 0.5, HY); bar(-HX, HY + 0.5, HX, HY + 0.5); for (const q of WALLS) bar(q[0], q[1], q[2], q[3]);
  }
  private cage(g: CanvasRenderingContext2D, s: number): void {
    const x = this.px(0, 0), y = this.py(0, 0), r = CAGE * s, full = this.jail.some(Boolean); g.strokeStyle = LINE; g.lineJoin = 'round'; g.fillStyle = 'rgba(117,89,95,.16)'; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (let i = 0; i <= 5; i++) { const q = x - r + (i * 2 * r) / 5; g.fillStyle = '#A6A3B5'; g.fillRect(q - 2.5, y - r, 5, 2 * r); g.lineWidth = 1.2; g.strokeRect(q - 2.5, y - r, 5, 2 * r); }
    for (const q of [-r, r]) { g.fillStyle = '#75708A'; g.fillRect(x - r - 5, y + q - 5, 2 * r + 10, 10); g.lineWidth = 2; g.strokeRect(x - r - 5, y + q - 5, 2 * r + 10, 10); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; if (full && !this.isGuard && this.phase === PLAY && !this.jail[this.myIdx]) outlinedText(g, 'Käfig berühren!', x, y - r - 17, 16, INK, CREAM);
  }
  /** Darkness on an own small canvas; the torch and a little glow around yourself are cut out. */
  private night(g: CanvasRenderingContext2D, W: number, H: number, s: number, gx: number, gy: number, mx: number, my: number): void {
    const c = this.dark, q = 0.5, w = Math.ceil(W * q), h = Math.ceil(H * q); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const d = c.getContext('2d')!;
    d.setTransform(q, 0, 0, q, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = this.isGuard ? 'rgba(33,26,62,.9)' : 'rgba(33,26,62,.6)'; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'destination-out';
    const glow = (x: number, y: number, r: number, a: number) => { const e = d.createRadialGradient(x, y, r * 0.25, x, y, r); e.addColorStop(0, `rgba(0,0,0,${a})`); e.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = e; d.beginPath(); d.arc(x, y, r, 0, 6.2832); d.fill(); };
    if (!this.isGuard) glow(this.px(mx, my), this.py(mx, my), 11 * s, 0.75); glow(this.px(gx, gy), this.py(gx, gy), 4 * s, 0.9);
    const R = RANGE[this.ctx.difficulty - 1], A = CONE[this.ctx.difficulty - 1] + 0.05, X = this.px(gx, gy), Y = this.py(gx, gy), e = d.createRadialGradient(X, Y, 0, X, Y, R * s); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.75, 'rgba(0,0,0,.96)'); e.addColorStop(1, 'rgba(0,0,0,.45)');
    const cone = (t: CanvasRenderingContext2D) => { t.beginPath(); t.moveTo(X, Y); for (let i = 0; i <= 44; i++) { const a = this.ang - A + (2 * A * i) / 44, dx = Math.cos(a), dy = Math.sin(a), l = Math.min(R, ray(gx, gy, dx, dy, R) + 0.6); t.lineTo(X + dx * l * s, Y + dy * l * s); } t.closePath(); };
    d.fillStyle = e; cone(d); d.fill(); g.drawImage(c, 0, 0, W, H); g.fillStyle = 'rgba(255,217,94,.2)'; cone(g); g.fill();
  }
  /** Thieves feel where the guard is when he is outside the picture. */
  private arrow(g: CanvasRenderingContext2D, W: number, H: number, gx: number, gy: number): void {
    const x = this.px(gx, gy), y = this.py(gx, gy); if (x > 20 && x < W - 20 && y > edges.t + 10 && y < H - 10) return; const cx = W / 2, cy = (H + edges.t) / 2, a = Math.atan2(y - cy, x - cx), k = Math.min((W / 2 - 46) / Math.abs(Math.cos(a) || 1e-6), ((H - edges.t) / 2 - 34) / Math.abs(Math.sin(a) || 1e-6)), px = cx + Math.cos(a) * k, py = cy + Math.sin(a) * k;
    g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = '#FFD95E'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 0); g.lineTo(-9, -13); g.lineTo(-3, 0); g.lineTo(-9, 13); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  private info(g: CanvasRenderingContext2D, dt: number, W: number, H: number): void {
    const me = this.myIdx, left = this.gold.filter((_, k) => !(this.taken & (1 << k))).length; this.label2 = `Runde ${this.round + 1}/${roundsFor(this.ctx.players.length, this.ctx.durationSec)} · ${left} Gold`;
    if (this.phase === INTRO) { this.label(this.isGuard ? 'Leuchte Diebe an. Knopf = Ding vor dir packen' : 'Sammle Gold. Knopf = als Ding verkleiden', H - edges.b - 28); return; }
    if (this.phase !== PLAY || me < 0) return;
    if (!this.isGuard) { const h = (this.heat[me] ?? 0) / 100; if (h > 0.02) { g.strokeStyle = `rgba(242,104,90,${0.35 + 0.6 * h})`; g.lineWidth = 6 + 14 * h; g.strokeRect(0, 0, W, H); this.beat -= dt; if (this.beat <= 0) { this.beat = 0.28; this.ctx.audio.sfx('tick', { volume: 0.5, pitch: 0.8 + h }); this.ctx.haptics(12); } this.label('Du bist im Licht!', H - edges.b - 28, '#F58E84'); } else if ((this.dis[me] ?? -1) >= 0) this.label('Stillhalten! Knopf = zurück', H - edges.b - 28); }
    if (this.rest < 6) outlinedText(g, String(Math.ceil(this.rest)), W / 2, edges.t + 34, 40, INK, CREAM);
  }
}
