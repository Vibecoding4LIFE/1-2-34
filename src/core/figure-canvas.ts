// Canvas drawing of the head-sticker figures. The heads are rendered pictures, dyed in the player colour.
import { figureOf, type FigureLike } from './figure';
import { reducedMotion } from './app-settings';
import { animalPic, HAT_ROOM, preloadHeads, type Mood } from './animal-assets';
import { wearKey } from './kleid';

preloadHeads();

/** Wide ears make a head look small inside its square: these animals are drawn a little bigger. */
const BIG: Record<number, number> = { 0: 1.1, 4: 1.08, 8: 1.24, 9: 1.12, 11: 1.12 };
type Look = Mood | undefined;
/** Everybody blinks now and then, in an own rhythm. */
const beat = (color: string): number => performance.now() / 1000 + (color.charCodeAt(2) % 9) * 0.53 + (color.charCodeAt(5) % 7) * 0.31;
/** How a player feels for a moment. Games only report it, every head of that player shows it. */
const feels = new Map<string, { mood: Mood; until: number }>();
const who = (p: FigureLike): string => figureOf(p).shape + p.color;
export function feel(p: FigureLike | undefined, mood: 'happy' | 'hurt', sec = 1): void { if (p) feels.set(who(p), { mood, until: performance.now() + sec * 1000 }); }
export function moodOf(p: FigureLike): Mood | undefined { const f = feels.get(who(p)); return f && f.until > performance.now() ? f.mood : undefined; }
/** Speed of a head, measured from picture to picture: it leans into the movement and hops along. Jumps (another list, another place) do not count. */
interface Track { x: number; y: number; t: number; vx: number; vy: number; /** -1 looks left … 1 looks right */ turn: number; /** eased 0…1 */ joy: number; pain: number; /** squash of a hard stop or bump, a damped spring */ sq: number; sv: number; hop: number }
const tracks = new WeakMap<object, Map<number, Track>>();
function speed(p: FigureLike, x: number, y: number, r: number): Track {
  let m = tracks.get(p); if (!m) tracks.set(p, (m = new Map()));
  const now = performance.now(), key = Math.round(Math.log2(Math.max(r, 0.01)) * 2); let q = m.get(key); if (!q) { q = { x, y, t: now, vx: 0, vy: 0, turn: 0, joy: 0, pain: 0, sq: 0, sv: 0, hop: 0 }; m.set(key, q); return q; }
  const dt = (now - q.t) / 1000; if (dt < 0.004) return q;
  const dx = x - q.x, dy = y - q.y, jump = dt > 0.25 || Math.hypot(dx, dy) > r * 2.5, k = Math.min(1, dt * 9), ox = q.vx, oy = q.vy; q.vx += ((jump ? 0 : dx / dt) - q.vx) * k; q.vy += ((jump ? 0 : dy / dt) - q.vy) * k; q.x = x; q.y = y; q.t = now;
  const s = Math.min(dt, 0.05), bump = jump ? 0 : Math.max(0, Math.hypot(ox, oy) - Math.hypot(q.vx, q.vy)) / r; q.sv += (bump * 2.2 - q.sq * 210 - q.sv * 15) * s; q.sq = Math.max(-0.16, Math.min(0.16, q.sq + q.sv * s)); // stops and bumps press the paper together
  const ax = Math.abs(q.vx) / r, want = ax > (q.turn ? 1.4 : 2.6) && ax * r > Math.abs(q.vy) * 0.6 ? Math.sign(q.vx) : 0; q.turn += (want - q.turn) * Math.min(1, dt * 8); if (!want && Math.abs(q.turn) < 0.02) q.turn = 0;
  q.hop += dt * (4.4 + Math.min(1, Math.hypot(q.vx, q.vy) / (r * 14)) * 3.2); return q;
}
const moodNow = (color: string, mood: Look): Mood => mood ?? (reducedMotion() ? 'normal' : beat(color) % 3.7 < 0.13 ? 'blink' : 'normal');

/** Head with hat and glasses. `room` = how much bigger the picture is than the head alone; undressed until the clothes are loaded. */
const head = (kind: 'k' | 's', p: FigureLike, color: string, mood: Mood): { im: HTMLCanvasElement; room: number } | null => {
  const s = figureOf(p).shape, w = p.hat || p.glasses ? wearKey({ hat: p.hat, glasses: p.glasses }) : '', d = w ? animalPic(kind, s, color, mood, w) : null; if (d) return { im: d, room: 1 + 2 * HAT_ROOM };
  const im = animalPic(kind, s, color, mood); return im ? { im, room: 1 } : null;
};
/** Only the head, without shadow (sits on vehicles, balloons, windows). `w` = width in px, centred on x/y. */
export function drawFace(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, w: number, side = false, mood?: Mood): void {
  const h = head(side ? 's' : 'k', p, p.color, moodNow(p.color, mood ?? moodOf(p))); if (!h || w < 6) return;
  const b = w * 1.34 * (BIG[figureOf(p).shape] ?? 1) * h.room; g.drawImage(h.im, x - b / 2, y - b / 2, b, b);
}

/** Head of the player as a playing piece. It leans and hops with its own movement. */
export function drawFigure(g: CanvasRenderingContext2D, p: FigureLike, x: number, y: number, r: number, color: string = p.color, mood: Mood | undefined = moodOf(p)): void {
  if (r <= 0) return; const front = head('k', p, color, moodNow(color, mood)); if (!front) return; const im = front.im, box = r * 2.6 * (BIG[figureOf(p).shape] ?? 1) * front.room;
  g.fillStyle = 'rgba(80,50,30,.18)'; g.beginPath(); g.ellipse(x, y + r * 1.02, r * 0.85, r * 0.24, 0, 0, 6.2832); g.fill(); // soft contact shadow (much cheaper than shadowBlur)
  if (reducedMotion()) { g.drawImage(im, x - box / 2, y - box / 2, box, box); return; }
  const q = speed(p, x, y, r), t = beat(color) * 2.4, v = Math.min(1, Math.hypot(q.vx, q.vy) / (r * 14)); q.joy += ((mood === 'happy' ? 1 : 0) - q.joy) * 0.12; q.pain += ((mood === 'hurt' ? 1 : 0) - q.pain) * 0.12;
  const hop = Math.abs(Math.sin(q.hop)) * Math.max(v, q.joy), b = Math.sin(t) * 0.026 * (1 - v) + (hop - 0.5) * 0.08 * Math.max(v, q.joy) - q.sq, lean = Math.max(-0.26, Math.min(0.26, q.vx / (r * 34))) + Math.sin(t * 0.63) * 0.06 * (1 - v) + Math.sin(t * 5) * 0.1 * q.pain;
  // the head turns like a sheet of paper: it gets narrow in the middle of the turn and shows its side afterwards
  const at = Math.abs(q.turn), side = at > 0.5 && !(mood && mood !== 'normal') ? head('s', p, color, 'normal') : null, thin = 1 - 0.3 * Math.max(0, 1 - Math.abs(at - 0.5) * 4), flip = side && q.turn < 0 ? -1 : 1;
  g.save(); g.translate(x, y + r - hop * r * 0.22); g.rotate(lean); g.scale((1 - b) * thin * flip, 1 + b); const sb = side ? (box / front.room) * side.room : box; g.drawImage(side ? side.im : im, -sb / 2, -r - sb / 2, sb, sb); g.restore();
}
