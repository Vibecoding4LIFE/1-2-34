import { reducedMotion } from '../core/app-settings';
import { HEAD, foldEl } from './falttext';
// Full-screen game stage: builds the ClientCtx from the Session, mounts the game's ClientGame,
// runs the rAF loop and draws the HUD (time, own points, live ranking).
import { preloadAnimal } from '../core/animal-assets';
import { figureOf } from '../core/figure';
import { feel } from '../core/figure-canvas';
import { figureEl } from '../core/figure-dom';
import { resolveDuration, difficultyFor } from '../core/defaults';
import type { ClientCtx, ClientGame } from '../core/game-api';
import { getGame } from '../core/registry';
import type { RoomState } from '../core/types';
import type { Session } from '../net/session-api';
import { audio } from '../audio';
import { loadControlPrefs } from '../input/prefs';
import { t } from '../i18n';
import { avatar } from './kit';
import { clamp, fmtTime, h } from './dom';
import { createGameCanvas, vibrate } from './device';
import { fxDom } from './fx-dom';
import { createRng } from './rng-shim';
import { gameInfo } from './catalog';
import { mascot } from './mascot';
import { sharedPlaces } from './titles';
import type { Screen } from './router';

export function createGameStage(session: Session): Screen {
  let state: RoomState = session.state!;
  const gameId = state.playlist[state.round];
  const mod = getGame(gameId);
  const meta = gameInfo(gameId);
  const me = session.meAsPlayer();
  const spectator = !!me?.spectator;
  const disposers: (() => void)[] = [];

  // --- DOM -----------------------------------------------------------------------------
  const gameEl = h('div', { class: 'stage-game' + (mod?.meta.fullscreen ? ' full' : '') });
  const timeNum = h('b', { class: 'time-num' }, '0:00');
  const timeBar = h('i');
  const timePill = h('div', { class: 'time-pill' }, timeNum, h('div', { class: 'time-bar' }, timeBar));
  const pts = h('b', { class: 'pts-num' }, '0');
  const ptsChip = h('div', { class: 'pts-chip' }, me ? avatar(me, 30) : null, pts, h('small', null, t('hud.points')));
  const hudText = h('div', { class: 'hud-text' });
  const rank = h('ol', { class: 'live-rank', 'aria-label': t('hud.ranking') });
  // Spectator hint lives INSIDE the HUD strip (it replaces the points chip, which is meaningless
  // there), so it never covers the game area below the strip.
  const mode = spectator ? h('div', { class: 'mode-pill spec', title: t('hud.spectating'), 'aria-label': t('hud.spectating') }, h('b', null, t('hud.specShort')), h('small', null, t('hud.specSub'))) : null;
  const hud = h('div', { class: 'hud' }, h('div', { class: 'hud-top' }, mode ?? ptsChip, timePill, h('div', { class: 'hud-gap' })), hudText, rank);
  const el = h('div', { class: 'stage', 'data-scene': gameId, style: `--bg:${meta.theme.bg};--ac:${meta.theme.accent}` }, gameEl, hud);

  // --- ClientCtx -----------------------------------------------------------------------
  const players = state.players.filter((p) => !p.spectator);
  let client: ClientGame | null = null;
  players.forEach((p) => preloadAnimal(figureOf(p).shape));
  // the own head shows what happens: good sounds make it cheer, bad ones hurt
  const mine = players.find((p) => p.id === session.me);
  let sparkAt = 0;
  const GOOD = new Set(['coin', 'score', 'powerup', 'win', 'correct']), BAD = new Set(['error', 'lose', 'explode', 'hit', 'wrong']);
  const sfx: typeof audio.sfx = (name, o) => { if (mine) { if (GOOD.has(name)) feel(mine, 'happy', 0.9); else if (BAD.has(name) && (o?.volume ?? 1) > 0.45) feel(mine, 'hurt', 0.8); } const t0 = performance.now(), W = el.clientWidth, H = el.clientHeight;
    if (name === 'win' && (o?.volume ?? 1) >= 0.7) fxDom(el, 'konfetti', W / 2, H * 0.98, Math.min(W * 0.6, H * 1.25)); // big wins: paper confetti from the lower edge
    else if (GOOD.has(name) && (o?.volume ?? 1) >= 0.5 && t0 - sparkAt > 700 && ptsChip.isConnected) { sparkAt = t0; const b = ptsChip.getBoundingClientRect(), a = el.getBoundingClientRect(); fxDom(el, 'glitzer', b.left - a.left + b.width / 2, b.top - a.top + b.height / 2, 84); }
    return audio.sfx(name, o); };
  const sound = new Proxy(audio, { get: (o, k) => { if (k === 'sfx') return sfx; const v = Reflect.get(o, k, o) as unknown; return typeof v === 'function' ? v.bind(o) : v; } });
  const ctx: ClientCtx = {
    players, settings: state.settings, seed: state.seed, rng: createRng(state.seed),
    durationSec: resolveDuration(state.settings.duration, meta.durationSec),
    difficulty: difficultyFor(state.settings, gameId), speed: state.settings.speed, now: () => session.now(),
    me: session.me, isSpectator: spectator,
    send: (i) => { if (!spectator) session.sendGameInput(i); },
    audio: sound, haptics: vibrate,
    createCanvas: (host) => createGameCanvas(host, disposers),
    controlPrefs: loadControlPrefs(gameId),
    t,
  };

  let failed = false;
  const fail = (e: unknown) => { if (failed) return; failed = true; console.error('[game]', e); el.append(h('div', { class: 'stage-error' }, t('stage.error'))); };
  if (mod) {
    try { client = mod.createClient(); client.init(ctx, gameEl); } catch (e) { fail(e); client = null; }
  } else {
    gameEl.appendChild(placeholder(meta.emoji, meta.name, meta.theme.accent));
  }
  disposers.push(session.on('snapshot', (g) => { try { client?.applySnapshot(g); } catch (e) { fail(e); } }));
  disposers.push(session.on('gameEvent', (e) => { try { ctx.onEvent?.(e); } catch (er) { fail(er); } }));

  // --- loop ----------------------------------------------------------------------------
  let raf = 0, alive = true, last = performance.now(), hudAcc = 1, total = 0, lastSec = -1;
  const loop = (now: number) => {
    if (!alive) return;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; // the first frame time can lie before shown(): never negative
    try { client?.render(dt); } catch (e) { fail(e); }
    hudAcc += dt;
    if (hudAcc >= 0.1) { hudAcc = 0; paintHud(); }
    raf = requestAnimationFrame(loop);
  };
  /** The last three seconds as big paper digits on the clock: they unfold and fade, nothing of the game is hidden. */
  function lastCall(sec: number): void {
    if (reducedMotion()) return; const e = foldEl(String(sec), Math.min(54, Math.max(40, window.innerHeight * 0.125)), [HEAD.rot, HEAD.orange, HEAD.gruen][sec - 1], 'endzahl'); e.setAttribute('aria-hidden', 'true');
    el.append(e); window.setTimeout(() => e.remove(), 950);
  }
  function paintHud() {
    const end = state.phaseEndsAt;
    if (end) {
      const left = Math.max(0, end - session.now());
      if (!total || left > total) total = left;
      timeNum.textContent = fmtTime(left);
      timeBar.style.width = `${total ? clamp((left / total) * 100, 0, 100) : 0}%`;
      timePill.classList.toggle('low', left < 6000);
      const sec = Math.ceil(left / 1000);
      el.classList.toggle('endspurt', left < 10500 && total > 20000);
      if (sec !== lastSec) { lastSec = sec; if (sec > 0 && sec <= 3 && total > 15000) lastCall(sec); if (sec > 0 && sec <= 5) audio.sfx('tick', { pitch: 1 + (5 - sec) * 0.05 }); }
      audio.setIntensity(clamp(1 - left / Math.max(1, total * 0.55), 0, 1));
    } else { timeNum.textContent = '∞'; timeBar.style.width = '100%'; }
    pts.textContent = String(score(session.me));
    hudText.textContent = (() => { try { return client?.hud?.() ?? ''; } catch { return ''; } })();
  }
  /** Match points incl. what the current round would give if it ended now (state.live, sent by the host while playing). */
  function score(id: string): number { return (state.totals[id] ?? 0) + (state.live?.[id] ?? 0); }
  function paintRank() {
    const order = [...state.players.filter((p) => !p.spectator && !p.display)].sort((a, b) => score(b.id) - score(a.id));
    const top = order.slice(0, me?.display ? 12 : 5); // big screen: everybody
    const mine = order.findIndex((p) => p.id === session.me);
    const rows = top.map((p, i) => ({ p, i }));
    if (mine >= 5) rows.push({ p: order[mine], i: mine });
    const places = sharedPlaces(order.map((p) => score(p.id))); // ties share a place
    rank.replaceChildren(...rows.map(({ p, i }) => h('li', { class: p.id === session.me ? 'me' : '', style: `--c:${p.color}` },
      h('span', { class: 'lr-pos' }, String(places[i])), h('span', { class: 'lr-e' }, figureEl(p, 22)), h('span', { class: 'lr-n' }, p.name), h('b', null, String(score(p.id))))));
  }
  paintRank(); paintHud();

  return {
    el,
    update(s) { state = s; paintRank(); },
    shown() {
      audio.music('game', meta.music);
      audio.setIntensity(0);
      mascot.setEnabled(false);
      try { client?.start(); } catch (e) { fail(e); }
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf);
      try { client?.end(); } catch { /* ignore */ }
      disposers.forEach((d) => d());
      audio.setIntensity(0);
      mascot.setEnabled(true);
    },
  };
}

/** Shown when a game id is not registered (mock/preview): lets you test sound + haptics. */
function placeholder(emoji: string, name: string, accent: string): HTMLElement {
  let n = 0;
  const count = h('b', { class: 'ph-count' }, '0');
  const big = h('button', { type: 'button', class: 'ph-tap', style: `--ac:${accent}` }, emoji);
  big.addEventListener('pointerdown', () => { n++; count.textContent = String(n); audio.sfx(n % 5 === 0 ? 'coin' : 'tap', { pitch: 1 + (n % 7) * 0.06 }); vibrate(12); big.classList.remove('bump'); void big.offsetWidth; big.classList.add('bump'); });
  return h('div', { class: 'placeholder' }, h('h2', null, name), big, count, h('p', null, t('stage.placeholder')));
}
