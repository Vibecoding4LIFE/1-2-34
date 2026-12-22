// Player as a little paper figure from the side: body picture dyed in the player colour + head turned to the right.
import { drawContoured } from '../core/contour';
import { drawFace } from '../core/figure-canvas';
import { figureOf, type FigureLike } from '../core/figure';
import { preload, tinted } from './floors';

const FRAMES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `lauf_${i}`);
export type Pose = 'run' | 'air' | 'slide' | 'stand' | 'sit' | 'pull';
const POSE: Record<Exclude<Pose, 'run'>, string> = { air: 'lauf_1', slide: 'rutsch', stand: 'steh', sit: 'sitz', pull: 'zieh' };
export const preloadRunner = (): void => preload(...FRAMES, ...Object.values(POSE));

/** `u` = height of the standing body without head in px, `cycle` = run cycle position (1 = both steps). Feet on `y`. */
export function drawRunner(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, u: number, pose: Pose, cycle = 0): void {
  const name = pose === 'run' ? FRAMES[((Math.floor(cycle * 8) % 8) + 8) % 8] : POSE[pose];
  const im = tinted(name, p.color), k = u / 150;
  const h = im ? im.height * k : u, tall = figureOf(p).shape === 0 ? 0.08 : 0; // rabbit ears need a little more room
  if (im) drawContoured(g, im, x - (im.width * k) / 2, y - h, im.width * k, h);
  if (pose === 'slide') drawFace(g, p, x + u * 0.2, y - u * 0.36, u * 0.5, true);
  else drawFace(g, p, x + u * 0.05, y - h - u * (0.14 + tall), u * 0.62, true);
}
