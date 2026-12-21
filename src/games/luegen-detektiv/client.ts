// Lügen-Detektiv client (DOM). Renders from snapshots; the narrator's secret arrives via sendTo ({k:'s'}).
import type { ClientCtx, ClientGame } from '../../core/game-api';
import { REACTIONS } from './logic';

interface Snap {
  r: number; n: number; ph: 0 | 1 | 2 | 3; t: number; nar: number; x: string; rx: number; vc: number; vt: number; s: number[];
  tr?: 0 | 1; tx?: string; ok?: number[]; no?: number[]; g?: number[];
}

const CSS = `
.lgd{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:8px 8px calc(10px + env(safe-area-inset-bottom,0px)) 10px;box-sizing:border-box;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-y:auto;touch-action:manipulation}
.lgd *{box-sizing:border-box}
.lgd-head{padding-right:4px;font-weight:800;font-size:1rem;display:flex;gap:8px;align-items:center;min-height:30px}
.lgd-head small{opacity:.8;font-weight:700}
.lgd-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.15);overflow:hidden;margin-right:4px}
.lgd-bar i{display:block;height:100%;background:#FFB46E;transform-origin:left;width:100%}
.lgd-card{margin-right:4px;background:#fff;color:#2b1b3d;border:4px solid #D9B27C;border-radius:20px;padding:16px 14px;font-weight:800;font-size:1.3rem;line-height:1.3;box-shadow:0 5px 0 #D9B27C;text-align:center;min-height:110px;display:flex;align-items:center;justify-content:center}
.lgd-card.big{font-size:1.15rem}
.lgd-secret{margin-right:0;border-radius:16px;padding:10px 12px;font-weight:900;font-size:1.15rem;text-align:center;border:3px solid #D9B27C}
.lgd-secret.t{background:#C9EFD5;color:#2B211C}.lgd-secret.f{background:#FAC9C3;color:#2B211C}
.lgd-secret small{display:block;font-weight:700;font-size:.9rem;opacity:.85}
.lgd-rx{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.lgd-rxb{min-height:56px;border-radius:12px;border:3px solid #D9B27C;background:rgba(255,255,255,.92);color:#2b1b3d;font-weight:800;font-size:.72rem;padding:2px;overflow-wrap:anywhere;min-width:0;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.lgd-rxb b{font-size:1.5rem;line-height:1.1}
.lgd-rxb.on{background:#FFB46E;box-shadow:0 0 0 3px #fff}
.lgd-votes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lgd-vb{min-height:96px;border-radius:20px;border:4px solid #D9B27C;font-weight:900;font-size:1.35rem;cursor:pointer;font-family:inherit;box-shadow:0 5px 0 #D9B27C;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.lgd-vb b{font-size:2.2rem;line-height:1}
.lgd-vb.t{background:#C9EFD5;color:#2B211C}.lgd-vb.f{background:#FAC9C3;color:#2B211C}
.lgd-vb[disabled]{opacity:.45;box-shadow:none}.lgd-vb.picked{opacity:1;outline:5px solid #fff}
.lgd-note{text-align:center;font-weight:800;opacity:.9;padding:6px 0}
.lgd-bubble{margin-right:4px;align-self:center;background:#FFF9EE;border-radius:99px;padding:6px 14px;font-weight:800}
.lgd-verdict{border-radius:18px;border:4px solid #D9B27C;padding:12px;text-align:center;font-weight:900;font-size:1.7rem}
.lgd-verdict.t{background:#C9EFD5;color:#2B211C}.lgd-verdict.f{background:#FAC9C3;color:#2B211C}
.lgd-verdict small{display:block;font-size:.9rem;font-weight:700;margin-top:4px}
.lgd-res{display:flex;flex-wrap:wrap;gap:6px}
.lgd-chip{padding:4px 10px;border-radius:99px;background:#FFF9EE;font-weight:800;font-size:.95rem}
.lgd-chip.ok{background:#A8E6BC}.lgd-chip.no{background:#F9BDB6}
.lgd-chip.me{outline:3px solid #FFD95E}
@media (orientation:landscape) and (max-height:520px){
  .lgd{gap:6px;padding-top:4px}
  .lgd>*{flex-shrink:0}.lgd-panel{flex:1.4 1 0;min-height:0}.lgd-rx,.lgd-votes{flex:1;min-height:0;grid-auto-rows:minmax(0,1fr)}
  .lgd-card{flex:1 1 0;min-height:60px;font-size:1.6rem;padding:8px 12px}
  .lgd-secret{padding:6px 10px;font-size:1rem}.lgd-secret small{display:inline;margin-left:8px}
  .lgd-rx{grid-template-columns:repeat(4,minmax(0,1fr))}.lgd-rxb{min-height:44px;font-size:.95rem;flex-direction:row;gap:8px}.lgd-rxb b{font-size:1.5rem}
  .lgd-vb{min-height:60px;flex-direction:row;gap:12px;font-size:1.7rem}.lgd-vb b{font-size:2.4rem}
  .lgd-verdict{padding:6px;font-size:1.3rem}.lgd-note{padding:2px 0}
}
.lgd-panel{display:flex;flex-direction:column;gap:8px;flex:0 0 auto}
`;

