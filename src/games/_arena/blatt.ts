// "Blatt": the common sheet of paper for games without joystick. Host wrapper plus client base with canvas, fingers and
// keys, notes, labels, paper scraps and floating numbers. Own palette, so the canvas is not recoloured.
import { karton } from '../../ui/karton';
import type { ClientCtx, ClientGame, GameMeta, GameModule, HostCtx, HostGame } from '../../core/game-api';
import type { PlayerId, Ranking } from '../../core/types';
import { drawFace } from '../../core/figure-canvas';
import { edges } from '../../ui/device';
import { DISPLAY, Floats, outlinedText, PARTY, Scraps } from './draw';

/** Soft fold edge instead of a black outline: darkens whatever colour lies underneath. */
export const LINE = 'rgba(96,58,70,.42)';
export const INK = '#2B211C', CREAM = '#FFF9EE', INK2 = '#75595F', GOOD = '#7FCF97', BAD = '#F58E84', GOLD = '#F5C242';
export type Lvl = 1 | 2 | 3;
export interface BlattLogic {
  over: boolean;
  input(id: PlayerId, raw: unknown): void; update(dt: number): void; snapshot(): unknown;
  bot(id: PlayerId, d: Lvl): unknown | null; result(): Ranking;
  extra?(): number;
  /** Messages that must not wait: to one player (secret) or to everybody. */
  mail?: { to: PlayerId | null; msg: unknown }[];
}
export class BlattHost<T extends BlattLogic> implements HostGame {
  game!: T; private ctx!: HostCtx; private running = false;
  constructor(private readonly make: (c: HostCtx, ids: string[]) => T) {}
  init(ctx: HostCtx): void { this.ctx = ctx; this.game = this.make(ctx, ctx.players.map((p) => p.id)); }
  start(): void { this.running = true; this.post(); }
  input(id: PlayerId, raw: unknown): void { if (this.running && !this.game.over && raw && typeof raw === 'object') { this.game.input(id, raw); this.post(); } }
  update(dt: number): void { if (this.running && !this.game.over) { this.game.update(dt); this.post(); } }
  private post(): void { const m = this.game.mail; if (!m?.length) return; for (const q of m.splice(0)) if (q.to === null) this.ctx.broadcast(q.msg); else this.ctx.sendTo(q.to, q.msg); }
  snapshot(): unknown { return this.game.snapshot(); }
  botInput(id: PlayerId, d: Lvl): unknown | null { return this.running && !this.game.over ? this.game.bot(id, d) : null; }
  isOver(): boolean { return this.game.over; }
  result(): Ranking { return this.game.result(); }
  extraTimeSec(): number { return this.game.extra?.() ?? 0; }
}
export const blattModule = <T extends BlattLogic>(meta: GameMeta, make: (c: HostCtx, ids: string[]) => T, client: () => ClientGame): GameModule => ({ meta, createHost: () => new BlattHost(make), createClient: client });

