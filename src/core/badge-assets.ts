// Badge plaques (generated sheet) for the achievements. Index = position in the sheet.
const urls = import.meta.glob('../assets/badges/badge_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const BADGE_FOR: Record<string, number> = {
  first: 23, ten: 2, fifty: 11, firstwin: 0, winstreak: 1, blitz: 5, comeback: 4, all25: 12, neverlast: 17,
  team: 7, words: 14, numbers: 3, crowd: 19, points: 18, marathon: 16, daily3: 10, daily7: 9,
};
/** Plaque image URL for an achievement id, or '' when it has none. */
export function badgeUrl(id: string): string {
  const i = BADGE_FOR[id];
  return i === undefined ? '' : urls[`../assets/badges/badge_${String(i).padStart(2, '0')}.png`] ?? '';
}
