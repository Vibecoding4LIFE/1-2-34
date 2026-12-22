import { liveFigure } from '../live-figure';
import { foldTitle } from '../falttext';
import type { Profile } from '../../core/types';
import { FACE_EMOJIS } from '../../core/figure';
import { createFigurePicker } from '../figure-picker';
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
  let live: HTMLCanvasElement | null = null, liveKey = '';
  const paint = () => {
    const big = avatar(p, 112), key = `${p.shape}|${p.color}`; big.classList.add('ganz'); if (key !== liveKey || !live) { live = liveFigure({ ...p }, 'cheer', 92); liveKey = key; } big.querySelector('.fg-animal')?.replaceWith(live); preview.replaceChildren(big);
    nameChip.textContent = cleanName(name.value) || t('profile.namePh');
    cosBtns.forEach(({ b, c }) => b.classList.toggle('on', (c ? p[c.kind] === c.id : !p[b.dataset.kind as CosmeticKind])));
    go.disabled = cleanName(name.value).length < 1;
  };
  // No room is known yet at this point, so nothing is locked here; inside the lobby the same picker locks taken looks.
  const picker = createFigurePicker(p, new Set(), (v) => { Object.assign(p, { shape: v.shape, face: v.face, color: v.color, acc: v.acc >= 0 ? v.acc : undefined, emoji: FACE_EMOJIS[v.face] }); paint(); });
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
  const dice = btn('🎲 ' + t('profile.random'), { kind: 'ghost', onClick: () => { const r = randomProfile(); Object.assign(p, r); name.value = r.name; picker.set({ shape: r.shape ?? 0, face: r.face ?? 0, color: r.color, acc: -1 }); paint(); } });
  name.addEventListener('input', paint);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); });
  const el = h('div', { class: 'page prof' },
    h('header', { class: 'page-head' }, iconBtn(ICONS.back, t('common.back'), o.onBack), foldTitle('h1', t('profile.title'), 20)),
    h('div', { class: 'prof-body' },
      h('div', { class: 'prof-left' }, preview, nameChip, dice),
      h('div', { class: 'prof-right' },
        h('label', { class: 'row col' }, h('span', { class: 'row-label' }, t('profile.name')), name),
        picker.el,
        cosSection)),
    h('footer', { class: 'page-foot' }, go));
  paint();
  return { el, shown: () => { if (!o.initial) name.select(); } };
}
