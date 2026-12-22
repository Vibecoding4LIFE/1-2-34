// Client side of the "run around together" games: prediction, paper figures sorted by depth, hearts, signs and scraps.
import { LINE } from './blatt';
import { edges } from '../../ui/device';
import { put, strip } from '../../ui/floors';
import { feel } from '../../core/figure-canvas';
import { drawRunner, preloadRunner, viewOf, type Pose, type View } from '../../ui/runner';
import { ArenaClient } from './client-base';
import { cooldownRing, Floats, outlinedText, PARTY, Scraps } from './draw';
import { InterpBuffer } from './interp';
import { ACC, BODY, DAMP, decode, DOWN, F_AIR, F_SAFE, F_STUN, GHOST, GHOST_V, LAUF_STRIDE, MAXV, OK, SHOVE_R, type LaufSnap } from './lauf';
import { driveStick, Predictor, World } from './physics';

export const INK = '#2B211C', CREAM = '#FFF9EE';

export abstract class LaufClient extends ArenaClient {
  protected st: number[] = []; protected hearts: number[] = []; protected cdLocal = 0; protected cdMax = 1.6;
  /** Host time in seconds as well as this phone knows it. */
  protected ht = 0; protected left = 0;
  protected scraps = new Scraps(); protected floats = new Floats(); protected shake = 0;
  protected note = { text: '', t: 0, big: false };
  private rings: { x: number; y: number; t: number }[] = []; private cyc: number[] = []; private dir: number[] = []; private order: number[] = []; private sink: number[] = []; private view: View[] = []; private act: number[] = []; private hurt: number[] = []; private air: number[] = [];
  /** Movement for the action button (shove, throw, hop). */
  protected actPose: Pose = 'push';
  /** Pose that a game wants for a player, '' = normal. */
  protected poseOf(_i: number): Pose | '' { return ''; }

  protected makeBuffer(): InterpBuffer { const n = this.ctx.players.length; this.st = new Array(n).fill(-1); this.cyc = new Array(n).fill(0); this.dir = new Array(n).fill(1); this.sink = new Array(n).fill(0); this.view = new Array(n).fill('front'); this.act = new Array(n).fill(0); this.hurt = new Array(n).fill(0); this.air = new Array(n).fill(0); this.order = this.ctx.players.map((_, i) => i); preloadRunner(this.ctx.players); this.g = this.g.canvas.getContext('2d')!; /* own palette: no recolouring */ return new InterpBuffer(n, LAUF_STRIDE); }
  protected makePredictor(): Predictor | null { return this.myIdx < 0 ? null : new Predictor([], BODY, 1, DAMP, 0.4, 1, 1); }
  protected drive(w: World, dt: number): void { const s = this.st[this.myIdx]; if (!(s & F_STUN)) driveStick(w, 0, this.stickX, this.stickY, dt, ACC, (s & 3) === GHOST ? GHOST_V : this.top()); this.keepMine(w); }
  protected predActive(): boolean { const s = this.st[this.myIdx] & 3; return s === OK || s === GHOST; }
  protected top(): number { return MAXV; }
  /** Draw a player in another way (disguise, hidden). True = done, no figure. */
  protected look(_i: number, _x: number, _y: number, _r: number): boolean { return false; }
  /** Colour of the disc under a figure (team games). */
  protected disc(_i: number): string { return ''; }
  protected keepMine(_w: World): void { /* same limits as the host */ }
  protected abstract extra(m: LaufSnap & Record<string, unknown>): void;
  protected onHurt(_i: number, _x: number, _y: number): void { /* optional */ }
  protected mine(): number { return this.myIdx < 0 ? -1 : this.st[this.myIdx] & 3; }
  protected say(text: string, t = 1.4, big = false): void { this.note = { text, t, big }; }

