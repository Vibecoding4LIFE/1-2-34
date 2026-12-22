import { createTreppe } from '../treppe';
import { fitTitle, HEAD } from '../falttext';
import type { RoomState } from '../../core/types';
import type { Session } from '../../net/session-api';
import { audio } from '../../audio';
import { reducedMotion } from '../../core/app-settings';
import { t } from '../../i18n';
import { h } from '../dom';
import { avatar, btn } from '../kit';
import { createConfetti } from '../confetti';
import { computeTitles, rankedStandings } from '../titles';
import { vibrate } from '../device';
import type { Screen } from '../router';

export function createFinalScreen(session: Session, a: { leave(): void }): Screen {
  let st: RoomState = session.state!;
  const ranked = rankedStandings(st);             // ties share a place: 30/30/17 -> 1, 1, 3
  const order = ranked.map((r) => r.id);
  const byId = (id: string) => st.players.find((p) => p.id === id)!;
  const titles = computeTitles(st);
  const rm = reducedMotion();

  // Podium columns left -> right: place 2, place 1, place 3. Tied players stand side by side on the same step.
  const at = (place: number) => ranked.filter((r) => r.place === place);
  const mid = at(1);
  let left = at(2);
  let right = at(3);
  if (right.length === 0 && left.length > 1) right = [left.pop()!]; // 1,2,2: keep the podium balanced
  const cols = [...left, ...mid, ...right];
  const stairs = createTreppe(cols.slice(0, 7).map((r) => ({ place: r.place, player: byId(r.id), name: byId(r.id).name, lines: [t('final.pts', { n: r.points })] })), true), podium = stairs.el;

  const winners = mid.map((r) => byId(r.id).name);
  const winnerLine = winners.length === 0 ? null
    : winners.length === 1 ? t('final.winner', { name: winners[0] })
    : t('final.winners', { names: winners.slice(0, -1).join(', ') + t('final.and') + winners[winners.length - 1] });
  const titleGrid = h('div', { class: 'titles' }, order.map((id, i) => {
    const p = byId(id); const ti = titles[id];
    return h('div', { class: `title-card${id === session.me ? ' me' : ''}`, style: `--c:${p.color};--i:${i}` }, avatar(p, 44), h('div', null, h('b', null, p.name), h('span', { class: 'ttl' }, `${ti.emoji} ${t(ti.key)}`)), h('span', { class: 'tpts' }, String(st.totals[id] ?? 0)));
  }));
  const actions = h('div', { class: 'final-actions' });
  const renderActions = () => {
    actions.replaceChildren(...(session.isHost() ? [
      btn(t('final.again'), { kind: 'pink', class: 'big', onClick: () => session.host({ a: 'again', newSelection: false }) }),
      btn(t('final.newSel'), { kind: 'yellow', onClick: () => session.host({ a: 'again', newSelection: true }) }),
      btn(t('final.toLobby'), { kind: 'cyan', onClick: () => session.host({ a: 'toLobby' }) }),
    ] : [h('p', { class: 'waiting' }, h('span', { class: 'dots' }, h('i'), h('i'), h('i')), t('final.waitHost'))]), btn(t('final.leave'), { kind: 'ghost', onClick: a.leave }));
  };
  renderActions();
  const el = h('div', { class: 'final' },
    h('header', { class: 'final-head' }, h('div', { class: 'kopf-links' }, fitTitle(t('final.title'), Math.min(40, Math.max(22, window.innerHeight * 0.08)), HEAD.lila), winnerLine ? h('p', null, winnerLine) : null)),
    h('div', { class: 'final-cols' },
      h('div', { class: 'final-left' }, podium),
      h('div', { class: 'final-right' }, h('h3', null, t('final.titles')), titleGrid)),
    actions);
  const cf = createConfetti(el);
  const timers: number[] = [];
  return {
    el,
    update(s) { st = s; renderActions(); },
    shown() {
      audio.music('final');
      if (rm) return;
      const later = (fn: () => void, ms: number): void => { timers.push(window.setTimeout(fn, ms)); }, up = stairs.start(later);
      later(() => { audio.sfx('win'); vibrate([60, 40, 60, 40, 160]); cf.burst(el.clientWidth * 0.27, el.clientHeight * 0.4, 140); cf.rain(true); }, up);
      later(() => { audio.sfx('flutter'); cf.burst(el.clientWidth * 0.12, el.clientHeight * 0.5, 60); }, up + 900);
      later(() => cf.burst(el.clientWidth * 0.45, el.clientHeight * 0.5, 60), up + 1300);
    },
    destroy() { timers.forEach(clearTimeout); cf.destroy(); },
  };
}
