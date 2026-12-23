import { liveFigure, wearThumb } from '../live-figure';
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
import { COSMETICS, isUnlocked, unlockText, type Cosmetic } from '../../core/cosmetics';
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
  let live: HTMLCanvasElement | null = null, liveKey = '', thumbLook = '';
  const cosBtns: { b: HTMLButtonElement; c: Cosmetic | null; kind: 'hat' | 'glasses' | 'neck' }[] = [];
  const paint = () => {
    const big = avatar(p, 112), key = `${p.shape}|${p.color}|${p.hat}|${p.glasses}|${p.neck}`; big.classList.add('ganz'); if (key !== liveKey || !live) { live = liveFigure({ ...p }, 'cheer', 92); liveKey = key; } big.querySelector('.fg-animal')?.replaceWith(live); preview.replaceChildren(big);
    nameChip.textContent = cleanName(name.value) || t('profile.namePh');
    cosBtns.forEach(({ b, c, kind }) => b.classList.toggle('on', c ? p[kind] === c.id : !p[kind]));
    const lk = `${p.shape}|${p.color}`; if (!wardrobe.hidden && lk !== thumbLook) { thumbLook = lk; cosBtns.forEach(({ b, c, kind }) => b.replaceChildren(wearThumb({ emoji: p.emoji, color: p.color, shape: p.shape, face: p.face, ...(c ? { [kind]: c.id } : {}) }, kind), ...(b.classList.contains('locked') ? [h('i', { class: 'lk', 'aria-hidden': 'true' }, '🔒')] : []))); }
    go.disabled = cleanName(name.value).length < 1;
  };
  // No room is known yet at this point, so nothing is locked here; inside the lobby the same picker locks taken looks.
  const picker = createFigurePicker(p, new Set(), (v) => { Object.assign(p, { shape: v.shape, face: v.face, color: v.color, acc: v.acc >= 0 ? v.acc : undefined, emoji: FACE_EMOJIS[v.face] }); paint(); });
  // Wardrobe: every piece is shown on the player's own animal. Locked ones say how to get them.
  const us = currentUnlockState(), en = getLang() === 'en';
  const reqText = (c: Cosmetic): string => { const k = c.unlock; if (!('ach' in k)) return unlockText(c, en); const a = ACHIEVEMENTS.find((x) => x.id === k.ach); return a ? `${t('stats.tabBadges')}: ${en ? a.nameEn : a.name}` : unlockText(c, en); };
  const hint = h('p', { class: 'cos-hint' }, t('cos.hint'));
  const wearGroup = (kind: 'hat' | 'glasses' | 'neck', label: string): HTMLElement => {
    const mk = (c: Cosmetic | null): HTMLButtonElement => {
      const ok = !c || isUnlocked(c, us), nm = c ? (en ? c.nameEn : c.name) : t('cos.none');
      const b = h('button', { type: 'button', class: `pick-f pick-w${ok ? '' : ' locked'}`, 'aria-label': ok ? nm : `${nm}: ${reqText(c!)}`, 'aria-disabled': ok ? undefined : 'true', dataset: { kind } });
      b.addEventListener('click', () => {
        hint.textContent = c ? (ok ? nm : `${nm}: ${reqText(c)}`) : t('cos.hint');
        if (!ok) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); audio.sfx('error'); return; }
        if (c) p[kind] = c.id; else delete p[kind]; audio.sfx('tap'); paint();
      });
      cosBtns.push({ b, c, kind }); return b;
    };
    return h('div', { class: 'row col' }, h('span', { class: 'row-label' }, label), h('div', { class: 'pick-grid wear' }, [mk(null), ...COSMETICS.filter((c) => c.kind === kind).map(mk)]));
  };
  const wardrobe = h('div', { class: 'cos-section', hidden: true }, wearGroup('hat', t('cos.hats')), h('div', { class: 'cos-two' }, wearGroup('neck', t('cos.neck')), wearGroup('glasses', t('cos.glasses'))), hint);
  const NAMES = ['profile.tabFigure', 'profile.color', 'profile.tabClothes'];
  const tabs = NAMES.map((k, i) => btn(t(k), { kind: 'ghost', onClick: () => show(i) }));
  const show = (n: number): void => { picker.el.hidden = n === 2; picker.el.dataset.tab = String(n); wardrobe.hidden = n !== 2; tabs.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', String(i === n)); }); if (n === 2) paint(); };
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
        h('div', { class: 'prof-tabs' }, tabs), picker.el, wardrobe)),
    h('footer', { class: 'page-foot' }, go));
  show(0); paint();
  return { el, shown: () => { if (!o.initial) name.select(); } };
}
