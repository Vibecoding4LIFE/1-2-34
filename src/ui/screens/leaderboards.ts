// Bestenlisten: one tab per game plus "Gesamt"; filters Heute / Woche / Allzeit / Meine Gruppe.
import { foldTitle } from '../falttext';
import { fetchLeaderboard, fetchOverall, formatScore, loadGroup, type LbRow, type OverallRow, type Period } from '../../core/leaderboard';
import { getDeviceId } from '../../core/storage';
import { getLang, t } from '../../i18n';
import { isMock } from '../../app-session';
import { gameInfo, pickableGames } from '../catalog';
import { h, ICONS } from '../dom';
import { avatar, btn, iconBtn, seg } from '../kit';
import type { Screen } from '../router';

type Filter = Period | 'group';
const PERIODS: { value: Filter; key: string }[] = [
  { value: 'day', key: 'lb.today' }, { value: 'week', key: 'lb.week' }, { value: 'all', key: 'lb.all' }, { value: 'group', key: 'lb.group' },
];

const fmtDate = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const loc = getLang() === 'en' ? 'en-GB' : 'de-DE';
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: now.getFullYear() === d.getFullYear() ? undefined : '2-digit' });
};

/** ?lbdemo=1 in mock mode: fixed fake rows so layouts can be screenshotted without a network. */
function demoRows(game: string): LbRow[] & OverallRow[] {
  const names: [string, string, string][] = [['Lisa', '🦊', '#ff3d7f'], ['Tom', '🐙', '#2ec5ff'], ['Mia', '🦄', '#20d48a'], ['Jonas', '🤖', '#ffb000'], ['Emma', '🐼', '#8b5cff'], ['Ben', '🐸', '#ff6a3d'], ['Du', '😎', '#f5f749']];
  return names.map(([name, emoji, color], i) => ({
    device_id: i === 6 ? getDeviceId() : `demo-${i}`, name, emoji, color, score: game === 'ampel-reflex' ? 980 + i * 140 : game === '' ? 0 : 3200 - i * 310,
    created_at: new Date(Date.now() - i * 3600e3 * 7).toISOString(), wins: 9 - i, points: 420 - i * 50, matches: 14 - i,
  })) as unknown as LbRow[] & OverallRow[];
}

export function createLeaderboardsScreen(onBack: () => void, initial = ''): Screen {
  const games = pickableGames().metas;
  let game = initial; // '' = Gesamt
  let filter: Filter = 'week';
  let seq = 0;
  const me = getDeviceId();

  const strip = h('div', { class: 'lb-strip', role: 'tablist', 'aria-label': t('lb.pick') });
  const title = h('h2', { class: 'lb-title' });
  const list = h('div', { class: 'lb-list', 'aria-live': 'polite' });

  const tab = (id: string, emoji: string, name: string) => {
    const b = h('button', { type: 'button', class: `lb-tab${id === game ? ' on' : ''}`, role: 'tab', 'aria-selected': String(id === game), dataset: { id } }, h('span', { class: 'lb-te', 'aria-hidden': 'true' }, emoji), h('span', { class: 'lb-tn' }, name));
    b.addEventListener('click', () => { game = id; paintTabs(); void load(); });
    return b;
  };
  const paintTabs = () => {
    strip.replaceChildren(tab('', '🏆', t('lb.overall')), ...games.map((g) => tab(g.id, g.emoji, g.name)));
    strip.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    const g = game ? gameInfo(game) : null;
    title.textContent = g ? `${g.emoji} ${g.name}` : `🏆 ${t('lb.overall')}`;
  };
  const filters = seg<Filter>(null, PERIODS.map((p) => ({ value: p.value, label: t(p.key) })), filter, (v) => { filter = v; filters.set(v); void load(); });

  const state = (emoji: string, text: string, action?: HTMLElement) => list.replaceChildren(h('div', { class: 'empty lb-state' }, h('div', { class: 'empty-e' }, emoji), h('p', null, text), action));

  async function load() {
    const my = ++seq;
    let devices: string[] | null = null;
    if (filter === 'group') {
      const g = loadGroup();
      if (!g.length) return state('👥', t('lb.groupEmpty'));
      devices = [...g.map((m) => m.id), me];
    }
    list.replaceChildren(...Array.from({ length: 6 }, () => h('div', { class: 'lb-row skel' }, h('i'), h('i'), h('i'))));
    try {
      const period: Period = filter === 'group' ? 'all' : filter;
      const demo = isMock() && new URLSearchParams(location.search).get('lbdemo') === '1';
      if (game === '') {
        const rows = demo ? demoRows('') : await fetchOverall(period, devices);
        if (my !== seq) return;
        if (!rows.length) return state('🏁', t('lb.empty'));
        list.replaceChildren(...rows.map((r, i) => row(i + 1, r, `${r.wins} ${t('lb.wins')}`, `${r.points} ${t('lb.pts')} · ${r.matches} ${t('lb.matches')}`)));
      } else {
        const rows = demo ? demoRows(game) : await fetchLeaderboard(game, period, devices);
        if (my !== seq) return;
        if (!rows.length) return state('🏁', t('lb.empty'));
        list.replaceChildren(...rows.map((r, i) => row(i + 1, r, formatScore(game, r.score), fmtDate(r.created_at))));
      }
    } catch {
      if (my !== seq) return;
      state('📡', t('lb.offline'), btn(t('lb.retry'), { kind: 'yellow', onClick: () => void load() }));
    }
  }

  function row(place: number, r: { device_id: string; name: string; emoji: string; color: string }, main: string, sub: string): HTMLElement {
    const mine = r.device_id === me;
    return h('div', { class: `lb-row${mine ? ' me' : ''}${place <= 3 ? ` top${place}` : ''}` },
      h('span', { class: 'lb-pos', 'aria-label': `${t('lb.place')} ${place}` }, place <= 3 ? ['🥇', '🥈', '🥉'][place - 1] : String(place)),
      avatar(r, 40),
      h('div', { class: 'lb-who' }, h('b', null, r.name, mine ? h('small', null, ` (${t('lobby.you')})`) : null), h('small', null, sub)),
      h('span', { class: 'lb-score' }, main));
  }

  paintTabs();
  const el = h('div', { class: 'page lb' },
    h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('common.back'), onBack), foldTitle('h1', t('leaderboards.title'), 20), title),
    h('div', { class: 'lb-cols' }, strip, h('div', { class: 'lb-main' }, filters.el, list)));
  void load();
  return { el, shown: () => strip.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }) };
}