export class LuegenClient implements ClientGame {
  private ctx!: ClientCtx;
  private root!: HTMLElement;
  private head!: HTMLElement;
  private barI!: HTMLElement;
  private card!: HTMLElement;
  private panel!: HTMLElement;
  private snap: Snap | null = null;
  private sig = '';
  private secret: { r: number; v: boolean } | null = null;
  private myVote = new Map<number, boolean>();
  private offs: (() => void)[] = [];
  private tLeft = 0;
  private tTotal = 1;
  private needT = 0;
  private lastPh = -1;
  private myIdx = -1;

  init(ctx: ClientCtx, el: HTMLElement): void {
    this.ctx = ctx;
    this.myIdx = ctx.players.findIndex((p) => p.id === ctx.me);
    this.root = document.createElement('div'); this.root.className = 'lgd';
    const st = document.createElement('style'); st.textContent = CSS;
    this.head = document.createElement('div'); this.head.className = 'lgd-head';
    const bar = document.createElement('div'); bar.className = 'lgd-bar'; this.barI = document.createElement('i'); bar.append(this.barI);
    this.card = document.createElement('div'); this.card.className = 'lgd-card'; this.card.textContent = 'Gleich geht’s los …';
    this.panel = document.createElement('div'); this.panel.className = 'lgd-panel';
    this.root.append(st, this.head, bar, this.card, this.panel);
    el.append(this.root);
    ctx.onEvent = (e) => {
      const ev = e as { k?: string; r?: number; v?: number };
      if (ev.k === 's' && typeof ev.r === 'number') { this.secret = { r: ev.r, v: ev.v === 1 }; this.sig = ''; this.paint(); ctx.haptics(25); }
    };
    if (!ctx.isSpectator) {
      const key = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (k === 'w' || k === '1' || k === 'arrowleft') this.vote(true);
        else if (k === 'g' || k === '2' || k === 'arrowright') this.vote(false);
      };
      window.addEventListener('keydown', key);
      this.offs.push(() => window.removeEventListener('keydown', key));
    }
  }

  start(): void {}

  private name(i: number): string { const p = this.ctx.players[i]; return p ? `${p.name}` : '?'; }

  private vote(a: boolean): void {
    const s = this.snap;
    if (!s || s.ph !== 1 || this.ctx.isSpectator || s.nar === this.myIdx || this.myVote.has(s.r)) return;
    this.myVote.set(s.r, a);
    this.ctx.send({ k: 'v', r: s.r, a: a ? 1 : 0 });
    this.ctx.audio.sfx('click'); this.ctx.haptics(15);
    this.sig = ''; this.paint();
  }

  private react(i: number): void {
    const s = this.snap;
    if (!s || s.nar !== this.myIdx || s.ph > 1) return;
    this.ctx.send({ k: 'rx', r: s.r, i });
    this.ctx.audio.sfx('tap');
  }

  applySnapshot(raw: unknown): void {
    const s = raw as Snap;
    this.snap = s;
    this.tLeft = s.t;
    if (s.ph !== this.lastPh) {
      this.tTotal = Math.max(0.1, s.t);
      if (s.ph === 2) this.onReveal(s);
      this.lastPh = s.ph;
    }
    const sig = [s.r, s.ph, s.rx, s.x, s.vc, s.vt, this.secret?.r, this.myVote.get(s.r), (s.s || []).join(',')].join('|');
    if (sig !== this.sig) { this.sig = sig; this.paint(); }
  }

  private onReveal(s: Snap): void {
    const me = this.myIdx;
    const good = s.nar === me ? (s.no?.length ?? 0) > 0 : (s.ok ?? []).includes(me);
    this.ctx.audio.sfx(good ? 'win' : 'lose');
    this.ctx.haptics(good ? [20, 30, 20] : 40);
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e;
  }

  private paint(): void {
    const s = this.snap;
    if (!s) return;
    const iAmNar = s.nar === this.myIdx;
    this.head.textContent = '';
    const b = this.el('b', '', `Runde ${s.r + 1}/${s.n}`);
    const sm = this.el('small', '', `Erzähler: ${this.name(s.nar)}`);
    this.head.append(b, sm);
    this.card.textContent = s.x;
    this.card.classList.toggle('big', s.x.length > 80);
    const pn = this.panel; pn.textContent = '';
    if (s.ph === 3) { pn.append(this.el('div', 'lgd-note', 'Fertig! Auswertung …')); return; }

    if (s.ph === 2) { this.paintReveal(s, iAmNar); return; }

    const sec = this.secret && this.secret.r === s.r ? this.secret : null;
    if (iAmNar) {
      if (sec) {
        const d = this.el('div', 'lgd-secret ' + (sec.v ? 't' : 'f'), sec.v ? '✔ Deine Aussage ist WAHR' : '✘ Deine Aussage ist GELOGEN');
        d.append(this.el('small', '', 'Streng geheim! Überzeuge die anderen – wähle eine Reaktion:'));
        pn.append(d);
      } else pn.append(this.el('div', 'lgd-note', 'Lade dein Geheimnis …'));
      const g = this.el('div', 'lgd-rx');
      REACTIONS.forEach((r, i) => {
        const btn = this.el('button', 'lgd-rxb' + (s.rx === i ? ' on' : ''));
        btn.append(this.el('b', '', r.e), document.createTextNode(r.t));
        btn.setAttribute('aria-label', r.t);
        btn.addEventListener('click', () => this.react(i));
        if (this.ctx.isSpectator) btn.disabled = true;
        g.append(btn);
      });
      pn.append(g, this.el('div', 'lgd-note', `${s.vc}/${s.vt} haben abgestimmt`));
      return;
    }
    if (s.rx >= 0) pn.append(this.el('div', 'lgd-bubble', `${this.ctx.players[s.nar]?.name ?? ''}: ${REACTIONS[s.rx].e} ${REACTIONS[s.rx].t}`));
    if (s.ph === 0) { pn.append(this.el('div', 'lgd-note', 'Lies die Aussage … gleich wird abgestimmt!')); return; }
    const mine = this.myVote.get(s.r);
    const v = this.el('div', 'lgd-votes');
    const mk = (truth: boolean) => {
      const btn = this.el('button', 'lgd-vb ' + (truth ? 't' : 'f') + (mine === truth ? ' picked' : ''));
      btn.append(this.el('b', '', truth ? '✔' : '✘'), document.createTextNode(truth ? 'WAHR' : 'GELOGEN'));
      btn.setAttribute('aria-label', truth ? 'Wahr' : 'Gelogen');
      btn.disabled = this.ctx.isSpectator || mine !== undefined;
      if (mine === truth) btn.disabled = true;
      btn.addEventListener('click', () => this.vote(truth));
      return btn;
    };
    v.append(mk(true), mk(false));
    pn.append(v, this.el('div', 'lgd-note', mine !== undefined ? `Gespeichert – warte auf die anderen (${s.vc}/${s.vt})` : `${s.vc}/${s.vt} haben abgestimmt`));
  }

  private paintReveal(s: Snap, iAmNar: boolean): void {
    const pn = this.panel;
    const truth = s.tr === 1;
    const v = this.el('div', 'lgd-verdict ' + (truth ? 't' : 'f'), truth ? '✔ WAHR!' : '✘ GELOGEN!');
    if (!truth && s.tx) v.append(this.el('small', '', `Richtig wäre: ${s.tx}`));
    pn.append(v);
    const row = this.el('div', 'lgd-res');
    for (const i of s.ok ?? []) row.append(this.chip(i, true, s.g?.[i] ?? 0));
    for (const i of s.no ?? []) row.append(this.chip(i, false, s.g?.[i] ?? 0));
    pn.append(row);
    const fooled = s.no?.length ?? 0;
    pn.append(this.el('div', 'lgd-note', iAmNar ? `Du hast ${fooled} getäuscht (+${s.g?.[this.myIdx] ?? 0})` : (s.ok ?? []).includes(this.myIdx) ? `Richtig erkannt! +${s.g?.[this.myIdx] ?? 0}` : this.myVote.has(s.r) ? 'Reingefallen!' : 'Nicht abgestimmt'));
  }

  private chip(i: number, ok: boolean, gain: number): HTMLElement {
    const c = this.el('span', 'lgd-chip ' + (ok ? 'ok' : 'no') + (i === this.myIdx ? ' me' : ''), `${ok ? '✔' : '✘'} ${this.name(i)}${ok ? ` +${gain}` : gain < 0 ? ` −${-gain}` : ''}`);
    return c;
  }

  render(dt: number): void {
    const s = this.snap;
    if (!s) return;
    this.tLeft = Math.max(0, this.tLeft - dt);
    this.barI.style.transform = `scaleX(${s.ph === 3 ? 0 : Math.min(1, this.tLeft / this.tTotal)})`;
    this.needT -= dt;
    const iAmNar = s.nar === this.myIdx;
    if (iAmNar && !this.ctx.isSpectator && s.ph < 2 && !(this.secret && this.secret.r === s.r) && this.needT <= 0) { this.needT = 1.5; this.ctx.send({ k: 'need', r: s.r }); }
  }

  hud(): string { return ''; }

  end(): void {
    for (const o of this.offs) o();
    this.offs = [];
    this.root.remove();
  }
}
