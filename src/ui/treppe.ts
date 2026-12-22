// The winners' podium: paper platforms with the number built in. They rise out of the stage floor one after the other
// (3, 2, 1) and carry the whole animals up. Names stand on the floor in front, so nothing can cover them.
import type { Player } from '../core/types';
import { reducedMotion } from '../core/app-settings';
import { audio } from '../audio';
import { h } from './dom';
import { liveFigure } from './live-figure';
import { fxDom } from './fx-dom';
import { cosmeticById } from '../core/cosmetics';

export interface Stufe { place: number; player: Player | null; name: string; lines: (Node | string)[] }
export interface Treppe { el: HTMLElement; /** starts the show, returns the time in ms when the winner is up */ start(later: (fn: () => void, ms: number) => void): number }
const RISE = 1500;

/** `cols` from left to right. `finale`: slower, with a cup and light behind the winner. */
export function createTreppe(cols: Stufe[], finale = false): Treppe {
  const rm = reducedMotion(), wait: Record<number, number> = finale ? { 3: 500, 2: 1700, 1: 3100 } : { 3: 250, 2: 1000, 1: 1900 };
  const lifts: { el: HTMLElement; col: HTMLElement; place: number }[] = [];
  const at = (p: number): number => (rm ? 0 : wait[Math.min(3, p)] ?? 250);
  const field = h('div', { class: 'tr-feld' }, cols.map((c) => {
    const place = Math.min(3, c.place), fig = h('div', { class: 'tr-fig' });
    if (c.player) {
      fig.append(liveFigure(c.player, place === 1 || finale && place === 2 ? 'cheer' : 'stand', 96, (at(place) + RISE) / 1000));
      const hat = cosmeticById(c.player.hat); if (hat?.kind === 'hat') fig.append(h('i', { class: 'tr-hut', 'aria-hidden': 'true' }, hat.glyph));
    }
    const lift = h('div', { class: 'tr-lift', style: `--d:${at(place)}ms;--r:${RISE}ms` }, finale && place === 1 ? h('div', { class: 'trophy pokal', 'aria-hidden': 'true' }) : null, fig, h('div', { class: 'tr-block', 'aria-label': String(c.place) }));
    const col = h('div', { class: `tr-saeule s${place}` }, finale && place === 1 ? h('div', { class: 'tr-strahlen', style: `--d:${at(1) + RISE}ms`, 'aria-hidden': 'true' }) : null, lift);
    lifts.push({ el: lift, col, place }); return col;
  }));
  const floor = h('div', { class: 'tr-boden' }, cols.map((c) => h('div', { class: 'tr-name', style: `--d:${at(c.place) + RISE * 0.6}ms` }, h('b', null, c.name), h('small', null, c.lines))));
  const el = h('div', { class: `treppe n${Math.min(8, cols.length)}${finale ? ' finale' : ''}` }, field, floor);
  return {
    el,
    start(later) {
      if (rm) return 0;
      const dust = (col: HTMLElement, big: number): void => { if (!field.isConnected) return; const a = col.getBoundingClientRect(), b = el.getBoundingClientRect(), y = field.getBoundingClientRect().bottom - b.top; for (const s of [0.08, 0.92]) fxDom(el, 'rauch', a.left - b.left + a.width * s, y, a.width * big); };
      for (const p of [3, 2, 1]) {
        const mine = lifts.filter((l) => l.place === p); if (!mine.length) continue;
        later(() => { audio.sfx('paper', { pitch: 0.7 + (3 - p) * 0.1 }); mine.forEach((l) => dust(l.col, 0.55)); }, at(p));
        later(() => { audio.sfx('stamp', { pitch: 0.8 + (3 - p) * 0.12 }); mine.forEach((l) => dust(l.col, 0.8)); }, at(p) + RISE * 0.86);
      }
      return at(1) + RISE;
    },
  };
}
