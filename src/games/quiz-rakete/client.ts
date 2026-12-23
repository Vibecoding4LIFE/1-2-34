// Quizrakete client: a canvas sky with one rocket per player + DOM question/answer buttons.
// The client has no question bank: texts arrive from the host with shuffled answers, the correct index arrives at the reveal.
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { MAX_POINTS } from './logic';
import type { QuizEvent } from './logic';
import { QUIZ_CATS } from './questions';
import { put } from '../../ui/floors';
import { drawFace } from '../../core/figure-canvas';
import type { FigureLike } from '../../core/figure';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const SHAPES = ['▲', '●', '■', '◆'];
const COLORS = ['#F58E84', '#A6DAF7', '#FFD95E', '#7FCF97'];
const STYLE_ID = 'qr-style';
const CSS = `
.qr-root{position:absolute;inset:0;display:flex;flex-direction:column;font-family:${FONT};color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none}
.qr-sky{position:relative;flex:0 0 34%;min-height:0}
.qr-sky canvas{display:block;width:100%;height:100%}
.qr-main{flex:1;min-height:0;display:flex;flex-direction:column;padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px));gap:8px}
.qr-head{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;opacity:.95}
.qr-cat{background:#ffffff22;border-radius:999px;padding:3px 10px}
.qr-q{font-weight:900;font-size:clamp(20px,5.2vmin,34px);line-height:1.15;min-height:2.4em;display:flex;align-items:center;text-wrap:balance}
.qr-timer{height:12px;border-radius:8px;background:#ffffff26;overflow:hidden;flex:none}
.qr-timer i{display:block;height:100%;width:100%;transform-origin:left center;background:#FFD95E}
.qr-ans{flex:1;min-height:0;display:grid;grid-template-columns:1fr;gap:8px}
.qr-a{position:relative;display:flex;align-items:center;gap:10px;border:4px solid #D9B27C;border-radius:18px;padding:6px 12px;font:800 clamp(17px,4.4vmin,26px)/1.15 ${FONT};color:#0b0320;text-align:left;min-height:48px;box-shadow:0 5px 0 #D9B27C;cursor:pointer;touch-action:manipulation;transition:transform .08s,opacity .2s}
.qr-a:active{transform:translateY(3px);box-shadow:0 2px 0 #D9B27C}
.qr-a .sh{font-size:1.25em;width:1.3em;text-align:center;flex:none}
.qr-a .tx{flex:1;min-width:0;overflow-wrap:break-word;hyphens:auto}
.qr-a .vt{flex:none;white-space:nowrap;font-size:.8em;background:#FBE2BE;border-radius:999px;padding:1px 8px}
.qr-a.dim{opacity:.45}
.qr-a.sel{outline:5px solid #fff;outline-offset:2px}
.qr-a.ok{background:#7FCF97 !important;opacity:1}
.qr-a.bad{opacity:.5}
.qr-a.mine-bad{background:#F58E84 !important;opacity:1}
@media (min-aspect-ratio:6/5){
 .qr-root{flex-direction:row}
 .qr-sky{flex:0 0 36%}
 .qr-ans{grid-template-columns:1fr 1fr}
 .qr-a{font-size:clamp(15px,3.6vmin,22px);gap:8px;padding:6px 10px}
 .qr-a .vt{font-size:.7em;padding:1px 6px}
 .qr-main{padding-top:10px}
 .qr-head,.qr-q,.qr-timer{margin-right:4px}
}
@media (max-height:640px) and (max-aspect-ratio:6/5){
 .qr-sky{flex-basis:25%}
 .qr-main{gap:6px;padding-top:4px}
 .qr-q{min-height:0;font-size:clamp(17px,4.6vmin,26px)}
 .qr-ans{gap:6px;grid-auto-rows:minmax(44px,1fr)}
 .qr-a{min-height:44px;padding:3px 10px;border-width:3px;font-size:clamp(16px,4vmin,20px)}
}
html.hc .qr-a{border-color:#000;border-width:5px}
html.big .qr-q{font-size:clamp(24px,6vmin,40px)}
`;

interface Rocket { y: number; flame: number; pop: number }
interface Float { idx: number; text: string; t: number; good: boolean }
interface Star { x: number; y: number; r: number; s: number }

