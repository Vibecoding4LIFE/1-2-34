// Malen und Raten client (DOM + one canvas). Drawer: createDrawSurface -> batched stroke inputs. Others: guess input
// that is never shown to anybody else. Strokes arrive as versioned reliable events; the snapshot keyframe repairs gaps.
import { dprFor } from '../../ui/device';
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { createDrawSurface, type Stroke as SurfStroke } from '../../input';
import { keyed, preload, sprite, spriteUrl } from '../../ui/floors';
import { COORD_MAX, PALETTE, WIDTHS, quantize, simplifyPoints, type Stroke } from './logic';

interface Snap {
  r: number; n: number; ph: 0 | 1 | 2 | 3; t: number; dr: number; h: string; g: number[]; v: number; s: number[]; w?: string;
  kf?: [number, number, number[]][];
}

const ASPECT = 8 / 5;
const FLUSH_MS = 90;

const U = (n: string): string => `url("${spriteUrl(n)}")`;
const CSS = `
.mr{position:absolute;inset:0;display:flex;flex-direction:column;gap:4px;padding:4px 8px calc(8px + env(safe-area-inset-bottom,0px)) 8px;box-sizing:border-box;color:#2B211C;font-family:inherit;touch-action:manipulation}
.mr *{box-sizing:border-box}
.mr-head{padding-right:4px;display:flex;flex-direction:row;align-items:center;gap:10px;min-height:30px}
.mr-line{font-weight:800;font-size:.85rem;display:flex;gap:6px;align-items:baseline;flex-wrap:nowrap;white-space:nowrap}
.mr-line small{opacity:.8}
.mr-hint{flex:1;text-align:center;font-weight:900;font-size:clamp(1rem,4.4vw,1.45rem);letter-spacing:.14em;min-height:1.5rem;overflow-wrap:normal;white-space:nowrap}
.mr-bar{height:5px;border-radius:99px;background:rgba(107,90,110,.2);overflow:hidden;margin-right:4px;flex:none}
.mr-bar i{display:block;height:100%;background:#F58E84;transform-origin:left;width:100%}
.mr-main{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px}
.mr-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
.mr-board{padding:2.2% 2.4% 4%;background:${U('mal_01_whiteboard')} center/100% 100% no-repeat;display:block}
.mr-paper{background:#fff;touch-action:none;display:block}
.mr-over{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;background:rgba(255,241,220,.95);border-radius:6px;text-align:center;padding:10px;font-weight:800}
.mr-over .big{font-size:1.5rem;font-weight:900}
.mr-opt{min-height:48px;min-width:200px;border-radius:10px;border:0;background:#FFF8E8;font-weight:900;font-size:1.1rem;cursor:pointer;font-family:inherit}
.mr-opt small{display:block;font-size:.7rem;opacity:.7}
.mr-side{width:100%;flex:0 0 auto;max-height:42%;min-height:0;display:flex;flex-direction:column;gap:6px}
.mr-chat{flex:1;min-height:70px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:3px;padding:6px 8px;border-radius:0;background:${U('mal_02_chat_flaeche')} center/100% 100% no-repeat;padding:14px 14px 18px;font-size:.85rem;font-weight:700}
.mr-chat:empty::before{content:"Hier erscheinen die Tipps";opacity:.5;font-weight:700}
.mr-msg{line-height:1.2;overflow-wrap:anywhere}
.mr-msg b{font-weight:900}
.mr-msg.good{font-weight:900;background:${U('mal_04_blase_richtig')} center/100% 100% no-repeat;padding:5px 12px}
.mr-msg.near{background:${U('mal_05_blase_nah_dran')} center/100% 100% no-repeat;padding:5px 12px}
.mr-ctl{flex:0 0 auto;display:flex;flex-direction:column;gap:4px}
.mr-tools{display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center}
.mr-tb{min-width:40px;min-height:40px;border-radius:10px;border:0;background:#FFF8E8;font-weight:900;font-size:1.05rem;cursor:pointer;padding:0 6px;font-family:inherit;position:relative}
.mr-tb.sel{outline:3px solid #F58E84;transform:translateY(-2px)}
.mr-tools{display:grid;grid-template-columns:repeat(5,42px);gap:5px;justify-content:center;margin:0 auto}.mr-tools .mr-tb{min-width:42px;min-height:42px}
.mr-tb.br{padding:0}.mr-tb.br canvas{width:36px;height:36px;display:block;margin:auto;pointer-events:none}
.mr-tb{transition:transform .22s cubic-bezier(.2,1.2,.4,1)}
.mr-tb img{width:26px;height:26px;display:block;margin:auto;pointer-events:none}
.mr-tb.sw::after{content:"✓";position:absolute;right:2px;top:-2px;font-size:.8rem;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}
.mr-guess{display:flex;gap:6px}
.mr-in{flex:1;min-width:0;min-height:44px;border-radius:0;border:0 !important;background:${U('mal_06_eingabefeld')} center/100% 100% no-repeat !important;padding:0 16px;font-size:1.05rem;font-weight:800;font-family:inherit;color:#2B211C}
.mr-go{min-height:44px;padding:0 14px;border-radius:10px;border:0;background:#9FE0C0;font-weight:900;font-size:1rem;cursor:pointer;font-family:inherit}
.mr-note{text-align:center;font-weight:800;min-height:1.2rem;font-size:.85rem}
@media (orientation:landscape) and (max-height:520px){
  .mr-main{flex-direction:row}
  .mr-side{width:max(30%,240px);max-height:none}
  .mr-chat{min-height:54px}
  .mr-hint{font-size:1.2rem}
}
`;

