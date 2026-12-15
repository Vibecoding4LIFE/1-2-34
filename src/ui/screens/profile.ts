import type { Profile } from '../../core/types';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../../core/defaults';
import { cleanName, randomProfile } from '../../core/profile';
import { audio } from '../../audio';
import { t } from '../../i18n';
import { h } from '../dom';
import { avatar, btn, iconBtn } from '../kit';
import { ICONS } from '../dom';
import type { Screen } from '../router';
import { COSMETICS, isUnlocked, unlockText, type Cosmetic, type CosmeticKind } from '../../core/cosmetics';
import { currentUnlockState } from '../../core/cosmetic-state';
import { ACHIEVEMENTS } from '../../core/stats';
import { getLang } from '../../i18n';

export interface ProfileOpts { initial?: Profile | null; submitLabel: string; onDone(p: Profile): void; onBack(): void }

/** Name + emoji + colour picker with live preview. */
export function createProfileScreen(o: ProfileOpts): Screen {
  const p: Profile = { ...(o.initial ?? randomProfile()) };
  const preview = h('div', { class: 'prof-prev' });
  const name = h('input', { class: 'inp big-inp', type: 'text', maxLength: 16, value: p.name, placeholder: t('profile.namePh'), autocomplete: 'nickname', enterKeyHint: 'done' });
  const nameChip = h('div', { class: 'prof-name' });
  const paint = () => {
    preview.replaceChildren(avatar(p, 112));
    nameChip.textContent = cleanName(name.value) || t('profile.namePh');
    emojis.forEach((b, i) => b.classList.toggle('on', AVATAR_EMOJIS[i] === p.emoji));
    colors.forEach((b, i) => b.classList.toggle('on', AVATAR_COLORS[i] === p.color));
    cosBtns.forEach(({ b, c }) => b.classList.toggle('on', (c ? p[c.kind] === c.id : !p[b.dataset.kind as CosmeticKind])));
    go.disabled = cleanName(name.value).length < 1;
  };
  const emojis = AVATAR_EMOJIS.map((e) => { const b = h('button', { type: 'button', class: 'pick-e', 'aria-label': e }, e); b.addEventListener('click', () => { p.emoji = e; audio.sfx('tap'); paint(); }); return b; });
  const colors = AVATAR_COLORS.map((c, i) => {
    const b = h('button', { type: 'button', class: 'pick-c', style: `--c:${c}`, 'aria-label': `${t('profile.color')} ${i + 1}` }, h('span', { class: 'sym', 'aria-hidden': 'true' }, ['●', '▲', '■', '◆', '★', '✚', '♥', '♠', '♣', '⬟', '✦', '⬢'][i]));
    b.addEventListener('click', () => { p.color = c; audio.sfx('tap'); paint(); });
    return b;
  });
  // cosmetics: unlocked ones are selectable, locked ones show how to get them
  const us = currentUnlockState();
  const en = getLang() === 'en';
  const cosBtns: { b: HTMLButtonElement; c: Cosmetic | null }[] = [];
  const reqText = (c: Cosmetic) => ('ach' in c.unlock ? (() => { const a = ACHIEVEMENTS.find((x) => x.id === (c.unlock as { ach: string }).ach); return a ? `${t('stats.tabBadges')}: ${en ? a.nameEn : a.name}` : unlockText(c, en); })() : unlockText(c, en));
  const cosGroup = (kind: CosmeticKind, label: string) => {
    const mk = (c: Cosmetic | null) => {
      const ok = !c || isUnlocked(c, us);
      const b = h('button', { type: 'button', class: `pick-x${ok ? '' : ' locked'}`, 'aria-label': c ? (en ? c.nameEn : c.name) : t('cos.none'), title: c ? (ok ? (en ? c.nameEn : c.name) : reqText(c)) : t('cos.none'), dataset: { kind }, 'aria-disabled': ok ? undefined : 'true' }, c ? (ok ? c.glyph : '🔒') : '∅', c ? h('small', null, ok ? (en ? c.nameEn : c.name) : reqText(c)) : h('small', null, t('cos.none')));
      b.addEventListener('click', () => { if (!ok) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); audio.sfx('error'); return; } if (c) p[kind] = c.id; else delete p[kind]; audio.sfx('tap'); paint(); });
      cosBtns.push({ b, c });
      return b;
    };
    return h('div', { class: 'row col' }, h('span', { class: 'row-label' }, label), h('div', { class: 'pick-grid cos' }, [mk(null), ...COSMETICS.filter((c) => c.kind === kind).map(mk)]));
  };
  const cosSection = h('div', { class: 'cos-section' }, h('h3', null, '🎁 ' + t('cos.title')), h('small', null, t('cos.hint')), cosGroup('hat', t('cos.hats')), cosGroup('frame', t('cos.frames')), cosGroup('fx', t('cos.fx')));
  const go = btn(o.submitLabel, { kind: 'pink', class: 'big', onClick: () => { p.name = cleanName(name.value); o.onDone(p); } });
  const dice = btn('🎲 ' + t('profile.random'), { kind: 'ghost', onClick: () => { const r = randomProfile(); Object.assign(p, r); name.value = r.name; paint(); } });
  name.addEventListener('input', paint);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); });
  const el = h('div', { class: 'page prof' },
    h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('common.back'), o.onBack), h('h1', null, t('profile.title'))),
    h('div', { class: 'prof-body' },
      h('div', { class: 'prof-left' }, preview, nameChip, dice),
      h('div', { class: 'prof-right' },
        h('label', { class: 'row col' }, h('span', { class: 'row-label' }, t('profile.name')), name),
        h('div', { class: 'row col' }, h('span', { class: 'row-label' }, t('profile.emoji')), h('div', { class: 'pick-grid' }, emojis)),
        h('div', { class: 'row col' }, h('span', { class: 'row-label' }, t('profile.color')), h('div', { class: 'pick-grid colors' }, colors)),
        cosSection)),
    h('footer', { class: 'page-foot' }, go));
  paint();
  return { el, shown: () => { if (!o.initial) name.select(); } };
}
