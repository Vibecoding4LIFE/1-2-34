// What happens when a match ends (phase 'final'): local statistics, achievements, daily challenge, "my group",
// and - on the host only - the one-time online leaderboard submission. Never blocks the UI.
import { isMock } from '../app-session';
import { currentUnlockState } from '../core/cosmetic-state';
import { COSMETICS, isUnlocked } from '../core/cosmetics';
import { applyMatchToDaily } from '../core/daily';
import { rememberGroup, submitOnce } from '../core/leaderboard';
import { ACHIEVEMENTS, computeStats, loadUnlocked, newlyUnlocked, recordFromState, saveMatch, saveUnlocked, type AchCtx } from '../core/stats';
import type { RoomState } from '../core/types';
import type { Session } from '../net/session-api';
import { audio } from '../audio';
import { getLang, t } from '../i18n';
import { createConfetti } from './confetti';
import { pickableGames } from './catalog';
import { isDebug } from './debug';
import { h } from './dom';
import { toast } from './toast';
import { achName } from './screens/stats';

const handled = new Set<string>();

/** Short celebration: a confetti burst above everything. */
export function celebrate(): void {
  const host = h('div', { class: 'celebrate' });
  (document.getElementById('overlay') ?? document.body).appendChild(host);
  const c = createConfetti(host);
  const r = host.getBoundingClientRect();
  c.burst(r.width / 2, r.height * 0.35, 120);
  setTimeout(() => c.burst(r.width * 0.25, r.height * 0.45, 60), 350);
  setTimeout(() => c.burst(r.width * 0.75, r.height * 0.45, 60), 600);
  setTimeout(() => { c.destroy(); host.remove(); }, 4200);
}

export function onMatchFinal(session: Session, s: RoomState): void {
  if (handled.has(s.matchId)) return;
  handled.add(s.matchId);
  const me = s.players.find((p) => p.id === session.me);
  if (!me || me.display) return;
  const debug = isDebug();
  try {
    if (!debug) {
      const rec = recordFromState(s, { me: session.me });
      if (rec) {
        const before = new Set(COSMETICS.filter((c) => isUnlocked(c, currentUnlockState())).map((c) => c.id));
        const matches = saveMatch(rec);
        const gameIds = pickableGames().metas.map((m) => m.id).sort();
        const daily = applyMatchToDaily(rec, gameIds);
        const ctx: AchCtx = { matches, stats: computeStats(matches, gameIds), dailyDone: daily.state.done, dailyBestStreak: daily.state.best, totalGames: Math.max(1, gameIds.length) };
        const known = loadUnlocked();
        const fresh = newlyUnlocked(ctx, known);
        const now = Date.now();
        saveUnlocked({ ...known, ...Object.fromEntries(fresh.map((id) => [id, now])) });
        let delay = 3800; // after the podium animation
        if (daily.completed) { setTimeout(() => { toast(`📅 ${t('daily.completedToast', { n: daily.state.streak })}`, 'good', 5000); audio.sfx('win'); celebrate(); }, delay); delay += 2200; }
        for (const id of fresh) {
          const a = ACHIEVEMENTS.find((x) => x.id === id)!;
          setTimeout(() => { toast(`${a.emoji} ${t('stats.newBadge')}: ${achName(a)}`, 'good', 5000); audio.sfx('score'); celebrate(); }, delay);
          delay += 2200;
        }
        const after = COSMETICS.filter((c) => isUnlocked(c, currentUnlockState()) && !before.has(c.id));
        if (after.length) setTimeout(() => toast(`🎁 ${t('cos.newUnlock', { name: after.map((c) => `${c.glyph} ${getLang() === 'en' ? c.nameEn : c.name}`).join(', ') })}`, 'good', 5000), delay);
      }
      rememberGroup(s.players);
    }
  } catch (e) { console.warn('[stats] failed', e); }
  if (session.isHost() && !isMock()) void submitOnce(s, { debug }).catch(() => undefined);
}
