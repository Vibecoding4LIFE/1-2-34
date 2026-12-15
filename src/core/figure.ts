// Head-sticker figures: a shape (4) in a player colour (12) with a face (12).
// The look "shape + colour" is unique inside a room: nobody else may wear the same combination.
import type { Profile } from './types';
import { AVATAR_COLORS, AVATAR_EMOJIS } from './defaults';

export const SHAPES = ['circle', 'squircle', 'square', 'rhombus', 'star', 'cloud', 'triangle', 'hexagon', 'heart', 'drop', 'octagon', 'blob'] as const;
/** Shapes 0..3 are drawn in CSS/canvas, the rest are artwork (see shape-assets.ts). */
export const IMG_SHAPE_FROM = 4;
export const SHAPE_COUNT = SHAPES.length;
export const FACE_COUNT = 36;
/** Optional accessories (ears, glasses, hats ...). They do not count for the unique shape+colour look. */
export const ACC_COUNT = 23;
export const ACC_NAMES = ['Katzenohren', 'Hasenohren', 'Bärenohren', 'Hörner', 'Heiligenschein', 'Krone', 'Schleife', 'Antenne', 'Kopfhörer', 'Runde Brille', 'Sonnenbrille', 'Schnurrbart', 'Lippen', 'Pflaster', 'Bandana', 'Stirnband', 'Augenklappe', 'Schnuller', 'Geweih', 'Kochmütze', 'Zauberhut', 'Mütze', 'Blume'];
/** Placement per accessory: centre offset (dx, dy) and width, all as a fraction of the figure box; rot in degrees. */
export const ACC_PLACE: { dx: number; dy: number; w: number; rot?: number }[] = [
  { dx: 0, dy: -.46, w: .95 }, { dx: 0, dy: -.68, w: .72 }, { dx: 0, dy: -.42, w: 1.0 }, { dx: 0, dy: -.44, w: .95 }, { dx: 0, dy: -.62, w: .62 }, { dx: 0, dy: -.56, w: .62 },
  { dx: .3, dy: -.4, w: .42, rot: 12 }, { dx: 0, dy: -.62, w: .78 }, { dx: 0, dy: -.1, w: 1.06 }, { dx: 0, dy: -.04, w: .82 }, { dx: 0, dy: -.04, w: .86 }, { dx: 0, dy: .24, w: .5 },
  { dx: 0, dy: .3, w: .34 }, { dx: .26, dy: .14, w: .36, rot: -20 }, { dx: 0, dy: -.3, w: .95 }, { dx: 0, dy: -.36, w: .82 }, { dx: 0, dy: -.06, w: .95 }, { dx: 0, dy: .3, w: .42 },
  { dx: 0, dy: -.55, w: 1.1 }, { dx: 0, dy: -.58, w: .88 }, { dx: 0, dy: -.62, w: 1.15 }, { dx: 0, dy: -.5, w: .85 }, { dx: .36, dy: -.3, w: .3 },
];
/** Legacy emoji that stands in for each face (old clients, text-only spots). */
export const FACE_EMOJIS = ['😊', '😟', '😐', '😠', '😮', '😤', '😴', '😁', '😵', '😌', '😒', '🙂', '😂', '🤩', '😊', '😴', '😮', '😁', '😏', '😊', '😟', '😠', '😵', '😎', '😅', '😁', '😕', '🙂', '😌', '😏', '😐', '😱', '😂', '😒', '😤', '😠'];

export interface Look { shape: number; color: string }
export type FigureLike = Pick<Profile, 'emoji' | 'color'> & Partial<Pick<Profile, 'shape' | 'face' | 'acc'>>;
export const accOf = (p: Partial<Pick<Profile, 'acc'>>): number => (isIdx(p.acc, ACC_COUNT) ? p.acc : -1);

const isIdx = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < max;

/** Shape and face of a profile. Old profiles only have an emoji: map it onto a stable shape/face. */
export function figureOf(p: FigureLike): { shape: number; face: number } {
  const old = AVATAR_EMOJIS.indexOf(p.emoji);
  const hash = old >= 0 ? old : [...(p.emoji || '')].reduce((a, c) => a + (c.codePointAt(0) ?? 0), 0);
  return {
    face: isIdx(p.face, FACE_COUNT) ? p.face : hash % FACE_COUNT,
    shape: isIdx(p.shape, SHAPE_COUNT) ? p.shape : Math.floor(hash / 5) % SHAPE_COUNT,
  };
}

export const normColor = (c: string): string => c.toLowerCase();
export const lookKey = (shape: number, color: string): string => `${shape}|${normColor(color)}`;

/** Keys of all looks worn by `players` (ignoring `exceptId` and big-screen displays). */
export function takenLooks(players: readonly (FigureLike & { id: string; display?: boolean })[], exceptId?: string): Set<string> {
  const out = new Set<string>();
  for (const p of players) if (p.id !== exceptId && !p.display) out.add(lookKey(figureOf(p).shape, p.color));
  return out;
}

/** The wanted look if it is free, otherwise the closest free one: same shape with another colour first, then other shapes. */
export function freeLook(want: Look, taken: ReadonlySet<string>): Look {
  if (!taken.has(lookKey(want.shape, want.color))) return want;
  const ci = Math.max(0, AVATAR_COLORS.findIndex((c) => normColor(c) === normColor(want.color)));
  for (let ds = 0; ds < SHAPE_COUNT; ds++) {
    const shape = (want.shape + ds) % SHAPE_COUNT;
    for (let dc = 0; dc < AVATAR_COLORS.length; dc++) {
      const color = AVATAR_COLORS[(ci + dc) % AVATAR_COLORS.length];
      if (!taken.has(lookKey(shape, color))) return { shape, color };
    }
  }
  return want; // all 48 looks are taken: cannot happen with at most 12 players
}