  protected parse(raw: unknown, into: Float64Array): number {
    const m = raw as LaufSnap & Record<string, unknown>, n = this.buf.count;
    if (!Array.isArray(m.e) || !Array.isArray(m.h) || typeof m.k !== 'number' || m.e.length < n * LAUF_STRIDE) return -1;
    decode(m.e, into, n); this.left = m.t;
    const t = m.k / 30; if (Math.abs(t - this.ht) > 0.25 || !this.got) this.ht = t; else this.ht += (t - this.ht) * 0.2;
    for (let i = 0, o = 0; i < n; i++, o += LAUF_STRIDE) {
      const s = m.e[o + 4], old = this.st[i];
      if (old >= 0 && m.h[i] < this.hearts[i]) {
        this.scraps.fx('herz', this.px(into[o], into[o + 1]), this.py(into[o], into[o + 1]) - 58, 46); this.scraps.burst(this.px(into[o], into[o + 1]), this.py(into[o], into[o + 1]) - 20, this.reduced ? 4 : 12, [this.ctx.players[i].color, CREAM]);
        if (i === this.myIdx) { this.ctx.audio.sfx('error'); this.ctx.haptics([70, 40, 90]); this.shake = this.reduced ? 0 : 0.25; if (m.h[i] <= 0) { this.ctx.audio.sfx('lose', { volume: 0.5 }); } }
        else this.ctx.audio.sfx('pop', { volume: 0.35, pitch: 0.8 });
        this.hurt[i] = 0.45; feel(this.ctx.players[i], 'hurt', 0.9); this.onHurt(i, into[o], into[o + 1]);
      }
      const cd = into[o + 5]; if (old >= 0 && i !== this.myIdx && cd > this.cdMax - 0.35 && !(this.cdSeen[i] > cd - 0.05)) { this.act[i] = 0.3; this.onOther(i, into[o], into[o + 1], s); }
      this.cdSeen[i] = cd; this.st[i] = s;
      if (i === this.myIdx) { if (cd > 0) this.cdLocal = cd; else if (this.cdLocal < 0.3) this.cdLocal = 0; }
    }
    this.hearts = m.h; this.extra(m); return m.k;
  }
  private cdSeen: number[] = [];
  /** Somebody else used the action button. */
  protected onOther(_i: number, x: number, y: number, _s: number): void { this.ring(x, y); this.ctx.audio.sfx('whoosh', { volume: 0.2, pitch: 1.2 }); }
  /** Puff of paper dust at the feet (landing, stopping). */
  protected puff(x: number, y: number): void { if (!this.reduced) this.scraps.fx('rauch', this.px(x, y), this.py(x, y), 46); }
  protected ring(x: number, y: number): void { this.rings.push({ x, y, t: 0 }); }
  protected onAction(): void {
    if (this.cdLocal > 0 || !this.pred || this.mine() === DOWN) return;
    this.cdLocal = this.cdMax; this.ctx.audio.sfx('whoosh', { volume: 0.55 }); this.ctx.haptics(14); this.act[this.myIdx] = 0.3; this.localAct();
  }
  protected localAct(): void { this.ring(this.pred!.x, this.pred!.y); }

