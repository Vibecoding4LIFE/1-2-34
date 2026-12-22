// Wortblitz client: DOM only. Tiles, current word, found list, keyboard support, reveal table.
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { minLen, baseScore, canForm, normalizeWord, setupWordsLocal, wordScore } from './local';

interface Snap { c: number[]; l: number; p: 0 | 1; w?: string[][] }

const CSS = `
.wb{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:6px 8px calc(10px + env(safe-area-inset-bottom,0px)) 8px;box-sizing:border-box;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:manipulation}
.wb *{box-sizing:border-box}
.wb-top{display:flex;align-items:baseline;gap:10px;padding-right:4px;font-weight:800;min-height:24px;font-size:1rem}
.wb-top .wb-msg{margin-left:auto;font-size:1rem;opacity:.95}
.wb-found{flex:1 1 0;min-height:44px;overflow-y:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:5px;padding:4px 4px 4px 2px}
.wb-chip{padding:3px 9px;border-radius:99px;background:rgba(255,255,255,.14);font-weight:800;font-size:1rem;letter-spacing:.04em;white-space:nowrap}
.wb-chip small{opacity:.75;font-weight:700;margin-left:4px}
.wb-word{display:flex;justify-content:center;gap:5px;min-height:54px;align-items:center;flex-wrap:nowrap}
.wb-wordbox{flex:0 1 40px;min-width:0;height:50px;border-radius:10px;background:#fff;color:#1b2a49;font-weight:900;font-size:1.6rem;display:flex;align-items:center;justify-content:center;border:3px solid #D9B27C;box-shadow:0 3px 0 #D9B27C}
.wb-word.dense .wb-wordbox{font-size:1.1rem;border-width:2px}
.wb-wordbox.empty{background:rgba(255,249,238,.6);border-style:dashed;border-color:#D9B27C;box-shadow:none}
.wb-word.shake{animation:wbshake .35s}
.rm .wb-word.shake{animation:none}
@keyframes wbshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.wb-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,60px));gap:8px;justify-content:center}
.wb-tile{height:60px;border-radius:14px;border:3px solid #D9B27C;background:#FFF9EE;color:#2B211C;font-weight:900;font-size:1.8rem;box-shadow:0 4px 0 #D9B27C;cursor:pointer;padding:0;font-family:inherit}
.wb-tile:nth-child(3n+1){background:#FFE9B0}.wb-tile:nth-child(3n+2){background:#D9F3E1}.wb-tile:nth-child(3n){background:#FBD9E3}
.wb-tile:active{transform:translateY(2px);box-shadow:0 2px 0 #D9B27C}
.wb-tiles .wb-tile[disabled]{background:#EBDCC3;color:#75595F;box-shadow:none;transform:translateY(3px);border-style:dashed}
.wb-acts{display:flex;gap:8px;justify-content:center}
.wb-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:14px;border:3px solid #D9B27C;background:#fff;color:#1b2a49;font-weight:900;font-size:1.05rem;box-shadow:0 3px 0 #D9B27C;cursor:pointer;font-family:inherit}
.wb-btn.go{background:#A8E6BC;flex:1;max-width:190px}
.wb-btn:disabled{opacity:.5}
.wb-play{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}
.wb-ctl{display:flex;flex-direction:column;gap:8px}
@media (orientation:landscape) and (max-height:520px){
  .wb-play{flex-direction:row;gap:12px}
  .wb-ctl{flex:0 0 62%;justify-content:center;order:0}
  .wb-play .wb-left{order:1}
  .wb-tile{height:auto;min-height:44px;font-size:2.2rem}.wb-tiles{flex:1;min-height:0;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:minmax(0,1fr)}.wb-btn{min-height:54px;font-size:1.2rem}.wb-btn.go{max-width:none}
  .wb-found:empty::before{content:'Hier landen deine Wörter';margin:auto;font-weight:800;opacity:.55}
  .wb-left{background:rgba(255,249,238,.6);border-radius:16px;padding:10px}.wb-play{padding-right:8px}
  .wb-left{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;min-height:0}
  .wb-wordbox{flex-basis:34px;height:50px;font-size:1.5rem}.wb-word{min-height:54px}
}
@media (orientation:landscape) and (max-height:350px){
  .wb{gap:4px;padding-top:2px;padding-bottom:6px}.wb-ctl{gap:5px}.wb-tiles{gap:5px;flex:1 0 auto;grid-auto-rows:minmax(42px,1fr)}
  .wb-tile{min-height:42px;font-size:1.6rem}.wb-word{min-height:40px}.wb-wordbox{height:38px;font-size:1.3rem;border-width:2px}.wb-btn{min-height:42px}
}
.wb-left{display:flex;flex-direction:column;gap:8px;flex:1 1 0;min-height:0}
.wb-rev{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:2px 4px 8px 0}
.wb-pl{background:rgba(255,255,255,.1);border-radius:14px;padding:8px 10px;border:2px solid transparent}
.wb-pl.me{border-color:#FFD95E}
.wb-pl h4{margin:0 0 5px;font-size:1rem;display:flex;gap:8px;align-items:center}
.wb-pl h4 b{margin-left:auto;color:#FFD95E}
.wb-w{display:inline-block;margin:2px 4px 2px 0;padding:2px 8px;border-radius:99px;font-weight:800;font-size:.95rem;background:rgba(255,255,255,.12);opacity:.8}
.wb-w.u{background:#7FCF97;color:#0b3320;opacity:1}
.wb-w.u::before{content:"★ "}
.wb-w sup{font-weight:700;margin-left:2px}
.wb-title{font-weight:900;font-size:1.05rem}
`;

