// The player as a whole paper animal: one sheet with all movements per animal (rendered in Blender), dyed in the player colour.
import { figureOf, type FigureLike } from '../core/figure';
import { reducedMotion } from '../core/app-settings';
import { animalFrame, CELL_W, preloadAnimal } from '../core/animal-assets';
import { wearKey } from '../core/kleid';

export type Pose = 'run' | 'stand' | 'air' | 'fall' | 'land' | 'cheer' | 'hit' | 'down' | 'push' | 'pull' | 'sit' | 'sad' | 'aim' | 'throw';
export type View = 'side' | 'front' | 'back';
/** Loop pictures (played there and back or round), pictures per second, and the picture in between on the way into a pose. */
const LOOP: Record<Exclude<Pose, 'run'>, [readonly number[], number]> = {
  stand: [[12, 13, 14, 15, 16, 17], 5], air: [[18], 0], fall: [[19], 0], land: [[20], 0], cheer: [[21, 22, 23, 24, 25, 26, 27, 28], 9], hit: [[29], 0], down: [[31], 0],
  push: [[32, 33, 34, 33], 7], pull: [[35, 36, 37, 36], 5], sit: [[39], 0], sad: [[41], 0], aim: [[43], 0], throw: [[45], 0],
};
const VIA: Partial<Record<Pose, number>> = { land: 46, hit: 47, down: 30, push: 33, pull: 36, sit: 38, sad: 40, aim: 42, throw: 44 };
const STEP = 0.075; // seconds a picture in between stays
/** Which pose somebody shows and since when, so that every change runs through a picture in between and a soft squash. */
const memo = new WeakMap<object, { pose: Pose; old: Pose; at: number }>();
const FOOT = 153.5, SCALE = 1.5 / 113; // feet line in the cell; 113 px = height without ears
/** Loads the sheets of everybody in the room (call when a game starts). */
export const preloadRunner = (players: readonly FigureLike[] = [], large = false): void => players.forEach((p) => preloadAnimal(figureOf(p).shape, wearKey(p), large));

/** Runs up, down or sideways? `side` pictures look to the right: mirror the canvas for the left. */
export const viewOf = (vx: number, vy: number, old: View): View => { const ax = Math.abs(vx), ay = Math.abs(vy); if (ax + ay < 0.8) return old === 'back' ? 'back' : old; return ay > ax * (old === 'side' ? 1.7 : 1.15) ? (vy > 0 ? 'front' : 'back') : 'side'; };

/** `u` = size (the figure is about 1.5 u high without ears), `cycle` = run cycle position (1 = both steps). Feet on `y`. */
export function drawRunner(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, u: number, pose: Pose, cycle = 0, view: View = 'side'): void {
  const calm = reducedMotion(), t = performance.now() / 1000 + (p.color.charCodeAt(2) % 7) * 0.9 + (p.color.charCodeAt(5) % 5) * 0.37;
  const now = performance.now() / 1000; let q = memo.get(p); if (!q || now - q.at > 900) memo.set(p, (q = { pose, old: pose, at: now - 1 })); if (q.pose !== pose) { q.old = q.pose; q.pose = pose; q.at = now; }
  const since = now - q.at, via = calm ? undefined : since < STEP * (pose === 'down' ? 1.8 : 1) ? VIA[pose] ?? (pose === 'stand' ? VIA[q.old] : undefined) : undefined;
  let i: number;
  if (via !== undefined) i = via;
  else if (pose === 'run') { const n = view === 'side' ? 12 : 10, k = ((Math.floor(cycle * n) % n) + n) % n; i = (view === 'side' ? 0 : view === 'front' ? 48 : 58) + k; }
  else if (pose === 'stand' && view !== 'side') i = view === 'front' ? 48 : 58;
  else { const [a, v] = LOOP[pose]; i = a[calm && pose === 'stand' ? 0 : Math.floor(t * v) % a.length]; }
  const f = animalFrame(figureOf(p).shape, p.color, i, wearKey(p), u > 64); if (!f || u <= 0) return;
  const k = u * SCALE;
  let sx = 1, sy = 1, lean = 0;
  if (!calm) {
    if (pose === 'stand' && view !== 'side') { const b = Math.sin(t * 2.6) * 0.02; sy = 1 + b; sx = 1 - b * 0.7; }
    else if (pose === 'hit') lean = Math.sin(since * 18) * 0.07 * Math.max(0, 1 - since * 2);
    else if (pose === 'pull') lean = Math.sin(t * 6) * 0.015;
    else if (pose === 'sit' || pose === 'sad') sy = 1 + Math.sin(t * 2.2) * 0.012;
    if (since < 0.26 && pose !== 'run') { const e = Math.sin((since / 0.26) * Math.PI) * 0.07; sy *= 1 - e; sx *= 1 + e * 0.7; } // soft give when the pose changes
    if (pose === 'run' && u > 14) for (let d = 0; d < 2; d++) { // little puffs of dust behind the feet
      const e = (cycle * 2 + d * 0.5) % 1, a = (1 - e) * 0.5, ox = view === 'side' ? -u * (0.2 + e * 0.55) : (d ? 0.18 : -0.18) * u, oy = view === 'back' ? e * u * 0.25 : -u * (0.03 + e * 0.12);
      g.fillStyle = `rgba(255,249,238,${a})`; g.beginPath(); g.arc(x + ox, y + oy, u * (0.04 + e * 0.08), 0, 6.2832); g.fill();
    }
  }
  g.save(); g.translate(x, y); if (lean) g.rotate(lean); g.scale((k * sx) / f.res, (k * sy) / f.res); g.drawImage(f.im, (-CELL_W / 2) * f.res - f.mx, -FOOT * f.res - f.my); g.restore();
}
