// Head-sticker figures: a shape (4) in a player colour (12) with a face (12).
// The look "shape + colour" is unique inside a room: nobody else may wear the same combination.
import type { Profile } from './types';
import { AVATAR_COLORS, AVATAR_EMOJIS } from './defaults';

export const SHAPES = ['hase', 'fuchs', 'baer', 'katze', 'frosch', 'panda', 'pinguin', 'dino', 'elefant', 'loewe', 'einhorn', 'koala'] as const; // paper animals (order = docs/origami/blender/figuren.py)
export const SHAPE_COUNT = SHAPES.length;
export const FACE_COUNT = 1;
/** Optional accessories (ears, glasses, hats ...). They do not count for the unique shape+colour look. */
export const ACC_COUNT = 0;
export const ACC_NAMES: string[] = [];
/** Placement per accessory: centre offset (dx, dy) and width, all as a fraction of the figure box; rot in degrees. */
export const ACC_PLACE: { dx: number; dy: number; w: number; rot?: number }[] = [];
/** Legacy emoji that stands in for each face (old clients, text-only spots). */
export const FACE_EMOJIS = ['😊'];

export interface Look { shape: number; color: string }
export type FigureLike = Pick<Profile, 'emoji' | 'color'> & Partial<Pick<Profile, 'shape' | 'face' | 'acc' | 'hat' | 'glasses' | 'neck'>>;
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
  return want; // all 144 looks are taken: cannot happen with at most 12 players
}

/** All faces have the same size. [enlargement, height of the middle of the face in the picture 0..1] per animal: the head pictures are
 *  trimmed to ears, mane and horn, so without this a rabbit or an elephant would look much smaller than a bear. */
export const HEAD_FIT: readonly (readonly [number, number])[] = [[1.11, 0.69], [0.86, 0.58], [0.83, 0.53], [0.92, 0.55], [0.88, 0.56], [0.81, 0.53], [0.82, 0.57], [0.81, 0.57], [1.5, 0.4], [1.26, 0.47], [1.01, 0.63], [1.16, 0.5]];
