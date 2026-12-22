import { h } from '../dom';
import { openSheet } from '../kit';
import { t } from '../../i18n';
import type { Screen } from '../router';
import { audio } from '../../audio';
import type { Profile } from '../../core/types';
import { avatar } from '../kit';

export function logo(): HTMLElement {
  const parts: [string, string][] = [['1', 'c1'], ['-', 'dash'], ['2', 'c2'], ['-', 'dash'], ['3', 'c3'], ['4', 'c4']];
  return h('div', { class: 'logo', role: 'img', 'aria-label': '1-2-34' },
    parts.map(([ch, cls], i) => h('span', { class: `lg ${cls}${ch === '-' ? '' : ` falt f${ch}`}`, style: `--i:${i}`, 'aria-hidden': 'true' })));
}

export interface DailyInfo { emoji: string; game: string; goal: string; accent: string; done: boolean; streak: number }
export interface StartActions { create(): void; join(): void; leaderboards(): void; stats(): void; settings(): void; howto(): void; profile(): void; tv(): void; me: Profile | null; daily?: DailyInfo | null }

export function createStartScreen(a: StartActions): Screen {
  const confettiBg = h('div', { class: 'bg-confetti', 'aria-hidden': 'true' },
    Array.from({ length: 18 }, (_, i) => h('i', { style: `--i:${i};--x:${(i * 53) % 100}%;--s:${8 + ((i * 7) % 14)}px;--d:${6 + ((i * 3) % 7)}s` })));
  const menu = h('div', { class: 'start-menu' },
    h('div', { class: 'tile-grid' },
      tile('🎲', t('start.create'), a.create, 't-tile big create'),
      tile('🎟️', t('start.join'), a.join, 't-tile big join net-only'),
      tile('🏆', t('start.leaderboards'), a.leaderboards, 't-tile board net-only'),
      tile('📊', t('start.stats'), a.stats, 't-tile stats'),
      tile('⚙️', t('start.settings'), a.settings, 't-tile sett'),
      tile('❓', t('start.howto'), a.howto, 't-tile how'),
      tile('📺', t('start.tv'), a.tv, 't-tile tv net-only')));
  const meBtn = a.me ? h('button', { type: 'button', class: 'me-chip', 'aria-label': t('start.profile'), on: { click: () => { audio.sfx('click'); a.profile(); } } }, avatar(a.me, 34), h('span', null, a.me.name)) : null;
  const credits = h('button', { type: 'button', class: 'credits-link' }, t('credits.link'));
  credits.addEventListener('click', () => { audio.sfx('click'); openCredits(); });
  const el = h('div', { class: 'start' }, confettiBg, meBtn,
    h('div', { class: 'start-hero' }, logo(), h('p', { class: 'tagline' }, t('start.tagline')), a.daily ? dailyCard(a.daily, a.stats) : null),
    menu, credits);
  return { el, shown: () => audio.music('start') };
}

function dailyCard(d: DailyInfo, open: () => void): HTMLElement {
  const b = h('button', { type: 'button', class: `daily-start${d.done ? ' done' : ''}`, style: `--ac:${d.accent}`, 'aria-label': `${t('daily.title')}: ${d.game}, ${d.goal}` },
    h('span', { class: 'ds-e', 'aria-hidden': 'true' }, d.emoji),
    h('span', { class: 'ds-t' }, h('small', null, t('daily.title')), h('b', null, d.game), h('span', null, d.goal)),
    h('span', { class: 'ds-s' }, d.done ? '✓' : '🎯', h('small', null, `🔥 ${d.streak}`)));
  b.addEventListener('click', () => { audio.sfx('click'); open(); });
  return b;
}

/** Small corner credits: everything that is used in the game and has to be named. */
function openCredits(): void {
  const row = (name: string, what: string) => h('p', null, h('b', null, name), what);
  openSheet(t('credits.title'), h('div', { class: 'credits-list' },
    row('Kenney (kenney.nl)', t('credits.kenney')),
    row('Rodrigo Fuenzalida', t('credits.chewy'))));
}

function tile(emoji: string, label: string, on: () => void, cls = ''): HTMLElement {
  const b = h('button', { class: cls.includes('t-tile') ? cls : `tile ${cls}`, type: 'button' }, h('span', { class: 'tile-e', 'aria-hidden': 'true' }, emoji), h('span', null, label));
  b.addEventListener('click', () => { audio.sfx('click'); on(); });
  return b;
}
