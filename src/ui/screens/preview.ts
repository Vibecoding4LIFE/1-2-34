// Preview of the game that comes next. The pictures are fixed examples from other rounds, shown in random order:
// they say what kind of game it is, never anything about the round that is about to start.
import { foldTitle } from '../falttext';
import type { Session } from '../../net/session-api';
import { audio } from '../../audio';
import { reducedMotion } from '../../core/app-settings';
import { t } from '../../i18n';
import { h, isTouch } from '../dom';
import { chip } from '../kit';
import { gameInfo } from '../catalog';
import { levelFigure } from '../figures';
import { levelNote } from '../levels';
import { difficultyFor } from '../../core/defaults';
import { createStartCall } from '../start-call';
import type { Screen } from '../router';

const FILES = import.meta.glob<string>('../../assets/preview/*.webp', { eager: true, query: '?url', import: 'default' });
const PICS: Record<string, string[]> = {};
for (const [path, url] of Object.entries(FILES)) (PICS[path.replace(/^.*\/|-\d+\.webp$/g, '')] ??= []).push(url);
const PIC_MS = 2300;

export function createPreviewScreen(session: Session): Screen {
  const st = session.state!;
  const id = st.playlist[st.round];
  const g = gameInfo(id);
  const total = Math.max(1000, st.phaseEndsAt - session.now());
  const pics = [...(PICS[id] ?? [])].map((u) => ({ u, k: Math.random() })).sort((a, b) => a.k - b.k)
    .map(({ u }, i) => h('img', { src: u, alt: '', draggable: false, class: i === 0 ? 'on' : '' }));
  const bar = h('i');
  const last = st.round === st.playlist.length - 1;
  const lv = difficultyFor(st.settings, id), note = levelNote(id, lv);
  const el = h('div', { class: 'preview', 'data-scene': id },
    h('div', { class: 'pv-pic' }, pics.length ? pics : h('div', { class: 'pv-e' }, g.emoji), h('span', { class: 'pv-tag' }, t('pv.example'))),
    h('div', { class: 'pv-info' },
      h('div', { class: 'pv-chips' }, chip(t('pv.round', { n: st.round + 1, of: st.playlist.length }), 'c2'), last && st.settings.finalDouble ? chip(t('pv.double'), 'c1') : null, h('span', { class: `chip pv-d d${lv}` }, levelFigure(lv, true), t(`hs.d${lv}`))),
      h('small', { class: 'pv-next' }, t('pv.next')),
      foldTitle('h1', g.name, Math.min(52, Math.max(26, window.innerHeight * 0.085))),
      h('p', null, !isTouch() && g.controls.keyboardHint ? g.controls.keyboardHint : g.controls.hint),
      note ? h('p', { class: 'pv-lv' }, note) : null,
      session.meAsPlayer()?.spectator ? h('p', { class: 'pv-spec' }, t('pv.spectator')) : null),
    h('div', { class: 'pv-bar', 'aria-hidden': 'true' }, bar));
  const call = st.phase === 'intro' ? createStartCall() : null;
  let raf = 0, alive = true, timer = 0, cur = 0;
  const tick = () => {
    if (!alive) return;
    const rem = Math.max(0, (session.state?.phaseEndsAt ?? 0) - session.now());
    call?.tick(rem);
    bar.style.transform = `scaleX(${Math.min(1, rem / total)})`;
    raf = requestAnimationFrame(tick);
  };
  return {
    el,
    shown() {
      audio.music('intro');
      raf = requestAnimationFrame(tick);
      if (pics.length > 1 && !reducedMotion()) timer = window.setInterval(() => { pics.forEach((q) => q.classList.remove('vor')); pics[cur].classList.replace('on', 'vor'); cur = (cur + 1) % pics.length; pics[cur].classList.add('on', 'blatt'); audio.sfx('flip', { volume: 0.5 }); }, PIC_MS);
    },
    destroy() { alive = false; cancelAnimationFrame(raf); clearInterval(timer); if (session.state?.phase === 'playing') call?.go(); else call?.cancel(); },
  };
}