export abstract class BlattClient implements ClientGame {
  protected ctx!: ClientCtx; protected root!: HTMLElement; protected g!: CanvasRenderingContext2D; protected canvas!: HTMLCanvasElement;
  protected cw!: () => number; protected ch!: () => number; private resizeCanvas: () => void = () => {};
  protected me = -1; protected n = 0; protected time = 0; protected alive = true; protected got = false; protected reduced = false; protected diff: Lvl = 2;
  protected scraps = new Scraps(); protected floats = new Floats(); protected shake = 0; protected note = { text: '', t: 0, big: false, y: -1 };
  private timers: number[] = []; private offs: (() => void)[] = [];

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx; this.n = ctx.players.length; this.diff = ctx.difficulty; this.reduced = document.documentElement.classList.contains('rm');
    this.root = document.createElement('div'); this.root.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;'; el.appendChild(this.root);
    const cv = ctx.createCanvas(this.root); this.canvas = cv.canvas; this.g = cv.canvas.getContext('2d')!; this.cw = cv.width; this.ch = cv.height; this.resizeCanvas = cv.resize;
    this.me = ctx.isSpectator ? -1 : ctx.players.findIndex((p) => p.id === ctx.me);
    ctx.onEvent = (e) => { if (this.alive) this.event(e as Record<string, unknown>); };
    this.setup();
  }
  start(): void { for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.resizeCanvas(), ms)); }
  end(): void { this.alive = false; this.timers.forEach(clearTimeout); this.offs.forEach((f) => f()); this.offs = []; this.root.remove(); }
  protected abstract setup(): void;
  protected abstract draw(dt: number, g: CanvasRenderingContext2D, W: number, H: number): void;
  protected abstract snap(s: Record<string, unknown>): void;
  protected event(_e: Record<string, unknown>): void { /* optional */ }
  applySnapshot(raw: unknown): void { if (!this.alive || !raw || typeof raw !== 'object') return; this.snap(raw as Record<string, unknown>); this.got = true; }
  render(dt: number): void {
    if (!this.alive) return; const g = this.g, W = this.cw(), H = this.ch(); if (W < 60 || H < 60) return; this.time += dt;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = 1; g.setLineDash([]);
    if (!this.got) { g.fillStyle = '#FBE2BE'; g.fillRect(0, 0, W, H); this.text('Gleich geht’s los …', W / 2, H / 2, 24); g.restore(); return; }
    if (this.shake > 0) { this.shake -= dt; g.translate(Math.sin(this.time * 38) * this.shake * 18, Math.cos(this.time * 31) * this.shake * 10); }
    this.btns.length = 0; this.draw(dt, g, W, H); g.globalAlpha = 1; this.scraps.draw(g, dt); this.floats.draw(g, dt, 24); this.drawNote(dt, W); g.restore();
  }

  protected listen(t: EventTarget, ev: string, fn: (e: never) => void): void { t.addEventListener(ev, fn as EventListener); this.offs.push(() => t.removeEventListener(ev, fn as EventListener)); }
  protected onEnd(f: () => void): void { this.offs.push(f); }
  protected later(ms: number, f: () => void): void { this.timers.push(window.setTimeout(() => this.alive && f(), ms)); }
  /** One finger at a time, positions in canvas pixels. */
  protected finger(down: (x: number, y: number) => void, move?: (x: number, y: number) => void, up?: (x: number, y: number, cancelled: boolean) => void): void {
    let id = -1; const at = (e: PointerEvent): [number, number] => { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.listen(this.canvas, 'pointerdown', (e: PointerEvent) => { if (id >= 0) return; e.preventDefault(); id = e.pointerId; try { this.canvas.setPointerCapture(id); } catch { /* synthetic pointer */ } down(...at(e)); });
    this.listen(window, 'pointermove', (e: PointerEvent) => { if (e.pointerId !== id || !move) return; const c = e.getCoalescedEvents?.() ?? []; if (c.length > 1) for (const q of c) move(...at(q)); else move(...at(e)); });
    for (const ev of ['pointerup', 'pointercancel']) this.listen(window, ev, (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; up?.(...at(e), ev === 'pointercancel'); });
  }
  protected key(fn: (code: string, down: boolean) => boolean): void { for (const ev of ['keydown', 'keyup']) this.listen(window, ev, (e: KeyboardEvent) => { if (!e.repeat && fn(e.code, ev === 'keydown')) e.preventDefault(); }); }

  // --- paper things
  protected name(i: number): string { return this.ctx.players[i]?.name ?? '?'; }
  protected say(text: string, t = 1.4, big = false, y = -1): void { this.note = { text, t, big, y }; }
  private drawNote(dt: number, W: number): void { const q = this.note; if (q.t <= 0) return; q.t -= dt; this.g.globalAlpha = Math.min(1, Math.max(0, q.t) * 4); this.text(q.text, W / 2, q.y >= 0 ? q.y : edges.t + (q.big ? 58 : 34), q.big ? 44 : 28, CREAM, INK, W * 0.66); this.g.globalAlpha = 1; }
  /** Outlined display text (fill with a paper edge). */
  protected text(t: string, x: number, y: number, size: number, edge = CREAM, fill = INK, max = 0): void { this.g.textAlign = 'center'; this.g.textBaseline = 'middle'; outlinedText(this.g, t, x, y, size, fill, edge, max); }
  /** Plain display text; shrinks to fit `max`. */
  protected plain(t: string, x: number, y: number, size: number, col = INK, max = 0, align: CanvasTextAlign = 'center'): void { const g = this.g; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.font = `400 ${size}px ${DISPLAY}`; if (max) { const w = g.measureText(t).width; if (w > max) g.font = `400 ${Math.max(12, (size * max) / w)}px ${DISPLAY}`; } g.fillText(t, x, y + size * 0.04); }
  /** A sheet with a dark contour, a folded corner and a cardboard edge below. */
  protected paper(x: number, y: number, w: number, h: number, bg = CREAM, r = 12, edge = 5, side = '#EBC993'): void {
    const g = this.g; if (edge) { g.fillStyle = side; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y + edge, w, h, r); g.fill(); g.stroke(); }
    g.fillStyle = bg; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.62, y); g.lineTo(x, y + h * 0.9); g.closePath(); g.fill(); g.restore(); g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke();
  }
  protected label(text: string, x = this.cw() / 2, y = this.ch() - edges.b - 24, bg = CREAM, size = 17): void { const g = this.g; g.font = `400 ${size}px ${DISPLAY}`; const w = Math.min(this.cw() - 20, g.measureText(text).width + 32); this.paper(x - w / 2, y - size, w, size * 2, bg, 14, 0); this.plain(text, x, y, size, INK, w - 20); }
  // --- paper buttons: drawn every frame, the rectangles of the last frame are what the finger hits
  private btns: { id: string; x: number; y: number; w: number; h: number }[] = []; private pressed = ''; private pressT = 0;
  protected button(id: string, text: string, x: number, y: number, w: number, h: number, bg = '#FFD95E', side = '#D9A92E', size = 22, on = true): void {
    if (on) this.btns.push({ id, x, y, w, h: h + 6 }); const d = this.pressed === id && this.time - this.pressT < 0.14 ? 4 : 0, g = this.g, a = g.globalAlpha; if (!on) g.globalAlpha = a * 0.5;
    if (!karton(g, x, y + d / 2, w, h + 6, bg, d > 0)) this.paper(x, y + d, w, h, bg, 14, 6 - d, side); if (text) this.plain(text, x + w / 2, y + d + h / 2 + 1, size, INK, w - 18); g.globalAlpha = a;
  }
  protected clearButtons(): void { this.btns.length = 0; }
  protected hitBtn(x: number, y: number): string { let best = '', bd = 14; for (const b of this.btns) { const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = b.id; } } if (best) { this.pressed = best; this.pressT = this.time; } if (best) { this.ctx.haptics(12); this.scraps.burst(x, y, this.reduced ? 0 : 6, PARTY, 150); } return best; }
  protected face(i: number, x: number, y: number, size: number, ring = ''): void { const p = this.ctx.players[i]; if (!p) return; const g = this.g; if (ring) { g.fillStyle = ring; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.arc(x, y, size * 0.66, 0, 6.2832); g.fill(); g.stroke(); } drawFace(g, p, x, y, size); }
  protected tick(x: number, y: number, s: number, ok = true): void { const g = this.g; for (const [c, w] of [[INK, 7], [ok ? '#7FCF97' : '#F58E84', 4]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); if (ok) { g.moveTo(x - s, y); g.lineTo(x - s * 0.2, y + s * 0.7); g.lineTo(x + s, y - s * 0.8); } else { g.moveTo(x - s * 0.7, y - s * 0.7); g.lineTo(x + s * 0.7, y + s * 0.7); g.moveTo(x + s * 0.7, y - s * 0.7); g.lineTo(x - s * 0.7, y + s * 0.7); } g.stroke(); } }
  protected party(x: number, y: number): void { this.scraps.burst(x, y, this.reduced ? 8 : 40, PARTY, 300); }
  /** The diorama behind the canvas is the ground; `a` only lays a thin sheet of light in that colour over it. */
  protected folds(W: number, H: number, a: string, _b = '', _z = 0): void { const g = this.g; g.clearRect(-20, -20, W + 40, H + 40); g.save(); g.globalAlpha = 0.18; g.fillStyle = a; g.fillRect(-20, -20, W + 40, H + 40); g.restore(); }
}
/** For things a phone must not be able to work out from the shared seed. */
export function secretSeed(): number { const c = (globalThis as { crypto?: Crypto }).crypto; return c?.getRandomValues ? c.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296) >>> 0; }