export class WortblitzClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private style!: HTMLStyleElement;
  private letters: string[] = [];
  private dict: ReadonlySet<string> = new Set();
  private order: number[] = [];       // tile display order (indices into letters)
  private cur: number[] = [];         // selected tile indices (into letters)
  private mine: string[] = [];
  private tileEls: HTMLButtonElement[] = [];
  private wordEl!: HTMLElement;
  private foundEl!: HTMLElement;
  private topEl!: HTMLElement;
  private msgEl!: HTMLElement;
  private playEl!: HTMLElement;
  private tilesEl!: HTMLElement;
  private score = 0;
  private reveal: string[][] | null = null;
  private revealShown = false;
  private left = 0;
  private phaseReveal = false;
  private msgT = 0;
  private offs: (() => void)[] = [];
  private t0 = 0;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    const { dict, set } = setupWordsLocal(ctx);
    this.dict = dict;
    this.letters = set.letters;
    this.order = this.letters.map((_, i) => i);
    this.left = ctx.durationSec;
    this.style = document.createElement('style');
    this.style.textContent = CSS;
    this.root = document.createElement('div');
    this.root.className = 'wb';
    this.root.append(this.style);
    el.append(this.root);

    this.topEl = this.div('wb-top');
    this.msgEl = this.div('wb-msg');
    this.topEl.append(document.createElement('span'), this.msgEl);
    this.playEl = this.div('wb-play');
    const left = this.div('wb-left');
    this.foundEl = this.div('wb-found');
    this.wordEl = this.div('wb-word');
    left.append(this.foundEl);
    const ctl = this.div('wb-ctl');
    this.tilesEl = this.div('wb-tiles');
    const acts = this.div('wb-acts');
    const mk = (label: string, cls: string, fn: () => void, aria: string) => {
      const b = document.createElement('button');
      b.className = 'wb-btn ' + cls; b.textContent = label; b.setAttribute('aria-label', aria);
      b.addEventListener('click', fn);
      return b;
    };
    acts.append(mk('⌫', '', () => this.back(), 'Letzten Buchstaben löschen'), mk('🔀', '', () => this.shuffle(), 'Buchstaben mischen'), mk('✔ Senden', 'go', () => this.submit(), 'Wort senden'));
    ctl.append(this.wordEl, this.tilesEl, acts);
    this.playEl.append(left, ctl);
    this.root.append(this.topEl, this.playEl);
    this.buildTiles();
    this.paintWord();
    this.paintTop();

    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => this.onKey(e);
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
    } else this.root.querySelectorAll('button').forEach((b) => (b.disabled = true));
    ctx.onEvent = (e) => this.onEvent(e);
  }

  start(): void { this.t0 = performance.now(); }

  private div(cls: string): HTMLDivElement { const d = document.createElement('div'); d.className = cls; return d; }

  private buildTiles(): void {
    this.tilesEl.textContent = '';
    this.tileEls = [];
    for (const idx of this.order) {
      const b = document.createElement('button');
      b.className = 'wb-tile'; b.textContent = this.letters[idx]; b.setAttribute('aria-label', 'Buchstabe ' + this.letters[idx]);
      b.dataset.i = String(idx);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pick(idx); });
      this.tilesEl.append(b);
      this.tileEls.push(b);
    }
    this.syncTiles();
  }

  private syncTiles(): void { for (const b of this.tileEls) b.disabled = this.cur.includes(Number(b.dataset.i)); }

  private paintWord(): void {
    this.wordEl.textContent = '';
    const n = Math.max(this.cur.length, 3);
    this.wordEl.classList.toggle('dense', n > 7);
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div');
      const has = i < this.cur.length;
      b.className = 'wb-wordbox' + (has ? '' : ' empty');
      if (has) { b.textContent = this.letters[this.cur[i]]; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.cur.splice(i); this.syncTiles(); this.paintWord(); }); }
      this.wordEl.append(b);
    }
  }

  private paintTop(): void {
    (this.topEl.firstChild as HTMLElement).textContent = `${this.mine.length} Wörter · ${this.score} Pkt`;
  }

  private paintFound(): void {
    this.foundEl.textContent = '';
    for (const w of [...this.mine].reverse()) {
      const c = document.createElement('span');
      c.className = 'wb-chip'; c.textContent = w;
      const s = document.createElement('small'); s.textContent = '+' + baseScore(w.length);
      c.append(s);
      this.foundEl.append(c);
    }
  }

  private say(text: string, bad = false): void {
    this.msgEl.textContent = text;
    this.msgEl.style.color = bad ? '#F58E84' : '#A8E6BC';
    this.msgT = 2.2;
    if (bad && !document.documentElement.classList.contains('rm')) { this.wordEl.classList.remove('shake'); void this.wordEl.offsetWidth; this.wordEl.classList.add('shake'); }
  }

  private pick(idx: number): void {
    if (this.phaseReveal || this.cur.includes(idx) || this.cur.length >= this.letters.length) return;
    this.cur.push(idx);
    this.ctx.audio.sfx('tap', { pitch: 1 + this.cur.length * 0.05 });
    this.syncTiles(); this.paintWord();
  }

  private back(): void { if (this.cur.length) { this.cur.pop(); this.syncTiles(); this.paintWord(); } }

  private shuffle(): void {
    const o = this.order.slice();
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    this.order = o; this.buildTiles();
  }

  private submit(): void {
    if (this.phaseReveal || this.ctx.isSpectator) return;
    const w = this.cur.map((i) => this.letters[i]).join('');
    if (w.length < minLen(this.ctx.difficulty)) { this.say(`Mindestens ${minLen(this.ctx.difficulty)} Buchstaben`, true); this.ctx.audio.sfx('error'); return; }
    if (this.mine.includes(w)) { this.say('Schon gefunden!', true); this.ctx.audio.sfx('miss'); this.clear(); return; }
    if (!canForm(w, this.letters) || !this.dict.has(w)) { this.say('Kein Wort', true); this.ctx.audio.sfx('error'); this.ctx.haptics(30); this.clear(); return; }
    this.mine.push(w); this.score += baseScore(w.length);
    this.ctx.send({ w });
    this.ctx.audio.sfx(w.length >= 6 ? 'powerup' : 'coin', { pitch: 1 + (w.length - 3) * 0.06 });
    this.ctx.haptics(w.length >= 6 ? [15, 20, 15] : 12);
    this.say(`${w} +${baseScore(w.length)}`);
    this.clear(); this.paintFound(); this.paintTop();
  }

  private clear(): void { this.cur = []; this.syncTiles(); this.paintWord(); }

  private onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') { e.preventDefault(); this.submit(); return; }
    if (e.key === 'Backspace') { e.preventDefault(); this.back(); return; }
    if (e.key === ' ') { e.preventDefault(); this.shuffle(); return; }
    if (e.key === 'Escape') { this.clear(); return; }
    const ch = normalizeWord(e.key);
    if (ch.length !== 1) return;
    const i = this.letters.findIndex((l, k) => l === ch && !this.cur.includes(k));
    if (i >= 0) this.pick(i);
  }

  private onEvent(e: unknown): void {
    const ev = e as { k?: string; w?: unknown };
    if (ev.k === 'no') {
      const w = typeof ev.w === 'string' ? normalizeWord(ev.w) : '';
      const i = this.mine.indexOf(w);
      if (i >= 0) { this.mine.splice(i, 1); this.score = this.mine.reduce((a, x) => a + baseScore(x.length), 0); this.paintFound(); this.paintTop(); this.say('Nicht gewertet', true); }
    } else if (ev.k === 'rev' && Array.isArray(ev.w)) this.setReveal(ev.w as string[][]);
  }

  private setReveal(w: string[][]): void {
    this.reveal = w;
    if (this.phaseReveal) this.showReveal();
  }

  applySnapshot(s: unknown): void {
    const sn = s as Snap;
    this.left = sn.l;
    if (sn.w && !this.reveal) this.reveal = sn.w;
    if (sn.p && !this.phaseReveal) {
      this.phaseReveal = true;
      this.clear();
      this.showReveal();
    }
  }

  private showReveal(): void {
    this.playEl.style.display = 'none';
    this.msgEl.textContent = '';
    let box = this.root.querySelector('.wb-rev') as HTMLElement | null;
    if (!box) { box = this.div('wb-rev'); this.root.append(box); }
    box.textContent = '';
    if (!this.reveal) { const t = this.div('wb-title'); t.textContent = 'Auswertung …'; box.append(t); return; }
    const players = this.ctx.players;
    const counts = new Map<string, number>();
    for (const ws of this.reveal) for (const w of ws) counts.set(w, (counts.get(w) ?? 0) + 1);
    const rows = players.map((p, i) => {
      const ws = (this.reveal![i] ?? []).slice().sort((a, b) => b.length - a.length || a.localeCompare(b));
      return { p, ws, pts: ws.reduce((a, w) => a + wordScore(w.length, counts.get(w) ?? 1), 0) };
    }).sort((a, b) => b.pts - a.pts);
    const t = this.div('wb-title'); t.textContent = '🔎 Wer fand was? ★ = nur einer'; box.append(t);
    for (const r of rows) {
      const c = this.div('wb-pl' + (r.p.id === this.ctx.me ? ' me' : ''));
      const h = document.createElement('h4');
      h.textContent = `${r.p.name}`;
      const b = document.createElement('b'); b.textContent = `${r.pts} Pkt`; h.append(b);
      c.append(h);
      if (!r.ws.length) { const s = document.createElement('span'); s.className = 'wb-w'; s.textContent = '–'; c.append(s); }
      for (const w of r.ws) {
        const k = counts.get(w) ?? 1;
        const s = document.createElement('span');
        s.className = 'wb-w' + (k === 1 ? ' u' : '');
        s.textContent = w;
        if (k > 1) { const sup = document.createElement('sup'); sup.textContent = '×' + k; s.append(sup); }
        c.append(s);
      }
      box.append(c);
    }
    this.revealShown = true;
    this.ctx.audio.sfx('win');
  }

  render(dt: number): void {
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.msgEl.textContent = ''; }
    this.topEl.style.color = !this.phaseReveal && this.left < 8 ? '#F58E84' : '';
    void this.revealShown; void this.t0;
  }

  hud(): string { return ''; }

  end(): void {
    for (const o of this.offs) o();
    this.offs = [];
    this.root.remove();
  }
}
