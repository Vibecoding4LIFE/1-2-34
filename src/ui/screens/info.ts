// Generic message screen and the loading screen.
import { t } from '../../i18n';
import { h } from '../dom';
import { btn } from '../kit';
import type { Screen } from '../router';

export function createMessageScreen(o: { emoji: string; title: string; text: string; action: string; onAction(): void; secondary?: { label: string; on(): void } }): Screen {
  return {
    el: h('div', { class: 'page msg' }, h('div', { class: 'msg-card' }, h('div', { class: 'msg-e' }, o.emoji), h('h1', null, o.title), h('p', null, o.text),
      btn(o.action, { kind: 'pink', class: 'big', onClick: o.onAction }), o.secondary ? btn(o.secondary.label, { kind: 'ghost', onClick: o.secondary.on }) : null)),
  };
}

export function createLoadingScreen(): Screen & { progress(p: number): void } {
  const tips = ['loading.tip1', 'loading.tip2', 'loading.tip3', 'loading.tip4', 'loading.tip5', 'loading.tip6'];
  let i = Math.floor(Math.random() * tips.length);
  const tip = h('p', { class: 'tip' }, t(tips[i]));
  const bar = h('i');
  const timer = window.setInterval(() => { i = (i + 1) % tips.length; tip.classList.remove('swap'); void tip.offsetWidth; tip.classList.add('swap'); tip.textContent = t(tips[i]); }, 2600);
  const balls = h('div', { class: 'load-balls', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((n) => h('i', { class: `c${n + 1}`, style: `--i:${n}` })));
  const el = h('div', { class: 'page loading' }, h('div', { class: 'load-card' }, balls, h('div', { class: 'load-title' }, t('loading.title')),
    h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, bar), tip));
  return { el, progress: (p) => { bar.style.width = `${Math.round(p * 100)}%`; }, destroy: () => clearInterval(timer) };
}
