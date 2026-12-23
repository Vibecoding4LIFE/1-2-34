// Schätzduell client: big number pad during the question, animated number line at the reveal.
// No question bank on the client: the host sends question text + unit, and the true value only at the reveal.
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { fitFont } from '../../core/text-fit';
import { MAX_DIGITS, type DuelEvent } from './logic';
import { drawFigure } from '../../core/figure-canvas';
import { figureEl } from '../../core/figure-dom';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const STYLE_ID = 'sd-style';
const CSS = `
.sd-root{position:absolute;inset:0;display:grid;grid-template-rows:auto auto auto 1fr;grid-template-columns:1fr;gap:8px;padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px));font-family:${FONT};color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none}
.sd-head{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;font-weight:800;font-size:16px;padding-right:4px}
.sd-chip{background:#ffffff24;border-radius:999px;padding:3px 10px}
.sd-dots{display:flex;gap:3px;flex-wrap:wrap}
.sd-dot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;background:#ffffff1c;position:relative}
.sd-dot.on{background:#7FCF97;outline:2px solid #fff}
.sd-dot.on::after{content:'✔';position:absolute;right:-4px;bottom:-5px;font-size:11px;color:#fff;text-shadow:0 0 3px #000}
.sd-q{font-weight:900;font-size:clamp(20px,5.2vmin,34px);line-height:1.15;display:flex;align-items:center;min-height:2.3em;padding-right:4px;text-wrap:balance}
.sd-timer{height:12px;border-radius:8px;background:#ffffff26;overflow:hidden}
.sd-timer i{display:block;height:100%;transform-origin:left center;background:#FFD95E;width:100%}
.sd-stage{position:relative;min-height:0;background:#FFF4DF;border-radius:18px;border-bottom:6px solid #D9B27C;box-shadow:inset 0 0 0 3px #EBCF9F,0 5px 12px rgba(90,55,40,.22)}
.sd-stage::before{content:'';position:absolute;inset:3px;border-radius:15px;background:linear-gradient(128deg,#FFFBF1 0 22%,transparent 22.2%),linear-gradient(308deg,#FBE6C2 0 17%,transparent 17.2%),linear-gradient(200deg,#FFF8E9 0 34%,transparent 34.2%)}
.sd-view{position:absolute;inset:12px 12px 14px;display:flex;flex-direction:column;gap:8px;min-height:0}
.sd-view.off{visibility:hidden;pointer-events:none}
.sd-disp{display:flex;align-items:baseline;justify-content:center;gap:10px;background:#FFF9EE;border:4px solid #D9B27C;border-radius:20px;padding:8px 14px;min-height:64px;margin-right:4px;font-weight:900;overflow:hidden}
.sd-num{font-size:clamp(34px,8.5vmin,64px);line-height:1;font-variant-numeric:tabular-nums;color:#7FCF97;white-space:nowrap}
.sd-num.empty{color:#ffffff66}
.sd-unit{font-size:clamp(16px,3.6vmin,24px);opacity:.9;text-align:left;min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-row .gv{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-row .pt{flex:none}
.sd-pad{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:7px}
.sd-k{border:4px solid #D9B27C;border-radius:16px;background:#FFF9EE;color:#2B211C;font:900 clamp(22px,5.6vmin,38px)/1 ${FONT};box-shadow:0 4px 0 #D9B27C;min-height:44px;cursor:pointer;touch-action:manipulation}
.sd-k:active{transform:translateY(3px);box-shadow:0 1px 0 #D9B27C}
.sd-k.del{background:#F58E84}
.sd-k.zz{font-size:clamp(18px,4.4vmin,30px)}
.sd-ok{grid-column:1/-1;background:#FFD95E;font-size:clamp(20px,5vmin,32px)}
.sd-ok.done{background:#A8E6BC}
.sd-wait{text-align:center;font-weight:800;font-size:18px;opacity:.85;padding:12px}
.sd-cv{flex:1;min-height:90px;position:relative}
.sd-cv canvas{display:block;width:100%;height:100%}
.sd-truth{text-align:center;font-weight:900;font-size:clamp(20px,5vmin,32px);color:#8A4304;padding-right:0}
.sd-rows{display:flex;flex-direction:column;gap:4px}
.sd-row{display:flex;align-items:center;gap:8px;background:#FFFFFF;border-bottom:3px solid #EBCF9F;border-radius:12px;padding:4px 10px;font-weight:800;font-size:clamp(15px,3.6vmin,20px)}
.sd-row.me{background:#FFE9A6;border-bottom-color:#D9A92E}
.sd-row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-row .pt{color:#22703F}
@media (min-aspect-ratio:6/5){
 .sd-root{grid-template-columns:40% 1fr;grid-template-rows:auto 1fr auto auto;column-gap:14px}
 .sd-head,.sd-q,.sd-timer{grid-column:1}
 .sd-stage{grid-column:2;grid-row:1/5}
 .sd-q{padding-right:0;font-size:clamp(22px,min(8.2vmin,4.6vw),52px);background:#FFF9EE;border-radius:16px;border-bottom:5px solid #D9B27C;box-shadow:0 4px 10px rgba(90,55,40,.18);padding:10px 16px;min-width:0;overflow-wrap:break-word;hyphens:auto}
 .sd-head{padding-right:0}
 .sd-disp{margin-right:0;min-height:52px;padding:4px 14px}
 .sd-view{overflow:hidden}
 .sd-cv{margin-right:4px}
 .sd-pad{grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(3,1fr)}
 .sd-pad .sd-k:nth-child(1){grid-area:3/1}.sd-pad .sd-k:nth-child(2){grid-area:3/2}.sd-pad .sd-k:nth-child(3){grid-area:3/3}
 .sd-pad .sd-k:nth-child(4){grid-area:2/1}.sd-pad .sd-k:nth-child(5){grid-area:2/2}.sd-pad .sd-k:nth-child(6){grid-area:2/3}
 .sd-pad .sd-k:nth-child(7){grid-area:1/1}.sd-pad .sd-k:nth-child(8){grid-area:1/2}.sd-pad .sd-k:nth-child(9){grid-area:1/3}
 .sd-pad .sd-k:nth-child(10){grid-area:1/4}.sd-pad .sd-k:nth-child(11){grid-area:2/4}.sd-pad .sd-k:nth-child(12){grid-area:3/4}
 .sd-pad .sd-ok{grid-area:1/5/4/6;font-size:clamp(18px,3.4vmin,26px)}
}
@media (max-height:640px) and (max-aspect-ratio:6/5){
 .sd-root{gap:5px;padding-top:4px}
 .sd-head{font-size:14px;gap:4px 6px}
 .sd-chip{padding:2px 8px}
 .sd-dot{width:22px;height:22px;font-size:13px}
 .sd-q{min-height:0;font-size:clamp(17px,4.6vmin,24px)}
 .sd-disp{min-height:48px;padding:4px 12px}
 .sd-pad{gap:6px}
}
@media (max-height:420px){.sd-view{inset:8px 10px 10px;gap:4px}.sd-cv{min-height:64px}.sd-truth{font-size:18px;line-height:1.15}.sd-rows{gap:3px}.sd-row{padding:1px 10px;border-bottom-width:2px;font-size:14px}}
html.hc .sd-k{border-color:#000}
html.big .sd-q{font-size:clamp(24px,6vmin,40px)}
`;

