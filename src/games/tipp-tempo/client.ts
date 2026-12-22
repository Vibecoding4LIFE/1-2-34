import { HEAD, drawFold } from '../../ui/falttext';
// Tipptempo client: DOM only. One huge tap pad, a chip per rival, power-up icons that pop up at host-given spots.
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { LEVEL, type TipEvent } from './logic';
import { figureEl } from '../../core/figure-dom';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const FLUSH_MS = 90;
const PAD_BG = 'radial-gradient(circle at 50% 40%,#FFD95E,#FFB46E 70%)';

interface Chip { el: HTMLElement; bar: HTMLElement; num: HTMLElement; tag: HTMLElement; shown: number }
interface Icon { id: number; ty: 'x' | 'f'; el: HTMLElement; ex: number; at: number; claimed: boolean }

function h(tag: string, css: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  e.style.cssText = css;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class TipClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private pad!: HTMLElement;
  private big!: HTMLElement;
  private digits = Object.assign(document.createElement('canvas'), { width: 640, height: 260 });
  private drawn = -1;
  private inked = false;
  private sub!: HTMLElement;
  private banner!: HTMLElement;
  private toast!: HTMLElement;
  private chips: Chip[] = [];
  private scores: number[] = [];
  private frozenIdx = new Set<number>();
  private doubleIdx = new Set<number>();
  private me = -1;
  private icons = new Map<number, Icon>();
  private taps = 0;
  private sent = 0;
  private recent: { t: number; w: number }[] = [];
  private shown = 0;
  private frozenUntil = 0;
  private doubleUntil = 0;
  private toastUntil = 0;
  private flush = 0;
  private offs: (() => void)[] = [];
  private reduced = false;
  private lastBanner = '';
  private bump = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.reduced = document.documentElement.classList.contains('rm');
    this.me = ctx.players.findIndex((p) => p.id === ctx.me);
    this.scores = ctx.players.map(() => 0);
    this.root = h('div', `position:absolute;inset:0;display:flex;flex-direction:column;font-family:${FONT};color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden`);
    // rival chips (leave room for the live ranking overlay at the top right)
    const strip = h('div', 'display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px 4px 8px;flex:none');
    ctx.players.forEach((p, i) => {
      const c = h('div', `position:relative;width:62px;height:34px;border-radius:10px;background:#ffffff1c;overflow:hidden;border:2px solid ${i === this.me ? '#fff' : 'transparent'};box-sizing:border-box`);
      const bar = h('i', `position:absolute;left:0;top:0;bottom:0;width:0;background:${p.color};opacity:.55;transition:width .2s`);
      const em = h('span', 'position:absolute;left:1px;top:0px;line-height:28px'); em.append(figureEl(p, 26));
      const num = h('b', 'position:absolute;right:4px;top:0;font-size:16px;line-height:30px;text-shadow:0 1px 2px #000a', '0');
      const tag = h('span', 'position:absolute;left:2px;bottom:-1px;font-size:11px;line-height:12px', '');
      c.append(bar, em, num, tag);
      strip.append(c);
      this.chips.push({ el: c, bar, num, tag, shown: 0 });
    });
    // the pad
    this.pad = h('div', 'position:relative;flex:1;margin:6px 10px calc(10px + env(safe-area-inset-bottom,0px));border-radius:36px;border:5px solid #D9B27C;box-shadow:0 8px 0 #1a0628;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;touch-action:none;overflow:hidden;transition:background .15s'); this.pad.className = 'tt-pad';
    this.big = h('b', 'font-size:clamp(64px,22vmin,170px);line-height:1;color:#1a0628;pointer-events:none;font-variant-numeric:tabular-nums', '0');
    this.sub = h('span', 'font-size:clamp(20px,5vmin,34px);font-weight:900;color:#1a0628;margin-top:6px;pointer-events:none', 'TIPPEN!');
    this.banner = h('div', 'position:absolute;left:0;right:0;top:12px;text-align:center;font-weight:900;font-size:clamp(18px,4.6vmin,30px);color:#1a0628;pointer-events:none;min-height:30px');
    this.toast = h('div', 'position:absolute;left:8px;right:8px;bottom:12px;text-align:center;font-weight:800;font-size:clamp(16px,3.8vmin,24px);color:#1a0628;pointer-events:none;opacity:0;transition:opacity .25s');
    this.digits.style.cssText = 'height:clamp(84px,30vmin,220px);width:auto;display:block';
    this.pad.append(this.banner, this.big, this.sub, this.toast);
    this.root.append(strip, this.pad);
    el.append(this.root);

    ctx.onEvent = (e) => this.onEvent(e as TipEvent);
    if (!ctx.isSpectator) {
      const on = (t: EventTarget, ev: string, fn: (e: any) => void, opt?: AddEventListenerOptions) => { t.addEventListener(ev, fn, opt); this.offs.push(() => t.removeEventListener(ev, fn)); };
      on(this.pad, 'pointerdown', (e: PointerEvent) => { e.preventDefault(); this.tap(); });
      on(window, 'keydown', (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); this.tap(); } });
      this.flush = window.setInterval(() => this.doFlush(), FLUSH_MS);
    } else this.sub.textContent = 'Du schaust zu';
  }

  start(): void { /* nothing to arm: the host starts the clock */ }

  private mult(): number { return this.ctx.now() < this.doubleUntil ? 2 : 1; }

  private tap(): void {
    const now = this.ctx.now();
    if (now < this.frozenUntil) { this.ctx.audio.sfx('buzz', { volume: 0.25 }); return; }
    this.taps++;
    const w = this.mult();
    this.recent.push({ t: now, w });
    this.bump = 1;
    this.ctx.audio.sfx('tap', { pitch: 0.9 + Math.min(0.6, this.taps % 20 / 30), volume: 0.5 });
    this.ctx.haptics(5);
  }

  private doFlush(): void {
    if (this.taps !== this.sent) { this.sent = this.taps; this.ctx.send({ n: this.taps, t: this.ctx.now() }); }
  }

  private onEvent(e: TipEvent): void {
    if (!e || typeof e !== 'object') return;
    if (e.k === 'pu') {
      if (this.icons.has(e.id)) return;
      const el = h('button', `position:absolute;left:${(e.x * 100).toFixed(1)}%;top:${(e.y * 100).toFixed(1)}%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:5px solid #D9B27C;background:${e.ty === 'x' ? '#7FCF97' : '#A6DAF7'};font-size:34px;line-height:1;font-weight:900;color:#1a0628;box-shadow:0 5px 0 #1a0628;cursor:pointer;touch-action:none;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0`);
      el.setAttribute('aria-label', e.ty === 'x' ? 'Powerup Doppeltipp' : 'Powerup Frost');
      el.append(h('span', 'font-size:32px;line-height:34px', e.ty === 'x' ? '⚡' : '❄️'), h('span', 'font-size:13px;line-height:14px', e.ty === 'x' ? 'x2' : 'FROST'));
      const icon: Icon = { id: e.id, ty: e.ty, el, ex: e.ex, at: e.at, claimed: false };
      const down = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); if (icon.claimed || this.ctx.isSpectator) return; icon.claimed = true; el.style.opacity = '.5'; this.ctx.send({ g: icon.id, t: this.ctx.now() }); this.ctx.audio.sfx('click'); this.ctx.haptics(10); };
      el.addEventListener('pointerdown', down);
      this.pad.append(el);
      this.icons.set(e.id, icon);
      this.ctx.audio.sfx('whoosh', { volume: 0.5 });
    } else if (e.k === 'gone') {
      this.dropIcon(e.id);
    } else if (e.k === 'got') {
      this.dropIcon(e.id);
      const who = this.ctx.players.find((p) => p.id === e.by);
      const mine = e.by === this.ctx.me;
      if (e.ty === 'x') {
        if (mine) { this.doubleUntil = e.until; this.ctx.audio.sfx('powerup'); this.ctx.haptics([15, 20, 15]); }
        this.say(mine ? '⚡ Doppeltipp für dich!' : `⚡ ${who?.name ?? '?'} tippt doppelt`);
      } else {
        const victim = this.ctx.players.find((p) => p.id === e.to);
        if (e.to === this.ctx.me) { this.frozenUntil = e.until; this.ctx.audio.sfx('buzz'); this.ctx.haptics([60, 30, 60]); }
        else if (mine) this.ctx.audio.sfx('powerup');
        this.say(mine ? `❄️ ${victim ? victim.name + ' ist eingefroren' : 'Frost verpufft'}` : e.to === this.ctx.me ? `❄️ ${who?.name ?? '?'} hat dich eingefroren!` : `❄️ ${victim?.name ?? '?'} ist eingefroren`);
        if (e.to) { const i = this.ctx.players.findIndex((p) => p.id === e.to); if (i >= 0) this.frozenIdx.add(i); }
      }
    }
  }

  private say(text: string): void { this.toast.textContent = text; this.toast.style.opacity = '1'; this.toastUntil = performance.now() + 2200; }
  private dropIcon(id: number): void { const i = this.icons.get(id); if (i) { i.el.remove(); this.icons.delete(id); } }

  applySnapshot(s: unknown): void {
    const sn = s as { s?: number[]; z?: number[]; d?: number[] };
    if (Array.isArray(sn.s)) this.scores = sn.s;
    this.frozenIdx = new Set(sn.z ?? []);
    this.doubleIdx = new Set(sn.d ?? []);
  }

  render(dt: number): void {
    const now = this.ctx.now();
    while (this.recent.length && this.recent[0].t < now - 400) this.recent.shift();
    const pend = this.recent.reduce((a, r) => a + r.w, 0);
    const target = (this.scores[this.me] ?? 0) + pend;
    this.shown += (target - this.shown) * Math.min(1, dt * 18);
    if (Math.abs(target - this.shown) < 0.5) this.shown = target;
    const num = Math.round(this.shown), hc = document.documentElement.classList.contains('hc');
    if (hc) this.big.textContent = String(num);
    else if (num !== this.drawn || !this.inked) { // paper digits, drawn into one canvas (no new element per tap)
      this.drawn = num; if (!this.digits.isConnected) this.big.replaceChildren(this.digits);
      const g = this.digits.getContext('2d')!; g.clearRect(0, 0, 640, 260); this.inked = drawFold(g, String(num), 320, 134, 176, HEAD.rot);
    }
    const k = this.reduced ? 0 : this.bump;
    this.big.style.transform = `scale(${1 + k * 0.12})`;
    this.bump = Math.max(0, this.bump - dt * 7);

    const max = Math.max(10, ...this.scores);
    this.chips.forEach((c, i) => {
      const v = this.scores[i] ?? 0;
      c.shown += (v - c.shown) * Math.min(1, dt * 10);
      c.num.textContent = String(Math.round(c.shown));
      c.bar.style.width = `${Math.min(100, (c.shown / max) * 100).toFixed(1)}%`;
      const t = this.frozenIdx.has(i) ? '❄️' : this.doubleIdx.has(i) ? '⚡' : '';
      if (c.tag.textContent !== t) c.tag.textContent = t;
    });

    const frozen = now < this.frozenUntil, dbl = now < this.doubleUntil;
    let b = '';
    if (frozen) b = `❄️ EINGEFROREN ${(Math.max(0, this.frozenUntil - now) / 1000).toFixed(1).replace('.', ',')} s`;
    else if (dbl) b = `⚡ DOPPELTIPP ${(Math.max(0, this.doubleUntil - now) / 1000).toFixed(1).replace('.', ',')} s`;
    if (b !== this.lastBanner) { this.lastBanner = b; this.banner.textContent = b; }
    this.pad.classList.toggle('fz', frozen); this.pad.classList.toggle('dbl', !frozen && dbl);
    this.pad.style.background = frozen ? 'repeating-linear-gradient(45deg,#A6DAF7 0 18px,#A6DAF7 18px 36px)' : dbl ? 'radial-gradient(circle at 50% 40%,#A8E6BC,#7FCF97 72%)' : PAD_BG;
    this.sub.textContent = this.ctx.isSpectator ? 'Du schaust zu' : frozen ? 'Warte kurz …' : 'TIPPEN!';
    if (this.toastUntil && performance.now() > this.toastUntil) { this.toast.style.opacity = '0'; this.toastUntil = 0; }
    for (const ic of this.icons.values()) {
      const left = Math.max(0, ic.ex - now), f = left / LEVEL[this.ctx.difficulty].life;
      if (now < ic.at - 50) { ic.el.style.display = 'none'; continue; }
      ic.el.style.display = 'flex';
      ic.el.style.transform = `scale(${this.reduced ? 1 : 0.75 + 0.25 * Math.min(1, f * 3)})`;
      if (left <= 0 && !ic.claimed) ic.el.style.opacity = '.35';
    }
  }

  hud(): string {
    const now = this.ctx.now();
    if (now < this.frozenUntil) return 'Eingefroren!';
    if (now < this.doubleUntil) return 'Doppeltipp!';
    return 'Tippe wie wild!';
  }

  end(): void {
    clearInterval(this.flush);
    this.offs.forEach((f) => f());
    this.offs = [];
    this.root.remove();
  }
}
