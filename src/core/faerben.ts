// Pictures with a key colour: everything that belongs to the player was rendered in magenta (docs/origami/blender/figuren.py)
// and becomes the player colour here. Folds, light and cream parts stay exactly as rendered.
const EDGE = '#5A4038';
/** Contour of a dyed picture: a deep tone of its own colour instead of the same dark brown for all, so it frames without shouting. */
const edgeOf = (color: string): string => { if (!color) return EDGE; const a = rgb(color), b = rgb(EDGE); return `rgb(${a.map((v, i) => Math.round(v * 0.38 + b[i] * 0.56)).join(',')})`; };
const rgb = (c: string): number[] => [1, 3, 5].map((o) => parseInt(c.slice(o, o + 2), 16) || 0);

/** Replaces the magenta share of every pixel. `d` = RGBA bytes. */
export function dyePixels(d: Uint8ClampedArray, color: string): void {
  const [cr, cg, cb] = rgb(color);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const k = Math.min(d[i], d[i + 2]) - d[i + 1]; if (k < 5) continue;
    const f = k / 232, w = f > 1 ? (f - 1) * 2.4 : 0, m = Math.min(1, f); // 232 = brightness of a fold that looks straight at the light
    d[i] = d[i] - k + cr * m + (255 - cr) * w; d[i + 1] = d[i + 1] + cg * m + (255 - cg) * w; d[i + 2] = d[i + 2] - k + cb * m + (255 - cb) * w;
  }
}
/** One cell of a sheet, dyed and with a thin contour (`line` px, `halo` = cream paper edge around it), ready for a plain drawImage. */
export function cutDyed(im: HTMLImageElement, sx: number, sy: number, w: number, h: number, color: string, line: number, halo = 0): HTMLCanvasElement {
  const pad = Math.ceil(line + halo) + 1, make = (): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; return c; };
  const pic = make(), g = pic.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, sx, sy, w, h, pad, pad, w, h);
  if (color) { const px = g.getImageData(0, 0, pic.width, pic.height); dyePixels(px.data, color); g.putImageData(px, 0, 0); }
  const out = make(), o = out.getContext('2d')!;
  if (line > 0) {
    const sil = make(), s = sil.getContext('2d')!; s.drawImage(pic, 0, 0); s.globalCompositeOperation = 'source-in'; if (halo > 0) { s.fillStyle = '#FFF9EE'; s.fillRect(0, 0, sil.width, sil.height); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; o.drawImage(sil, Math.cos(a) * (line + halo), Math.sin(a) * (line + halo)); } }
    s.fillStyle = edgeOf(color); s.fillRect(0, 0, sil.width, sil.height);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; o.drawImage(sil, Math.cos(a) * line, Math.sin(a) * line); }
  }
  o.drawImage(pic, 0, 0); return out;
}
