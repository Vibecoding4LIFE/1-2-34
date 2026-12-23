// Münzenfang client: interpolated bodies, coins eased towards their snapshot position, arena rotated on portrait phones.
import { edges } from '../../ui/device';
import type { ControlLayout } from '../../core/game-api';
import { drawIcon } from '../../ui/icons';
import { floor, put, strip } from '../../ui/floors';
import { OVERLAY } from '../../core/ranking';
import { ArenaClient } from '../_arena/client-base';
import { dq, POS_Q, VEL_Q } from '../_arena/codec';
import { avatar, cooldownRing, Floats, outlinedText } from '../_arena/draw';
import { InterpBuffer } from '../_arena/interp';
import { Predictor, World } from '../_arena/physics';
import { meta } from './meta';
import { COIN_BIG, COIN_CROWN, COIN_MAGNET, COIN_R, DAMP, DASH_CD, DASH_V, F_CROWN, F_DASH, F_IMMUNE, F_MAGNET, MAGNET_R, R_BODY, STRIDE, arenaHalf, buildWalls, drive } from './logic';

interface CoinView { id: number; type: number; x: number; y: number; rx: number; ry: number; seen: number; born: number }

export class MuenzenClient extends ArenaClient {
  private hx = 30; private hy = 20;
  private coins = new Map<number, CoinView>();
  private epoch = 0;
  private myCoins = 0;
  private cdLocal = 0;
  private flags: number[] = [];
  private floats = new Floats();
  private lastFlags = 0;
  private crown = -1; private note = { text: '', t: 0 };
  private rain: number[] | null = null;

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    const n = this.ctx.players.length;
    const a = arenaHalf(n); this.hx = a.hx; this.hy = a.hy;
    this.flags = new Array(n).fill(0);
    return new InterpBuffer(n, STRIDE);
  }
  protected makePredictor(): Predictor | null {
    if (this.myIdx < 0) return null;
    const tmp = new World(1); buildWalls(tmp, this.hx, this.hy);
    return new Predictor(tmp.segs, R_BODY, 1, DAMP, 0.5, 1, 1);
  }
  protected drive(w: World, dt: number): void { drive(w, 0, this.stickX, this.stickY, dt); }

  protected parse(s: unknown, into: Float64Array): number {
    const m = s as { k?: number; t?: number; e?: number[]; c?: number[]; r?: number[] };
    const n = this.buf.count;
    if (!Array.isArray(m.e) || !Array.isArray(m.c) || typeof m.k !== 'number' || m.e.length < n * STRIDE) return -1;
    const e = m.e;
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      into[o] = dq(e[o], POS_Q); into[o + 1] = dq(e[o + 1], POS_Q); into[o + 2] = dq(e[o + 2], VEL_Q); into[o + 3] = dq(e[o + 3], VEL_Q);
      into[o + 4] = e[o + 4]; into[o + 5] = e[o + 5]; into[o + 6] = e[o + 6] / 10;
      const prev = this.flags[i]; this.flags[i] = e[o + 5];
      if ((e[o + 5] & F_DASH) && !(prev & F_DASH) && i !== this.myIdx) this.ctx.audio.sfx('whoosh', { volume: 0.2, pitch: 1.2 });
    }
    const wears = this.flags.findIndex((q) => (q & F_CROWN) !== 0);
    if (wears !== this.crown) {
      if (wears >= 0) { this.say(wears === this.myIdx ? 'Du hast die Krone! Lauf weg!' : `${this.ctx.players[wears]?.name ?? '?'} hat die Krone, hol sie dir!`); this.ctx.audio.sfx('powerup', { volume: wears === this.myIdx || this.crown === this.myIdx ? 0.8 : 0.4 }); if (wears === this.myIdx) this.ctx.haptics([30, 20, 60]); }
      this.crown = wears;
    }
    if (Array.isArray(m.r) && !this.rain) { this.say('Goldregen!'); this.ctx.audio.sfx('coin', { volume: 0.7, pitch: 0.8 }); }
    this.rain = Array.isArray(m.r) ? m.r : null;
    // coins
    this.epoch++;
    const c = m.c, now = this.time;
    for (let k = 0; k + 2 < c.length; k += 3) {
      const id = c[k] >> 2, type = c[k] & 3, x = c[k + 1] / 4, y = c[k + 2] / 4;
      let v = this.coins.get(id);
      if (!v) { v = { id, type, x, y, rx: x, ry: y, seen: this.epoch, born: now }; this.coins.set(id, v); } else { v.x = x; v.y = y; v.seen = this.epoch; }
    }
    for (const [id, v] of this.coins) if (v.seen !== this.epoch) { this.onCoinGone(v, into); this.coins.delete(id); }
    // own coins
    if (this.myIdx >= 0) {
      const mine = e[this.myIdx * STRIDE + 4];
      if (mine > this.myCoins && this.got) { this.ctx.audio.sfx('coin', { volume: 0.55, pitch: 1 + Math.min(0.5, (mine - this.myCoins) * 0.08) }); this.ctx.haptics(10); }
      else if (mine < this.myCoins) { this.floats.fx('knall', this.px(into[this.myIdx * STRIDE], into[this.myIdx * STRIDE + 1]), this.py(into[this.myIdx * STRIDE], into[this.myIdx * STRIDE + 1]), 100); this.ctx.audio.sfx('hit', { volume: 0.7 }); this.ctx.haptics([40, 30, 60]); }
      this.myCoins = mine;
      const fl = e[this.myIdx * STRIDE + 5];
      if ((fl & F_MAGNET) && !(this.lastFlags & F_MAGNET)) this.ctx.audio.sfx('powerup', { volume: 0.7 });
      this.lastFlags = fl;
      const cd = e[this.myIdx * STRIDE + 6] / 10;
      if (cd > 0) this.cdLocal = cd; else if (this.cdLocal < 0.25) this.cdLocal = 0;
    }
    return m.k;
  }

  private say(text: string): void { this.note = { text, t: 2.2 }; }

  private onCoinGone(v: CoinView, f: Float64Array): void {
    if (this.myIdx < 0 || v.type >= COIN_MAGNET) return;
    const o = this.myIdx * STRIDE;
    if (!this.reduced && Math.hypot(f[o] - v.x, f[o + 1] - v.y) < 5) this.floats.fx('glitzer', this.px(v.x, v.y), this.py(v.x, v.y), v.type === COIN_BIG ? 110 : 66);
    if (Math.hypot(f[o] - v.x, f[o + 1] - v.y) < 5) this.floats.add(this.px(v.x, v.y), this.py(v.x, v.y) - 10, v.type === COIN_BIG ? '+5' : '+1', '#FFD95E');
  }

  protected onAction(): void {
    if (this.cdLocal > 0 || !this.pred) return;
    const w = this.pred.w;
    let dx = this.stickX, dy = this.stickY, m = Math.hypot(dx, dy);
    if (m < 0.25) { dx = w.vx[0]; dy = w.vy[0]; m = Math.hypot(dx, dy); }
    if (m < 0.5) { dx = -w.x[0]; dy = -w.y[0]; m = Math.hypot(dx, dy) || 1; }
    w.vx[0] += (dx / m) * DASH_V; w.vy[0] += (dy / m) * DASH_V;
    this.cdLocal = DASH_CD;
    this.ctx.audio.sfx('whoosh', { volume: 0.5 }); this.ctx.haptics(12);
  }

  protected hudText(): string { return this.myIdx >= 0 ? `🪙 ${this.myCoins}` : ''; }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), n = this.buf.count;
    this.cdLocal = Math.max(0, this.cdLocal - dt);
    const rot = H > W * 1.05 ? 1 : 0;
    this.fitView(0, 0, this.hx + 1.2, this.hy + 1.2, rot, 6);
    const s = this.vs;
    g.fillStyle = '#1b0d3a'; g.fillRect(0, 0, W, H);
    // floor + walls (world space)
    this.beginWorld();
    const hx = this.hx, hy = this.hy;
    g.fillStyle = '#34205f'; g.fillRect(-hx, -hy, hx * 2, hy * 2);
    const fl = floor('muenzen');
    if (fl) g.drawImage(fl, -hx, -hy, hx * 2, hy * 2);
    else { g.fillStyle = '#3d2870'; for (let x = -hx, i = 0; x < hx; x += 6, i++) for (let y = -hy, j = 0; y < hy; y += 6, j++) if ((i + j) & 1) g.fillRect(x, y, Math.min(6, hx - x), Math.min(6, hy - y)); }
    g.lineWidth = 1.1; g.strokeStyle = '#D9B27C'; g.strokeRect(-hx, -hy, hx * 2, hy * 2);
    g.lineWidth = 0.35; g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(-hx + 0.8, -hy + 0.8, hx * 2 - 1.6, hy * 2 - 1.6);
    this.endWorld();

    // magnet range rings under everything
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      if (!(this.flags[i] & F_MAGNET)) continue;
      g.strokeStyle = 'rgba(255,90,120,.55)'; g.lineWidth = 2; g.setLineDash([8, 8]);
      g.beginPath(); g.arc(this.px(f[o], f[o + 1]), this.py(f[o], f[o + 1]), MAGNET_R * s, 0, 6.2832); g.stroke(); g.setLineDash([]);
    }
    if (this.rain) { const x = this.px(this.rain[0], this.rain[1]), y = this.py(this.rain[0], this.rain[1]); g.strokeStyle = '#F5C242'; g.fillStyle = 'rgba(255,217,94,.28)'; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.arc(x, y, 5.6 * s, 0, 6.2832); g.fill(); g.stroke(); g.setLineDash([]); }
    // coins
    const k = Math.min(1, dt * 14);
    for (const v of this.coins.values()) {
      v.rx += (v.x - v.rx) * k; v.ry += (v.y - v.ry) * k;
      const x = this.px(v.rx, v.ry), y = this.py(v.rx, v.ry);
      const pop = Math.min(1, (this.time - v.born) * 5);
      const r = COIN_R[v.type] * s * (0.35 + 0.65 * pop) * (1 + 0.06 * Math.sin(this.time * 6 + v.id));
      this.drawCoin(x, y - (1 - pop) * 60, r, v.type);
    }
    // bodies
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if ((i === this.myIdx ? 1 : 0) !== pass) continue;
        const o = i * STRIDE, p = this.ctx.players[i], fl = this.flags[i];
        const x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]), r = R_BODY * s;
        if (fl & F_DASH) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * 0.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - this.svx(f[o + 2], f[o + 3]) * 0.07, y - this.svy(f[o + 2], f[o + 3]) * 0.07); g.stroke(); }
        avatar(g, x, y, r, p.color, i % 4, p, i === this.myIdx, this.time, fl & F_IMMUNE ? 0.5 + 0.3 * Math.sin(this.time * 7) : 1);
        if (fl & F_IMMUNE) { g.setLineDash([4, 4]); g.strokeStyle = '#A6DAF7'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * 1.2, 0, 6.2832); g.stroke(); g.setLineDash([]); }
        if (fl & F_CROWN) { const cy = y - r * 1.05 + (this.reduced ? 0 : Math.sin(this.time * 5) * 2); g.strokeStyle = 'rgba(245,194,66,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * 1.35, 0, 6.2832); g.stroke(); if (!put(g, 'pa_krone', x, cy, r * 1.35)) drawIcon(g, '👑', x, cy, r * 1.35); }
        // coin count badge
        const cnt = f[o + 4];
        if (cnt > 0) { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, String(cnt), x, y - r * (fl & F_CROWN ? 2.15 : 1.55), Math.max(11, Math.min(18, r * 0.95)), '#FFD95E'); }
        if (i === this.myIdx) cooldownRing(g, x, y, r * 1.65, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / DASH_CD);
      }
    }
    this.floats.draw(g, dt, 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.note.t > 0) { this.note.t -= dt; g.globalAlpha = Math.min(1, this.note.t * 3); outlinedText(g, this.note.text, W / 2, edges.t + 26, 24, '#2B211C', '#FFF9EE', W * 0.7); g.globalAlpha = 1; }
    if (this.myIdx >= 0 && (this.flags[this.myIdx] & F_MAGNET)) outlinedText(g, '🧲 Magnet!', (W - OVERLAY.right) / 2, edges.t + 24, 18, '#F58E84', '#0b0320', W - OVERLAY.right - 24);
  }

  private drawCoin(x: number, y: number, r: number, type: number): void {
    const g = this.g;
    if (type === COIN_CROWN) { g.fillStyle = 'rgba(255,217,94,.35)'; g.beginPath(); g.arc(x, y, r * 1.6, 0, 6.2832); g.fill(); if (!put(g, 'pa_krone', x, y, r * 2.5)) drawIcon(g, '👑', x, y, r * 2.6); return; }
    if (type === COIN_MAGNET) {
      g.fillStyle = 'rgba(255,90,120,.3)'; g.beginPath(); g.arc(x, y, r * 1.5, 0, 6.2832); g.fill();
      g.font = `${Math.round(r * 2.2)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText('🧲', x, y);
      return;
    }
    if (type === COIN_BIG ? put(g, 'obj_03_muenze', x, y, r * 2.15) : strip(g, 'pa_muenze', 8, this.reduced ? 0 : this.time * 5.5 + x * 0.05, x, y, r * 2.4)) { if (type === COIN_BIG) { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, '5', x, y, Math.max(12, r * 1.15), '#2B211C', '#FFF9EE'); } return; }
    g.fillStyle = type === COIN_BIG ? '#FFD95E' : '#FFD95E'; g.strokeStyle = '#7a4b00'; g.lineWidth = Math.max(2, r * 0.22);
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = Math.max(1.5, r * 0.14); g.beginPath(); g.arc(x, y, r * 0.62, 0, 6.2832); g.stroke();
    if (type === COIN_BIG) { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, '5', x, y + r * 0.04, Math.max(12, r * 1.15), '#fff', '#7a4b00'); }
  }
}
