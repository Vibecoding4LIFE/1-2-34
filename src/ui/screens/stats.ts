// Statistiken (local): overview, last matches with chart + "who won what" table, achievements, daily challenge.
import { foldTitle } from '../falttext';
import { badgeUrl } from '../../core/badge-assets';
import { currentStreak, dailyChallenge, dayKey, isDoneToday, loadDaily } from '../../core/daily';
import { COSMETICS, isUnlocked } from '../../core/cosmetics';
import { currentUnlockState } from '../../core/cosmetic-state';
import { lastSubmit } from '../../core/leaderboard';
import { ACHIEVEMENTS, achievementProgress, computeStats, loadMatches, loadUnlocked, type AchCtx, type MatchRec } from '../../core/stats';
import { getLang, t } from '../../i18n';
import { isMock } from '../../app-session';
import { gameInfo, pickableGames } from '../catalog';
import { demoMatches } from '../demo-data';
import { h, ICONS } from '../dom';
import { iconBtn, seg } from '../kit';
import type { Screen } from '../router';

type Tab = 'overview' | 'matches' | 'badges';
const NS = 'http://www.w3.org/2000/svg';
const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...kids: Node[]): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  kids.forEach((k) => e.appendChild(k));
  return e;
};

const fmtDur = (sec: number): string => {
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};
const fmtDay = (ms: number): string => new Date(ms).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const achName = (a: { name: string; nameEn: string }): string => (getLang() === 'en' ? a.nameEn : a.name);
export const achDesc = (a: { desc: string; descEn: string }): string => (getLang() === 'en' ? a.descEn : a.desc);

