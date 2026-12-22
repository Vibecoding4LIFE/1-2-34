/** Origami look for the game canvases: wraps a 2D context and maps the old dark/neon palette to pastel paper colors.
 *  Full-canvas dark fills are skipped, so the origami scene behind the canvas shows through. */
const INK = '#2B211C';
const CREAM = '#FFF6E6';
/** The official palette is used as it is, everything else is mapped onto pastel tones. */
const OWN = new Set(['#f285a8', '#ffb46e', '#a8e6bc', '#b79bea', '#a6daf7', '#ffd95e', '#fff9ee', '#fbe2be', '#ebc993', '#d9b27c', '#7dbdf0', '#f58e84', '#7fcf97', '#f5c242', '#2b211c', '#75595f']);
const cache = new Map<string, string>();

function parse(c: string): [number, number, number, number] | null {
  let m = /^#([0-9a-f]{3,8})$/i.exec(c.trim());
  if (m) {
    let x = m[1];
    if (x.length === 3 || x.length === 4) x = x.split('').map((ch) => ch + ch).join('');
    const n = (i: number) => parseInt(x.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), x.length >= 8 ? n(6) / 255 : 1];
  }
  m = /^rgba?\(([^)]+)\)$/i.exec(c.trim());
  if (m) {
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3) return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
}
function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
export function isDark(c: unknown): boolean {
  if (typeof c !== 'string') return false;
  const p = parse(c); if (!p) return false;
  return hsl(p[0], p[1], p[2])[2] < 0.3;
}
export function isLight(c: unknown): boolean {
  if (typeof c !== 'string') return false;
  const p = parse(c); if (!p) return false;
  const [, s, l] = hsl(p[0], p[1], p[2]); return l > 0.9 && s < 0.5;
}
/** pastel version of a color string; non-parsable values (gradients, names) pass through */
export function paper(c: string, role: 'fill' | 'stroke' | 'text' = 'fill'): string {
  const key = role + c;
  const hit = cache.get(key); if (hit) return hit;
  let out = c;
  const p = OWN.has(c.toLowerCase()) ? null : parse(c);
  if (p) {
    const [r, g, b, a] = p;
    const [h, s, l] = hsl(r, g, b);
    if (l < 0.3) out = role === 'stroke' ? `rgba(110,84,92,${Math.max(a, .55)})` : `rgba(80,62,74,${a})`;
    else if (l > 0.9 && s < 0.5) out = role === 'text' ? INK : c;
    else if (l >= 0.82 && role === 'fill') out = c;        // already a pastel tone
    else if (s > 0.45) {
      const red = h < 18 || h > 342;                       // Rot bleibt kräftig statt blass
      const ns = red ? Math.max(0.7, Math.min(s, 0.8)) : Math.min(Math.max(s, 0.55), 0.74);
      const nl = red ? Math.max(0.6, Math.min(l + 0.08, 0.68)) : Math.max(0.66, Math.min(l + 0.16, 0.8));
      out = `hsla(${Math.round(h)},${Math.round(ns * 100)}%,${Math.round(nl * 100)}%,${a})`;
    } else out = c;
  }
  if (cache.size > 800) cache.clear();
  cache.set(key, out);
  return out;
}

export function textColor(c: unknown): string | null {
  if (typeof c !== 'string') return null;
  const p = parse(c); if (!p) return null;
  const [h, sat, l] = hsl(p[0], p[1], p[2]);
  if (l < 0.55) return null;
  if (sat < 0.35 || l > 0.92) return INK;
  return `hsl(${Math.round(h)},55%,28%)`;
}

const OWN_LIGHT = new Set(['#fff9ee', '#fff6e6']);
const SKIP_FULL = Symbol('darkGradient');
const SOLID = Symbol('opaqueGradient');
const opaque = (c: unknown): boolean => { const p = typeof c === 'string' ? parse(c) : null; return !p || p[3] >= 0.9; };

