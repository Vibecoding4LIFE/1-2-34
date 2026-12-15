// Canvas text that never runs off the screen: shrinks the font until the text fits maxWidth.
// Use for every message whose length is not fixed (numbers, names, translated strings).

/** Sets g.font to the largest size <= px (but >= minPx) at which `text` fits into maxWidth; returns that size. */
export function fitFont(g: CanvasRenderingContext2D, text: string, maxWidth: number, px: number, weight = 900, family = 'system-ui, sans-serif', minPx = 10): number {
  let size = Math.max(minPx, Math.round(px));
  g.font = `${weight} ${size}px ${family}`;
  const w = g.measureText(text).width;
  if (w > maxWidth && w > 0) {
    size = Math.max(minPx, Math.floor((size * maxWidth) / w));
    g.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

/** fillText (optionally with an outline) using fitFont; keeps the current textAlign/textBaseline. */
export function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, px: number, opts: { weight?: number; family?: string; stroke?: string; lineWidth?: number; minPx?: number } = {}): number {
  const size = fitFont(g, text, maxWidth, px, opts.weight ?? 900, opts.family, opts.minPx);
  if (opts.stroke) { g.strokeStyle = opts.stroke; g.lineWidth = opts.lineWidth ?? Math.max(2, size / 7); g.lineJoin = 'round'; g.strokeText(text, x, y); }
  g.fillText(text, x, y);
  return size;
}
