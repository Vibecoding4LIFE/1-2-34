// Origami scenes: ten paper-craft backgrounds in one persistent layer behind every screen (crossfade + slow drift + clouds).
const SCENES = 19;
let layer: HTMLElement | null = null;
let cur = 0;
/** Eigener Hintergrund je Spiel (11–19); alle übrigen Spiele nehmen eine helle Standard-Szene. */
const GAME_SCENE: Record<string, number> = {
  'ballon-pump': 11, 'eis-hockey': 12, 'koenigsteich': 12, 'auto-fussball': 13, 'team-tauziehen': 13,
  'kart-sprint': 14, 'quiz-rakete': 15, 'mal-raten': 15, 'farbkampf': 18, 'wortblitz': 15, 'ochs-am-berg': 13, 'muenzen-fang': 16,
  'rhythmus-party': 17, 'showdown': 17, 'memory-blitz': 18, 'schaetz-duell': 18, 'luegen-detektiv': 18,
  'laser-tanz': 17, 'farbinsel': 16, 'falsche-tueren': 13, 'nacht-im-museum': 18, 'papier-voelkerball': 13,
  'strasse-frei': 13, 'minigolf': 13, 'keks-ritzer': 16, 'blinde-sieben': 18, 'faltet-sich': 15, 'wellenlaenge': 15, 'raumschiff': 17, 'spion': 18,
  'bomben-weitergabe': 18, 'wackel-turm': 19,
};
export function sceneIdx(key: string): number {
  let h = 7;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  if (GAME_SCENE[key]) return GAME_SCENE[key];
  const bright = [1, 3, 4, 6, 7, 8, 9, 10]; // Nacht-Szenen (2, 5) sind zu dunkel für Spieltext
  return bright[h % bright.length];
}
function ensure(): HTMLElement {
  if (layer) return layer;
  const app = document.getElementById('app')!;
  layer = document.createElement('div'); layer.id = 'oscene'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= SCENES; i++) { const d = document.createElement('div'); d.className = `os os${i}`; layer.append(d); }
  const clouds: [number, number, number, number][] = [[28, 95, -20, 1], [120, 140, -90, .8], [12, 170, -40, .7]];
  for (const [top, dur, delay, op] of clouds) {
    const c = document.createElement('img'); c.src = CLOUD; c.alt = '';
    c.style.cssText = `top:${top}px;opacity:${op};animation-duration:${dur}s;animation-delay:${delay}s`; layer.append(c);
  }
  app.prepend(layer);
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.innerHTML = '<i>📱</i><span>Bitte dreh dein Handy ins Querformat</span>'; document.body.append(rot);
  return layer;
}
import CLOUD from '../assets/origami/cloud.svg';
export function setScene(n: number): void {
  const l = ensure();
  if (n === cur) return;
  cur = n;
  l.querySelectorAll('.os').forEach((e, i) => e.classList.toggle('on', i + 1 === n));
}
/** Fixed scenes per screen kind (1 meadow, 10 candyland, 2 starry camp, 7 winter, 3 bakery). */
const BY_CLASS: [string, number][] = [['.start, .lobby, .page', 1], ['.results', 10], ['.final', 10], ['.countdown', 3]];
export function applyScene(el: HTMLElement): void {
  const id = el.dataset.scene;
  let n = id ? sceneIdx(id) : 0;
  if (!n) for (const [sel, i] of BY_CLASS) if (el.matches(sel)) { n = i; break; }
  if (n) setScene(n);
  else ensure();
}
