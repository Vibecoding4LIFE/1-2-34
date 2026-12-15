// Face sprites (Kenney "Shape Characters", CC0). Vite inlines them, so the single-file build stays offline-capable.
const urls = import.meta.glob('../assets/faces/face_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Face image URL by index 0..11 (a..l). */
export const FACE_URLS: string[] = Array.from({ length: 12 }, (_, i) => {
  const key = `../assets/faces/face_${String.fromCharCode(97 + i)}.png`;
  return urls[key] ?? '';
});
