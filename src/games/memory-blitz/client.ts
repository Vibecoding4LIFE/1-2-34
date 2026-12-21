// Memory-Blitz client: pads with colour + shape + pitch (colour-blind safe). The host sends the sequence at level start;
// the client plays it back from the shared clock, then collects taps and sends the CUMULATIVE list.
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { pitchesFor, type MemEvent } from './logic';
import { figureEl } from '../../core/figure-dom';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const STYLE_ID = 'mb-style';
// Okabe-Ito based colours + distinct shapes
const COLORS = ['#FFB46E', '#7DBDF0', '#7FCF97', '#FFD95E', '#F285A8', '#B79BEA'];
const SHAPES = ['▲', '●', '■', '◆', '★', '⬢'];
const CSS = `
.mb-root{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:6px 10px calc(30px + env(safe-area-inset-bottom,0px));font-family:${FONT};color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
.mb-top{display:flex;flex-direction:column;gap:6px;padding-right:4px}
.mb-msg{font-weight:900;font-size:clamp(18px,4.6vmin,30px);min-height:1.3em}
@media (max-width:520px){.mb-msg{min-height:2.6em;line-height:1.25}}
.mb-prog{display:flex;gap:4px;flex-wrap:wrap;min-height:16px}
.mb-prog i{width:14px;height:14px;border-radius:50%;background:#ffffff33;border:2px solid #fff6}
.mb-prog i.ok{background:#7FCF97;border-color:#fff}
.mb-prog i.bad{background:#F58E84;border-color:#fff}
.mb-chips{display:flex;flex-wrap:wrap;gap:4px}
.mb-chip{position:relative;width:34px;height:34px;border-radius:10px;background:#ffffff1c;display:flex;align-items:center;justify-content:center;font-size:19px}
.mb-chip b{position:absolute;right:-3px;bottom:-5px;font-size:13px;text-shadow:0 0 3px #000}
.mb-chip.me{outline:3px solid #fff}
.mb-board{flex:1;min-height:0;display:grid;gap:10px}
.mb-board.p4{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}
.mb-board.p6{grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr}
@media (max-aspect-ratio:3/4){.mb-board.p6{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr 1fr}}
.mb-pad{border:5px solid #D9B27C;border-radius:26px;display:flex;align-items:center;justify-content:center;font-size:clamp(44px,13vmin,110px);color:#0b0320;cursor:pointer;touch-action:none;filter:saturate(.55) brightness(.9);transition:filter .08s,transform .08s;box-shadow:0 6px 0 #D9B27C;min-height:44px;position:relative}
.mb-pad span{pointer-events:none;opacity:.85}
.mb-pad.lit{filter:saturate(1.5) brightness(1.06);transform:scale(1.05);border-color:#FFF9EE!important;box-shadow:0 0 0 6px #F5C242,0 10px 0 4px #D9B27C!important;z-index:1}
.mb-pad.dis{cursor:default}
.mb-pad .nr{position:absolute;left:10px;top:4px;font-size:16px;font-weight:900;opacity:.7}
html.rm .mb-pad,html.rm .mb-pad.lit{transition:none;transform:none}
html.hc .mb-pad{border-color:#000;border-width:6px}
html.big .mb-msg{font-size:clamp(22px,5.4vmin,36px)}
`;

