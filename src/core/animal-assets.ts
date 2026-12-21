// Origami heads: k<animal 0..5>_<colour 0..5> from the front, s… turned to the right (six animals x six player colours).
import { AVATAR_COLORS, currentColor } from './defaults';
const files = import.meta.glob('../assets/origami/kopf/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const colorIndex = (color: string): number => Math.max(0, AVATAR_COLORS.indexOf(currentColor(color)));
export function animalUrl(shape: number, color: string, side = false): string {
  return files[`../assets/origami/kopf/${side ? 's' : 'k'}${shape % 6}_${colorIndex(color)}.webp`] ?? '';
}
