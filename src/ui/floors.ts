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
