// 1-2-34 Showdown client (DOM + one canvas for stage 3). The whole timeline (intro, 1·2·3·4 transitions, tasks, end) is derived from the
// host's t0 (snapshot) and the shared clock, so every device shows the same screen at the same moment. Symbols always come with
// a shape AND a number, flashes with text, so nothing depends on colour.
import { dprFor } from '../../ui/device';
import { HEAD, canFold, foldEl } from '../../ui/falttext';
import { paperContext } from '../../ui/paperize';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { OVERLAY } from '../../core/ranking';
import { figureEl } from '../../core/figure-dom';
import {
  ANNOUNCE_MS, CH_SYMBOLS, CHAOS_N, MAX_STEP, MEM_SYMBOLS, REACT_MIN_MS, REACT_MISS_MS, SAMPLE_MS, STAGE_NAMES, STAGE_RULES, WORDS,
  chaosPrompts, circleAt, flashPlan, memLen, memPalette, memShowMs, pathParams, phaseAt, radiusFor, taskStart, timeline, type Prompt, type ShowdownSnapshot, type Timeline,
} from './logic';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const COL = ['#FFB46E', '#A6DAF7', '#A8E6BC', '#FFD95E', '#F285A8', '#C9B2F2'];
const STYLE_ID = 'sd-style';
const CSS = `
.sd-root{position:absolute;inset:0;display:flex;flex-direction:column;font-family:${FONT};color:#2B211C;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;background:rgba(255,241,220,.35)}
.sd-top{display:flex;align-items:center;gap:8px;padding:6px 10px;padding-right:${OVERLAY.right + 8}px;min-height:50px}
.sd-pill{font-weight:900;font-size:clamp(16px,3.8vmin,22px);background:#FFD95E;color:#2B211C;border-radius:999px;padding:4px 12px;white-space:nowrap}
.sd-board{display:flex;gap:6px;overflow:hidden;flex:1;justify-content:flex-end}
.sd-chip{display:flex;align-items:center;gap:3px;background:#FFF9EE;border:2px solid #BF9355;border-radius:12px;padding:2px 7px;font-weight:900;font-size:16px;white-space:nowrap}
.sd-chip.me{border-color:#FFD95E;background:#FFEFB0}
.sd-bar{height:7px;margin:0 ${OVERLAY.right + 8}px 0 10px;border-radius:4px;background:#ffffff99;overflow:hidden}
.sd-bar i{display:block;height:100%;background:linear-gradient(90deg,#F285A8,#FFD95E)}
.sd-main{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px))}
.sd-big{font-weight:900;text-align:center;line-height:1.05}
.sd-nums{display:flex;gap:clamp(8px,3vmin,24px);align-items:baseline;justify-content:center;font-weight:900}
.sd-nums span{font-size:clamp(34px,10vmin,80px);color:#241E1Afff40;transition:all .3s}
.sd-nums span.on{font-size:clamp(90px,30vmin,230px);color:#FFD95E;text-shadow:0 0 30px #F285A8,0 6px 0 #5b1f7a;animation:sd-pop .5s cubic-bezier(.2,1.6,.4,1)}
.sd-nums span.done{color:#2E8B62aa}
@keyframes sd-pop{0%{transform:scale(.2) rotate(-14deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
.sd-name{font-weight:900;font-size:clamp(26px,7vmin,48px);letter-spacing:2px;color:#2B211C;text-shadow:0 3px 0 #5b1f7a}
.sd-rule{font-size:clamp(16px,3.6vmin,22px);font-weight:700;text-align:center;opacity:.92;margin:4px 0 8px;padding:0 8px;max-width:520px}
.sd-rank{display:flex;flex-direction:column;gap:4px;width:min(420px,100%);margin-top:6px}
.sd-row{display:flex;align-items:center;gap:8px;background:#FFF9EE;border-radius:14px;padding:3px 10px;font-weight:900;font-size:16px;animation:sd-in .4s both}
.sd-row.me{background:#FFEFB0;outline:2px solid #FFD95E}
.sd-row .p{width:28px;text-align:center;color:#8A4304}
.sd-row .e{font-size:22px}
.sd-row .n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-row .d{color:#2E8B62}
@keyframes sd-in{0%{transform:translateX(-30px);opacity:0}100%{transform:none;opacity:1}}
.sd-react{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;transition:background .05s;cursor:pointer}
.sd-react.wait{background:#FDF3E0cc}.sd-react.arm{background:#F285A8}.sd-react.go{background:#FFD95E;color:#2B211C}.sd-react.bad{background:#F58E84}.sd-react.ok{background:#A8E6BC}
.sd-react .t{font-weight:900;font-size:clamp(34px,11vmin,90px);text-align:center;padding:0 12px}
.sd-react .s{font-weight:800;font-size:clamp(16px,4vmin,24px);opacity:.9}
.sd-pips{display:flex;gap:6px 8px;margin-top:8px;flex-wrap:wrap;justify-content:center;max-width:100%;padding:0 6px}
.sd-pips b{background:#FFF6E6;border-radius:12px;padding:4px 10px;font-size:16px;color:#2B211C;white-space:nowrap}
.sd-seq{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;min-height:clamp(70px,18vmin,120px)}
.sd-sym{width:clamp(56px,16vmin,100px);height:clamp(56px,16vmin,100px);border-radius:20px;border:4px solid #BF9355;display:flex;align-items:center;justify-content:center;font-size:clamp(34px,10vmin,64px);color:#2B211C;font-weight:900;animation:sd-pop .35s both}
.sd-pal{display:grid;gap:10px;width:min(480px,100%);margin-top:10px}
.sd-pal.c3{grid-template-columns:repeat(3,1fr)}.sd-pal.c2{grid-template-columns:repeat(2,1fr)}
.sd-btn{position:relative;min-height:clamp(64px,13vmin,96px);border-radius:22px;border:4px solid #BF9355;box-shadow:0 5px 0 #BF9355;color:#2B211C;font-weight:900;font-size:clamp(34px,9vmin,56px);display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation}
.sd-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #BF9355}
.sd-btn[disabled]{filter:saturate(.6) brightness(1.08);cursor:default}
.sd-btn b{position:absolute;left:9px;top:3px;font-size:16px}
.sd-main .sd-msg{padding-right:${OVERLAY.right}px;text-wrap:balance}
.sd-msg{font-weight:900;font-size:clamp(20px,5vmin,30px);text-align:center;min-height:1.3em}
.sd-card{background:#ffffffb0;border:3px solid #BF9355;border-radius:26px;padding:10px 16px;text-align:center;min-width:min(340px,100%);display:flex;flex-direction:column;align-items:center;gap:4px}
.sd-card .rule{font-weight:900;font-size:clamp(16px,4vmin,24px);background:#FFD95E;color:#2B211C;border-radius:999px;padding:3px 12px}
.sd-card .rule.inv{background:#F58E84;color:#2B211C}
.sd-card .sym{font-size:clamp(60px,18vmin,120px);font-weight:900;line-height:1.1}
.sd-fake{position:absolute;inset:0;pointer-events:none;background:#F58E8455;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:clamp(34px,10vmin,70px);animation:sd-fake .5s both;z-index:3}
@keyframes sd-fake{0%{opacity:1}100%{opacity:0}}
.sd-cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
@media (max-width:560px){.sd-board{display:none}}
@media (max-height:480px) and (min-aspect-ratio:5/4){.sd-main.chaos{flex-direction:row;flex-wrap:wrap;gap:6px 16px}.sd-main.chaos .sd-msg{flex-basis:100%;min-height:0}.sd-main.chaos .sd-card{flex:1 1 40%}.sd-main.chaos .sd-pal{flex:1 1 40%;margin-top:0}.sd-pal.c3{grid-template-columns:repeat(6,1fr);width:min(640px,100%)}.sd-btn{min-height:60px}.sd-seq{min-height:70px}}
html.rm .sd-nums span.on,html.rm .sd-sym,html.rm .sd-row{animation:none}
html.rm .sd-fake{animation:none;opacity:.0}
html.big .sd-rule,html.big .sd-chip,html.big .sd-row{font-size:20px}
`;

