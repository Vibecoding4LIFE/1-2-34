// Ochs am Berg client: one meadow seen from the side, everybody on an own lane, the ox stands on the hill at the right.
import { LINE } from '../_arena/blatt';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { drawFace } from '../../core/figure-canvas';
import { edges } from '../../ui/device';
import { put, sprite, strip, flag } from '../../ui/floors';
import { drawRunner, preloadRunner } from '../../ui/runner';
import { DISPLAY, outlinedText, Scraps } from '../_arena/draw';
import { AWAY, COUNT, COUNT_S, CPU, GOAL, PAUSE, WATCH } from './logic';

const INK = '#2B211C', CREAM = '#FFF9EE';
interface Snap { t: number; p: number; n: number; o: number; w: number; x: number[]; f: number[]; s: number[] }
interface Turn { p: number; n: number; o: number; w: number }

export class OchsClient implements ClientGame {
  private ctx!: ClientCtx; private root!: HTMLElement; private g!: CanvasRenderingContext2D;
  private cw!: () => number; private ch!: () => number; private resizeCanvas: () => void = () => {};
  private timers: number[] = []; private offs: (() => void)[] = [];
  private alive = true; private got = false; private reduced = false;
  private me = -1; private time = 0;
  private turn: Turn = { p: AWAY, n: -1, o: CPU, w: -1 }; private since = 0; private called = 0;
  private x: number[] = []; private tx: number[] = []; private f: number[] = []; private s: number[] = []; private cyc: number[] = []; private caught: number[] = []; private jolt: number[] = [];
  private holding = false; private taps = 0; private face = 1; private shake = 0;
  private note = { text: '', t: 0 }; private chips = new Scraps();

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx; this.reduced = document.documentElement.classList.contains('rm'); preloadRunner(this.ctx.players);
    this.root = document.createElement('div'); this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;'; el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root); this.g = cv.ctx; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    this.me = ctx.isSpectator ? -1 : ctx.players.findIndex((p) => p.id === ctx.me);
    const z = () => ctx.players.map(() => 0); this.x = z(); this.tx = z(); this.f = z(); this.s = z(); this.cyc = z(); this.jolt = z();
    ctx.onEvent = (e) => this.onTurn(e as Turn);
    if (this.me < 0) return;
    const fingers = new Set<number>();
    const on = (t: EventTarget, ev: string, fn: (e: never) => void) => { t.addEventListener(ev, fn as EventListener); this.offs.push(() => t.removeEventListener(ev, fn as EventListener)); };
    on(cv.canvas, 'pointerdown', (e: PointerEvent) => { e.preventDefault(); fingers.add(e.pointerId); this.press(true); });
    for (const ev of ['pointerup', 'pointercancel']) on(window, ev, (e: PointerEvent) => { if (fingers.delete(e.pointerId) && !fingers.size) this.press(false); });
    on(window, 'blur', () => { fingers.clear(); this.press(false); });
    on(window, 'keydown', (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); this.press(true); } });
    on(window, 'keyup', (e: KeyboardEvent) => { if (e.code === 'Space') this.press(false); });
  }
  start(): void { for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms)); }
  private press(down: boolean): void {
    if (!this.alive || down === this.holding) return;
    this.holding = down; if (down) { this.taps++; this.ctx.haptics(10); if (this.turn.o === this.me) this.ctx.audio.sfx('tap'); }
    this.ctx.send({ h: down ? 1 : 0, t: this.taps });
  }

  /** Phase changes come as an event (at once) and in every snapshot (never lost); the higher number wins. */
  private onTurn(m: Turn): void {
    if (!m || typeof m.n !== 'number' || m.n <= this.turn.n) return;
    const old = this.turn; this.turn = { p: m.p, n: m.n, o: m.o, w: m.w }; this.since = 0; this.called = 0;
    const a = this.ctx.audio;
    if (m.p === WATCH) { a.sfx('hit', { volume: 0.9, pitch: 0.7 }); this.ctx.haptics([50, 30, 50]); this.shake = this.reduced ? 0 : 0.25; }
    else if (m.p === PAUSE) { const mine = m.w === this.me; a.sfx(mine ? 'win' : 'score'); if (mine) this.ctx.haptics([30, 40, 120]); this.say(mine ? 'Du hast ihn! +5' : `${this.name(m.w)} hat ihn! +5`, 1.7); this.chips.burst(this.goalX(), this.ch() * 0.45, this.reduced ? 6 : 34, ['#F285A8', '#FFD95E', '#A8E6BC', '#7DBDF0'], 260); }
    else if (m.p === AWAY && old.p === COUNT && old.n >= 0) { this.say('Nur angetäuscht!', 0.9); a.sfx('pop', { pitch: 0.8 }); }
    else if (m.p === AWAY && old.p === PAUSE) { this.say(m.o === this.me ? 'Du bist der Ochse!' : `${this.name(m.o)} ist der Ochse!`, 1.6); a.sfx('go', { volume: 0.7 }); }
  }
  private name(i: number): string { return this.ctx.players[i]?.name ?? 'Der Ochse'; }
  private say(text: string, t: number): void { this.note = { text, t }; }

  applySnapshot(raw: unknown): void {
    const s = raw as Snap; if (!s || !Array.isArray(s.x) || s.x.length !== this.x.length) return;
    this.onTurn(s);
    s.x.forEach((v, i) => {
      const nx = v / 10;
      if (this.got && s.f[i] === 2 && this.f[i] !== 2) { // caught
        this.jolt[i] = 0.9; this.caught.push(i); if (i === this.me) { this.ctx.audio.sfx('error'); this.ctx.haptics([80, 40, 80]); this.say('Erwischt!', 0.9); } else this.ctx.audio.sfx('pop', { volume: 0.35, pitch: 0.7 });
      }
      this.tx[i] = nx; if (!this.got) this.x[i] = nx;
    });
    this.f = s.f; this.s = s.s; this.got = true;
  }
  private goalX(): number { return this.cw() - edges.r - Math.max(120, this.cw() * 0.17); }

  render(dt: number): void {
    if (!this.alive) return;
    this.time += dt; this.since += dt;
    const g = this.g, W = this.cw(), H = this.ch(), n = this.x.length, { p, o } = this.turn;
    const top = edges.t + 6, sky = top + (H - top) * 0.2, x0 = edges.l + 46, x1 = this.goalX(), u = Math.max(30, Math.min(64, (H - sky) / (2.2 + n * 0.16)));
    const laneTop = sky + u * 1.35, laneBot = H - edges.b - 34;
    // "1 ... 2 ..." while counting
    if (p === COUNT) { const k = this.since > COUNT_S[this.ctx.difficulty - 1] * 0.5 ? 2 : 1; if (k !== this.called) { this.called = k; this.ctx.audio.sfx('countdown', { pitch: k === 1 ? 1 : 1.25 }); } }
    this.face += ((p === WATCH ? -1 : 1) - this.face) * Math.min(1, dt * (this.reduced ? 60 : 20));
    g.clearRect(0, 0, W, H); g.save();
    if (this.shake > 0) { this.shake -= dt; g.translate(Math.sin(this.time * 38) * this.shake * 16, 0); }
    this.meadow(g, W, H, sky, x0, x1, laneTop, laneBot, Math.max(1, n - (o >= 0 ? 1 : 0)), u);
    if (p === WATCH) { // the look: a warm cone across the meadow
      g.fillStyle = 'rgba(245,142,132,.34)'; g.beginPath(); g.moveTo(x1 + 40, sky + u * 0.4); g.lineTo(0, laneTop - u * 1.3); g.lineTo(0, H); g.lineTo(x1 - 10, H); g.closePath(); g.fill();
    }
    this.ox(g, x1 + (W - edges.r - x1) * 0.52, sky + (laneBot - sky) * 0.62, Math.min((W - edges.r - x1) * 0.35, (laneBot - sky) * 0.34), o);
    const order: number[] = [];
    for (let i = 0; i < n; i++) if (i !== o && i !== this.me) order.push(i);
    if (this.me >= 0 && this.me !== o) order.push(this.me);        // own lane is the front one: nobody covers you
    order.forEach((i, k) => {
      this.jolt[i] = Math.max(0, this.jolt[i] - dt);
      const d = this.tx[i] - this.x[i]; this.x[i] += d * Math.min(1, dt * (d < 0 ? 7 : 12));
      const run = this.f[i] === 1 || (i === this.me && this.holding && p === AWAY && this.f[i] !== 2); if (run) this.cyc[i] += dt * 1.9;
      const y = order.length > 1 ? laneTop + (laneBot - laneTop) * k / (order.length - 1) : (laneTop + laneBot) / 2, x = x0 + (x1 - x0) * this.x[i] / GOAL, wob = this.jolt[i] > 0 && !this.reduced ? Math.sin(this.time * 16) * this.jolt[i] * 5 : 0;
      if (this.caught.includes(i)) { this.caught = this.caught.filter((q) => q !== i); if (!this.reduced) this.chips.fx('welle', x, y - u * 0.6, u * 2.4); }
      if (i === this.me) { g.fillStyle = 'rgba(255,249,238,.85)'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, u * 0.62, u * 0.2, 0, 0, 6.2832); g.fill(); g.stroke(); }
      else { g.fillStyle = 'rgba(80,50,30,.2)'; g.beginPath(); g.ellipse(x, y, u * 0.45, u * 0.14, 0, 0, 6.2832); g.fill(); }
      drawRunner(g, this.ctx.players[i], x + wob, y, u * 0.8, this.jolt[i] > 0.25 ? 'hit' : this.jolt[i] > 0 ? 'down' : this.x[i] >= GOAL * 0.985 ? 'cheer' : run ? 'run' : this.x[i] > 0.02 * GOAL ? 'aim' : 'stand', this.cyc[i]);
      if (this.jolt[i] > 0) { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, '!', x + u * 0.5, y - u * 1.2, u * 0.6, '#F58E84', INK); }
      if (i === this.me) { g.textAlign = 'center'; g.textBaseline = 'middle'; outlinedText(g, 'DU', x, y - u * 1.62, 14, INK, CREAM); }
    });
    this.chips.draw(g, dt); g.restore();
    this.signs(g, dt, sky, x1, p, o);
  }

  /** Solid ground: a folded meadow, on it the track with one lane per runner. Everybody runs on paper, nobody in the air. */
  private meadow(g: CanvasRenderingContext2D, W: number, H: number, sky: number, x0: number, x1: number, laneTop: number, laneBot: number, lanes: number, u: number): void {
    const wood = sprite('bo_wiese'), way = sprite('bo_weg'), y0 = sky + u * 0.35, kerb = (laneBot - laneTop) * 0.06, a = laneTop - u * 0.42 - kerb, b = laneBot + 10 + kerb;
    g.fillStyle = '#A8DDA6'; g.fillRect(-20, y0, W + 40, H - y0 + 20); if (wood) { const k = Math.max((W + 40) / wood.width, (H - y0 + 20) / wood.height); g.drawImage(wood, 0, 0, (W + 40) / k, (H - y0 + 20) / k, -20, y0, W + 40, H - y0 + 20); }
    g.fillStyle = '#8CC78B'; g.fillRect(-20, y0 - 5, W + 40, 6); // edge of the meadow
    g.fillStyle = 'rgba(60,90,50,.28)'; g.fillRect(-20, b + 1, W + 40, 7); g.fillStyle = '#F3CDA0'; g.fillRect(-20, a, W + 40, b - a); if (way) g.drawImage(way, -20, a, W + 40, b - a);
    if (lanes > 1) { const d = (laneBot - laneTop) / (lanes - 1), th = lanes > 7 ? 3 : 5; for (let k = 0; k < lanes - 1; k++) { const y = laneTop + d * (k + 0.5) + Math.min(6, d * 0.12); g.fillStyle = 'rgba(120,72,40,.45)'; g.fillRect(-20, y + th - 1, x1 + 20, 2.5); g.fillStyle = '#FFFDF6'; g.fillRect(-20, y, x1 + 20, th); } }
    if (!this.reduced) for (let k = 0; k < 3; k++) { const q = this.time * 0.25 + k * 2.1; strip(g, 'pc_falter', 6, this.time * 6 + k * 2, W * (0.2 + k * 0.2) + Math.sin(q * 1.7) * 60, sky + 10 + k * 12 + Math.sin(q * 3.1) * 14, 24, Math.sin(q * 2) * 0.5); }
    const line = (x: number, w: number): void => { const n = Math.max(6, Math.round((b - a) / 14)), h = (b - a - 12) / n; for (let k = 0; k < n; k++) for (let c = 0; c < 2; c++) { g.fillStyle = (k + c) % 2 ? '#5A4650' : CREAM; g.fillRect(x + (c * w) / 2, a + 6 + k * h, w / 2, h + 0.5); } };
    g.fillStyle = CREAM; g.fillRect(x0 - 4, a + 6, 8, b - a - 12); line(x1 - 4, 18); flag(g, 'ziel', x1 + 5, a + 8, 50, this.reduced ? 0 : this.time);
  }

  /** The ox: from behind (tail) while it looks away, face with eyes when it watches. A player as ox keeps the own animal. */
  private ox(g: CanvasRenderingContext2D, x: number, y: number, r: number, who: number): void {
    const f = this.face, look = f < 0, k = Math.max(0.12, Math.abs(f)), pl = who >= 0 ? this.ctx.players[who] : null;
    g.fillStyle = 'rgba(80,50,30,.22)'; g.beginPath(); g.ellipse(x, y + r * 1.42, r * 1.15, r * 0.22, 0, 0, 6.2832); g.fill();
    const t = this.reduced ? 0 : this.time, snort = look && !this.reduced ? Math.abs(Math.sin(t * 5.5)) * 0.02 : 0, breath = 1 + Math.sin(t * 2.4) * 0.012 + snort;
    g.save(); g.translate(x, y + r * 1.45); g.scale(k, breath); const w = r * 2.75, h = (w * 300) / 260;
    put(g, look && !pl ? 'pd_ochse_vorn' : 'pd_ochse_hinten', 0, -h * 0.49, w, 0, 0, pl ? pl.color : '');
    if (!look) { g.strokeStyle = '#8A5A3A'; g.lineWidth = r * 0.1; g.lineCap = 'round'; const q = Math.sin(t * 3); g.beginPath(); g.moveTo(0, -r * 1.5); g.quadraticCurveTo(r * 0.4 * q, -r * 1.1, r * 0.34 * q, -r * 0.72); g.stroke(); g.fillStyle = '#4A3F48'; g.beginPath(); g.moveTo(r * 0.34 * q - r * 0.1, -r * 0.76); g.lineTo(r * 0.34 * q + r * 0.1, -r * 0.76); g.lineTo(r * 0.4 * q, -r * 0.45); g.closePath(); g.fill(); }
    g.restore();
    if (pl && look) drawFace(g, pl, x, y - r * 0.3, r * 1.75 * k);
    if (look && !pl && !this.reduced) for (let i = 0; i < 4; i++) { const e = (t * 1.6 + i / 4) % 1, d = i & 1 ? 1 : -1; g.fillStyle = `rgba(255,249,238,${0.8 * (1 - e)})`; g.beginPath(); g.arc(x + d * r * (0.25 + e * 0.8), y + r * (0.18 + e * 0.2), r * (0.05 + e * 0.13), 0, 6.2832); g.fill(); } // steam from the nose
  }

  /** Every text sits in the strip above the meadow, so that it never covers a runner. */
  private signs(g: CanvasRenderingContext2D, dt: number, sky: number, x1: number, p: number, o: number): void {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (p === COUNT || p === WATCH) { // speech bubble
      const word = p === WATCH ? '34!' : this.called === 2 ? '1 · 2 ·' : '1 ·', big = p === WATCH ? 40 : 28, bw = p === WATCH ? 110 : 96, bx = x1 - bw * 0.35, by = Math.max(edges.t + 32, sky - 14);
      g.fillStyle = p === WATCH ? '#FFD95E' : CREAM; g.strokeStyle = LINE; g.lineWidth = 3; g.beginPath(); g.roundRect(bx - bw / 2, by - 26, bw, 52, 14); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = `400 ${big}px ${DISPLAY}`; g.fillText(word, bx, by + 2);
    }
    const cx = (edges.l + x1) / 2 - 30, ty = (edges.t + sky) / 2 + 4, mine = o === this.me && this.me >= 0;
    if (this.note.t > 0) { this.note.t -= dt; g.globalAlpha = Math.min(1, Math.max(0, this.note.t) * 4); outlinedText(g, this.note.text, cx, ty, 32, INK, CREAM, x1 - 150); g.globalAlpha = 1; return; }
    if (p === WATCH) { outlinedText(g, mine ? 'Wer bewegt sich?' : 'STOPP!', cx, ty, mine ? 30 : 44, INK, CREAM, x1 - 150); return; }
    if (this.me < 0 || p === PAUSE || !this.got) return;
    const tip = mine ? (p === AWAY ? 'Tippen = umdrehen!' : p === COUNT ? 'Nochmal tippen = antäuschen' : '') : p === AWAY ? (this.holding ? '' : 'Halten = schleichen') : 'Loslassen!';
    if (!tip) return;
    g.font = `400 18px ${DISPLAY}`; const tw = g.measureText(tip).width + 36;
    g.fillStyle = tip === 'Loslassen!' ? '#F58E84' : CREAM; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(cx - tw / 2, ty - 16, tw, 32, 16); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(tip, cx, ty + 1);
  }
  hud(): string { return this.me < 0 || !this.got ? '' : this.turn.o === this.me ? 'Du bist der Ochse' : `${this.s[this.me]} Punkte`; }
  end(): void { this.alive = false; this.timers.forEach(clearTimeout); this.offs.forEach((f) => f()); this.ctx.onEvent = undefined; this.root.remove(); }
}
