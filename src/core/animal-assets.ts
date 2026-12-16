// Origami animals: av<animal 1..6>_<skin 0..5>.png (six animals x six skins).
import { AVATAR_COLORS } from './defaults';
const files = import.meta.glob('../assets/origami/av*_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export function animalUrl(shape: number, color: string): string {
  const ci = Math.max(0, AVATAR_COLORS.findIndex((c) => c.toLowerCase() === color.toLowerCase()));
  return files[`../assets/origami/av${(shape % 6) + 1}_${ci % 6}.png`] ?? '';
}
