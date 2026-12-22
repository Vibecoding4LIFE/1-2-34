// Difficulty as folded paper: the more folds, the harder. 1 = boat, 2 = crane, 3 = dragon.
import { reducedMotion } from '../core/app-settings';
import { h } from './dom';

type Level = 1 | 2 | 3;
const p = (fill: string, d: string): string => `<path fill="${fill}" d="${d}z"/>`;
const ART: Record<Level, string> = {
  1: '<g class="f-boat">' + p('#8FD6A8', 'M18 31 46 31 32 36') + p('#E4F8EA', 'M32 6 17 32 32 33') + p('#8FD6A8', 'M32 6 47 32 32 33')
    + p('#A8E6BC', 'M2 23 32 34 32 46 15 46') + p('#6DBE8A', 'M62 23 32 34 32 46 49 46') + p('#C9EFD5', 'M2 23 17 32 32 34') + '</g>'
    + '<g class="f-sea">' + p('#A6DAF7', 'M-6 45 2 42 10 45 18 42 26 45 34 42 42 45 50 42 58 45 66 42 66 50 -6 50') + '</g>',
  2: '<g class="f-wing b">' + p('#E3AE2E', 'M34 30 50 3 43 35') + p('#F5C242', 'M34 30 50 3 38 32') + '</g>'
    + p('#F5C242', 'M42 35 64 16 38 42') + p('#FFE896', 'M42 35 64 16 41 38') + p('#FFE896', 'M22 37 7 14 30 42') + p('#F5C242', 'M7 14 -2 22 10 19')
    + p('#FFD95E', 'M20 34 32 28 45 34 32 46') + p('#F5C242', 'M32 28 45 34 32 46')
    + '<g class="f-wing">' + p('#FFF3C4', 'M24 35 14 3 38 33') + p('#FFD95E', 'M31 34 14 3 38 33') + '</g>',
  3: p('#C95F55', 'M42 30 60 41 50 43 38 40') + p('#F58E84', 'M60 41 66 30 54 37') + p('#C95F55', 'M24 42 22 49 30 49 31 42') + p('#C95F55', 'M39 40 40 49 48 49 45 39')
    + p('#F58E84', 'M17 29 40 25 47 38 25 44') + p('#E0756B', 'M40 25 47 38 25 44') + p('#F9BDB6', 'M9 17 19 11 30 28 17 32') + p('#F58E84', 'M19 11 30 28 17 32')
    + '<g class="f-fire">' + p('#FFD95E', 'M-3 18 -14 13 -11 19 -17 22 -10 24 -12 29 2 21') + p('#FFB46E', 'M-2 19 -9 17 -8 20 -11 23 -6 23 2 21') + '</g>'
    + p('#C95F55', 'M12 9 21 0 21 12') + p('#F9BDB6', 'M-3 17 10 7 21 11 17 19 5 21') + p('#E0756B', 'M-3 17 17 14 17 19 5 21') + p('#2B211C', 'M10 11 14 10.5 13 13')
    + '<g class="f-wing">' + p('#F9BDB6', 'M27 30 32 2 40 12') + p('#F58E84', 'M27 30 40 12 50 9') + p('#E0756B', 'M27 30 50 9 49 18') + p('#F58E84', 'M27 30 49 18 60 19') + p('#C95F55', 'M27 30 60 19 45 33') + '</g>',
};

/** The figure of a level. `alive` lets it move all the time, otherwise it only moves when the level changes. */
export function levelFigure(d: Level, alive = false): HTMLElement {
  const el = h('span', { class: `lvf${alive ? ' alive' : ''}`, 'aria-hidden': 'true' });
  paint(el, d);
  return el;
}
function paint(el: HTMLElement, d: Level): void {
  el.dataset.d = String(d);
  el.innerHTML = `<svg viewBox="-18 -1 86 52">${ART[d]}</svg>`; // fixed drawings from this file, never text from outside
}
/** Folds the paper flat and unfolds the figure of the new level. */
export function setLevelFigure(el: HTMLElement, d: Level): void {
  if (el.dataset.d === String(d)) return;
  if (reducedMotion() || !el.isConnected) { paint(el, d); return; }
  el.dataset.d = String(d);
  el.getAnimations().forEach((a) => a.cancel());
  const flat = 'perspective(300px) rotateY(90deg) scaleY(.7)';
  const shut = el.animate([{ transform: 'none' }, { transform: flat }], { duration: 110, easing: 'ease-in-out', fill: 'forwards' });
  shut.onfinish = () => {
    paint(el, Number(el.dataset.d) as Level);
    el.animate([{ transform: flat }, { transform: 'perspective(300px) rotateY(-18deg) scale(1.22)', offset: 0.55 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.23,1,.32,1)' });
    shut.cancel();
  };
}
