// Loads the shared pictures of the games quietly while everybody sits in the lobby, a few at a time,
// so nothing is missing when a game starts on a slow connection.
const PICS = Object.values(import.meta.glob(['../assets/origami/neu/*.webp', '../assets/origami/obj/*.webp', '../assets/origami/ui/*.webp', '../assets/origami/ui2/*.webp'], { eager: true, query: '?url', import: 'default' })) as string[];
let started = false;
export function warmUp(): void {
  if (started || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  started = true; const todo = PICS.filter((u) => !u.startsWith('data:'));
  const next = (): void => { const u = todo.pop(); if (!u) return; const im = new Image(); (im as { fetchPriority?: string }).fetchPriority = 'low'; im.onload = im.onerror = next; im.src = u; };
  setTimeout(() => { for (let i = 0; i < 4; i++) next(); }, 1500);
}