const h = (tag: string, cls?: string, text?: string): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class ShowdownClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement; private top!: HTMLElement; private pill!: HTMLElement; private board!: HTMLElement; private barI!: HTMLElement; private main!: HTMLElement;
  private styleEl: HTMLStyleElement | null = null;
  private offs: (() => void)[] = []; private timers: number[] = [];
  private tl!: Timeline; private me = -1;
  private t0 = 0; private t0Local = 0;
  private snap: ShowdownSnapshot | null = null;
  private key = ''; private view: Record<string, any> = {};
  private baseSc: number[] = []; private seq: number[] = [];
  private flashes!: ReturnType<typeof flashPlan>; // only the structure (count) is used; real times come from the host
  private fl: { i: number; T: number }[] = [];
  private path = pathParams(0, 1); private R = 140; private prompts: Prompt[] = [];
  private lastSec = -1;
  private rm = false;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.tl = timeline(ctx.durationSec);
    this.rm = document.documentElement.classList.contains('rm');
    this.flashes = flashPlan(1, this.tl);
    this.path = pathParams(ctx.seed, ctx.speed); this.R = radiusFor(ctx.difficulty); this.prompts = chaosPrompts(ctx.seed, ctx.difficulty);
    this.baseSc = ctx.players.map(() => 0);
    this.styleEl = document.createElement('style'); this.styleEl.id = STYLE_ID; this.styleEl.textContent = CSS; document.head.append(this.styleEl);
    this.root = h('div', 'sd-root'); this.top = h('div', 'sd-top'); this.pill = h('div', 'sd-pill', '1 · 2 · 3 · 4'); this.board = h('div', 'sd-board');
    this.top.append(this.pill, this.board);
    const bar = h('div', 'sd-bar'); this.barI = h('i'); bar.append(this.barI);
    this.main = h('div', 'sd-main');
    this.root.append(this.top, bar, this.main); el.append(this.root);
    ctx.onEvent = (e) => this.onEvent(e);
  }

  start(): void { this.t0Local = this.ctx.now(); }
  hud(): string {
    const a = this.phase(); if (a.slot < 0) return 'Showdown!';
    return `Stufe ${this.tl.stages[a.slot] + 1}: ${STAGE_NAMES[this.tl.stages[a.slot]]}`;
  }
  private base(): number { return this.t0 || this.t0Local; }
  private phase() { return phaseAt(this.tl, this.ctx.now() - this.base()); }

  private onEvent(e: unknown): void {
    const m = e as { k?: string; i?: number; T?: number };
    if (m?.k === 'fl' && typeof m.i === 'number' && typeof m.T === 'number') this.addFlash(m.i, m.T);
  }
  private addFlash(i: number, T: number): void { if (!this.fl.some((f) => f.i === i)) { this.fl.push({ i, T }); this.fl.sort((a, b) => a.i - b.i); } }

  applySnapshot(s: unknown): void {
    const sn = s as ShowdownSnapshot;
    if (!sn || typeof sn.t0 !== 'number' || !Array.isArray(sn.sc)) return;
    this.snap = sn; this.t0 = sn.t0;
    if (sn.fl) this.addFlash(sn.fl[0], sn.fl[1]);
    if (sn.sq && sn.sq.length) this.seq = sn.sq.slice();
  }

  // ------------------------------------------------------------------ frame
  render(dt: number): void {
    const a = this.phase(), now = this.ctx.now();
    const k = `${a.slot}:${a.phase}`;
    if (k !== this.key) { this.key = k; this.enter(a.slot, a.phase); }
    // top strip
    this.pill.textContent = a.slot < 0 ? '1 · 2 · 3 · 4' : `${this.tl.stages[a.slot] + 1} · ${STAGE_NAMES[this.tl.stages[a.slot]].toUpperCase()}`;
    this.barI.style.width = a.phase === 'task' ? `${Math.max(0, 100 - (a.el / this.tl.task) * 100)}%` : '100%';
    this.paintBoard(a.phase === 'task');
    const v = this.view;
    if (a.phase === 'task') {
      const stage = this.tl.stages[a.slot], base = this.base() + taskStart(this.tl, a.slot);
      if (stage === 0) this.frameReact(now);
      else if (stage === 1) this.frameMemory(a.el);
      else if (stage === 2) this.frameSkill(now, base, dt);
      else this.frameChaos(a.el);
      const sec = Math.ceil((this.tl.task - a.el) / 1000);
      if (sec !== this.lastSec) { this.lastSec = sec; if (sec > 0 && sec <= 3) this.ctx.audio.sfx('tick', { pitch: 1.4 }); }
    } else if (a.phase === 'trans' && v.rank && a.el > 650 && !v.ranked) { v.ranked = true; this.paintRank(v.rank, a.slot); }
    else if (a.phase === 'end' && v.rank && a.el > 650 && !v.ranked) { v.ranked = true; this.paintRank(v.rank, a.slot, true); }
  }

  private paintBoard(task: boolean): void {
    const sn = this.snap, n = this.ctx.players.length; if (!sn) return;
    const order = this.ctx.players.map((_, i) => i).sort((a, b) => (sn.sc[b] - sn.sc[a]) || ((sn.lv[b] ?? 0) - (sn.lv[a] ?? 0)));
    const top = order.slice(0, 4); if (this.me >= 0 && !top.includes(this.me)) top.push(this.me);
    const sig = top.map((i) => `${i}:${sn.sc[i]}:${task ? sn.lv[i] : 0}`).join('|');
    if (sig === this.view.sig) return; this.view.sig = sig;
    void n;
    this.board.replaceChildren(...top.map((i) => { const c = h('div', 'sd-chip' + (i === this.me ? ' me' : '')); const fe = h('span', ''); fe.append(figureEl(this.ctx.players[i], 24)); c.append(fe, h('span', '', `${sn.sc[i]}`)); c.title = this.ctx.players[i].name; return c; }));
  }

  private paintRank(box: HTMLElement, slot: number, finalList = false): void {
    const sn = this.snap; if (!sn) return;
    const ids = this.ctx.players.map((_, i) => i).sort((a, b) => sn.sc[b] - sn.sc[a]);
    const places: number[] = []; ids.forEach((id, k) => { places[k] = k > 0 && sn.sc[ids[k - 1]] === sn.sc[id] ? places[k - 1] : k + 1; });
    const show = finalList ? ids : ids.slice(0, 5).concat(this.me >= 0 && ids.indexOf(this.me) >= 5 ? [this.me] : []);
    box.replaceChildren(...show.map((i, k) => {
      const pl = this.ctx.players[i], row = h('div', 'sd-row' + (i === this.me ? ' me' : ''));
      row.style.animationDelay = `${k * 70}ms`;
      const d = sn.sc[i] - (this.baseSc[i] ?? 0);
      row.append(h('span', 'p', String(places[ids.indexOf(i)])), (() => { const e = h('span', 'e'); e.append(figureEl(pl, 26)); return e; })(), h('span', 'n', pl.name), h('span', 'd', d > 0 ? `+${d}` : ''), h('b', '', String(sn.sc[i])));
      return row;
    }));
    if (slot >= 0 && !finalList) {
      const prev = ids.indexOf(this.me);
      if (this.me >= 0 && slot > 0) this.ctx.audio.sfx(prev === 0 ? 'win' : sn.sc[this.me] - this.baseSc[this.me] > 0 ? 'score' : 'lose', { volume: 0.7 });
    }
  }

  // ------------------------------------------------------------------ phase screens
  private enter(slot: number, phase: 'intro' | 'trans' | 'task' | 'end'): void {
    const m = this.main; m.className = 'sd-main'; this.view = {}; this.lastSec = -1;
    this.timers.forEach(clearTimeout); this.timers = [];
    this.offs.forEach((f) => f()); this.offs = [];
    m.replaceChildren();
    const nums = (cur: number, done: number): HTMLElement => {
      const w = h('div', 'sd-nums'); [0, 1, 2, 3].forEach((s) => { const sp = h('span', s === cur ? 'on' : s < done ? 'done' : '', String(s + 1)); w.append(sp); if (s < 3) w.append(h('span', '', '·')); }); return w;
    };
    if (phase === 'intro') {
      const w = nums(-1, 0); m.append(w, h('div', 'sd-name', 'SHOWDOWN'), h('div', 'sd-rule', 'Das Finale! Vier Aufgaben, jede Stufe zählt, gib alles!'));
      this.ctx.audio.sfx('go', { pitch: 0.8 }); this.ctx.haptics([30, 30, 60]);
      return;
    }
    if (phase === 'end') {
      m.append(h('div', 'sd-name', 'ENDSTAND')); const box = h('div', 'sd-rank'); m.append(box); this.view.rank = box;
      this.ctx.audio.sfx('win'); return;
    }
    const stage = this.tl.stages[slot];
    if (phase === 'trans') {
      const w = nums(stage, 0); m.append(w, h('div', 'sd-name', STAGE_NAMES[stage].toUpperCase()), h('div', 'sd-rule', STAGE_RULES[stage]));
      const box = h('div', 'sd-rank'); m.append(box); if (slot > 0) this.view.rank = box;
      this.ctx.audio.sfx('whoosh'); this.ctx.audio.sfx('countdown', { pitch: 0.7 + stage * 0.2 }); this.ctx.haptics([20, 20, 40]);
      return;
    }
    // task: baseline for the "+points" display of the NEXT transition
    if (this.snap) this.baseSc = this.snap.sc.slice();
    if (stage === 0) this.buildReact(); else if (stage === 1) this.buildMemory(); else if (stage === 2) this.buildSkill(); else this.buildChaos();
  }

  // ---- stage 1: reaction --------------------------------------------------------------------------------------
  private buildReact(): void {
    const p = h('div', 'sd-react wait'); const t = h('div', 't', 'Warte aufs Signal …'); const s = h('div', 's', 'Tippe erst, wenn es BLITZT!');
    const pips = h('div', 'sd-pips'); for (let i = 0; i < this.flashes.length; i++) pips.append(h('b', '', `${i + 1}: –`));
    p.append(t, s, pips); this.main.append(p);
    this.fl = []; this.view = { p, t, s, pips, res: this.flashes.map(() => null as null | number), cur: -1, lastState: '', sentFalse: false };
    if (!this.ctx.isSpectator) {
      const down = (e: Event) => { e.preventDefault(); this.reactTap(); };
      p.addEventListener('pointerdown', down);
      const key = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.reactTap(); } };
      window.addEventListener('keydown', key);
      this.offs.push(() => { p.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); });
    }
  }
  private reactTap(): void {
    const v = this.view, now = this.ctx.now(); const f = this.fl[this.fl.length - 1];
    if (!f || v.res[f.i] !== null) return;
    const rt = now - f.T;
    if (rt < REACT_MIN_MS) { v.res[f.i] = -1; this.ctx.send({ k: 'r', i: f.i, t: Math.round(now) }); this.ctx.audio.sfx('error'); this.ctx.haptics([60, 40, 60]); }
    else { v.res[f.i] = Math.round(rt); this.ctx.send({ k: 'r', i: f.i, t: Math.round(now) }); this.ctx.audio.sfx('score', { pitch: 1.3 }); this.ctx.haptics(20); }
  }
  private frameReact(now: number): void {
    const v = this.view; const f = this.fl[this.fl.length - 1];
    let state = 'wait', text = 'Warte aufs Signal …', sub = 'Tippe erst, wenn es BLITZT!';
    if (f) {
      const r = v.res[f.i];
      if (r === null && now > f.T + REACT_MISS_MS) { v.res[f.i] = -2; }
      if (v.res[f.i] === null) {
        if (now < f.T) { state = 'arm'; text = 'Gleich …'; sub = 'Nicht zu früh tippen!'; }
        else { state = 'go'; text = '⚡ JETZT! ⚡'; sub = 'TIPPEN!'; }
      } else if (v.res[f.i] === -1) { state = 'bad'; text = '✖ Fehlstart!'; sub = 'Zu früh, 0 Punkte für diesen Blitz'; }
      else if (v.res[f.i] === -2) { state = 'bad'; text = '⏱ Verpasst'; sub = 'Das war zu langsam'; }
      else { state = 'ok'; text = `✔ ${v.res[f.i]} ms`; sub = v.res[f.i] < 250 ? 'Blitzschnell!' : v.res[f.i] < 400 ? 'Gut gemacht!' : 'Geht schneller!'; }
    }
    const sig = state + text;
    if (sig !== v.lastState) {
      v.lastState = sig; v.p.className = `sd-react ${state}`; { const w = text.replace(/[✖✔⚡⏱]\s*/gu, '').replace(' …', '...'); if (canFold(w) && !document.documentElement.classList.contains('hc')) v.t.replaceChildren(foldEl(w, 44, state === 'bad' ? HEAD.lila : state === 'go' ? HEAD.gruen  : HEAD.blau)); else v.t.textContent = text; } v.s.textContent = sub;
      if (state === 'go') { this.ctx.audio.sfx('go', { pitch: 1.4 }); this.ctx.haptics(30); }
      [...v.pips.children].forEach((c: HTMLElement, i: number) => { const r = v.res[i]; c.textContent = `${i + 1}: ${r === null || r === undefined ? '–' : r > 0 ? r + ' ms' : r === -1 ? 'Fehlstart' : 'verpasst'}`; });
    }
    void ANNOUNCE_MS;
  }

  // ---- stage 2: memory -----------------------------------------------------------------------------------------
  private buildMemory(): void {
    const len = memLen(this.ctx.difficulty), pal = memPalette(this.ctx.difficulty);
    const msg = h('div', 'sd-msg', 'Merke dir die Reihenfolge!'); const seq = h('div', 'sd-seq');
    const palEl = h('div', `sd-pal c${pal === 6 ? 3 : 2}`);
    const btns: HTMLButtonElement[] = [];
    for (let i = 0; i < pal; i++) {
      const b = document.createElement('button'); b.className = 'sd-btn'; b.style.background = COL[i]; b.disabled = true; b.dataset.noico = ''; b.append(MEM_SYMBOLS[i], h('b', '', String(i + 1))); b.setAttribute('aria-label', `Symbol ${i + 1}`);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.memTap(i); }); btns.push(b); palEl.append(b);
    }
    this.main.append(msg, seq, palEl);
    this.view = { msg, seq, btns, att: [] as number[], shown: 0, done: false, failed: false, len, phase: 0 };
    if (!this.ctx.isSpectator) {
      const key = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= pal && !e.repeat) this.memTap(n - 1); };
      window.addEventListener('keydown', key); this.offs.push(() => window.removeEventListener('keydown', key));
    }
  }
  private memTap(i: number): void {
    const v = this.view; if (this.ctx.isSpectator || v.phase !== 1 || v.done || !this.seq.length) return;
    const k = v.att.length; v.att.push(i);
    this.ctx.send({ k: 'm', s: v.att.slice(), t: Math.round(this.ctx.now()) });
    this.ctx.haptics(8);
    if (i !== this.seq[k]) { v.failed = v.done = true; v.msg.textContent = `✖ Falsch! (${k} von ${this.seq.length} richtig)`; this.ctx.audio.sfx('error'); this.ctx.haptics([60, 40, 60]); v.btns.forEach((b: HTMLButtonElement) => (b.disabled = true)); }
    else { this.ctx.audio.sfx('coin', { pitch: 0.9 + k * 0.12, volume: 0.7 }); if (v.att.length === this.seq.length) { v.done = true; v.msg.textContent = '✔ Perfekt gemerkt!'; this.ctx.audio.sfx('powerup'); v.btns.forEach((b: HTMLButtonElement) => (b.disabled = true)); } else v.msg.textContent = `Weiter: ${v.att.length} von ${this.seq.length}`; }
    this.paintMemSeq();
  }
  private paintMemSeq(): void {
    const v = this.view; const sq = v.seq as HTMLElement;
    const showing = v.phase === 0;
    sq.replaceChildren(...this.seq.map((s, k) => {
      const e = h('div', 'sd-sym');
      if (showing) { e.dataset.noico = ''; if (k >= v.shown) { e.style.visibility = 'hidden'; } e.style.background = COL[s]; e.textContent = MEM_SYMBOLS[s]; }
      else { const got = k < v.att.length; e.style.background = got ? (v.att[k] === s ? '#7FCF97' : '#F58E84') : '#ffffff22'; e.textContent = got ? MEM_SYMBOLS[v.att[k]] : '?'; e.style.animation = 'none'; }
      return e;
    }));
  }
  private frameMemory(el: number): void {
    const v = this.view, len = this.seq.length || v.len, showMs = memShowMs(len);
    if (!this.seq.length) { v.msg.textContent = 'Gleich geht\'s los …'; return; }
    if (el < showMs) {
      const shown = Math.max(0, Math.min(len, Math.floor((el - 500) / 520) + 1));
      if (shown !== v.shown || v.seq.childElementCount !== len) { if (shown > v.shown) this.ctx.audio.sfx('coin', { pitch: 0.8 + shown * 0.12, volume: 0.5 }); v.shown = shown; v.msg.textContent = 'Merke dir die Reihenfolge!'; this.paintMemSeq(); }
    } else if (v.phase === 0) {
      v.phase = 1; if (!this.ctx.isSpectator) { v.btns.forEach((b: HTMLButtonElement) => (b.disabled = false)); v.msg.textContent = 'Jetzt du! Tippe die Folge nach.'; } else v.msg.textContent = 'Du schaust zu …';
      this.ctx.audio.sfx('go', { pitch: 1.1 }); this.paintMemSeq();
    }
  }

  // ---- stage 3: skill --------------------------------------------------------------------------------------------
  private buildSkill(): void {
    const cv = document.createElement('canvas'); cv.className = 'sd-cv'; this.main.style.padding = '0'; this.main.append(cv);
    const v = this.view = { cv, g: paperContext(cv.getContext('2d')!, () => [cv.width, cv.height]), x: 500, y: 560, tx: 500, ty: 560, touching: false, samples: [] as number[], sent: 0, lastFlush: 0, inside: 0, total: 0, hint: true, lastIn: false };
    if (!this.ctx.isSpectator) {
      const f = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); const S = Math.min(r.width, r.height) - 20, ox = (r.width - S) / 2, oy = (r.height - S) / 2; v.tx = Math.max(0, Math.min(1000, ((e.clientX - r.left - ox) / S) * 1000)); v.ty = Math.max(0, Math.min(1000, ((e.clientY - r.top - oy - 36) / S) * 1000)); };
      const pd = (e: PointerEvent) => { e.preventDefault(); v.touching = true; v.hint = false; cv.setPointerCapture?.(e.pointerId); f(e); };
      const pm = (e: PointerEvent) => { if (v.touching || e.pointerType === 'mouse') { if (e.pointerType === 'mouse') v.hint = false; f(e); } };
      const pu = () => { v.touching = false; };
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
      this.offs.push(() => { cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); cv.removeEventListener('pointercancel', pu); this.main.style.padding = ''; });
    } else this.offs.push(() => { this.main.style.padding = ''; });
  }
  private frameSkill(now: number, base: number, dt: number): void {
    const v = this.view, cv = v.cv as HTMLCanvasElement, g = v.g as CanvasRenderingContext2D;
    const W = cv.clientWidth, H = cv.clientHeight, d = dprFor();
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0);
    const S = Math.min(W, H) - 20, ox = (W - S) / 2, oy = (H - S) / 2, u = S / 1000, tau = Math.max(0, now - base);
    // dot follows the finger with a speed limit (stays inside what the host accepts)
    const step = MAX_STEP * 0.8 * (dt / (SAMPLE_MS / 1000)); const dx = v.tx - v.x, dy = v.ty - v.y, dl = Math.hypot(dx, dy);
    if (dl > 0) { const m = Math.min(dl, step); v.x += (dx / dl) * m; v.y += (dy / dl) * m; }
    // sampling every 100 ms of task time
    const idx = Math.min(Math.floor(this.tl.task / SAMPLE_MS) - 1, Math.floor(tau / SAMPLE_MS));
    while (v.samples.length / 2 <= idx && !this.ctx.isSpectator) {
      const i = v.samples.length / 2; v.samples.push(Math.round(v.x), Math.round(v.y));
      const c = circleAt(this.path, this.R, i * SAMPLE_MS); v.total++; if (Math.hypot(v.x - c.x, v.y - c.y) <= this.R) v.inside++;
    }
    if (now - v.lastFlush > 300 && v.samples.length / 2 > v.sent && !this.ctx.isSpectator) {
      v.lastFlush = now; const n0 = Math.max(0, v.sent - 2), cnt = Math.min(28, v.samples.length / 2 - n0);
      this.ctx.send({ k: 'g', n: n0, p: v.samples.slice(2 * n0, 2 * (n0 + cnt)) }); v.sent = n0 + cnt;
    }
    // draw
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff0d'; g.fillRect(ox, oy, S, S); g.strokeStyle = '#ffffff44'; g.lineWidth = 3; g.strokeRect(ox, oy, S, S);
    g.strokeStyle = '#ffffff12'; g.lineWidth = 1; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(ox + (S * k) / 5, oy); g.lineTo(ox + (S * k) / 5, oy + S); g.moveTo(ox, oy + (S * k) / 5); g.lineTo(ox + S, oy + (S * k) / 5); g.stroke(); }
    const c = circleAt(this.path, this.R, tau), cx = ox + c.x * u, cy = oy + c.y * u, cr = this.R * u;
    const inside = Math.hypot(v.x - c.x, v.y - c.y) <= this.R;
    g.fillStyle = inside ? 'rgba(46,230,166,.28)' : 'rgba(255,210,63,.18)'; g.beginPath(); g.arc(cx, cy, cr, 0, 6.2832); g.fill();
    g.strokeStyle = inside ? '#7FCF97' : '#FFD95E'; g.lineWidth = 6; g.setLineDash(inside ? [] : [14, 10]); g.beginPath(); g.arc(cx, cy, cr, 0, 6.2832); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy); g.moveTo(cx, cy - 10); g.lineTo(cx, cy + 10); g.stroke();
    // my dot (with a ring + cross so it is not colour-only)
    const px = ox + v.x * u, py = oy + v.y * u;
    g.fillStyle = '#F285A8'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(px, py, 14, 0, 6.2832); g.fill(); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(px - 6, py); g.lineTo(px + 6, py); g.moveTo(px, py - 6); g.lineTo(px, py + 6); g.stroke();
    g.fillStyle = '#fff'; g.font = `900 20px ${FONT}`; g.textAlign = 'center';
    g.fillText(`Im Kreis: ${v.total ? Math.round((v.inside / v.total) * 100) : 0} %`, W / 2, oy + 22);
    if (v.hint && !this.ctx.isSpectator) { g.font = `900 ${Math.max(16, Math.min(22, W / 18))}px ${FONT}`; g.fillText('Ziehe, der Punkt folgt dir!', W / 2, oy + S - 14); }
    if (inside !== v.lastIn) { v.lastIn = inside; if (inside) this.ctx.haptics(6); }
  }

  // ---- stage 4: chaos --------------------------------------------------------------------------------------------
  private buildChaos(): void {
    const prog = h('div', 'sd-msg', ''); const card = h('div', 'sd-card'); const pal = h('div', 'sd-pal c2'); const btns: HTMLButtonElement[] = [];
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('button'); b.className = 'sd-btn'; b.style.background = COL[i]; b.dataset.noico = ''; b.append(CH_SYMBOLS[i], h('b', '', String(i + 1))); b.setAttribute('aria-label', `Taste ${i + 1}`);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.chaosTap(i); }); btns.push(b); pal.append(b);
    }
    this.main.classList.add('chaos'); this.main.append(prog, card, pal);
    this.view = { prog, card, btns, pos: 0, att: [] as number[], lock: 0, shown: -1, errs: 0 };
    if (!this.ctx.isSpectator) {
      const key = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= 4 && !e.repeat) this.chaosTap(n - 1); };
      window.addEventListener('keydown', key); this.offs.push(() => window.removeEventListener('keydown', key));
    } else btns.forEach((b) => (b.disabled = true));
  }
  private chaosTap(i: number): void {
    const v = this.view; if (this.ctx.isSpectator || v.pos >= CHAOS_N || performance.now() < v.lock || v.att.length >= 58) return;
    v.att.push(i); this.ctx.send({ k: 'c', a: v.att.slice(), t: Math.round(this.ctx.now()) }); this.ctx.haptics(8);
    if (i === this.prompts[v.pos].answer) { v.pos++; this.ctx.audio.sfx('coin', { pitch: 1 + v.pos * 0.03, volume: 0.6 }); }
    else { v.errs++; v.lock = performance.now() + 350; this.ctx.audio.sfx('error', { volume: 0.7 }); this.ctx.haptics([50, 30, 50]); v.card.animate?.([{ transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], { duration: this.rm ? 1 : 260 }); }
    this.frameChaos(0, true);
  }
  private frameChaos(_el: number, force = false): void {
    const v = this.view; if (v.shown === v.pos && !force) return; v.shown = v.pos;
    v.prog.textContent = v.pos >= CHAOS_N ? '🏁 Alles geschafft!' : `Aufgabe ${v.pos + 1} von ${CHAOS_N}${v.errs ? ` · ${v.errs} Fehler` : ''}`;
    const card = v.card as HTMLElement; card.replaceChildren();
    if (v.pos >= CHAOS_N) { card.append(h('div', 'sym', '🏆')); return; }
    const p = this.prompts[v.pos];
    const rule = h('div', 'rule' + (p.kind === 1 ? ' inv' : ''), p.kind === 0 ? 'Tippe dieses Symbol' : p.kind === 1 ? '⇄ UMGEKEHRT: Taste diagonal gegenüber!' : p.kind === 2 ? '#️⃣ Tippe die ZAHL der Anzahl' : '📖 Der WORT-Text gilt, nicht das Bild!');
    const sym = h('div', 'sym' + (p.kind === 2 ? '' : ' farbig'));
    if (p.kind === 0 || p.kind === 1) { sym.dataset.noico = ''; sym.textContent = CH_SYMBOLS[p.sym]; sym.style.color = COL[p.sym]; }
    else if (p.kind === 2) { sym.textContent = '●'.repeat(p.count).split('').join(' '); sym.style.color = '#fff'; }
    else { sym.textContent = WORDS[p.word]; sym.style.fontSize = 'clamp(36px,11vmin,70px)'; sym.style.color = COL[p.sym]; card.append(rule, h('div', 'rule', `Bild: ${CH_SYMBOLS[p.sym]}`), sym); return this.maybeFake(p); }
    card.append(rule, sym); this.maybeFake(p);
  }
  private maybeFake(p: Prompt): void {
    if (!p.fake || this.rm) { if (p.fake) this.ctx.audio.sfx('buzz', { volume: 0.4 }); return; }
    const f = h('div', 'sd-fake', '🚨 ALARM! 🚨'); this.main.append(f); setTimeout(() => f.remove(), 520); this.ctx.audio.sfx('buzz', { volume: 0.5 });
  }

  end(): void {
    this.timers.forEach(clearTimeout); this.offs.forEach((f) => f()); this.offs = [];
    this.styleEl?.remove(); this.root?.remove();
  }
}