interface Rev { t: number; a: number; g: number[]; p: number[]; best: number[] }

function h(tag: string, cls?: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const fmt = (n: number): string => n.toLocaleString('de-DE');

export class DuelClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private styleEl: HTMLStyleElement | null = null;
  private chip!: HTMLElement; private unitChip!: HTMLElement; private dots!: HTMLElement;
  private qEl!: HTMLElement; private timerBar!: HTMLElement;
  private padView!: HTMLElement; private revView!: HTMLElement;
  private numEl!: HTMLElement; private unitEl!: HTMLElement; private okBtn!: HTMLButtonElement; private padEl!: HTMLElement;
  private truthEl!: HTMLElement; private rowsEl!: HTMLElement;
  private cv!: ReturnType<ClientCtx['createCanvas']>;
  private dotEls: HTMLElement[] = [];
  private offs: (() => void)[] = [];
  private timers: number[] = [];
  private alive = true;
  private reduced = false;
  private me = -1;

  private qi = -1; private qn = 0; private qAt = 0; private qW = 0; private unit = '';
  private text = '';           // typed digits
  private sent = '';           // last digits sent to the host
  private autoSent = false;
  private rev: Rev | null = null;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.reduced = document.documentElement.classList.contains('rm');
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.styleEl = document.createElement('style'); this.styleEl.id = STYLE_ID; this.styleEl.textContent = CSS; document.head.append(this.styleEl);

    this.root = h('div', 'sd-root');
    const head = h('div', 'sd-head');
    this.chip = h('span', 'sd-chip', 'Gleich geht\'s los …');
    this.unitChip = h('span', 'sd-chip'); this.unitChip.style.display = 'none';
    this.dots = h('div', 'sd-dots');
    ctx.players.forEach((p, i) => { const d = h('div', 'sd-dot'); d.append(figureEl(p, 22)); d.title = p.name; this.dots.append(d); this.dotEls[i] = d; });
    head.append(this.chip, this.unitChip, this.dots);
    this.qEl = h('div', 'sd-q', 'Mach dich bereit!');
    const timer = h('div', 'sd-timer'); this.timerBar = h('i'); timer.append(this.timerBar);
    const stage = h('div', 'sd-stage');

    // pad view
    this.padView = h('div', 'sd-view');
    const disp = h('div', 'sd-disp'); this.numEl = h('span', 'sd-num empty', '?'); this.unitEl = h('span', 'sd-unit'); disp.append(this.numEl, this.unitEl);
    this.padEl = h('div', 'sd-pad');
    const keys: [string, string][] = [['7', '7'], ['8', '8'], ['9', '9'], ['4', '4'], ['5', '5'], ['6', '6'], ['1', '1'], ['2', '2'], ['3', '3'], ['⌫', 'del'], ['0', '0'], ['000', '000']];
    for (const [label, key] of keys) {
      const b = h('button', 'sd-k' + (key === 'del' ? ' del' : key === '000' ? ' zz' : ''), label) as HTMLButtonElement;
      b.setAttribute('aria-label', key === 'del' ? 'Löschen' : label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(key); });
      this.padEl.append(b);
    }
    this.okBtn = h('button', 'sd-k sd-ok', 'Fertig!') as HTMLButtonElement;
    this.okBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this.submit(true); });
    this.padEl.append(this.okBtn);
    this.padView.append(disp, this.padEl);

    // reveal view
    this.revView = h('div', 'sd-view off');
    const cvWrap = h('div', 'sd-cv');
    this.cv = ctx.createCanvas(cvWrap);
    this.truthEl = h('div', 'sd-truth');
    this.rowsEl = h('div', 'sd-rows');
    this.revView.append(cvWrap, this.truthEl, this.rowsEl);

    stage.append(this.padView, this.revView);
    this.root.append(head, this.qEl, timer, stage);
    el.append(this.root);
    ctx.onEvent = (e) => this.onEvent(e as DuelEvent);

    if (ctx.isSpectator) { this.padEl.style.display = 'none'; const w = h('div', 'sd-wait', 'Du schaust zu …'); this.padView.append(w); }
    else {
      const key = (e: KeyboardEvent) => {
        if (/^[0-9]$/.test(e.key)) this.press(e.key);
        else if (e.key === 'Backspace') this.press('del');
        else if (e.key === 'Enter') this.submit(true);
      };
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
    }
  }

  start(): void { for (const ms of [0, 250, 600, 1200]) this.timers.push(window.setTimeout(() => this.alive && this.cv.resize(), ms)); }
  hud(): string { return this.qi >= 0 ? `Frage ${this.qi + 1}/${this.qn}` : ''; }

  private open(): boolean { return !this.ctx.isSpectator && this.qi >= 0 && !this.rev && this.ctx.now() < this.qAt + this.qW; }

  private press(k: string): void {
    if (!this.open()) return;
    if (k === 'del') this.text = this.text.slice(0, -1);
    else if (this.text.length + k.length <= MAX_DIGITS) this.text = (this.text === '0' ? '' : this.text) + k;
    if (this.text.startsWith('0')) this.text = this.text.replace(/^0+/, '');
    this.ctx.audio.sfx('tap', { volume: 0.4, pitch: k === 'del' ? 0.8 : 1 });
    this.paintNum();
  }

  private submit(manual: boolean): void {
    if (!this.open() || !this.text || this.text === this.sent) return;
    this.sent = this.text;
    this.ctx.send({ q: this.qi, g: Number(this.text) });
    if (manual) { this.ctx.audio.sfx('click'); this.ctx.haptics(15); }
    this.paintNum();
  }

  private paintNum(): void {
    this.numEl.textContent = this.text ? fmt(Number(this.text)) : '?';
    this.numEl.classList.toggle('empty', !this.text);
    this.fitNum();
    const done = !!this.text && this.sent === this.text;
    this.okBtn.classList.toggle('done', done);
    this.okBtn.textContent = done ? '✔ Abgegeben' : 'Fertig!';
  }

  /** Shrinks the typed number so it (and the unit) always fits the display box. */
  private fitNum(): void {
    const disp = this.numEl.parentElement as HTMLElement;
    this.numEl.style.fontSize = '';
    const avail = disp.clientWidth - 28 - 8 - (this.unitEl.textContent ? Math.min(this.unitEl.scrollWidth, disp.clientWidth * 0.3) + 10 : 0);
    if (avail <= 20) return;
    let px = parseFloat(getComputedStyle(this.numEl).fontSize) || 40;
    while (px > 16 && this.numEl.scrollWidth > avail) { px -= 2; this.numEl.style.fontSize = `${px}px`; }
  }

  private onEvent(e: DuelEvent): void {
    if (!e || typeof e !== 'object') return;
    if (e.k === 'q') {
      this.qi = e.i; this.qn = e.n; this.qAt = e.at; this.qW = e.w; this.unit = e.u; this.rev = null;
      this.text = ''; this.sent = ''; this.autoSent = false;
      this.chip.textContent = `Frage ${e.i + 1} von ${e.n}`;
      this.unitChip.style.display = e.u ? '' : 'none'; this.unitChip.textContent = e.u ? `in ${e.u}` : '';
      this.unitEl.textContent = e.u;
      this.qEl.textContent = e.q;
      this.padView.classList.remove('off'); this.revView.classList.add('off');
      this.dotEls.forEach((d) => d.classList.remove('on'));
      this.paintNum();
      this.ctx.audio.sfx('whoosh', { volume: 0.4 });
    } else if (e.k === 'r') {
      if (e.i !== this.qi) return;
      this.rev = { t: 0, a: e.a, g: e.g, p: e.p, best: e.best };
      this.padView.classList.add('off'); this.revView.classList.remove('off');
      this.cv.resize();
      this.truthEl.textContent = `Richtig: ${fmt(e.a)}${this.unit ? ' ' + this.unit : ''}`;
      this.buildRows(e);
      const mine = e.p[this.me] ?? 0;
      this.chip.textContent = e.g[this.me] < 0 ? '⏱ Keine Schätzung' : e.best.includes(this.me) ? `🏆 Am nächsten dran! +${mine}` : `+${mine} Punkte`;
      this.ctx.audio.sfx(e.best.includes(this.me) ? 'win' : mine > 500 ? 'score' : 'miss', { volume: 0.7 });
    }
  }

  private buildRows(e: Extract<DuelEvent, { k: 'r' }>): void {
    const order = this.ctx.players.map((_, i) => i).filter((i) => e.g[i] >= 0)
      .sort((a, b) => e.p[b] - e.p[a] || Math.abs(Math.log((e.g[a] || 1) / e.a)) - Math.abs(Math.log((e.g[b] || 1) / e.a)));
    const show = order.slice(0, 3);
    if (this.me >= 0 && !show.includes(this.me)) show.push(this.me);
    const rows = show.map((i) => {
      const p = this.ctx.players[i];
      const r = h('div', 'sd-row' + (i === this.me ? ' me' : ''));
      const pos = order.indexOf(i);
      r.append(h('span', '', e.g[i] < 0 ? '–' : `${pos + 1}.`), (() => { const s = h('span', ''); s.append(figureEl(p, 22)); return s; })(), h('span', 'nm', i === this.me ? `${p.name} (du)` : p.name), h('span', 'gv', e.g[i] < 0 ? 'keine Antwort' : fmt(e.g[i])), h('b', 'pt', `+${e.p[i]}`));
      return r;
    });
    this.rowsEl.replaceChildren(...rows);
  }

  applySnapshot(s: unknown): void {
    const sn = s as { d?: number[] };
    if (Array.isArray(sn.d) && !this.rev) { const on = new Set(sn.d); this.dotEls.forEach((d, i) => d.classList.toggle('on', on.has(i))); }
  }

  render(dt: number): void {
    const now = this.ctx.now();
    if (this.qi >= 0 && !this.rev) {
      const f = Math.max(0, Math.min(1, 1 - (now - this.qAt) / this.qW));
      this.timerBar.style.transform = `scaleX(${f})`;
      this.timerBar.style.background = f < 0.25 ? '#F58E84' : '#FFD95E';
      // send what is typed shortly before the deadline even if OK was never pressed
      if (!this.autoSent && now > this.qAt + this.qW - 450) { this.autoSent = true; this.submit(false); }
    } else if (this.rev) { this.timerBar.style.transform = 'scaleX(0)'; this.rev.t += dt; this.drawReveal(); }
  }

  private nice(lo: number, hi: number, log: boolean): number[] {
    const out: number[] = [];
    if (log) {
      const decades = Math.log10(hi / lo);
      const mults = decades > 3.2 ? [1] : [1, 2, 5];
      for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of mults) { const v = m * Math.pow(10, e); if (v >= lo && v <= hi) out.push(v); }
      return out;
    }
    const span = hi - lo, raw = span / 5, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
    return out;
  }

  private drawReveal(): void {
    const r = this.rev!;
    const g = this.cv.ctx, w = this.cv.width(), hh = this.cv.height();
    if (w < 40 || hh < 60) return;
    g.clearRect(0, 0, w, hh);
    const entries: { i: number; v: number }[] = [];
    r.g.forEach((v, i) => { if (v >= 0) entries.push({ i, v }); });
    const pos = entries.map((e) => e.v).filter((v) => v > 0);
    const lo0 = Math.min(r.a, ...(pos.length ? pos : [r.a])), hi0 = Math.max(r.a, ...(pos.length ? pos : [r.a]));
    const log = hi0 / lo0 > 6;
    let lo = lo0, hi = hi0;
    if (log) { lo = lo0 / 1.6; hi = hi0 * 1.6; } else { const pad = Math.max((hi - lo) * 0.14, hi * 0.05); lo = Math.max(0, lo - pad); hi += pad; }
    const padX = 26, x0 = padX, x1 = w - padX;
    const map = (v: number): number => {
      const val = v <= 0 ? lo : v;
      const t = log ? (Math.log(Math.max(val, lo)) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) : (val - lo) / (hi - lo || 1);
      return x0 + Math.max(0, Math.min(1, t)) * (x1 - x0);
    };
    const axisY = hh - 36;
    g.strokeStyle = '#8D5F45'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 - 8, axisY); g.lineTo(x1 + 8, axisY); g.stroke();
    g.fillStyle = '#5A3A2E'; g.font = `800 14px ${FONT}`; g.textAlign = 'center';
    let tickEnd = -1e9;
    for (const t of this.nice(lo, hi, log)) {
      const x = map(t); g.beginPath(); g.moveTo(x, axisY - 5); g.lineTo(x, axisY + 5); g.stroke();
      const label = fmt(t), tw = g.measureText(label).width;
      const lx = Math.max(tw / 2 + 2, Math.min(w - tw / 2 - 2, x));
      if (lx - tw / 2 < tickEnd + 6) continue;       // would overlap the previous tick label
      g.fillText(label, lx, axisY + 20); tickEnd = lx + tw / 2;
    }
    // bubbles
    const order = [...entries].sort((a, b) => Math.abs(Math.log((b.v || 1) / r.a)) - Math.abs(Math.log((a.v || 1) / r.a)));
    const appear = new Map<number, number>(); order.forEach((e, k) => appear.set(e.i, 0.35 + k * (this.reduced ? 0.05 : 0.24)));
    const tTruth = 0.35 + order.length * (this.reduced ? 0.05 : 0.24) + 0.5;
    const sorted = [...entries].sort((a, b) => map(a.v) - map(b.v));
    const lastX: number[] = []; const lvl = new Map<number, number>();
    for (const e of sorted) { const x = map(e.v); let l = 0; while (lastX[l] !== undefined && x - lastX[l] < 50) l++; lastX[l] = x; lvl.set(e.i, l); }
    const maxL = Math.max(0, ...lvl.values());
    const stepY = Math.min(44, (axisY - 70) / (maxL + 0.6));
    const rad = Math.max(12, Math.min(17, stepY * 0.42));
    for (const e of sorted) {
      const ap = appear.get(e.i)!; if (r.t < ap) continue;
      const k = this.reduced ? 1 : Math.min(1, (r.t - ap) / 0.25);
      const ease = 1 - Math.pow(1 - k, 3);
      const x = map(e.v), yT = axisY - 24 - (lvl.get(e.i) ?? 0) * stepY, y = axisY - (axisY - yT) * ease;
      const p = this.ctx.players[e.i], best = r.best.includes(e.i) && r.t > tTruth;
      g.globalAlpha = Math.min(1, k * 1.5);
      g.strokeStyle = '#CFA67A'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, axisY); g.stroke();
      if (e.i === this.me || best) { g.strokeStyle = best ? '#D9A92E' : '#F2685A'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, rad * 1.25, 0, 6.3); g.stroke(); }
      drawFigure(g, p, x, y, rad * (best ? 1.15 : 0.95));
      g.fillStyle = '#2B211C'; const vl = fmt(e.v), vs = fitFont(g, vl, Math.min(120, w - 6), 13, 800, FONT, 10), vw = g.measureText(vl).width;
      void vs; g.fillText(vl, Math.max(vw / 2 + 2, Math.min(w - vw / 2 - 2, x)), y - rad - 3);
      if (best) { g.font = `16px ${FONT}`; g.fillText('👑', x, y - rad - 16); }
      g.globalAlpha = 1;
    }
    // the true value
    if (r.t >= tTruth) {
      const k = this.reduced ? 1 : Math.min(1, (r.t - tTruth) / 0.35);
      const x = map(r.a), yTop = 6 + 14, y = yTop + (axisY - 8 - yTop) * (1 - Math.pow(1 - k, 2));
      g.strokeStyle = '#D9A92E'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 8); g.lineTo(x, axisY); g.stroke();
      g.fillStyle = '#FFD95E'; g.strokeStyle = '#8A4304'; g.lineWidth = 5; g.lineJoin = 'round';
      g.font = `900 26px ${FONT}`; g.textAlign = 'center'; g.strokeText('★', x, y); g.fillText('★', x, y);
      g.fillStyle = '#8A4304'; const tl = fmt(r.a); fitFont(g, tl, w - 8, 16, 900, FONT, 11); const tw2 = g.measureText(tl).width;
      g.fillText(tl, Math.max(tw2 / 2 + 2, Math.min(w - tw2 / 2 - 2, x)), axisY + 20 + 14);
    }
  }

  end(): void {
    this.alive = false;
    this.timers.forEach(clearTimeout);
    this.offs.forEach((f) => f());
    this.offs = [];
    this.styleEl?.remove();
    this.root.remove();
  }
}
