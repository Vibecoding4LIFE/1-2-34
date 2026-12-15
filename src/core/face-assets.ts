// Face sprites: 0..11 Kenney "Shape Characters" (CC0), 12..35 generated sheet. Vite inlines them (offline single-file build).
const urls = import.meta.glob('../assets/faces/face_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Face image URL by index 0..35. */
export const FACE_URLS: string[] = Array.from({ length: 36 }, (_, i) => {
  const key = i < 12 ? `../assets/faces/face_${String.fromCharCode(97 + i)}.png` : `../assets/faces/face_x${i}.png`;
  return urls[key] ?? '';
});