export function paperContext(ctx: CanvasRenderingContext2D, size: () => [number, number]): CanvasRenderingContext2D {
  let fill: unknown = '#000';
  let stroke: unknown = '#000';
  const grad = (g: CanvasGradient): CanvasGradient => {
    const add = g.addColorStop.bind(g);
    let sum = 0, n = 0, solid = true;
    g.addColorStop = (o: number, col: string) => { const q = parse(col); n++; sum += q ? hsl(q[0], q[1], q[2])[2] : 1; (g as unknown as Record<symbol, boolean>)[SKIP_FULL] = sum / n < 0.5; solid &&= opaque(col); (g as unknown as Record<symbol, boolean>)[SOLID] = solid; add(o, paper(col)); };
    return g;
  };
  let edged = '';
  let pathArea = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
  const pt = (x: number, y: number) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); };
  const det = (t: CanvasRenderingContext2D) => { const m = t.getTransform(); return [Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)]; };
  const full = (w: number, h: number) => { const [cw, ch] = size(); const [sx, sy] = det(ctx); return w * sx >= cw * 0.9 && h * sy >= ch * 0.9; };
  const handler: ProxyHandler<CanvasRenderingContext2D> = {
    get(t, k) {
      if (k === 'fillStyle') return fill;
      if (k === 'strokeStyle') return stroke;
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') {
        return (...a: unknown[]) => grad((t as never as Record<string, (...x: unknown[]) => CanvasGradient>)[k as string](...a));
      }
      if (k === 'fillRect') {
        return (x: number, y: number, w: number, h: number) => {
          const dg = typeof fill === 'object' && fill !== null && (fill as Record<symbol, boolean>)[SKIP_FULL];
          const [cw0, ch0] = size();
          if (!full(w, h) && w * h * det(t)[0] * det(t)[1] > cw0 * ch0 * 0.1 && isDark(fill)) { const old = t.fillStyle; t.fillStyle = 'rgba(255,246,230,.72)'; t.fillRect(x, y, w, h); t.fillStyle = old; return; }
          if (full(w, h) && (isDark(fill) || dg)) { // dark background: let the origami scene through under a soft cream veil
            // an opaque background starts a new frame: wipe the old one, otherwise moving things leave trails under the thin veil
            if (dg ? (fill as unknown as Record<symbol, boolean>)[SOLID] : opaque(fill)) { t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, cw0, ch0); t.restore(); }
            const old = t.fillStyle; t.fillStyle = 'rgba(255,241,220,.24)'; t.fillRect(x, y, w, h); t.fillStyle = old; return;
          }
          t.fillRect(x, y, w, h);
        };
      }
      if (k === 'beginPath') return () => { pathArea = 0; bx0 = by0 = 1e9; bx1 = by1 = -1e9; t.beginPath(); };
      if (k === 'moveTo' || k === 'lineTo') return (x: number, y: number) => { pt(x, y); (t as never as Record<string, (a: number, b: number) => void>)[k as string](x, y); };
      if (k === 'arcTo') return (x1: number, y1: number, x2: number, y2: number, r: number) => { pt(x1, y1); pt(x2, y2); t.arcTo(x1, y1, x2, y2, r); };
      if (k === 'arc') return (...a: [number, number, number, number, number, boolean?]) => { pt(a[0] - a[2], a[1] - a[2]); pt(a[0] + a[2], a[1] + a[2]); t.arc(...a); };
      if (k === 'rect' || k === 'roundRect') {
        return (...a: number[]) => { pathArea = Math.max(pathArea, Math.abs(a[2] * a[3])); (t as never as Record<string, (...x: number[]) => void>)[k as string](...a); };
      }
      if (k === 'fill') {
        return (...a: unknown[]) => {
          const [cw, ch] = size();
          const [sx, sy] = det(t);
          const area = Math.max(pathArea, bx1 > bx0 ? (bx1 - bx0) * (by1 - by0) : 0) * sx * sy;
          if (area > cw * ch * 0.1 && isDark(fill)) { const old = t.fillStyle; t.fillStyle = 'rgba(255,246,230,.72)'; (t.fill as (...x: unknown[]) => void)(...a); t.fillStyle = old; } else (t.fill as (...x: unknown[]) => void)(...a);
        };
      }
      if (k === 'fillText') {
        return (...a: [string, number, number, number?]) => {
          const tc = textColor(fill), px = parseFloat(/([\d.]+)px/.exec(t.font)?.[1] ?? '0');
          // words that stand free in the scene get a cream paper edge, unless the game has just drawn one itself
          if (px >= 14 && edged !== a[0] && /[\p{L}\d]/u.test(a[0]) && !(typeof fill === 'string' && OWN_LIGHT.has(fill.toLowerCase()))) {
            const os = t.strokeStyle, ow = t.lineWidth, oj = t.lineJoin, od = t.getLineDash();
            t.strokeStyle = CREAM; t.lineWidth = Math.min(7, px * 0.24); t.lineJoin = 'round'; if (od.length) t.setLineDash([]); t.strokeText(...a);
            t.strokeStyle = os; t.lineWidth = ow; t.lineJoin = oj; if (od.length) t.setLineDash(od);
          }
          edged = '';
          if (tc) { const old = t.fillStyle; t.fillStyle = tc; t.fillText(...a); t.fillStyle = old; } else t.fillText(...a);
        };
      }
      if (k === 'strokeText') {
        return (...a: [string, number, number, number?]) => {
          edged = a[0];
          if (isDark(stroke)) { const old = t.strokeStyle; t.strokeStyle = CREAM; t.strokeText(...a); t.strokeStyle = old; } else t.strokeText(...a);
        };
      }
      const v = Reflect.get(t, k, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
    set(t, k, v) {
      if (k === 'fillStyle') { fill = v; t.fillStyle = typeof v === 'string' ? paper(v, 'fill') : v; return true; }
      if (k === 'strokeStyle') { stroke = v; t.strokeStyle = typeof v === 'string' ? paper(v, 'stroke') : v; return true; }
      if (k === 'shadowColor') { t.shadowColor = typeof v === 'string' ? paper(v, 'stroke') : v; return true; }
      (t as unknown as Record<string | symbol, unknown>)[k] = v; return true;
    },
  };
  return new Proxy(ctx, handler);
}
