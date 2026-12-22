import './ui/styles.css';
import './ui/origami.css';
import { applyDocumentClasses, getSettings } from './core/app-settings';
import { setLang } from './i18n';
import { audio } from './audio';
import { App } from './ui/app';
import { h, ICONS, svgIcon } from './ui/dom';
import { initWakeLock } from './ui/device';
import { mascot } from './ui/mascot';
import { initReactionLayer } from './ui/reactions';
import { Router } from './ui/router';
import { openSettings } from './ui/settings-modal';
import { initToasts } from './ui/toast';
import { initDebugMenu } from './ui/debug';
import { t } from './i18n';
import { registerServiceWorker } from './pwa';
import { startIconify, patchCanvasEmoji } from './ui/icons';

applyDocumentClasses();
if (import.meta.env.VITE_OFFLINE === '1') document.documentElement.classList.add('offline'); // build:offline (one device vs. bots)
setLang(getSettings().lang);

const root = document.getElementById('app')!;
const screens = h('div', { id: 'screens' });
const wipe = h('div', { id: 'wipe', 'aria-hidden': 'true' }, 
  h('div', { class: 'w-falt' }, ['l', 'r', 't', 'b'].map((k) => h('i', { class: k }, h('b')))),
  h('div', { class: 'w-fan' }, Array.from({ length: 8 }, (_, n) => h('i', { style: `--n:${n}` }))),
  h('div', { class: 'w-plane' }, [0, 1, 2].map((n) => h('i', { style: `--n:${n}` })), h('em')));
const overlay = h('div', { id: 'overlay' });
const modal = h('div', { id: 'modal-root' });
root.append(screens, wipe, overlay, modal);

const app = new App(new Router(screens, wipe));
initToasts(overlay);
initReactionLayer(overlay);
mascot.init(overlay);
const gear = h('button', { class: 'gear', type: 'button', 'aria-label': t('set.title'), title: t('set.title') }, svgIcon(ICONS.gear));
gear.addEventListener('click', () => { audio.sfx('click'); openSettings({ gameId: app.stageGameId }); });
overlay.appendChild(gear);
initDebugMenu(overlay, app); // only with ?debug=1
initWakeLock();
window.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).closest?.('.stage,.ctl-layer,.editor')) e.preventDefault(); });
patchCanvasEmoji();
startIconify();
void app.boot();
registerServiceWorker();

// Zoom komplett sperren (iOS Safari ignoriert user-scalable=no): Pinch, Doppeltipp, Strg+Mausrad.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false } as AddEventListenerOptions);
document.addEventListener('touchmove', (e) => { if ((e as TouchEvent).touches.length > 1) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouchEnd < 350) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
document.addEventListener('wheel', (e) => { if ((e as WheelEvent).ctrlKey) e.preventDefault(); }, { passive: false });