/** Line chart: cumulative match points after every round. Own line is thick, others thinner. */
export function pointsChart(m: MatchRec): SVGSVGElement | null {
  const ser = m.series;
  if (!ser || ser.length === 0 || ser[0].pts.length === 0) return null;
  const W = 340, H = 190, L = 30, R = 34, T = 12, B = 26;
  const n = ser[0].pts.length;
  const max = Math.max(1, ...ser.map((s) => s.pts[s.pts.length - 1]));
  const x = (i: number) => L + (n === 1 ? (W - L - R) / 2 : (i / (n - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': t('stats.chartAria') });
  for (let g = 0; g <= 4; g++) {
    const v = (max / 4) * g;
    root.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'ch-grid' }));
    const lab = svg('text', { x: L - 5, y: y(v) + 4, class: 'ch-ax', 'text-anchor': 'end' }); lab.textContent = String(Math.round(v)); root.append(lab);
  }
  for (let i = 0; i < n; i++) { const lab = svg('text', { x: x(i), y: H - 8, class: 'ch-ax', 'text-anchor': 'middle' }); lab.textContent = String(i + 1); root.append(lab); }
  const order = [...ser].sort((a, b) => Number(a.me) - Number(b.me)); // own line on top
  for (const s of order) {
    const d = s.pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    root.append(svg('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.me ? 4.5 : 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: s.me ? 'ch-me' : 'ch-o' }));
    const last = s.pts.length - 1;
    root.append(svg('circle', { cx: x(last), cy: y(s.pts[last]), r: s.me ? 5 : 3.4, fill: s.color, stroke: '#0b0320', 'stroke-width': 1.5 }));
    const em = svg('text', { x: x(last) + 8, y: y(s.pts[last]) + 5, class: 'ch-em' }); em.textContent = s.emoji; root.append(em);
  }
  return root;
}

export function createStatsScreen(onBack: () => void): Screen {
  const demo = isMock() && new URLSearchParams(location.search).get('demo') === '1';
  const matches = demo ? demoMatches() : loadMatches();
  const gameIds = pickableGames().metas.map((m) => m.id).sort();
  const stats = computeStats(matches, gameIds);
  const daily = loadDaily();
  const today = dayKey();
  const unlocked = loadUnlocked();
  const ctx: AchCtx = { matches, stats, dailyDone: daily.done, dailyBestStreak: daily.best, totalGames: Math.max(gameIds.length, 1) };
  let tab: Tab = (new URLSearchParams(location.search).get('tab') as Tab) || 'overview';
  const body = h('div', { class: 'stats-body' });

  const gname = (id: string | null) => (id ? `${gameInfo(id).emoji} ${gameInfo(id).name}` : 'Noch keins');
  const tile = (emoji: string, label: string, value: string, cls = '') => h('div', { class: `stat-tile ${cls}` }, h('span', { class: 'st-e', 'aria-hidden': 'true' }, emoji), h('b', { class: 'st-v' }, value), h('small', null, label));

  function dailyCard(): HTMLElement {
    const c = dailyChallenge(today, gameIds);
    const g = gameInfo(c.game);
    const done = isDoneToday(daily, today);
    return h('section', { class: 'card daily-card', style: `--ac:${g.theme.accent}` },
      h('div', { class: 'dc-top' }, h('span', { class: 'dc-e' }, g.emoji), h('div', null, h('small', null, t('daily.title')), h('b', null, `${g.name}: ${t(`daily.goal.${c.goal}`)}`))),
      h('div', { class: 'dc-bot' }, h('span', { class: `chip ${done ? 'c4' : 'c3'}` }, done ? `✓ ${t('daily.done')}` : t('daily.open')), h('span', { class: 'chip' }, `🔥 ${t('daily.streak', { n: currentStreak(daily, today) })}`),
        h('span', { class: 'chip' }, `🎁 ${COSMETICS.filter((x) => isUnlocked(x, currentUnlockState())).length}/${COSMETICS.length}`)));
  }

  function overview() {
    if (stats.played === 0) {
      return [dailyCard(), h('div', { class: 'empty' }, h('div', { class: 'empty-e' }, '📊'), h('h2', null, t('stats.emptyTitle')), h('p', null, t('stats.empty')))];
    }
    const sub = lastSubmit();
    const submitTxt = !sub ? '' : t(`stats.sub.${sub.status}`);
    return [
      dailyCard(),
      h('div', { class: 'stat-grid' },
        tile('🎮', t('stats.played'), String(stats.played)),
        tile('🏆', t('stats.wins'), String(stats.wins)),
        tile('📈', t('stats.winRate'), `${Math.round(stats.winRate * 100)} %`),
        tile('🔥', t('stats.streak'), String(stats.bestStreak)),
        tile('⭐', t('stats.points'), stats.totalPoints.toLocaleString('de-DE')),
        tile('⏱️', t('stats.time'), fmtDur(stats.playSec)),
        tile('💖', t('stats.fav'), gname(stats.favGame), 'wide'),
        tile('🥇', t('stats.best'), gname(stats.bestGame), 'wide'),
        stats.avgReaction != null ? tile('⚡', t('stats.reaction'), `${stats.avgReaction} ms`, 'wide') : null),
      submitTxt ? h('p', { class: 'sub-status' }, `🌐 ${submitTxt}`) : null,
    ];
  }

  function matchRow(m: MatchRec): HTMLElement {
    const detail = h('div', { class: 'match-detail', hidden: true });
    const head = h('button', { type: 'button', class: 'match-head', 'aria-expanded': 'false' },
      h('span', { class: `mh-place p${Math.min(m.place, 4)}` }, m.place === 1 ? '🥇' : m.place === 2 ? '🥈' : m.place === 3 ? '🥉' : `${m.place}.`),
      h('span', { class: 'mh-info' }, h('b', null, `${m.total} ${t('lb.pts')}`), h('small', null, `${fmtDay(m.at)} · ${t('stats.players', { n: m.players })} · ${m.rounds.length} ${t('stats.games')}`)),
      h('span', { class: 'mh-caret', 'aria-hidden': 'true' }, '▾'));
    let built = false;
    head.addEventListener('click', () => {
      const open = detail.hidden;
      detail.hidden = !open; head.setAttribute('aria-expanded', String(open)); head.classList.toggle('open', open);
      if (open && !built) {
        built = true;
        const chart = pointsChart(m);
        const rows = m.rounds.map((r, i) => { const g = gameInfo(r.g); return h('tr', null, h('td', null, String(i + 1)), h('td', null, `${g.emoji} ${g.name}`), h('td', null, r.win ?? 'Niemand'), h('td', { class: 'num' }, `${r.place}.`)); });
        detail.append(chart ? h('div', { class: 'chart-wrap' }, h('h3', null, t('stats.chart')), chart, h('div', { class: 'chart-legend' }, (m.series ?? []).map((s) => h('span', { class: s.me ? 'me' : '', style: `--c:${s.color}` }, `${s.emoji} ${s.name}`)))) : h('p', { class: 'muted' }, t('stats.noChart')),
          h('h3', null, t('stats.whoWon')), h('div', { class: 'tbl-wrap' }, h('table', { class: 'won-tbl' }, h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, t('stats.game')), h('th', null, t('stats.winner')), h('th', { class: 'num' }, t('stats.you')))), h('tbody', null, rows))));
      }
    });
    return h('div', { class: 'match' }, head, detail);
  }

  function matchesTab() {
    if (!matches.length) return [h('div', { class: 'empty' }, h('div', { class: 'empty-e' }, '🎲'), h('p', null, t('stats.empty')))];
    const last = [...matches].sort((a, b) => b.at - a.at).slice(0, 20);
    return [h('p', { class: 'muted' }, t('stats.last20')), ...last.map(matchRow)];
  }

  function badgesTab() {
    const done = ACHIEVEMENTS.filter((a) => unlocked[a.id] || achievementProgress(a, ctx).done).length;
    return [h('p', { class: 'muted' }, t('stats.badgeCount', { n: done, of: ACHIEVEMENTS.length })), h('div', { class: 'badge-grid' }, ACHIEVEMENTS.map((a) => {
      const p = achievementProgress(a, ctx);
      const ok = !!unlocked[a.id] || p.done;
      return h('div', { class: `badge${ok ? ' ok' : ''}` },
        h('span', { class: 'bd-e', 'aria-hidden': 'true' }, badgeUrl(a.id) ? h('img', { class: 'bd-img', src: badgeUrl(a.id), alt: '', draggable: false }) : (ok ? a.emoji : '🔒')),
        h('div', { class: 'bd-t' }, h('b', null, achName(a)), h('small', null, achDesc(a)),
          h('div', { class: 'bar bd-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': p.goal, 'aria-valuenow': p.value }, h('i', { style: `width:${Math.round((ok ? 1 : p.value / p.goal) * 100)}%` })),
          h('small', { class: 'bd-n' }, ok ? t('stats.unlocked') : `${Math.round(p.value)} / ${p.goal}`)));
    }))];
  }

  const render = () => body.replaceChildren(...(tab === 'overview' ? overview() : tab === 'matches' ? matchesTab() : badgesTab()).filter(Boolean) as Node[]);
  const tabs = seg<Tab>(null, [{ value: 'overview', label: t('stats.tabOverview') }, { value: 'matches', label: t('stats.tabMatches') }, { value: 'badges', label: t('stats.tabBadges') }], tab, (v) => { tab = v; tabs.set(v); render(); });
  render();
  return { el: h('div', { class: 'page stats' }, h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('common.back'), onBack), foldTitle('h1', t('stats.title'), 20), tabs.el), body) };
}
