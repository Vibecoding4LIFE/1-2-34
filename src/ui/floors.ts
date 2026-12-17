// Origami-Spielböden (helle Papier-Texturen) für die Canvas-Spiele. Liefert null, solange ein Bild noch lädt.
import muenzen from '../assets/origami/ui/floor_01_muenzen.webp';
import gras from '../assets/origami/ui/floor_03_gras.webp';
import eis from '../assets/origami/ui/floor_04_eis.webp';
import rasen from '../assets/origami/ui/floor_05_rasen.webp';
import skyline from '../assets/origami/ui/floor_06_skyline.webp';
import asphalt from '../assets/origami/ui/floor_02_asphalt.webp';

const URLS = { muenzen, gras, eis, rasen, skyline, asphalt } as const;
export type FloorKey = keyof typeof URLS;
const cache = new Map<FloorKey, HTMLImageElement>();
export function floor(key: FloorKey): HTMLImageElement | null {
  let im = cache.get(key);
  if (!im) { im = new Image(); im.src = URLS[key]; cache.set(key, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

// Origami-Sprites (ui2): Name = Dateiname ohne .webp, z. B. sprite('zahl_01_blau'). null, solange das Bild lädt.
const SPR_RAW = import.meta.glob('../assets/origami/ui2/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const SPR: Record<string, string> = {};
for (const [k, v] of Object.entries(SPR_RAW)) SPR[k.split('/').pop()!.replace('.webp', '')] = v;
const sprCache = new Map<string, HTMLImageElement>();
export function sprite(name: string): HTMLImageElement | null {
  let im = sprCache.get(name);
  if (!im) { const u = SPR[name]; if (!u) return null; im = new Image(); im.src = u; sprCache.set(name, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
export function spriteUrl(name: string): string { return SPR[name] ?? ''; }