function h(tag: string, cls?: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class QuizClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private styleEl: HTMLStyleElement | null = null;
  private cv!: ReturnType<ClientCtx['createCanvas']>;
  private skyEl!: HTMLElement;
  private head!: HTMLElement;
  private catEl!: HTMLElement;
  private cntEl!: HTMLElement;
  private qEl!: HTMLElement;
  private timer!: HTMLElement;
  private timerBar!: HTMLElement;
  private btns: HTMLButtonElement[] = [];
  private offs: (() => void)[] = [];
  private resizeTimers: number[] = [];
  private alive = true;
  private reduced = false;

  private me = -1;
  private scores: number[] = [];
  private answered = new Set<number>();
  private rockets: Rocket[] = [];
  private floats: Float[] = [];
  private stars: Star[] = [];
  private time = 0;
  // current question
  private qi = -1;
  private qn = 0;
  private qAt = 0;
  private qW = 0;
  private nAns = 4;
  private chosen = -1;
  private revealed = false;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.reduced = document.documentElement.classList.contains('rm');
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.scores = ctx.players.map(() => 0);
    this.rockets = ctx.players.map(() => ({ y: 0, flame: Math.random() * 6, pop: 0 }));
    for (let i = 0; i < 60; i++) this.stars.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.4, s: Math.random() * 6 });
    this.styleEl = document.createElement('style');
    this.styleEl.id = STYLE_ID; this.styleEl.textContent = CSS;
    document.head.append(this.styleEl);

    this.root = h('div', 'qr-root');
    this.skyEl = h('div', 'qr-sky');
    this.cv = ctx.createCanvas(this.skyEl);
    const main = h('div', 'qr-main');
    this.head = h('div', 'qr-head');
    this.catEl = h('span', 'qr-cat', 'Gleich geht\'s los …');
    this.cntEl = h('span', '', '');
    this.head.append(this.catEl, this.cntEl);
    this.qEl = h('div', 'qr-q', 'Mach dich bereit!');
    this.timer = h('div', 'qr-timer'); this.timerBar = h('i'); this.timer.append(this.timerBar);
    const ans = h('div', 'qr-ans');
    for (let i = 0; i < 4; i++) {
      const b = h('button', 'qr-a') as HTMLButtonElement;
      b.style.background = COLORS[i];
      b.append(h('span', 'sh', SHAPES[i]), h('span', 'tx', ''), h('span', 'vt', ''));
      (b.lastChild as HTMLElement).style.display = 'none';
      b.disabled = true;
      b.setAttribute('aria-label', `Antwort ${i + 1}`);
      const on = (e: Event) => { e.preventDefault(); this.pick(i); };
      b.addEventListener('pointerdown', on);
      this.offs.push(() => b.removeEventListener('pointerdown', on));
      ans.append(b); this.btns.push(b);
    }
    main.append(this.head, this.qEl, this.timer, ans);
    this.root.append(this.skyEl, main);
    el.append(this.root);
    ctx.onEvent = (e) => this.onEvent(e as QuizEvent);
    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => { const k = '1234'.indexOf(e.key); const l = 'abcd'.indexOf(e.key.toLowerCase()); const i = k >= 0 ? k : l; if (i >= 0 && !e.repeat) this.pick(i); };
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
    }
  }

  start(): void {
    for (const ms of [0, 250, 600, 1200]) this.resizeTimers.push(window.setTimeout(() => this.alive && this.cv.resize(), ms));
  }

  hud(): string { return this.qi >= 0 ? `Frage ${this.qi + 1}/${this.qn}` : ''; }

  private canAnswer(): boolean { return !this.ctx.isSpectator && this.qi >= 0 && !this.revealed && this.chosen < 0 && this.ctx.now() < this.qAt + this.qW; }

  private pick(i: number): void {
    if (i >= this.nAns || !this.canAnswer()) return;
    this.chosen = i;
    this.ctx.send({ q: this.qi, a: i, t: this.ctx.now() });
    this.ctx.audio.sfx('click');
    this.ctx.haptics(12);
    this.btns.forEach((b, k) => { b.classList.toggle('sel', k === i); b.classList.toggle('dim', k !== i); b.disabled = true; });
    (this.btns[i].querySelector('.vt') as HTMLElement).style.display = '';
    (this.btns[i].querySelector('.vt') as HTMLElement).textContent = '✔ gesperrt';
  }

  private onEvent(e: QuizEvent): void {
    if (!e || typeof e !== 'object') return;
    if (e.k === 'q') {
      this.qi = e.i; this.qn = e.n; this.qAt = e.at; this.qW = e.w; this.chosen = -1; this.revealed = false;
      this.nAns = Math.min(4, e.a.length);
      const cat = QUIZ_CATS[e.c] ?? QUIZ_CATS.allg;
      this.catEl.textContent = `${cat.emoji} ${cat.name}`;
      this.cntEl.textContent = `Frage ${e.i + 1} von ${e.n}`;
      this.qEl.textContent = e.q;
      this.btns.forEach((b, k) => {
        b.style.display = k < this.nAns ? '' : 'none';
        b.className = 'qr-a'; b.style.background = COLORS[k];
        (b.querySelector('.sh') as HTMLElement).textContent = SHAPES[k]; // drop the ✔/✖ of the previous question
        (b.querySelector('.tx') as HTMLElement).textContent = e.a[k] ?? '';
        const vt = b.querySelector('.vt') as HTMLElement; vt.style.display = 'none'; vt.textContent = '';
        b.disabled = this.ctx.isSpectator;
      });
      this.answered.clear();
      this.ctx.audio.sfx('whoosh', { volume: 0.4 });
    } else if (e.k === 'r') {
      if (e.i !== this.qi) return;
      this.revealed = true;
      this.btns.forEach((b, k) => {
        b.disabled = true; b.classList.remove('dim', 'sel');
        if (k === e.c) b.classList.add('ok'); else if (k === this.chosen) b.classList.add('mine-bad'); else b.classList.add('bad');
        const vt = b.querySelector('.vt') as HTMLElement;
        if (k < e.v.length) { vt.style.display = ''; vt.textContent = `👥 ${e.v[k]}`; }
        const sh = b.querySelector('.sh') as HTMLElement;
        sh.textContent = k === e.c ? '✔' : k === this.chosen ? '✖' : SHAPES[k];
      });
      e.g.forEach((gain, idx) => {
        if (gain > 0) { if (this.rockets.length < 8 || idx === this.me) this.floats.push({ idx, text: `+${gain}`, t: 0, good: true }); // a crowd: only the own points, or the numbers cover each other
          this.rockets[idx].pop = 1; }
      });
      const mine = e.g[this.me] ?? -1;
      this.ctx.audio.sfx(mine > 0 ? 'score' : mine === 0 ? 'error' : 'miss', { volume: 0.7 });
      if (mine > 0) this.ctx.haptics([15, 25, 15]); else if (mine === 0) this.ctx.haptics(60);
      this.catEl.textContent = mine > 0 ? `✔ +${mine} Punkte` : mine === 0 ? '✖ Leider falsch' : '⏱ Keine Antwort';
    }
  }

  applySnapshot(s: unknown): void {
    const sn = s as { s?: number[]; d?: number[] };
    if (Array.isArray(sn.s)) this.scores = sn.s;
    if (Array.isArray(sn.d)) this.answered = new Set(sn.d);
  }

  render(dt: number): void {
    this.time += dt;
    const now = this.ctx.now();
    // timer bar
    if (this.qi >= 0 && !this.revealed) {
      const f = Math.max(0, Math.min(1, 1 - (now - this.qAt) / this.qW));
      this.timerBar.style.transform = `scaleX(${f})`;
      this.timerBar.style.background = f < 0.25 ? '#F58E84' : '#FFD95E';
      if (f <= 0 && this.chosen < 0) this.btns.forEach((b) => { b.disabled = true; b.classList.add('dim'); });
    } else if (this.revealed) this.timerBar.style.transform = 'scaleX(0)';
    this.drawSky(dt);
  }

  private drawSky(dt: number): void {
    const g = this.cv.ctx, w = this.cv.width(), hgt = this.cv.height();
    if (w < 10 || hgt < 10) return;
    g.clearRect(0, 0, w, hgt);
    g.fillStyle = '#fff';
    for (const s of this.stars) {
      const tw = this.reduced ? 1 : 0.6 + 0.4 * Math.sin(this.time * 2 + s.s);
      g.globalAlpha = 0.7 * tw; g.beginPath(); g.arc(s.x * w, s.y * hgt * 0.85, s.r, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
    // ground
    g.fillStyle = '#A8E6BC'; g.fillRect(0, hgt - 12, w, 12); g.fillStyle = '#7FCF97'; g.fillRect(0, hgt - 12, w, 3);
    const n = this.ctx.players.length;
    const padR = w > 260 ? Math.min(OVERLAY.right - 6, w * 0.22) : 0;
    const left = 10, areaW = w - left - padR - 4;
    const slot = areaW / Math.max(1, n);
    const rw = Math.max(14, Math.min(38, slot * 0.62));
    const top = 34, base = hgt - 22;
    const top1 = Math.max(0, ...this.scores);
    const cap = Math.max(this.qn * MAX_POINTS * 0.8, top1 * 1.05, 1500);
    g.textAlign = 'center';
    this.ctx.players.forEach((p, i) => {
      const r = this.rockets[i];
      const target = Math.min(1, (this.scores[i] ?? 0) / cap);
      r.y += (target - r.y) * Math.min(1, dt * (this.reduced ? 20 : 3.2));
      r.flame += dt * 14; r.pop = Math.max(0, r.pop - dt * 2.5);
      const cx = left + slot * (i + 0.5);
      const cy = base - r.y * (base - top) - rw * 0.8;
      this.rocket(g, cx, cy, rw, p.color, i === this.me, r, p, this.answered.has(i));
      // score label
      g.font = `700 ${Math.max(11, Math.min(14, slot * 0.4))}px ${FONT}`; g.fillStyle = '#fff';
      const sy = Math.min(hgt - 4, cy + rw * 1.95 + 12); g.strokeStyle = '#FFF9EE'; g.lineWidth = 4; g.lineJoin = 'round';
      g.strokeText(String(this.scores[i] ?? 0), cx, sy); g.fillText(String(this.scores[i] ?? 0), cx, sy);
    });
    // floating gains
    g.font = `900 18px ${FONT}`;
    for (let k = this.floats.length - 1; k >= 0; k--) {
      const f = this.floats[k]; f.t += dt;
      if (f.t > 1.6) { this.floats.splice(k, 1); continue; }
      const r = this.rockets[f.idx];
      const cx = left + slot * (f.idx + 0.5), cy = base - r.y * (base - top) - rw * 2.2 - f.t * 28;
      g.globalAlpha = Math.min(1, (1.6 - f.t) * 3); g.fillStyle = '#2B211C'; g.strokeStyle = '#FFF9EE'; g.lineWidth = 5;
      g.strokeText(f.text, cx, cy); g.fillText(f.text, cx, cy);
    }
    g.globalAlpha = 1;
  }

  private rocket(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, color: string, mine: boolean, r: Rocket, who: FigureLike, locked: boolean): void {
    const hh = w * 1.9, s = 1 + r.pop * 0.18;
    g.save(); g.translate(cx, cy); g.scale(s, s);
    // flame
    const fl = (this.reduced ? 0.8 : 0.7 + 0.3 * Math.sin(r.flame)) * (0.5 + Math.min(1, r.y * 2));
    put(g, 'flamme_s', 0, hh * 0.52 + hh * 0.22 * fl, w * 0.62, hh * 0.5 * fl);
    if (!put(g, 'rakete', 0, 0, w * 1.45, hh * 1.15, 0, color)) { g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, w * 0.45, hh * 0.55, 0, 0, 7); g.fill(); }
    g.fillStyle = '#FFF9EE'; g.beginPath(); g.arc(0, -hh * 0.07, w * 0.36, 0, 7); g.fill();
    drawFace(g, who, 0, -hh * 0.07, w * 0.5);
    g.restore();
    if (mine) { g.fillStyle = '#fff'; g.font = `900 11px ${FONT}`; g.strokeStyle = '#FFF9EE'; g.lineWidth = 4; g.strokeText('DU', cx, cy - hh * 0.78); g.fillText('DU', cx, cy - hh * 0.78); }
    if (locked) { g.font = `12px ${FONT}`; g.fillText('✔', cx + w * 0.8, cy - hh * 0.45); }
  }

  end(): void {
    this.alive = false;
    this.resizeTimers.forEach(clearTimeout);
    this.offs.forEach((f) => f());
    this.offs = [];
    this.styleEl?.remove();
    this.root.remove();
  }
}
