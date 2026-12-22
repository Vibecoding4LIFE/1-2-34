// Player as a little paper figure from the side: body picture dyed in the player colour + head turned to the right.
import { drawContoured } from '../core/contour';
import { drawFace } from '../core/figure-canvas';
import { figureOf, type FigureLike } from '../core/figure';
import { reducedMotion } from '../core/app-settings';
import { preload, tinted } from './floors';

const FRAMES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `lauf_${i}`);
export type Pose = 'run' | 'air' | 'stand' | 'sit' | 'pull';
const POSE: Record<Exclude<Pose, 'run'>, string> = { air: 'lauf_1', stand: 'steh', sit: 'sitz', pull: 'zieh' };
export const preloadRunner = (): void => preload(...FRAMES, ...Object.values(POSE));

/** `u` = height of the standing body without head in px, `cycle` = run cycle position (1 = both steps). Feet on `y`. */
export function drawRunner(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, u: number, pose: Pose, cycle = 0): void {
  const name = pose === 'run' ? FRAMES[((Math.floor(cycle * 8) % 8) + 8) % 8] : POSE[pose];
  const im = tinted(name, p.color), k = u / 150;
  const h = im ? im.height * k : u, tall = figureOf(p).shape === 0 ? 0.08 : 0; // rabbit ears need a little more room
  // life: breathing while standing, leaning and bouncing while running, stretching in the air, straining at the rope
  const calm = reducedMotion(), t = performance.now() / 1000 + (p.color.charCodeAt(2) % 7) * 0.9 + (p.color.charCodeAt(5) % 5), step = Math.abs(Math.sin(cycle * 6.2832));
  let sx = 1, sy = 1, lean = 0, nod = 0, headY = 0;
  if (!calm) {
    if (pose === 'stand') { const b = Math.sin(t * 2.6); sy = 1 + b * 0.022; sx = 1 - b * 0.014; nod = Math.sin(t * 1.3) * 0.07; }
    else if (pose === 'run') { sy = 1 + (step - 0.5) * 0.07; sx = 1 - (step - 0.5) * 0.045; lean = 0.09; headY = -step * u * 0.05; nod = (step - 0.5) * 0.12; }
    else if (pose === 'air') { sy = 1.09; sx = 0.94; nod = -0.12; }
    else if (pose === 'sit') { nod = Math.sin(t * 9) * 0.14; sy = 0.97; sx = 1.03; }
    else { nod = Math.sin(t * 13) * 0.05; lean = Math.sin(t * 17) * 0.012; }
    if (pose === 'run' && u > 14) for (let i = 0; i < 2; i++) { const e = (cycle * 2 + i * 0.5) % 1, a = (1 - e) * 0.5; if (a > 0) { g.fillStyle = `rgba(255,249,238,${a})`; g.beginPath(); g.arc(x - u * (0.2 + e * 0.55), y - u * (0.03 + e * 0.12), u * (0.04 + e * 0.07), 0, 6.2832); g.fill(); } }
  }
  g.save(); g.translate(x, y); g.rotate(lean); g.scale(sx, sy);
  if (im) drawContoured(g, im, -(im.width * k) / 2, -h, im.width * k, h);
  g.translate(u * 0.05, -h - u * (0.14 + tall) + headY); g.rotate(nod); drawFace(g, p, 0, 0, u * 0.62, true); g.restore();
}