  render(dt: number): void { this.ht += dt; this.cdLocal = Math.max(0, this.cdLocal - dt); super.render(dt); }
  protected drawWaiting(): void { const g = this.g, W = this.cw(), H = this.ch(); g.fillStyle = '#FBE2BE'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, 'Gleich geht’s los …', W / 2, H / 2, 24, INK, CREAM, W - 30); }

  /** Call around the floor drawing: a short shake when you were hit. */
  protected beginShake(dt: number): void { this.g.save(); if (this.shake > 0) { this.shake -= dt; this.g.translate(Math.sin(this.time * 38) * this.shake * 18, Math.cos(this.time * 31) * this.shake * 10); } }

  /** All figures, the ones further down in front. `lift` raises the ground a figure stands on (sinking islands). */
  protected people(dt: number, f: Float64Array, showHearts: boolean): void {
    const g = this.g, s = this.vs, r = BODY * s, u = r * 1.75, me = this.myIdx, S = LAUF_STRIDE;
    this.rings = this.rings.filter((q) => (q.t += dt) < 0.35);
    for (const q of this.rings) { const k = q.t / 0.35; g.globalAlpha = 1 - k; g.strokeStyle = CREAM; g.lineWidth = Math.max(2, 7 * (1 - k)); g.beginPath(); g.arc(this.px(q.x, q.y), this.py(q.x, q.y), (1 + (SHOVE_R - 1) * k) * s, 0, 6.2832); g.stroke(); } g.globalAlpha = 1;
    this.order.sort((a, b) => f[a * S + 1] - f[b * S + 1]);
    for (const i of this.order) {
      const o = i * S, p = this.ctx.players[i], st = f[o + 4] | 0, kind = st & 3, x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]), v = Math.hypot(f[o + 2], f[o + 3]);
      if (Math.abs(f[o + 2]) > 1.5) this.dir[i] = f[o + 2] < 0 ? -1 : 1;
      if (v > 1.5) this.cyc[i] += dt * (0.6 + v * 0.16);
      if (kind === DOWN) this.sink[i] = Math.min(1, this.sink[i] + dt * 1.6); else this.sink[i] = 0;
      const sk = this.sink[i]; if (sk >= 1 || this.look(i, x, y, r)) continue;
      if (kind === GHOST) { g.globalAlpha = 0.62; const by = y - r * 0.8 - (this.reduced ? 0 : Math.sin(this.time * 3 + i) * 4); this.ghost(g, x, by, r * 1.25, p.color, i); g.globalAlpha = 1; if (i === me) { cooldownRing(g, x, by, r * 1.7, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / this.cdMax); } continue; }
      // hops follow a soft arc instead of switching between two heights
      const up = st & F_AIR ? 1 : 0; this.air[i] = up ? Math.min(1, this.air[i] + dt * 9) : Math.max(0, this.air[i] - dt * 7); if (!up && this.air[i] > 0 && this.air[i] <= dt * 7) this.puff(f[o], f[o + 1]); const hop = r * 1.35 * Math.sin(this.air[i] * Math.PI / 2);
      this.view[i] = viewOf(f[o + 2], f[o + 3], this.view[i]); this.act[i] = Math.max(0, this.act[i] - dt); this.hurt[i] = Math.max(0, this.hurt[i] - dt);
      const want = this.poseOf(i), pose: Pose = want || (st & F_STUN ? (this.hurt[i] > 0.15 ? 'hit' : 'down') : up ? 'air' : hop > r * 0.25 ? 'fall' : hop > 0 ? 'land' : this.act[i] > 0 ? this.actPose : this.hurt[i] > 0 ? 'hit' : v > 1.5 ? 'run' : 'stand');
      const team = this.disc(i); if (team && kind === OK) { g.fillStyle = team; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 1.12, r * 0.62, 0, 0, 6.2832); g.fill(); g.stroke(); }
      if (i === me) { cooldownRing(g, x, y, r * 1.22, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / this.cdMax); }
      else { g.fillStyle = 'rgba(40,25,30,.24)'; g.beginPath(); g.ellipse(x, y, r * 0.95, r * 0.42, 0, 0, 6.2832); g.fill(); }
      const blink = (st & F_SAFE) && !(st & F_AIR) ? 0.55 + 0.3 * Math.sin(this.time * 7) : 1;
      g.save(); g.globalAlpha = blink * (1 - sk); g.translate(x, y + r * 0.3 - hop + sk * r * 1.4); if (sk > 0) g.rotate(sk * 2.2 * this.dir[i]); g.scale(this.dir[i] * (1 - sk * 0.5), 1 - sk * 0.5);
      drawRunner(g, p, 0, 0, u, pose, this.cyc[i], this.view[i]); g.restore();
      const hy = y - u * 1.72 - hop; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (st & F_STUN) strip(g, 'pe_wirbel', 8, this.reduced ? 0 : this.time * 7, x, hy + r * 0.35, r * 2.6, 0, true);
      if (showHearts) { const h = this.hearts[i] ?? 0, hs = Math.max(9, r * 0.52); for (let k = 0; k < h; k++) put(g, 'obj_09_herz', x + (k - (h - 1) / 2) * hs * 1.08, hy, hs); }
      if (i === me) outlinedText(g, 'DU', x, hy - (showHearts ? 15 : 3), 14, INK, CREAM);
    }
    this.scraps.draw(g, dt); this.floats.draw(g, dt, 24);
  }
  /** Folded paper ghost in the colour of the player. */
  protected ghost(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, i: number): void {
    const w = this.reduced ? 0 : Math.sin(this.time * 5 + i) * r * 0.12;
    g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = LINE; g.fillStyle = CREAM; g.beginPath(); g.moveTo(x - r * 0.8, y - r * 0.2); g.lineTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.2); g.lineTo(x + r * 0.75 + w, y + r); g.lineTo(x + r * 0.3, y + r * 0.62); g.lineTo(x + w, y + r); g.lineTo(x - r * 0.3, y + r * 0.62); g.lineTo(x - r * 0.75 + w, y + r); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = color; g.beginPath(); g.moveTo(x - r * 0.8, y - r * 0.2); g.lineTo(x, y - r); g.lineTo(x, y - r * 0.2); g.closePath(); g.fill();
    g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.28, y + r * 0.05, r * 0.12, 0, 6.2832); g.fill(); }
  }
  /** Big words in the middle of the upper edge. */
  protected drawNote(dt: number, y = edges.t + (this.note.big ? 58 : 34)): void {
    if (this.note.t <= 0) return; const g = this.g; this.note.t -= dt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = Math.min(1, Math.max(0, this.note.t) * 4);
    outlinedText(g, this.note.text, this.cw() / 2, y, this.note.big ? 44 : 28, INK, CREAM, this.cw() * 0.62); g.globalAlpha = 1;
  }
  /** A tip in a paper label at the lower edge. */
  protected label(text: string, y = this.ch() - edges.b - 24, bg = CREAM): void {
    const g = this.g, x = this.cw() / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 17px "Titan One", system-ui, sans-serif'; const w = g.measureText(text).width + 32;
    g.fillStyle = bg; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 32, 14); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(text, x, y + 1);
  }
  protected party(x: number, y: number): void { this.scraps.burst(x, y, this.reduced ? 8 : 40, PARTY, 300); }
}
