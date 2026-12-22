// Bomben-Weitergabe client: canvas arena (players in a ring, the bomb sits at the holder, ticking speeds up with the
// bomb's age) + a DOM task panel for the holder. Never knows the fuse; only the bomb age from the host.
import { fitText } from '../../core/text-fit';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { createSwipe } from '../../input';
import { DIRS, SYMBOLS } from './logic';
import { drawFigure } from '../../core/figure-canvas';
import { sprite, put } from '../../ui/floors';

interface Snap { st: 0 | 1 | 2 | 3; h: number; e: number; n: number; tk: number[]; o: number[]; lk: 0 | 1; b: number; tl: number }
interface Part { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number }

const CSS = `
.bb{position:absolute;inset:0;display:flex;flex-direction:column;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:none}
.bb *{box-sizing:border-box}
.bb-arena{flex:1;min-height:0;position:relative}
.bb-arena canvas{position:absolute;left:0;top:0;display:block}
.bb-panel{flex:0 0 auto;padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px;align-items:center;min-height:170px;justify-content:center}
.bb-q{font-weight:900;font-size:1.25rem;text-align:center}
.bb-opts{display:grid;grid-template-columns:repeat(4,minmax(0,76px));gap:10px}
.bb-o{height:76px;border-radius:18px;border:4px solid #D9B27C;background:#fff;font-size:2.2rem;cursor:pointer;box-shadow:0 4px 0 #D9B27C;padding:0;font-family:inherit;color:#222}
.bb-o:active{transform:translateY(2px)}
.bb-o small{display:block;font-size:.7rem;font-weight:900;margin-top:-6px;color:#555}
.bb-pad{display:grid;grid-template-columns:repeat(4,56px);gap:8px}
.bb-pad button{height:56px;border-radius:14px;border:3px solid #D9B27C;background:#FFD95E;font-size:1.6rem;font-weight:900;cursor:pointer;padding:0}
.bb-swipe{width:min(100%,300px);height:84px;border-radius:20px;border:4px dashed #FFD95E;display:flex;align-items:center;justify-content:center;font-size:3rem;background:rgba(255,255,255,.08)}
.bb-wait{font-weight:800;opacity:.9;text-align:center}
.bb-lock{color:#F58E84}
@media (orientation:landscape) and (max-height:520px){
  .bb{flex-direction:row}
  .bb-panel{width:36%;min-height:0;margin:8px 10px 10px 0;padding:10px}
  .bb-opts{grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.bb-o{height:92px;font-size:2.6rem}.bb-wait{font-size:1.25rem}
  .bb-swipe{width:100%;height:120px;font-size:3.4rem}
  .bb-pad{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%}.bb-pad button{height:58px}
}
`;