function h(tag: string, cls?: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class MemClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private styleEl: HTMLStyleElement | null = null;
  private msg!: HTMLElement; private prog!: HTMLElement; private board!: HTMLElement;
  private pads: HTMLElement[] = [];
  private chipEls: HTMLElement[] = [];
  private offs: (() => void)[] = [];
  private timers: number[] = [];
  private me = -1;
  private nPads = 4;
  private pitches: number[] = [];

  private L = 0; private seq: number[] = []; private at = 0; private st = 500; private ia = 0; private ie = 0;
  private played = -1;
  private taps: number[] = [];
  private sentLen = 0;
  private status = 0; // 0 playing, 1 done, 2 failed
  private flush = 0;
  private litUntil: number[] = [];
  private result = '';

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.nPads = ctx.difficulty >= 3 ? 6 : 4;
    this.pitches = pitchesFor(this.nPads as 4 | 6);
    this.litUntil = Array(this.nPads).fill(0);
    this.styleEl = document.createElement('style'); this.styleEl.id = STYLE_ID; this.styleEl.textContent = CSS; document.head.append(this.styleEl);
    this.root = h('div', 'mb-root');
    const top = h('div', 'mb-top');
    this.msg = h('div', 'mb-msg', 'Gleich geht\'s los …');
    this.prog = h('div', 'mb-prog');
    const chips = h('div', 'mb-chips');
    ctx.players.forEach((p, i) => { const c = h('div', 'mb-chip' + (i === this.me ? ' me' : '')); c.append(figureEl(p, 28)); c.title = p.name; c.append(h('b', '', '')); chips.append(c); this.chipEls[i] = c; });
    top.append(this.msg, this.prog, chips);
    this.board = h('div', `mb-board p${this.nPads}`);
    for (let i = 0; i < this.nPads; i++) {
      const b = h('button', 'mb-pad dis');
      b.style.background = COLORS[i];
      b.append(h('span', '', SHAPES[i]), h('span', 'nr', String(i + 1)));
      b.setAttribute('aria-label', `Feld ${i + 1}`);
      const down = (e: Event) => { e.preventDefault(); this.tap(i); };
      b.addEventListener('pointerdown', down);
      this.offs.push(() => b.removeEventListener('pointerdown', down));
      this.board.append(b); this.pads.push(b);
    }
    this.root.append(top, this.board);
    el.append(this.root);
    ctx.onEvent = (e) => this.onEvent(e as MemEvent);
    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= this.nPads && !e.repeat) this.tap(n - 1); };
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
    }
    this.flush = window.setInterval(() => this.doFlush(), 70);
  }

  start(): void { /* host clock drives everything */ }
  hud(): string { return this.L ? `Folge ${this.L}` : ''; }

  private tone(p: number, vol = 0.8): void { this.ctx.audio.sfx('countdown', { pitch: this.pitches[p], volume: vol }); }
  private light(p: number, ms: number): void { this.litUntil[p] = performance.now() + ms; }

  private inputOpen(): boolean { const n = this.ctx.now(); return !this.ctx.isSpectator && this.L > 0 && this.status === 0 && n >= this.ia && n <= this.ie; }

  private tap(p: number): void {
    if (!this.inputOpen()) return;
    const k = this.taps.length;
    this.taps.push(p);
    this.light(p, 160); this.tone(p); this.ctx.haptics(8);
    const dot = this.prog.children[k] as HTMLElement | undefined;
    if (p !== this.seq[k]) {
      this.status = 2; dot?.classList.add('bad');
      this.ctx.audio.sfx('error'); this.ctx.haptics([60, 40, 60]);
      this.msg.textContent = '✖ Falsch! Nächste Runde bist du wieder dabei.';
      this.doFlush(true);
    } else {
      dot?.classList.add('ok');
      if (this.taps.length === this.L) {
        this.status = 1; this.ctx.audio.sfx('score'); this.msg.textContent = '✔ Geschafft! Warte auf die anderen …';
        this.doFlush(true);
      } else this.msg.textContent = `Du bist dran: ${this.taps.length} von ${this.L}`;
    }
  }

  private doFlush(force = false): void {
    if (this.taps.length === this.sentLen && !force) return;
    if (this.taps.length === 0 || this.taps.length === this.sentLen) return;
    this.sentLen = this.taps.length;
    this.ctx.send({ L: this.L, p: this.taps.slice(), t: this.ctx.now() });
  }

  private onEvent(e: MemEvent): void {
    if (!e || typeof e !== 'object') return;
    if (e.k === 'L') {
      this.L = e.L; this.seq = e.seq; this.at = e.at; this.st = e.st; this.ia = e.ia; this.ie = e.ie;
      this.played = -1; this.taps = []; this.sentLen = 0; this.status = 0; this.result = '';
      this.prog.replaceChildren(...e.seq.map(() => h('i')));
      this.msg.textContent = `Folge ${e.L}: Merke dir die Reihenfolge!`;
      this.pads.forEach((p) => p.classList.add('dis'));
    } else if (e.k === 'E') {
      if (e.L !== this.L) return;
      const mine = e.st[this.me];
      e.st.forEach((s, i) => { const b = this.chipEls[i].querySelector('b')!; b.textContent = s === 1 ? '✔' : '✖'; });
      this.result = mine === 1 ? 'ok' : 'bad';
      if (mine === 2 && this.status !== 2) { this.status = 2; this.ctx.audio.sfx('miss'); }
      this.msg.textContent = mine === 1 ? `✔ Folge ${e.L} geschafft in ${(e.ms[this.me] / 1000).toFixed(1).replace('.', ',')} s` : this.taps.length ? '✖ Diesmal nicht – gleich geht es weiter' : '⏱ Zu langsam – gleich geht es weiter';
      this.pads.forEach((p) => p.classList.add('dis'));
    }
  }

  applySnapshot(s: unknown): void {
    const sn = s as { s?: number[]; a?: number[]; ph?: number };
    if (Array.isArray(sn.a) && sn.ph === 1) sn.a.forEach((v, i) => { const b = this.chipEls[i]?.querySelector('b'); if (b) b.textContent = v === 1 ? '✔' : v === 2 ? '✖' : ''; });
    else if (sn.ph === 0) this.chipEls.forEach((c) => { const b = c.querySelector('b'); if (b) b.textContent = ''; });
  }

  render(): void {
    const now = this.ctx.now(), perf = performance.now();
    if (this.L > 0 && now >= this.at && now < this.ia) {
      // playback: step k lights during [at+500+k*st, +0.7*st]
      const k = Math.floor((now - this.at - 500) / this.st);
      if (k >= 0 && k < this.seq.length && k > this.played) {
        this.played = k; const p = this.seq[k]; this.light(p, this.st * 0.7); this.tone(p, 0.7);
      }
    } else if (this.L > 0 && now >= this.ia && now <= this.ie && this.status === 0) {
      const open = !this.ctx.isSpectator;
      this.pads.forEach((p) => p.classList.toggle('dis', !open));
      if (this.taps.length === 0 && !this.result) this.msg.textContent = open ? `Du bist dran: 0 von ${this.L}` : 'Du schaust zu …';
    }
    this.pads.forEach((p, i) => p.classList.toggle('lit', perf < this.litUntil[i]));
  }

  end(): void {
    clearInterval(this.flush);
    this.timers.forEach(clearTimeout);
    this.offs.forEach((f) => f());
    this.offs = [];
    this.styleEl?.remove();
    this.root.remove();
  }
}
