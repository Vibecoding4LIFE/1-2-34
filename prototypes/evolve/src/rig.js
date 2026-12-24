// Bewegt die Bildteile: Wirbelsäule als Welle, Beine im Schritt, Flügel im Schlag
const STATUS = { feind: '#ff3b30', beute: '#ffc21a' };
const SP = {};
function buildSprites(onStep) {
  for (const k in T) { const a = ART[k](), ink = '#120c0a';
    const prep = p => { const o = outlined(p, 2.6, ink); return { n: o, feind: outlined(o, 4.6, STATUS.feind, false), beute: outlined(o, 4.6, STATUS.beute, false) }; };
    const cache = new Map(), f = l => (l || []).map(q => { if (!cache.has(q.p)) cache.set(q.p, prep(q.p)); return { ...q, p: cache.get(q.p) }; });
    a.b = prep(a.body); a.under = f(a.under); a.over = f(a.over); SP[k] = a; onStep && onStep(k); }
}
function spine(a, t, spd, bend) { // liefert Punkte der Mittellinie in Einheiten
  const x0 = a.b.n.x0, x1 = a.b.n.x1, N = 26, st = (x1 - x0) / N, piv = 20, pts = [], amp = a.wave * (.35 + .65 * Math.min(1, spd)), k = (a.k || 1.5) / 100;
  const th = s => { const d = piv - s, e = clamp(d / 160, -.12, 1.15); return (amp * k * 1.15) * Math.cos(t - k * 3 * d) * (d > 0 ? .15 + e : e * 1.4) + bend * a.flex * (d > 0 ? -e : -e * 1.6); };
  let i0 = Math.round((piv - x0) / st); pts[i0] = [x0 + i0 * st, 0, th(piv)];
  for (let i = i0 + 1; i <= N; i++) { const q = pts[i - 1], h = th(x0 + (i - .5) * st); pts[i] = [q[0] + Math.cos(h) * st, q[1] + Math.sin(h) * st, h]; }
  for (let i = i0 - 1; i >= 0; i--) { const q = pts[i + 1], h = th(x0 + (i + .5) * st); pts[i] = [q[0] - Math.cos(h) * st, q[1] - Math.sin(h) * st, h]; }
  return { pts, x0, st, N };
}
function at(S, x) { const u = clamp((x - S.x0) / S.st, 0, S.N - .001), i = u | 0, f = u - i, a = S.pts[i], b = S.pts[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
function strip(g, img, S) { const k = img.res, H = img.c.height, hh = (img.y1 - img.y0) / 2;
  for (let i = 0; i < S.N; i++) { const a = S.pts[i], b = S.pts[i + 1], h = Math.atan2(b[1] - a[1], b[0] - a[0]), hn = i < S.N - 1 ? Math.atan2(S.pts[i + 2][1] - b[1], S.pts[i + 2][0] - b[0]) : h, hp = i ? Math.atan2(a[1] - S.pts[i - 1][1], a[0] - S.pts[i - 1][0]) : h;
    const vor = .7 + Math.min(9, Math.abs(hn - h) * hh * .55), zur = Math.min(9, Math.abs(h - hp) * hh * .55), u0 = Math.max(0, (S.x0 + i * S.st - zur - img.x0) * k), u1 = Math.min(img.c.width, (S.x0 + (i + 1) * S.st + vor - img.x0) * k), ox = u0 / k + img.x0 - (S.x0 + i * S.st); if (u1 <= u0) continue;
    g.save(); g.translate(a[0], a[1]); g.rotate(h); g.drawImage(img.c, u0, 0, u1 - u0, H, ox, img.y0, (u1 - u0) / k, H / k); g.restore(); } }
function pieces(g, list, S, v, t, spd, o) {
  for (const q of list) { const im = q.p[v]; if (!im) continue; const [x, y, h] = at(S, q.x); g.save(); g.translate(x, y); g.rotate(h); g.translate(0, q.y); g.scale(1, q.s);
    const m = Math.min(1, spd), sw = Math.sin(t + q.ph);
    if (q.kind === 'leg') { g.translate(sw * 9 * m, -2 - Math.max(0, Math.cos(t + q.ph)) * 2 * m); g.rotate(-sw * .42 * m - (q.x < 0 ? -.18 : .12)); }
    else if (q.kind === 'fin') { g.rotate(.45 + Math.sin(t * .6) * .22 + m * .25); g.scale(1, .86 + .14 * Math.sin(t * .6 + 1)); }
    else if (q.kind === 'claw') { g.rotate(q.a + Math.sin(t * .35 + q.ph) * .1 - (o.act || 0) * (q.ph ? 0 : .9)); }
    else if (q.kind === 'manta') { const f = Math.sin(t * .42); g.scale(1 - .05 * f, .84 + .16 * f + (o.act || 0) * .1); g.rotate(.06 * f); }
    else if (q.kind === 'wing') { const f = o.fly || 0, b = Math.sin(t * 1.15); g.rotate(lerp(.42, .04 - b * .1, f)); g.scale(1, lerp(.5, .84 + .2 * b, f)); }
    g.drawImage(im.c, im.x0, im.y0, im.c.width / im.res, im.c.height / im.res); g.restore(); } }
function live(g, a, S, t, spd, col, o) { // dünne, bewegliche Linien: Krabbenbeine, Fühler, Mäuseschwanz, Vogelfüße
  g.lineCap = g.lineJoin = 'round'; const ex = col ? 9.2 : 0, W = (p, w, c) => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); if (col) { g.strokeStyle = col; g.lineWidth = w + 5.2 + ex; g.stroke(); return; } g.strokeStyle = '#120c0a'; g.lineWidth = w + 5; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  if (a.crab) for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const m = Math.sin(t * 1.3 + i * 1.7 + (s > 0 ? 0 : 2.2)) * Math.min(1, spd), bx = 20 - i * 15, kx = bx + 8 - i * 9 + m * 7, tx = bx - 2 - i * 13 + m * 15; W([[bx, s * 44], [kx, s * (78 - i * 2)], [tx, s * (102 - i * 5 - Math.abs(m) * 5)]], 6.5 - i * .5, a.crab.col); if (!col) { g.strokeStyle = a.crab.hi; g.lineWidth = 1.8; g.beginPath(); g.moveTo(bx + 2, s * 48); g.lineTo(kx + 2, s * (77 - i * 2)); g.stroke(); } }
  if (a.shrimp) for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { const m = Math.sin(t * 1.5 + i * 1.1) * 6, p = at(S, 34 - i * 13); W([[p[0], p[1] + s * 13], [p[0] + 5 + m * .5, p[1] + s * 25], [p[0] - 5 + m, p[1] + s * 34]], 2.2, i % 2 ? '#ffe8d4' : '#ff7a5c'); } const wv = Math.sin(t * .4 + s), h = at(S, 80); W([[h[0], h[1] + s * 5], [h[0] + 34, h[1] + s * (18 + wv * 4)], [h[0] + 46, h[1] + s * (44 + wv * 10)], [h[0] + 26, h[1] + s * (74 + wv * 14)]], 1.7, '#fff0e2'); W([[h[0], h[1] + s * 3], [h[0] + 30, h[1] + s * (8 + wv * 3)], [h[0] + 58, h[1] + s * (20 + wv * 7)]], 1.4, '#ff9d7a'); }
  if (a.bird && !o.fly) for (const s of [1, -1]) { const m = Math.sin(t + (s > 0 ? 0 : Math.PI)) * 14 * Math.min(1, spd), x = a.bird.x + m; W([[a.bird.x, s * 11], [x + 6, s * 21]], 4, a.bird.col); for (const q of [-.5, 0, .5]) W([[x + 6, s * 21], [x + 21, s * (21 + q * 20)]], 2.6, a.bird.col); }
  if (a.tailLine) { const L = a.tailLine, b = at(S, L.x), p = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push([b[0] - u * L.len * .8, b[1] + Math.sin(t * .5 - u * 4) * 26 * u + (o.bend || 0) * -40 * u * u]); } W(p, L.w, L.col); const e = p[12]; if (!col) { for (let i = 0; i < 11; i++) taper(g, e[0] + 10 - i * 1.4, e[1], Math.PI + (i - 5) * .12, 24, 2.6, i % 3 ? '#3a2417' : '#fff3dc'); } }
}
// Zeichnet ein Tier. o: {t,spd,bend,status,fly,act,alpha,flash}
function drawTier(g, id, x, y, rot, size, o) {
  const a = SP[id], S = spine(a, o.t, o.spd, o.bend || 0); g.save(); g.translate(x, y); g.rotate(rot); const k = size / 200; g.scale(k * (o.sx || 1), k * (o.sy || 1)); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (STATUS[o.status]) { const v = o.status, c = STATUS[v]; pieces(g, a.under, S, v, o.t, o.spd, o); live(g, a, S, o.t, o.spd, c, o); strip(g, a.b[v], S); pieces(g, a.over, S, v, o.t, o.spd, o); }
  pieces(g, a.under, S, 'n', o.t, o.spd, o); live(g, a, S, o.t, o.spd, null, o); strip(g, a.b.n, S); pieces(g, a.over, S, 'n', o.t, o.spd, o);
  if (a.bart) { const h = at(S, a.bart[0]); g.save(); g.translate(h[0], h[1]); g.rotate(h[2]); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const w = Math.sin(o.t * .7 + i) * 1.5; curve(g, [[-i * 2, s * a.bart[1]], [5 - i * 6, s * (a.bart[1] + 13 + w)], [3 - i * 10, s * (a.bart[1] + 25 + i + w)]], .9, 'rgba(255,252,240,.85)'); } g.restore(); }
  g.restore(); return S;
}