export class BombClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private arena!: HTMLElement;
  private panel!: HTMLElement;
  private cv!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private ro: ResizeObserver | null = null;
  private offs: (() => void)[] = [];
  private w = 100; private h = 100;
  private snap: Snap | null = null;
  private myIdx = -1;
  private age = 0;
  private tickT = 0;
  private bx = 0; private by = 0; private bombInit = false;
  private parts: Part[] = [];
  private shake = 0;
  private flash = 0;
  private banner = ''; private bannerT = 0;
  private sig = '';
  private time = 0;
  private reduced = false;
  private pad: { x: number; y: number }[] = [];
  private boomFx: { x: number; y: number; t: number } | null = null;
  private r = 20;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.reduced = document.documentElement.classList.contains('rm');
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.root = document.createElement('div'); this.root.className = 'bb';
    const st = document.createElement('style'); st.textContent = CSS;
    this.arena = document.createElement('div'); this.arena.className = 'bb-arena';
    this.cv = document.createElement('canvas'); this.arena.append(this.cv);
    this.panel = document.createElement('div'); this.panel.className = 'bb-panel';
    this.root.append(st, this.arena, this.panel);
    el.append(this.root);
    this.g = this.cv.getContext('2d')!;
    this.fit();
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.arena); }
    ctx.onEvent = (e) => this.onEvent(e);
    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => {
        const m: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, '1': 10, '2': 11, '3': 12, '4': 13 };
        const v = m[e.key]; if (v === undefined) return;
        e.preventDefault();
        this.answer(v >= 10 ? v - 10 : v, v >= 10);
      };
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
      this.offs.push(createSwipe(this.root, { onSwipe: (dir) => this.answer(DIRS.indexOf(dir), false) }));
    }
  }

  start(): void {}

  private fit(): void {
    const w = this.arena.clientWidth, h = this.arena.clientHeight;
    if (w < 20 || h < 20) return;
    this.w = w; this.h = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layout();
  }

  private layout(): void {
    const n = this.ctx.players.length;
    const topPad = this.w > 500 ? 0 : 0;
    const rr = Math.max(15, Math.min(44, Math.min(this.w, this.h) / (n > 8 ? 13 : n > 5 ? 11.5 : 10.5))) // small enough to leave clear gaps;
    this.r = rr;
    const cx = this.w / 2 - (this.w < 500 ? 36 : 0), cy = this.h / 2 + topPad;
    const Rx = Math.max(40, this.w / 2 - (this.w < 500 ? 36 : 0) - rr - 14), Ry = Math.max(40, this.h / 2 - rr - 22);
    // same distance along the ellipse for everybody (same angles would crowd the players at the left and right end)
    const S = 360, arc = [0]; for (let k = 1; k <= S; k++) { const a = (k - 0.5) / S * 6.2832; arc.push(arc[k - 1] + Math.hypot(Math.cos(a) * Rx, Math.sin(a) * Ry)); }
    this.pad = this.ctx.players.map((_, i) => { const want = i / n * arc[S]; let k = 0; while (arc[k + 1] <= want && k < S) k++; const a = -Math.PI / 2 + k / S * 6.2832; return { x: cx + Math.cos(a) * Rx, y: cy + Math.sin(a) * Ry }; });
    if (!this.bombInit && this.snap && this.snap.h >= 0) { this.bx = this.pad[this.snap.h].x; this.by = this.pad[this.snap.h].y; this.bombInit = true; }
  }

  private answer(a: number, isTap: boolean): void {
    const s = this.snap;
    if (!s || s.st !== 1 || s.h !== this.myIdx || this.ctx.isSpectator || s.lk) return;
    const kind = s.tk[0];
    if (isTap !== (kind === 0)) return;
    this.ctx.send({ k: 'a', n: s.n, a });
    this.ctx.audio.sfx('tap'); this.ctx.haptics(10);
  }

  private onEvent(e: unknown): void {
    const ev = e as { k?: string; f?: number; t?: number; p?: number };
    if (ev.k === 'pass' && typeof ev.t === 'number') {
      this.ctx.audio.sfx('whoosh');
      if (ev.t === this.myIdx) { this.ctx.haptics([40, 40, 40]); this.banner = '💣 Du hast die Bombe!'; this.bannerT = 1; }
    } else if (ev.k === 'miss') {
      if (ev.p === this.myIdx) { this.ctx.audio.sfx('error'); this.ctx.haptics(60); }
    } else if (ev.k === 'boom' && typeof ev.p === 'number') {
      const p = this.pad[ev.p]; const pl = this.ctx.players[ev.p];
      this.ctx.audio.sfx('explode'); if (!this.reduced) this.shake = 0.5;
      this.flash = this.reduced ? 0 : 0.35; if (p) this.boomFx = { x: p.x, y: p.y, t: 0 };
      if (p) for (let i = 0; i < (this.reduced ? 10 : 36); i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 260; this.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.8 + Math.random() * 0.5, c: ['#F58E84', '#F5C242', '#FFD95E'][i % 3], r: 3 + Math.random() * 5 }); }
      this.banner = `💥 ${pl?.name ?? ''} ist raus!`; this.bannerT = 1.8;
      if (ev.p === this.myIdx) this.ctx.haptics([300, 60, 200]);
    }
  }

  applySnapshot(raw: unknown): void {
    const s = raw as Snap;
    const prevB = this.snap?.b;
    this.snap = s;
    if (Math.abs(s.e - this.age) > 0.35 || s.b !== prevB || s.st !== 1) this.age = s.e;
    if (!this.bombInit && s.h >= 0 && this.pad[s.h]) { this.bx = this.pad[s.h].x; this.by = this.pad[s.h].y; this.bombInit = true; }
    const sig = [s.st, s.h, s.n, s.lk, s.o.length].join('|');
    if (sig !== this.sig) { this.sig = sig; this.paintPanel(); }
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] { const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; }

  private paintPanel(): void {
    const s = this.snap!;
    const p = this.panel; p.textContent = '';
    const mine = s.st === 1 && s.h === this.myIdx && !this.ctx.isSpectator;
    if (!mine) {
      const out = s.o.includes(this.myIdx);
      const alive = this.ctx.players.length - s.o.length;
      const t = s.st === 3 ? 'Vorbei!' : out ? 'Du bist raus – schau zu 👀' : s.st === 1 ? `${this.ctx.players[s.h]?.name ?? ''} hat die Bombe – hoffentlich nicht du …` : 'Macht euch bereit …';
      p.append(this.el('div', 'bb-wait', t), this.el('div', 'bb-wait', `Noch im Spiel: ${alive}`));
      return;
    }
    const kind = s.tk[0];
    if (kind === 0) {
      p.append(this.el('div', 'bb-q', `Tippe auf ${SYMBOLS[s.tk[1]]}`));
      const g = this.el('div', 'bb-opts');
      s.tk.slice(2).forEach((sym, i) => {
        const b = this.el('button', 'bb-o'); b.textContent = SYMBOLS[sym]; b.append(this.el('small', '', String(i + 1)));
        b.setAttribute('aria-label', `Symbol ${i + 1}`);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.answer(i, true); });
        g.append(b);
      });
      p.append(g);
    } else {
      const d = s.tk[1];
      const arrow = ['⬆️', '➡️', '⬇️', '⬅️'][d];
      p.append(this.el('div', 'bb-q', kind === 1 ? 'Wische in Pfeilrichtung!' : '↔ Wische ENTGEGEN der Pfeilrichtung!'));
      p.append(this.el('div', 'bb-swipe', arrow));
      const pad = this.el('div', 'bb-pad');
      ['⬆', '➡', '⬇', '⬅'].forEach((c, i) => { const b = this.el('button', '', c); b.setAttribute('aria-label', ['Hoch', 'Rechts', 'Runter', 'Links'][i]); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.answer(i, false); }); pad.append(b); });
      p.append(pad);
    }
    if (s.lk) p.append(this.el('div', 'bb-wait bb-lock', 'Falsch! Kurz gesperrt …'));
  }

  render(dt: number): void {
    const s = this.snap; if (!s) return;
    this.time += dt;
    if (s.st === 1) this.age += dt;
    // ticking: interval shrinks with the bomb's age (the fuse itself stays secret)
    if (s.st === 1) {
      const k = Math.min(1, this.age / 14);
      const interval = 0.85 - 0.65 * k;
      this.tickT -= dt;
      if (this.tickT <= 0) {
        this.tickT = interval;
        this.ctx.audio.sfx('tick', { pitch: 0.9 + k * 0.9, volume: s.h === this.myIdx ? 1 : 0.5 });
        this.ctx.audio.setIntensity(0.3 + k * 0.7);
        if (s.h === this.myIdx) this.ctx.haptics(6 + Math.round(k * 14));
      }
    } else this.tickT = 0;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.boomFx && (this.boomFx.t += dt) > 0.8) this.boomFx = null;
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    this.draw(s);
  }

  private draw(s: Snap): void {
    const g = this.g, n = this.ctx.players.length, r = this.r;
    g.save();
    g.clearRect(0, 0, this.w, this.h);
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);
    // players
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const pl = this.ctx.players[i], pos = this.pad[i]; if (!pos) continue;
      const out = s.o.includes(i), hold = s.st === 1 && s.h === i;
      g.globalAlpha = out ? 0.35 : 1;
      g.beginPath(); g.arc(pos.x, pos.y, r * 1.08, 0, 7);
      if (hold) { g.lineWidth = 5; g.strokeStyle = '#F58E84'; g.setLineDash([8, 5]); g.stroke(); g.setLineDash([]); }
      drawFigure(g, pl, pos.x, pos.y, r * 0.95);
      if (out) { g.font = `900 ${Math.round(r * 1.2)}px system-ui`; g.fillStyle = '#F58E84'; g.fillText('✖', pos.x, pos.y); }
      g.globalAlpha = out ? 0.5 : 1;
      g.fillStyle = i === this.myIdx ? '#8A4304' : '#2B211C';
      fitText(g, i === this.myIdx ? 'Du' : pl.name.slice(0, 8), pos.x, pos.y + r + 14, Math.max(40, r * 2.6), n > 8 ? 11 : 13, { weight: 800, family: 'system-ui,sans-serif', minPx: 9, stroke: '#FFF9EE', lineWidth: 4 });
      g.globalAlpha = 1;
    }
    // bomb
    if (s.st === 1 && s.h >= 0 && this.pad[s.h]) {
      const t = this.pad[s.h];
      const cx = this.w / 2 - (this.w < 500 ? 36 : 0), cy = this.h / 2;
      const tx = t.x + (cx - t.x) * 0.44, ty = t.y + (cy - t.y) * 0.44;
      const k = Math.min(1, this.age / 14);
      this.bx += (tx - this.bx) * Math.min(1, 14 * (1 / 60)); this.by += (ty - this.by) * Math.min(1, 14 * (1 / 60));
      const wob = this.reduced ? 0 : Math.sin(this.time * (8 + 24 * k)) * (2 + 6 * k);
      const size = Math.min(84, r * 1.7) * (1 + 0.08 * Math.sin(this.time * (6 + 20 * k)));
      g.font = `${Math.round(size)}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      put(g, k > 0.5 ? 'bombe_a' : 'bombe', this.bx + wob, this.by, size * 1.15);
      if (!this.reduced) { g.fillStyle = k > 0.6 ? '#F58E84' : '#F5C242'; g.beginPath(); g.arc(this.bx + size * 0.3 + wob, this.by - size * 0.62, 3 + 3 * Math.abs(Math.sin(this.time * 18)), 0, 7); g.fill(); }
      // centre text
      g.fillStyle = '#2B211C'; g.textBaseline = 'middle';
      const mine = s.h === this.myIdx;
      const tw = Math.max(80, this.w - 110);
      if (this.w < this.h || mine) { fitText(g, mine ? 'DU HAST SIE!' : `${this.ctx.players[s.h]?.name ?? ''}`, cx, cy - 14, tw, 20, { family: 'system-ui,sans-serif', minPx: 12, stroke: '#FFF9EE', lineWidth: 5 });
      g.fillStyle = '#2B211C'; fitText(g, mine ? 'Schnell weitergeben!' : 'hält die Bombe', cx, cy + 10, tw, 14, { weight: 700, family: 'system-ui,sans-serif', minPx: 11, stroke: '#FFF9EE', lineWidth: 4 }); } // landscape: the panel beside it says who has it
    }
    // banner
    if (this.bannerT > 0) {
      g.globalAlpha = Math.min(1, this.bannerT * 2); g.textAlign = 'center'; g.fillStyle = '#8A4304';
      const bx = this.w / 2 - (this.w < 500 ? 36 : 0);
      fitText(g, this.banner, bx, this.h / 2 + 46, Math.max(80, this.w - 110), 22, { stroke: '#FFF1DC', lineWidth: 5, family: 'system-ui,sans-serif', minPx: 12 }); g.globalAlpha = 1;
    }
    if (this.boomFx) { const ex = sprite('bom_02_explosion'); if (ex) { const k = this.boomFx.t / 0.8, sz = r * (2 + 4 * k); g.globalAlpha = Math.max(0, 1 - k * k); g.drawImage(ex, this.boomFx.x - sz / 2, this.boomFx.y - sz / 2, sz, sz); g.globalAlpha = 1; } }
    for (const p of this.parts) { g.globalAlpha = Math.max(0, Math.min(1, p.life)); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    g.restore();
    if (this.flash > 0) { g.fillStyle = `rgba(255,240,200,${this.flash})`; g.fillRect(0, 0, this.w, this.h); }
  }

  hud(): string { return ''; }

  end(): void {
    for (const o of this.offs) o();
    this.offs = []; this.ro?.disconnect();
    this.root.remove();
  }
}
