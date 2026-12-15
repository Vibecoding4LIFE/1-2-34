// Artwork shapes 4..11: a flat fill mask (tinted with the player colour) plus a rim layer (ink outline + white sticker border).
const urls = import.meta.glob('../assets/shapes/shape_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const shapeFill = (s: number): string => urls[`../assets/shapes/shape_${s}_fill.png`] ?? '';
export const shapeRim = (s: number): string => urls[`../assets/shapes/shape_${s}_rim.png`] ?? '';
/** Where the face sits inside each artwork shape (fractions of the shape box) and how wide it may be. Index = shape - 4. */
export const SHAPE_FACE: { fx: number; fy: number; fw: number; k: number }[] = [
  { fx: .498, fy: .531, fw: .6, k: 1.2 }, { fx: .508, fy: .53, fw: .6, k: 1.34 }, { fx: .496, fy: .583, fw: .7, k: 1.16 }, { fx: .498, fy: .498, fw: .66, k: 1.12 },
  { fx: .495, fy: .535, fw: .7, k: 1.16 }, { fx: .494, fy: .596, fw: .58, k: 1.16 }, { fx: .496, fy: .496, fw: .6, k: 1.1 }, { fx: .518, fy: .497, fw: .66, k: 1.14 },
];

const accUrls = import.meta.glob('../assets/acc/acc_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const accUrl = (i: number): string => accUrls[`../assets/acc/acc_${String(i).padStart(2, '0')}.png`] ?? '';
