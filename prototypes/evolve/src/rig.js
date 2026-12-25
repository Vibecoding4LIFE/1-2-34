// Bewegt die Bildteile: Wirbelsäule als Welle, Beine im Schritt, Flügel im Schlag
const STATUS = { feind: '#ff3b30', beute: '#ffc21a' };
const SP = {};
function buildSprites(onStep) {
  for (const k in T) { const a = ART[k](), ink = a.ink;
    const prep = p => { const o = outlined(p, 2.4, ink); return { n: o, feind: outlined(o, 5, STATUS.feind, false), beute: outlined(o, 5, STATUS.beute, false) }; };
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
    if (q.kind === 'leg') { g.translate(sw * 12 * m, -2 - Math.max(0, Math.cos(t + q.ph)) * 2 * m); g.rotate(-sw * .3 * m + (q.x < 0 ? .25 : -.2)); }
    else if (q.kind === 'fin') { g.rotate(.45 + Math.sin(t * .6) * .22 + m * .25); g.scale(1, .86 + .14 * Math.sin(t * .6 + 1)); }
    else if (q.kind === 'claw') { g.rotate(q.a + Math.sin(t * .35 + q.ph) * .1 - (o.act || 0) * (q.ph ? 0 : .9)); }
    else if (q.kind === 'manta') { const f = Math.sin(t * .42); g.scale(1 - .05 * f, .84 + .16 * f + (o.act || 0) * .1); g.rotate(.06 * f); }
    else if (q.kind === 'wing') { const f = o.fly || 0, b = Math.sin(t * 1.15); g.rotate(lerp(.95, .04 - b * .1, f)); g.scale(1, lerp(.8, .84 + .2 * b, f)); }
    else if (q.kind === 'glied') { const n = Math.sin(t * 1.3 + q.ph) * (q.leer ? Math.max(.4, m) : m); g.rotate(q.a - n * .26); g.scale(1, 1 - Math.abs(n) * .08); }
    else if (q.kind === 'antenne') g.rotate(Math.sin(t * .4 + q.ph) * .12);
    else if (q.kind === 'schwanz') g.rotate(Math.sin(t * .5) * .22 - (o.bend || 0) * .6);
    else if (q.kind === 'fuss') { if (o.fly > .5) { g.restore(); continue; } g.translate(sw * 13 * m, 0); }
    g.drawImage(im.c, im.x0, im.y0, im.c.width / im.res, im.c.height / im.res); g.restore(); } }
// Zeichnet ein Tier. o: {t,spd,bend,status,fly,act,alpha,flash}
function drawTier(g, id, x, y, rot, size, o) {
  const a = SP[id], S = spine(a, o.t, o.spd, o.bend || 0); g.save(); g.translate(x, y); g.rotate(rot); const k = size / 200; g.scale(k * (o.sx || 1), k * (o.sy || 1)); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (STATUS[o.status]) { const v = o.status, c = STATUS[v]; pieces(g, a.under, S, v, o.t, o.spd, o); strip(g, a.b[v], S); pieces(g, a.over, S, v, o.t, o.spd, o); }
  pieces(g, a.under, S, 'n', o.t, o.spd, o); strip(g, a.b.n, S); pieces(g, a.over, S, 'n', o.t, o.spd, o);
  if (a.bart) { const h = at(S, a.bart[0]); g.save(); g.translate(h[0], h[1]); g.rotate(h[2]); for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const w = Math.sin(o.t * .7 + i) * 1.5; curve(g, [[-i * 7, s * a.bart[1]], [5 - i * 8, s * (a.bart[1] + 14 + w)], [3 - i * 12, s * (a.bart[1] + 29 - i * 3 + w)]], 2, 'rgba(255,252,240,.9)'); } g.restore(); }
  g.restore(); return S;
}
