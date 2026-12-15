// Big-screen lobby (display device): huge code + QR, everybody who is in, settings summary. No buttons needed.
import type { Player, RoomState } from '../../core/types';
import type { Session } from '../../net/session-api';
import { audio } from '../../audio';
import { t } from '../../i18n';
import { h } from '../dom';
import { avatar, chip, iconBtn } from '../kit';
import { ICONS } from '../dom';
import { inviteUrl, qrSvg } from '../qr';
import type { Screen } from '../router';

export function createTvLobbyScreen(session: Session, a: { leave(): void }): Screen {
  let state: RoomState = session.state!;
  const url = inviteUrl(session.code);
  const qr = h('div', { class: 'qr tv-qr' });
  qr.innerHTML = qrSvg(url);
  const codeEl = h('div', { class: 'code-big tv-code', 'aria-label': session.code.split('').join(' ') }, [...session.code].map((c) => h('span', { class: 'code-ch' }, c)));
  const name = h('h2', { class: 'lobby-name' });
  const chips = h('div', { class: 'chips' });
  const grid = h('div', { class: 'tv-players' });
  const count = h('span', { class: 'count' });
  const cards = new Map<string, HTMLElement>();

  const render = () => {
    const s = state.settings;
    name.textContent = s.lobbyName || t('lobby.defaultName');
    const cs = [chip(s.rounds >= 25 ? t('hs.all25') : t('lobby.sumRounds', { n: s.rounds }), 'c1'), chip(typeof s.duration === 'number' ? `${s.duration} s` : t(`hs.${s.duration}`), 'c2')];
    if (s.teamMode) cs.push(chip(t('hs.team'), 'c4'));
    chips.replaceChildren(...cs);
    const players = state.players.filter((p) => !p.display);
    count.textContent = `${players.length}/${s.maxPlayers}`;
    const seen = new Set<string>();
    for (const p of [...players].sort((x, y) => (x.id === state.hostId ? -1 : y.id === state.hostId ? 1 : x.joinedAt - y.joinedAt))) {
      seen.add(p.id);
      let el = cards.get(p.id);
      if (!el) { el = h('div', { class: 'tv-p hop' }); cards.set(p.id, el); audio.sfx('pop', { pitch: 1.3 }); setTimeout(() => el!.classList.remove('hop'), 800); }
      paint(el, p);
      grid.appendChild(el);
    }
    for (const [id, el] of cards) if (!seen.has(id)) { cards.delete(id); el.remove(); }
    if (players.length === 0) { if (!grid.querySelector('.tv-wait')) grid.append(h('p', { class: 'tv-wait' }, t('tv.waiting'))); } else grid.querySelector('.tv-wait')?.remove();
  };
  const paint = (el: HTMLElement, p: Player) => {
    const ready = p.ready || p.isBot;
    el.className = `tv-p${ready ? ' ready' : ''}${p.connected ? '' : ' off'}`;
    el.replaceChildren(avatar(p, 84), h('b', null, p.name), h('small', null, p.id === state.hostId ? `👑 ${t('tv.host')}` : ready ? `✓ ${t('lobby.ready')}` : '…'));
  };

  const el = h('div', { class: 'lobby tv-lobby' },
    h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('lobby.leave'), a.leave), h('h1', null, '📺 ' + t('tv.title'))),
    h('div', { class: 'tv-cols' },
      h('section', { class: 'card tv-join' }, name, h('span', { class: 'row-label' }, t('tv.join')), codeEl, qr, h('small', { class: 'tv-url' }, url.replace(/^https?:\/\//, '')), chips),
      h('section', { class: 'tv-right' }, h('div', { class: 'section-h' }, h('h3', null, t('lobby.players')), count), grid)));
  render();
  return { el, update(s) { state = s; render(); }, shown: () => audio.music('lobby') };
}
