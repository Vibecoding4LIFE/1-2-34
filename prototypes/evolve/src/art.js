// Zeichenbausteine: jedes Tier wird einmal hochaufgelöst als Bildteil gemalt
// und im Spiel nur noch bewegt (gleiches Prinzip wie später ImageLabels/Decals in Roblox).
// Koordinaten: Kopf zeigt nach +x, 200 Einheiten = eine Tierlänge.
const RES = 2;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s ^= s + Math.imul(s ^ (s >>> 7), 61 | s); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; }; }
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, t, al = 1) { const A = hex(a), B = hex(b); return `rgba(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()},${al})`; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

function part(x0, y0, x1, y1, seed, fn, res = RES) {
  const c = canvas((x1 - x0) * res, (y1 - y0) * res), g = c.getContext('2d');
  g.scale(res, res); g.translate(-x0, -y0); g.lineCap = g.lineJoin = 'round';
  fn(g, rng(seed)); return { c, x0, y0, x1, y1, res };
}
// geschlossene weiche Kurve durch Punkte
function blob(pts) {
  const p = new Path2D(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
    if (!i) p.moveTo(b[0], b[1]);
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  } p.closePath(); return p;
}
// Körperumriss aus halben Breiten entlang der Längsachse
function prof(w) { return blob([...w, ...w.filter(q => q[1] > 0).reverse().map(q => [q[0], -q[1]])]); }
function halfAt(w, x) { for (let i = 0; i < w.length - 1; i++) { const [a, p] = w[i], [b, q] = w[i + 1]; if (x <= a && x >= b) return lerp(p, q, (a - x) / (a - b)); } return 0; }
function ell(x, y, rx, ry = rx, r = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, TAU); return p; }
function inClip(g, p, fn) { g.save(); g.clip(p); fn(); g.restore(); }
function mirror(g, fn) { fn(1); g.save(); g.scale(1, -1); fn(-1); g.restore(); }
function curve(g, pts, w, col) { g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else for (const q of pts.slice(1)) g.lineTo(...q); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
// spitz zulaufender Strich
function taper(g, x, y, ang, len, w, col, bend = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), nx = -s, ny = c, mx = x + c * len * .5 + nx * bend, my = y + s * len * .5 + ny * bend, ex = x + c * len, ey = y + s * len;
  g.beginPath(); g.moveTo(x + nx * w, y + ny * w); g.quadraticCurveTo(mx + nx * w * .7, my + ny * w * .7, ex, ey); g.quadraticCurveTo(mx - nx * w * .7, my - ny * w * .7, x - nx * w, y - ny * w); g.closePath(); g.fillStyle = col; g.fill();
}
// Rundung: dunkle Flanken, helle Mitte, damit der Körper plastisch wirkt
function volume(g, w, dark, light, k = 1) {
  const xs = w.map(q => q[0]), a = Math.min(...xs), b = Math.max(...xs);
  for (let x = a; x < b; x += 2) {
    const h = halfAt(w, x + 1); if (h < .5) continue;
    const gr = g.createLinearGradient(0, -h, 0, h);
    gr.addColorStop(0, mix(dark, dark, 0, .62 * k)); gr.addColorStop(.2, mix(dark, dark, 0, .2 * k)); gr.addColorStop(.38, mix(light, light, 0, .12 * k)); gr.addColorStop(.5, mix(light, light, 0, .34 * k));
    gr.addColorStop(.62, mix(light, light, 0, .12 * k)); gr.addColorStop(.8, mix(dark, dark, 0, .2 * k)); gr.addColorStop(1, mix(dark, dark, 0, .62 * k));
    g.fillStyle = gr; g.fillRect(x, -h - 1, 2.15, h * 2 + 2);
  }
}
function fur(g, r, w, cols, n, len = 9, lw = .75, colAt) {
  const xs = w.map(q => q[0]), a = Math.min(...xs), b = Math.max(...xs);
  for (let i = 0; i < n; i++) {
    const x = lerp(b, a, i / n) + (r() - .5) * 8, h = halfAt(w, x), v = (r() * 2 - 1); if (h < 1) continue;
    const y = v * h, ang = Math.PI + v * -.38 + (r() - .5) * .35, c = (colAt && colAt(x, y, r)) || cols[(r() * cols.length) | 0];
    g.globalAlpha = .35 + r() * .45; taper(g, x, y, ang, len * (.6 + r() * .8), lw, c, (r() - .5) * 2);
  } g.globalAlpha = 1;
}
function scales(g, w, size, cols, r, al = .5) {
  const xs = w.map(q => q[0]), a = Math.min(...xs), b = Math.max(...xs); let k = 0;
  for (let x = a; x < b; x += size * .72, k++) { const h = halfAt(w, x); for (let y = -h; y < h; y += size) {
    const yy = y + (k % 2 ? size / 2 : 0), t = 1 - Math.abs(yy) / (h + 1); g.globalAlpha = al * (.55 + r() * .45);
    g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(x, yy, size * .62, size * .5, 0, Math.PI / 2, -Math.PI / 2); g.fill();
    g.globalAlpha = al * .55 * t; g.strokeStyle = '#ffffff'; g.lineWidth = .45; g.beginPath(); g.arc(x, yy, size * .46, Math.PI * .65, Math.PI * 1.35); g.stroke(); } }
  g.globalAlpha = 1;
}
function speck(g, r, w, cols, n, a = .4, b = 1.4) { const xs = w.map(q => q[0]), l = Math.min(...xs), m = Math.max(...xs); for (let i = 0; i < n; i++) { const x = lerp(l, m, r()), h = halfAt(w, x), y = (r() * 2 - 1) * h; g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = .25 + r() * .55; g.beginPath(); g.ellipse(x, y, a + r() * b, (a + r() * b) * .7, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }
function eye(g, x, y, R, iris, { slit = 0, ring = '#1b1512', look = .12 } = {}) {
  g.fillStyle = ring; g.beginPath(); g.arc(x, y, R * 1.2, 0, TAU); g.fill();
  const gr = g.createRadialGradient(x + R * .25, y, R * .1, x, y, R); gr.addColorStop(0, mix(iris, '#ffffff', .45)); gr.addColorStop(.6, iris); gr.addColorStop(1, mix(iris, '#000000', .55));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
  g.fillStyle = '#0b0908'; g.beginPath(); g.ellipse(x + R * look, y, R * (slit ? .72 : .58), R * (slit || .58), 0, 0, TAU); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + R * .36, y - R * .36, R * .26, 0, TAU); g.fill();
  g.globalAlpha = .55; g.beginPath(); g.arc(x - R * .3, y + R * .38, R * .13, 0, TAU); g.fill(); g.globalAlpha = 1;
}
function feather(g, x, y, ang, len, w, base, tip, vane = '#000000') {
  g.save(); g.translate(x, y); g.rotate(ang);
  const p = blob([[0, 0], [len * .25, w * .8], [len * .7, w], [len, w * .15], [len * .97, -w * .25], [len * .6, -w * .85], [len * .2, -w * .6]]), gr = g.createLinearGradient(0, 0, len, 0);
  gr.addColorStop(0, base); gr.addColorStop(.62, base); gr.addColorStop(1, tip); g.fillStyle = gr; g.fill(p);
  inClip(g, p, () => { g.strokeStyle = mix(vane, vane, 0, .2); g.lineWidth = .4; g.beginPath(); for (let i = 2; i < len; i += 1.8) { g.moveTo(i, 0); g.lineTo(i + 3, w); g.moveTo(i, 0); g.lineTo(i + 3, -w); } g.stroke(); });
  g.strokeStyle = mix(vane, vane, 0, .5); g.lineWidth = .65; g.stroke(p); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .95, 0); g.stroke(); g.restore();
}
// Umriss: Bild in mehrere Richtungen versetzt und eingefärbt
function outlined(p, r, col, keep = true) {
  const m = r + 1.5, k = p.res, c = canvas(p.c.width + 2 * m * k, p.c.height + 2 * m * k), g = c.getContext('2d');
  for (let i = 0; i < 20; i++) g.drawImage(p.c, (m + Math.cos(i / 20 * TAU) * r) * k, (m + Math.sin(i / 20 * TAU) * r) * k);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  if (keep) { g.globalCompositeOperation = 'source-over'; g.drawImage(p.c, m * k, m * k); }
  return { c, x0: p.x0 - m, y0: p.y0 - m, x1: p.x1 + m, y1: p.y1 + m, res: k };
}