export class MalClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private lineEl!: HTMLElement;
  private hintEl!: HTMLElement;
  private barI!: HTMLElement;
  private chatEl!: HTMLElement;
  private ctl!: HTMLElement;
  private chat: { r: number; p: number; t?: string; ok?: boolean; cl?: boolean }[] = [];
  private wrap!: HTMLElement;
  private cv!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private side!: HTMLElement;
  private overEl: HTMLElement | null = null;
  private surface: { destroy(): void } | null = null;
  private ro: ResizeObserver | null = null;
  private offs: (() => void)[] = [];
  private cssW = 100;
  private cssH = 75;

  private snap: Snap | null = null;
  private myIdx = -1;
  private strokes: Stroke[] = [];
  private ver = 0;
  private lastS = -1;
  private drawRound = -1;
  private gap = false;
  private dirty = true;
  private tLeft = 0;
  private tTotal = 1;
  private lastPh = -1;
  private sigPanel = '';
  private needT = 0;

  // drawer state
  private options: { r: number; o: string[] } | null = null;
  private myWord: { r: number; w: string } | null = null;
  private color = 0;
  private width = 0;
  private nextS = 1;
  private curRef: SurfStroke | null = null;
  private curLocal: Stroke | null = null;
  private seen = 0;
  private pending: number[] = [];
  private curId = 0;
  private flushTimer = 0;
  // guesser state
  private solved = new Set<number>();
  private noteEl: HTMLElement | null = null;
  private noteMsg = '';
  private wrongTimer = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx; preload('pe_pinsel_0', 'pe_pinsel_1', 'pe_pinsel_2');
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.root = document.createElement('div'); this.root.className = 'mr';
    const st = document.createElement('style'); st.textContent = CSS;
    const head = document.createElement('div'); head.className = 'mr-head';
    this.lineEl = document.createElement('div'); this.lineEl.className = 'mr-line';
    this.hintEl = document.createElement('div'); this.hintEl.className = 'mr-hint';
    head.append(this.lineEl, this.hintEl);
    const bar = document.createElement('div'); bar.className = 'mr-bar'; this.barI = document.createElement('i'); bar.append(this.barI);
    const main = document.createElement('div'); main.className = 'mr-main';
    this.wrap = document.createElement('div'); this.wrap.className = 'mr-wrap';
    this.cv = document.createElement('canvas'); this.cv.className = 'mr-paper';
    const board = document.createElement('div'); board.className = 'mr-board'; board.append(this.cv);
    this.wrap.append(board);
    this.side = document.createElement('div'); this.side.className = 'mr-side';
    this.chatEl = document.createElement('div'); this.chatEl.className = 'mr-chat';
    this.ctl = document.createElement('div'); this.ctl.className = 'mr-ctl';
    this.side.append(this.chatEl, this.ctl);
    main.append(this.wrap, this.side);
    this.root.append(st, head, bar, main);
    el.append(this.root);
    this.g = this.cv.getContext('2d')!;
    this.fit();
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.wrap); }
    const rs = () => this.fit(); window.addEventListener('resize', rs); this.offs.push(() => window.removeEventListener('resize', rs));
    ctx.onEvent = (e) => this.onEvent(e);
    this.surface = createDrawSurface({
      canvas: this.cv,
      color: () => PALETTE[this.color] as string,
      width: () => WIDTHS[this.width],
      enabled: () => this.canDraw(),
      onStroke: (s, fin) => this.onSurface(s, fin),
    });
  }

  start(): void {}

  private fit(): void {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    if (w < 20 || h < 20) return;
    const PX = Math.round(w * 0.05) + 4, PY = Math.round(h * 0.07) + 6;
    let cw = w - PX, ch = cw / ASPECT;
    if (ch > h - PY) { ch = h - PY; cw = ch * ASPECT; }
    cw = Math.floor(cw); ch = Math.floor(ch);
    if (cw === this.cssW && ch === this.cssH && this.cv.width) return;
    this.cssW = cw; this.cssH = ch;
    const dpr = dprFor();
    this.cv.style.width = cw + 'px'; this.cv.style.height = ch + 'px';
    this.cv.width = Math.round(cw * dpr); this.cv.height = Math.round(ch * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dirty = true;
  }

  private amDrawer(): boolean { return !!this.snap && this.snap.dr === this.myIdx && !this.ctx.isSpectator; }
  private canDraw(): boolean { return this.amDrawer() && this.snap!.ph === 1 && !!this.myWord && this.myWord.r === this.snap!.r; }

  // ---------- drawer: strokes out ----------
  private onSurface(s: SurfStroke, fin: boolean): void {
    if (this.curRef !== s) {
      this.curRef = s; this.seen = 0; this.curId = this.nextS++;
      this.curLocal = { c: this.color, w: this.width, p: [] };
      this.strokes.push(this.curLocal);
    }
    const fresh = s.p.slice(this.seen);
    this.seen = s.p.length;
    const kept = simplifyPoints(fresh, 0.004);
    const loc = this.curLocal!;
    for (const [x, y] of kept) {
      const qx = quantize(x), qy = quantize(y);
      const n = loc.p.length;
      if (n >= 2 && loc.p[n - 2] === qx && loc.p[n - 1] === qy && !fin) continue;
      loc.p.push(qx, qy); this.pending.push(qx, qy);
    }
    if (!loc.p.length) { loc.p.push(quantize(s.p[0][0]), quantize(s.p[0][1])); this.pending.push(loc.p[0], loc.p[1]); }
    this.dirty = true;
    if (fin) { this.flush(true); this.curRef = null; this.curLocal = null; }
    else if (!this.flushTimer) this.flushTimer = window.setTimeout(() => { this.flushTimer = 0; this.flush(false); }, FLUSH_MS);
  }

  private flush(final: boolean): void {
    if (this.flushTimer) { clearTimeout(this.flushTimer); this.flushTimer = 0; }
    const r = this.snap?.r ?? 0;
    const loc = this.curLocal;
    if (!loc) return;
    if (final && this.pending.length === 0) this.pending.push(loc.p[loc.p.length - 2] ?? 0, loc.p[loc.p.length - 1] ?? 0);
    while (this.pending.length) {
      const a = this.pending.splice(0, 120);
      const last = final && this.pending.length === 0;
      this.ctx.send({ k: 'st', r, s: this.curId, c: loc.c, w: loc.w, a, f: last ? 1 : 0 });
    }
  }

  private tool(op: 'un' | 'clr'): void {
    if (!this.canDraw()) return;
    if (op === 'un') this.strokes.pop(); else this.strokes = [];
    this.dirty = true;
    this.ctx.send({ k: op, r: this.snap!.r });
    this.ctx.audio.sfx('click');
  }

  // ---------- strokes in ----------
  private resetDrawing(r: number): void { this.drawRound = r; this.strokes = []; this.ver = 0; this.lastS = -1; this.gap = false; this.dirty = true; this.myWord = this.myWord && this.myWord.r === r ? this.myWord : null; }

  private onEvent(e: unknown): void {
    const ev = e as { k?: string; r?: number; v?: number; s?: number; c?: number; w?: number; a?: number[]; f?: number; o?: string[]; p?: number };
    if (typeof ev.r !== 'number') return;
    switch (ev.k) {
      case 'o': this.options = { r: ev.r, o: ev.o ?? [] }; this.sigPanel = ''; this.paintPanel(); break;
      case 'w': this.myWord = { r: ev.r, w: String(ev.w ?? '') }; this.sigPanel = ''; this.paintPanel(); break;
      case 'ok': this.solved.add(this.myIdx); this.say(`✓ Richtig! +${ev.p ?? 0}`, true); this.ctx.audio.sfx('score'); this.ctx.haptics([15, 25, 15]); this.sigPanel = ''; this.paintPanel(); break;
      case 'cl': clearTimeout(this.wrongTimer); this.say('🔥 Fast! Noch ein kleiner Dreher …', false); this.ctx.audio.sfx('tap'); break;
      case 'chat': this.addChat({ r: ev.r, p: typeof ev.p === 'number' ? ev.p : -1, t: typeof (ev as { t?: unknown }).t === 'string' ? String((ev as { t?: unknown }).t).slice(0, 24) : undefined, ok: !!(ev as { ok?: unknown }).ok, cl: !!(ev as { cl?: unknown }).cl }); break;
      case 'st': case 'un': case 'clr': this.applyDrawEvent(ev as Required<Pick<typeof ev, 'r' | 'v'>> & typeof ev); break;
    }
  }

  private applyDrawEvent(ev: { k?: string; r: number; v?: number; s?: number; c?: number; w?: number; a?: number[]; f?: number }): void {
    if (ev.r !== this.drawRound) this.resetDrawing(ev.r);
    const v = ev.v ?? 0;
    if (v <= this.ver) return;
    if (v > this.ver + 1) { this.gap = true; return; }          // missed something (late join): wait for the keyframe
    this.ver = v;
    if (this.amDrawer()) return;                                // the drawer already has it locally
    if (ev.k === 'clr') this.strokes = [];
    else if (ev.k === 'un') this.strokes.pop();
    else if (ev.k === 'st' && ev.a) {
      const last = this.strokes[this.strokes.length - 1];
      if (ev.s === this.lastS && last) last.p.push(...ev.a);
      else this.strokes.push({ c: ev.c ?? 0, w: ev.w ?? 0, p: ev.a.slice() });
      this.lastS = ev.s ?? -1;
    }
    this.dirty = true;
  }

  applySnapshot(raw: unknown): void {
    const s = raw as Snap;
    const prev = this.snap;
    this.snap = s;
    this.tLeft = s.t;
    if (!prev || prev.r !== s.r) {
      this.solved.clear(); this.noteMsg = ''; this.sigPanel = ''; this.paintChat();
      if (this.drawRound !== s.r) this.resetDrawing(s.r);
    }
    if (s.ph !== this.lastPh) {
      this.tTotal = Math.max(0.1, s.t); this.sigPanel = '';
      if (s.ph === 1 && s.dr !== this.myIdx) this.ctx.audio.sfx('go');
      if (s.ph === 2) this.ctx.audio.sfx(s.g.length ? 'win' : 'lose');
      this.lastPh = s.ph;
    }
    for (const i of s.g) this.solved.add(i);
    if (s.kf && (s.v > this.ver || this.gap) && !(this.amDrawer() && this.strokes.length && !this.gap)) {
      this.strokes = s.kf.map(([c, w, p]) => ({ c, w, p: p.slice() }));
      this.ver = s.v; this.lastS = -1; this.gap = false; this.dirty = true;
    }
    this.paintHead();
    this.paintPanel();
  }

  // ---------- UI ----------
  private name(i: number): string { const p = this.ctx.players[i]; return p ? `${p.name}` : '?'; }

  private paintHead(): void {
    const s = this.snap!;
    const me = s.dr === this.myIdx;
    this.lineEl.textContent = '';
    const b = document.createElement('b'); b.textContent = `Runde ${s.r + 1}/${s.n}`;
    const sm = document.createElement('small'); sm.textContent = s.ph === 3 ? 'Fertig!' : me ? '✏️ Du zeichnest!' : `✏️ ${this.name(s.dr)} zeichnet`;
    this.lineEl.append(b, sm);
    let hint = s.h;
    if (s.ph === 2 && s.w) hint = s.w;
    else if (me && this.myWord && this.myWord.r === s.r && s.ph >= 1) hint = this.myWord.w;
    this.hintEl.style.letterSpacing = s.ph === 0 ? '0' : '';
    this.hintEl.textContent = s.ph === 0 ? (me ? 'Wähle dein Wort!' : '…') : hint.split('').join(' ').replace(/ {2,}/g, '  ');
  }

  private icon(n: string): HTMLImageElement { const i = document.createElement('img'); i.src = spriteUrl(n); i.alt = ''; i.draggable = false; return i; }

  private addChat(m: { r: number; p: number; t?: string; ok?: boolean; cl?: boolean }): void {
    if (m.p < 0 || m.p >= this.ctx.players.length || (!m.ok && !m.t)) return;
    this.chat.push(m); if (this.chat.length > 80) this.chat.shift();
    this.paintChat();
  }

  private paintChat(): void {
    const r = this.snap?.r ?? this.drawRound;
    const log = this.chatEl;
    const stick = log.scrollTop + log.clientHeight >= log.scrollHeight - 24;
    log.textContent = '';
    for (const m of this.chat) {
      if (m.r !== r) continue;
      const pl = this.ctx.players[m.p]; if (!pl) continue;
      const row = this.el('div', 'mr-msg' + (m.ok ? ' good' : m.cl ? ' near' : ''));
      if (m.ok) row.textContent = `✓ ${pl.name} hat es erraten!`;
      else { const b = this.el('b', '', `${pl.name}: `); row.append(b, document.createTextNode(m.t ?? '')); if (m.cl) row.append(document.createTextNode(' 🔥')); }
      log.append(row);
    }
    if (stick) log.scrollTop = log.scrollHeight;
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] { const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; }

  private setOverlay(node: HTMLElement | null): void {
    this.overEl?.remove(); this.overEl = node;
    if (node) this.wrap.append(node);
  }

  private paintPanel(): void {
    const s = this.snap; if (!s) return;
    const me = s.dr === this.myIdx;
    const sig = [s.ph, s.r, me, this.options?.r, this.myWord?.r, this.color, this.width, this.solved.has(this.myIdx), s.w ?? '', this.noteMsg, this.ctx.isSpectator].join('|');
    if (sig === this.sigPanel) return;
    this.sigPanel = sig;
    this.ctl.textContent = ''; this.noteEl = null;
    this.setOverlay(null);
    if (s.ph === 3) { this.ctl.append(this.el('div', 'mr-note', 'Fertig! Auswertung …')); return; }
    if (s.ph === 2) {
      const o = this.el('div', 'mr-over'); o.append(this.el('div', '', 'Das Wort war'), this.el('div', 'big', s.w ?? ''), this.el('div', '', s.g.length ? `${s.g.length} haben es erraten` : 'Keiner hat es erraten'));
      this.setOverlay(o); return;
    }
    if (s.ph === 0) {
      if (me && this.options && this.options.r === s.r && !this.ctx.isSpectator) {
        const o = this.el('div', 'mr-over'); o.append(this.el('div', '', 'Was zeichnest du?'));
        this.options.o.forEach((w, i) => {
          const b = this.el('button', 'mr-opt', w);
          b.addEventListener('click', () => { this.ctx.send({ k: 'pick', r: s.r, i }); this.myWord = { r: s.r, w }; this.ctx.audio.sfx('click'); });
          o.append(b);
        });
        this.setOverlay(o);
      } else { const o = this.el('div', 'mr-over'); o.append(this.el('div', 'big', me ? 'Lade Wörter …' : `${this.ctx.players[s.dr]?.name ?? ''} wählt ein Wort`)); this.setOverlay(o); }
      return;
    }
    if (me && !this.ctx.isSpectator) { this.paintTools(); return; }
    this.paintGuess(s);
  }

  private paintTools(): void {
    const t = this.el('div', 'mr-tools');
    PALETTE.forEach((c, i) => {
      if (i === 6) return; // the eraser has its own button
      const b = this.el('button', 'mr-tb' + (this.color === i ? ' sel sw' : '')); b.style.background = c; b.setAttribute('aria-label', 'Farbe ' + (i + 1));
      b.addEventListener('click', () => { this.color = i; this.sigPanel = ''; this.paintPanel(); });
      t.append(b);
    });
    const eraser = this.el('button', 'mr-tb' + (this.color === 6 ? ' sel' : '')); eraser.append(this.icon('mal_08_radierer')); eraser.setAttribute('aria-label', 'Radierer');
    eraser.addEventListener('click', () => { this.color = 6; this.sigPanel = ''; this.paintPanel(); });
    t.append(eraser);
    WIDTHS.forEach((_, i) => {
      const b = this.el('button', 'mr-tb br' + (this.width === i ? ' sel' : '')); b.setAttribute('aria-label', ['Dünner Pinsel', 'Mittlerer Pinsel', 'Dicker Pinsel'][i]);
      // paper brush whose bristles carry the chosen colour, and a dot in the real thickness
      const pic = keyed(`pe_pinsel_${i}`, this.color === 6 ? '#EBC993' : PALETTE[this.color], 1.5); if (pic) { const c = this.el('canvas', ''); c.width = pic.width; c.height = pic.height; c.getContext('2d')!.drawImage(pic, 0, 0); b.append(c); } else { b.textContent = ['·', '•', '●'][i]; sprite(`pe_pinsel_${i}`); }
      b.addEventListener('click', () => { this.width = i; this.sigPanel = ''; this.paintPanel(); });
      t.append(b);
    });
    const un = this.el('button', 'mr-tb'); un.append(this.icon('mal_09_rueckgaengig')); un.setAttribute('aria-label', 'Rückgängig'); un.addEventListener('click', () => this.tool('un'));
    const cl = this.el('button', 'mr-tb'); cl.append(this.icon('mal_10_papierkorb')); cl.setAttribute('aria-label', 'Alles löschen'); cl.addEventListener('click', () => this.tool('clr'));
    t.append(un, cl);
    this.ctl.append(t);
  }

  private paintGuess(s: Snap): void {
    if (this.ctx.isSpectator) { this.ctl.append(this.el('div', 'mr-note', 'Du schaust zu 👀')); return; }
    if (this.solved.has(this.myIdx)) { this.ctl.append(this.el('div', 'mr-note', this.noteMsg || '✓ Erraten! Warte auf die anderen …')); return; }
    const row = this.el('div', 'mr-guess');
    const inp = this.el('input', 'mr-in'); inp.type = 'text'; inp.maxLength = 30; inp.autocomplete = 'off'; inp.spellcheck = false; inp.autocapitalize = 'off';
    inp.setAttribute('autocorrect', 'off'); inp.enterKeyHint = 'send'; inp.placeholder = 'Tipp …'; inp.setAttribute('aria-label', 'Dein Tipp (nur für dich sichtbar)');
    const go = this.el('button', 'mr-go', 'Raten');
    const send = () => {
      const g = inp.value.trim(); if (!g) return;
      this.ctx.send({ k: 'g', r: s.r, g }); inp.value = ''; this.ctx.audio.sfx('tap');
      this.say('…', false);
      clearTimeout(this.wrongTimer); this.wrongTimer = window.setTimeout(() => this.say('Leider nicht, versuch’s nochmal', false), 900);
    };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') send(); });
    go.addEventListener('click', send);
    row.append(inp, go);
    const note = this.el('div', 'mr-note', this.noteMsg);
    this.ctl.append(row, note);
    this.noteEl = note;
    if (!matchMedia('(pointer: coarse)').matches) inp.focus();
  }

  private say(text: string, persist: boolean): void {
    this.noteMsg = persist ? text : '';
    if (this.noteEl) this.noteEl.textContent = text;
  }

  // ---------- render ----------
  render(dt: number): void {
    const s = this.snap; if (!s) return;
    this.tLeft = Math.max(0, this.tLeft - dt);
    this.barI.style.transform = `scaleX(${s.ph === 3 ? 0 : Math.min(1, this.tLeft / this.tTotal)})`;
    this.needT -= dt;
    if (this.amDrawer() && s.ph <= 1 && this.needT <= 0) {
      const have = s.ph === 0 ? this.options?.r === s.r : this.myWord?.r === s.r;
      if (!have) { this.needT = 1.5; this.ctx.send({ k: 'need', r: s.r }); }
    }
    if (!this.dirty) return;
    this.dirty = false;
    const g = this.g, w = this.cssW, h = this.cssH, m = Math.min(w, h);
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const st of this.strokes) {
      const n = st.p.length / 2; if (!n) continue;
      const col = PALETTE[st.c] ?? PALETTE[0]; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1, WIDTHS[st.w] * m);
      if (n === 1) { g.beginPath(); g.arc((st.p[0] / COORD_MAX) * w, (st.p[1] / COORD_MAX) * h, g.lineWidth / 2, 0, 7); g.fill(); continue; }
      g.beginPath(); g.moveTo((st.p[0] / COORD_MAX) * w, (st.p[1] / COORD_MAX) * h);
      // soft line: every point pulls a curve towards the middle of the next piece
      const X = (i: number): number => (st.p[i * 2] / COORD_MAX) * w, Y = (i: number): number => (st.p[i * 2 + 1] / COORD_MAX) * h;
      for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
      g.lineTo(X(n - 1), Y(n - 1));
      g.stroke();
    }
  }

  hud(): string { return ''; }

  end(): void {
    this.surface?.destroy(); this.ro?.disconnect();
    clearTimeout(this.flushTimer); clearTimeout(this.wrongTimer);
    for (const o of this.offs) o();
    this.offs = [];
    this.root.remove();
  }
}
