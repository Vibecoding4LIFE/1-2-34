// Paper dioramas (docs/origami/blender/szenen.py): one own scene per game plus start, countdown, results and final, in one
// persistent layer behind every screen (crossfade, slow drift, soft light, clouds and little moving things).
const FILES = import.meta.glob('../assets/origami/szene/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (n: string): string => FILES[`../assets/origami/szene/${n}.webp`] ?? '';
let layer: HTMLElement | null = null;
let cur = '';
/** What moves in front of each picture: k crane, f butterfly, b balloon, w pinwheel, l leaf, s snow, m fish, t twinkling star. */
const LIFE: Record<string, string> = {
  start: 'kbwff', ergebnis: 'bbtf', finale: 'tttt', countdown: 'kkb', 'auto-fussball': 'kkf', 'ballon-pump': 'kkb', 'bomben-weitergabe': 'kl', 'eis-hockey': 'ssssss', farbinsel: 'kkk', 'kanonen-duell': 'kkf', 'kart-sprint': 'kkb',
  'keks-ritzer': 'tt', koenigsteich: 'sssss', 'labyrinth-rennen': 'fffk', 'laser-tanz': 'tttt', minigolf: 'fkfw', 'muenzen-fang': 'fffl', 'nacht-im-museum': 'tt', 'ochs-am-berg': 'ffk', papierflieger: 'kk', 'quiz-rakete': 'tttk', raumschiff: 'tttt',
  'rhythmus-party': 'tttt', 'schaetz-duell': 'kkb', schleimspur: 'fffl', showdown: 'll', spion: 'tt', 'strasse-frei': 'kk', 'team-tauziehen': 'kfb', 'tipp-tempo': 'bbk', 'wackel-turm': 'kkb', wellenlaenge: 'kkk', 'ampel-reflex': 'kkb', 'memory-blitz': 'ft', 'mal-raten': 'f', 'faltet-sich': 'kf', 'farben-chaos': 'f',
};
/** Rooms: no clouds here. */
const INDOOR = new Set(['blinde-sieben', 'falsche-tueren', 'faltet-sich', 'farben-chaos', 'farbkampf', 'keks-ritzer', 'laser-tanz', 'luegen-detektiv', 'mal-raten', 'memory-blitz', 'nacht-im-museum', 'papier-voelkerball', 'rhythmus-party', 'spion', 'wortblitz', 'zahlen-jagd', 'raumschiff', 'finale']);
/** Scenes with a dark ground get a warm lamp instead of sunbeams. */
const DARK = new Set(['laser-tanz', 'nacht-im-museum', 'raumschiff', 'finale', 'quiz-rakete']);
const KIND: Record<string, string> = { k: 'kranich', f: 'falter', b: 'ballon', w: 'windrad', l: 'blatt', s: 'flocke', m: 'fisch', t: 'stern' };
function life(n: string): HTMLElement {
  const box = document.createElement('div'), z = n.length; box.className = 'leben';
  [...(LIFE[n] ?? '')].forEach((c, i) => { const e = document.createElement('i'), p = document.createElement('b'); e.className = `lb ${KIND[c]}`; e.style.cssText = `--i:${i};--x:${(i * 37 + z * 11) % 92}%;--y:${8 + ((i * 23 + z * 7) % 40)}%;--d:${(i * 2.7 + (z % 3)).toFixed(1)}s`; e.append(p); box.append(e); });
  return box;
}
function ensure(): HTMLElement {
  if (layer) return layer;
  const app = document.getElementById('app')!;
  layer = document.createElement('div'); layer.id = 'oscene'; layer.setAttribute('aria-hidden', 'true');
  const light = document.createElement('div'); light.className = 'licht'; light.append(document.createElement('i'), document.createElement('i')); layer.append(light);
  const clouds: [number, number, number, number][] = [[28, 150, -20, 1], [120, 210, -90, .8], [12, 260, -40, .7]];
  for (const [top, dur, delay, op] of clouds) {
    const c = document.createElement('img'); c.src = CLOUD; c.alt = '';
    c.style.cssText = `top:${top}px;opacity:${op};animation-duration:${dur}s;animation-delay:${delay}s`; layer.append(c);
  }
  app.prepend(layer);
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.innerHTML = '<i>📱</i><span>Bitte dreh dein Handy ins Querformat</span>'; document.body.append(rot);
  return layer;
}
import CLOUD from '../assets/origami/neu/pe_wolke.webp';
export function setScene(name: string): void {
  const l = ensure(), n = url(name) ? name : 'start';
  if (n === cur) return;
  cur = n;
  // the old picture stays until the new one is loaded and has faded in, so there is never an empty moment
  const old = [...l.querySelectorAll<HTMLElement>('.os')], d = document.createElement('div'), im = new Image(); d.className = 'os'; d.dataset.name = n; (old.at(-1) ?? l.firstElementChild!)[old.length ? 'after' : 'before'](d);
  const show = (): void => { d.style.backgroundImage = `url("${url(n)}")`; void d.offsetWidth; d.classList.add('on'); window.setTimeout(() => old.forEach((e) => e.remove()), 950); };
  im.onload = show; im.onerror = show; im.src = url(n);
  l.classList.toggle('innen', INDOOR.has(n)); l.classList.toggle('dunkel', DARK.has(n)); l.querySelector('.leben')?.remove(); l.append(life(n));
}
/** Load a picture before it is needed (the next game while the preview is on screen). */
export function preloadScene(name: string): void { const u = url(name); if (u) new Image().src = u; }
/** Fixed scenes per screen kind. */
const BY_CLASS: [string, string][] = [['.start, .lobby, .page', 'start'], ['.final', 'finale'], ['.results', 'ergebnis'], ['.countdown', 'countdown']];
export function applyScene(el: HTMLElement): void {
  let n = el.dataset.scene ?? '';
  if (!n) for (const [sel, i] of BY_CLASS) if (el.matches(sel)) { n = i; break; }
  if (n) setScene(n);
  else ensure();
}
