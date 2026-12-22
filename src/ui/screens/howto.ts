// "So wird gespielt": the basics, then one card per game (rules, controls, players, a small animation per category).
import { foldTitle } from '../falttext';
import type { GameMeta } from '../../core/game-api';
import type { Category } from '../../core/types';
import { ALL_CATEGORIES } from '../../core/defaults';
import { t } from '../../i18n';
import { pickableGames } from '../catalog';
import { h, ICONS } from '../dom';
import { btn, chip, iconBtn } from '../kit';
import type { Screen } from '../router';

/** Tiny looping CSS animation that hints at what the category feels like. Purely decorative. */
export function catAnim(cat: Category): HTMLElement {
  const box = (cls: string, ...kids: HTMLElement[]) => h('div', { class: `ca ca-${cls}`, 'aria-hidden': 'true' }, ...kids);
  const i = (cls = '') => h('i', { class: cls });
  switch (cat) {
    case 'action': return box('action', i('ring'), i('dot'), i('dot d2'));
    case 'race': return box('race', i('road'), i('car'), i('flag'));
    case 'arena': return box('arena', i('puck a'), i('puck b'), i('edge'));
    case 'brain': return box('brain', h('span', { class: 'q' }, '?'), i('bulb'));
    case 'memory': return box('memory', i('t t1'), i('t t2'), i('t t3'), i('t t4'));
    case 'creative': return box('creative', i('scribble'), i('pencil'));
  }
}

const players = (g: GameMeta) => (g.minPlayers === g.maxPlayers ? `${g.minPlayers}` : `${g.minPlayers}–${g.maxPlayers}`);

export function createHowtoScreen(onBack: () => void, o: { tutorial?: () => void } = {}): Screen {
  const metas = pickableGames().metas;
  let cat: Category | 'all' = 'all';
  let query = '';
  const grid = h('div', { class: 'how-grid' });
  const count = h('small', { class: 'muted' });

  const paint = () => {
    const q = query.trim().toLowerCase();
    const list = metas.filter((g) => (cat === 'all' || g.category === cat) && (!q || `${g.name} ${g.description} ${t(`cat.${g.category}`)}`.toLowerCase().includes(q)));
    count.textContent = t('how.count', { n: list.length });
    grid.replaceChildren(...(list.length ? list.map(card) : [h('div', { class: 'empty' }, h('div', { class: 'empty-e' }, '🔍'), h('p', null, t('how.none')))]));
  };
  const card = (g: GameMeta) => h('article', { class: `how-card cat-${g.category}`, style: `--bg:${g.theme.bg};--ac:${g.theme.accent}` },
    h('div', { class: 'hc-top' }, h('span', { class: 'hc-e', 'aria-hidden': 'true' }, g.emoji), h('div', { class: 'hc-t' }, h('h3', null, g.name), h('div', { class: 'chips' }, chip(t(`cat.${g.category}`), 'c2'), chip(`👥 ${players(g)}`, 'c3'))), catAnim(g.category)),
    h('p', { class: 'hc-rules' }, g.description),
    h('p', { class: 'hc-ctl' }, h('b', null, `${t('how.controls')}: `), g.controls.hint, g.controls.keyboardHint ? h('small', null, ` · ${t('how.pc')}: ${g.controls.keyboardHint}`) : null));

  const chipsRow = h('div', { class: 'chips how-cats', role: 'radiogroup', 'aria-label': t('how.filter') });
  const paintChips = () => chipsRow.replaceChildren(...(['all', ...ALL_CATEGORIES] as const).map((c) => {
    const b = h('button', { type: 'button', class: `chip-b${c === cat ? ' on' : ''}`, role: 'radio', 'aria-checked': String(c === cat) }, c === 'all' ? t('hs.allGames') : t(`cat.${c}`));
    b.addEventListener('click', () => { cat = c; paintChips(); paint(); });
    return b;
  }));
  const search = h('input', { class: 'inp', type: 'search', placeholder: t('how.search'), 'aria-label': t('how.search'), autocomplete: 'off' });
  search.addEventListener('input', () => { query = search.value; paint(); });

  const steps = h('ol', { class: 'howto' }, ['howto.1', 'howto.2', 'howto.3', 'howto.4', 'howto.5'].map((k, i) => h('li', null, h('b', { class: `n c${(i % 4) + 1}` }, String(i + 1)), h('span', null, t(k)))));
  paintChips(); paint();
  const el = h('div', { class: 'page howto-page' },
    h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('common.back'), onBack), foldTitle('h1', t('howto.title'), 20), o.tutorial ? btn(`🎓 ${t('tut.again')}`, { kind: 'ghost', class: 'head-btn', onClick: o.tutorial }) : null),
    // one single scroll area: steps, then the games; the filter bar sticks to the top while scrolling
    h('div', { class: 'page-body' }, steps, h('div', { class: 'how-title' }, h('h2', { class: 'sub' }, t('howto.games')), count),
      h('div', { class: 'how-bar' }, search, chipsRow), grid));
  return { el };
}
