// 16 eigene Tiere. body = Streifen, der sich entlang der Wirbelsäule biegt; parts = Beine, Flügel, Flossen.
// under/over: {p:Bildteil, x,y:Gelenk am Körper, kind:Bewegungsart, ph:Phase}
const ART = {};
function legPart(len, w, cols, paw, seed, furry = true) { // Bein zeigt nach +y, Pfote am Ende leicht nach vorn
  return part(-w - 9, -8, w + 13, len + 12, seed, (g, r) => {
    const p = blob([[-w * .8, -5], [w * .8, -5], [w * .78, len * .5], [w * 1.0, len - 3], [w * 1.25, len + 4], [w * .4, len + 8], [-w * .7, len + 5], [-w * .75, len * .5]]);
    const gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, mix(cols[0], '#000000', .35)); gr.addColorStop(.55, cols[0]); gr.addColorStop(1, mix(cols[0], '#000000', .2)); g.fillStyle = gr; g.fill(p);
    if (furry) inClip(g, p, () => { for (let i = 0; i < 90; i++) { g.globalAlpha = .5; taper(g, (r() * 2 - 1) * w, r() * len, Math.PI / 2 + (r() - .5) * .5, 5, .6, cols[(r() * cols.length) | 0]); } g.globalAlpha = 1; });
    if (paw) { const q = blob([[-w * .75, len - 1], [w * .9, len - 2], [w * 1.35, len + 4], [w * .5, len + 8], [-w * .7, len + 6]]); g.fillStyle = paw; g.fill(q); g.strokeStyle = mix(paw, '#000000', .5); g.lineWidth = .8; for (const t of [-.2, .25, .7]) { g.beginPath(); g.moveTo(w * t, len + 3); g.lineTo(w * t + 2, len + 7.4); g.stroke(); } }
  });
}
const legs = (p, f, h, y1, y2) => [{ p, x: f, y: y1, kind: 'leg', ph: 0, s: 1 }, { p, x: f, y: -y1, kind: 'leg', ph: Math.PI, s: -1 }, { p, x: h, y: y2, kind: 'leg', ph: Math.PI, s: 1 }, { p, x: h, y: -y2, kind: 'leg', ph: 0, s: -1 }];
function finPart(pts, cols, rays, seed, box) { // Flosse, Gelenk bei 0,0, zeigt nach +y
  return part(...box, seed, (g) => { const p = blob(pts), gr = g.createLinearGradient(0, 0, 0, box[3]); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fill(p); inClip(g, p, () => { for (let i = 0; i < rays; i++) curve(g, [[0, 0], [lerp(box[0], box[2], i / (rays - 1)), box[3]]], .8, cols[2]); }); });
}

ART.krabbe = () => {
  const w = [[46, 0], [42, 30], [22, 56], [-8, 60], [-34, 40], [-44, 0]];
  const body = part(-62, -72, 80, 72, 3, (g, r) => {
    mirror(g, s => { curve(g, [[38, 17], [54, 21], [62, 22]], 5.5, '#7a2f4a'); });
    const p = prof(w); g.fillStyle = '#8c2f55'; g.fill(p);
    inClip(g, p, () => { const gr = g.createRadialGradient(8, 0, 6, 0, 0, 64); gr.addColorStop(0, '#d9688a'); gr.addColorStop(.45, '#a83e66'); gr.addColorStop(1, '#4b1836'); g.fillStyle = gr; g.fillRect(-70, -80, 150, 160);
      speck(g, r, w, ['#f7a7a0', '#ffd0b0', '#5a1c3e'], 420, .4, 1.5);
      g.lineWidth = 2; g.strokeStyle = 'rgba(60,14,42,.55)'; mirror(g, () => { g.beginPath(); g.moveTo(24, 6); g.bezierCurveTo(6, 14, 6, 30, -22, 26); g.moveTo(34, 26); g.bezierCurveTo(16, 36, 4, 46, -12, 48); g.stroke(); });
      g.strokeStyle = 'rgba(255,205,200,.6)'; g.lineWidth = 1.6; mirror(g, () => { g.beginPath(); g.moveTo(22, 9); g.bezierCurveTo(7, 17, 8, 32, -18, 29); g.stroke(); });
      for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,226,190,.75)'; mirror(g, () => { g.beginPath(); g.arc(-2 - i * 5, 38 - i * 3.6, 1.9 - i * .15, 0, TAU); g.fill(); }); } });
    for (let i = -3; i <= 3; i++) taper(g, 43 - Math.abs(i) * 1.3, i * 8, 0, 6, 2.6, '#c65a7c');
    mirror(g, s => eye(g, 64, 22, 7, '#e8a13a', {}));
  });
  const claw = big => part(-14, -30, big ? 86 : 48, big ? 44 : 24, 5, (g, r) => { const k = big ? 1 : .52; g.scale(k, k);
    curve(g, [[-4, 0], [14, 2], [28, 6]], 15, '#8a3050'); curve(g, [[-4, -3], [14, -1], [26, 2]], 4, '#c96a86');
    const lo = blob([[22, -10], [44, -20], [62, -14], [80, -1], [60, -4], [48, 2], [40, 12], [24, 10]]), up = blob([[26, 4], [40, 24], [60, 28], [82, 14], [64, 14], [50, 8], [42, 0]]);
    for (const p of [up, lo]) { const gr = g.createLinearGradient(20, -20, 60, 34); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(.5, '#f08a3c'); gr.addColorStop(1, '#a83c2c'); g.fillStyle = gr; g.fill(p); inClip(g, p, () => { for (let i = 0; i < 90; i++) { g.fillStyle = r() > .5 ? 'rgba(255,240,190,.6)' : 'rgba(130,40,30,.4)'; g.beginPath(); g.arc(20 + r() * 62, -22 + r() * 54, .5 + r() * 1.4, 0, TAU); g.fill(); } }); g.strokeStyle = 'rgba(96,30,24,.65)'; g.lineWidth = 1.2; g.stroke(p); }
    for (let i = 0; i < 5; i++) { g.fillStyle = '#fff2d8'; g.beginPath(); g.arc(50 + i * 6, 3 + i * .6, 2 - i * .2, 0, TAU); g.fill(); } });
  return { body, w, wave: 0, flex: 0, crab: { col: '#8a3050', hi: '#d9788f' }, over: [{ p: claw(1), x: 34, y: 40, kind: 'claw', ph: 0, s: 1, a: .25 }, { p: claw(0), x: 34, y: -40, kind: 'claw', ph: 1, s: -1, a: .1 }] };
};

ART.springer = () => {
  const w = [[98, 0], [94, 17], [78, 28], [56, 29], [30, 23], [0, 18], [-40, 11], [-72, 6], [-84, 0]];
  const body = part(-126, -44, 108, 44, 11, (g, r) => {
    const t = blob([[-70, 0], [-90, 15], [-116, 19], [-122, 0], [-116, -19], [-90, -15]]); const tg = g.createLinearGradient(-70, 0, -122, 0); tg.addColorStop(0, '#3d6f68'); tg.addColorStop(1, '#69d3c4'); g.fillStyle = tg; g.fill(t);
    for (let i = -6; i <= 6; i++) curve(g, [[-74, i * .5], [-120, i * 3]], .9, 'rgba(18,60,60,.55)');
    const p = prof(w); g.fillStyle = '#5b7f5e'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(98, 0, -80, 0); gr.addColorStop(0, '#8fae74'); gr.addColorStop(.4, '#5f8a68'); gr.addColorStop(1, '#2f5b58'); g.fillStyle = gr; g.fillRect(-90, -40, 200, 80);
      scales(g, w.slice(3), 5, ['#76a884', '#4d7a66', '#8fbf90'], r, .5);
      for (let i = 0; i < 8; i++) { const x = 40 - i * 15; g.globalAlpha = .5; g.fillStyle = '#23413c'; const b = blob([[x, -26], [x + 6, 0], [x, 26], [x - 6, 24], [x - 2, 0], [x - 6, -24]]); g.fill(b); } g.globalAlpha = 1;
      speck(g, r, w, ['#6ff0e0', '#b7fff0', '#1f3a34'], 260, .4, 1.2); volume(g, w, '#122b2a', '#e2f7c4', .9); });
    const d = blob([[34, 0], [18, 6], [-10, 5], [-34, 0], [-10, -5], [18, -6]]); g.fillStyle = '#e99a3c'; g.fill(d); for (let i = 0; i < 11; i++) curve(g, [[30 - i * 5.6, 0], [22 - i * 5.6, 0]], 2.2, '#ffe08a'); 
    curve(g, [[94, -13], [100, 0], [94, 13]], 1.8, '#2c4a3c');
    mirror(g, () => { g.fillStyle = '#7fa070'; g.beginPath(); g.arc(68, 20, 14.5, 0, TAU); g.fill(); eye(g, 70, 21, 9.5, '#f0b23e', { slit: .42 }); g.fillStyle = '#2c4a3c'; g.beginPath(); g.arc(93, 6, 1.3, 0, TAU); g.fill(); });
  });
  const fin = finPart([[-6, 0], [8, 0], [16, 24], [6, 40], [-14, 38], [-16, 18]], ['#4a7d70', '#7fe6d2', 'rgba(16,62,60,.5)'], 8, 3, [-20, -4, 20, 42]);
  return { body, w, wave: 12, flex: 1, under: [{ p: fin, x: 38, y: 18, kind: 'fin', ph: 0, s: 1 }, { p: fin, x: 38, y: -18, kind: 'fin', ph: 0, s: -1 }] };
};

ART.otter = () => {
  const w = [[100, 0], [97, 13], [84, 22], [66, 25], [48, 23], [20, 29], [-20, 33], [-50, 28], [-72, 17], [-104, 10], [-140, 4], [-150, 0]];
  const body = part(-154, -50, 122, 50, 21, (g, r) => {
    mirror(g, () => { g.fillStyle = '#5a3720'; g.beginPath(); g.ellipse(62, 24, 8, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#c08a62'; g.beginPath(); g.ellipse(63.5, 24.5, 4.3, 3.6, 0, 0, TAU); g.fill(); });
    const p = prof(w); g.fillStyle = '#70452a'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(100, 0, -150, 0); gr.addColorStop(0, '#a87650'); gr.addColorStop(.25, '#80512f'); gr.addColorStop(.7, '#6a4024'); gr.addColorStop(1, '#3f2414'); g.fillStyle = gr; g.fillRect(-160, -50, 270, 100);
      fur(g, r, w, ['#4b2c18', '#8e5d38', '#b07b4e', '#6b4125', '#d09a68'], 3600, 11, .8);
      volume(g, w, '#1f0f07', '#f2c08a', .85); });
    const m = blob([[101, 0], [98, 12], [88, 15], [80, 8], [80, -8], [88, -15], [98, -12]]); g.fillStyle = '#d9b48c'; g.fill(m); inClip(g, m, () => fur(g, r, [[101, 0], [96, 14], [80, 12], [78, 0]], ['#f0d8b6', '#b98c62'], 160, 5, .6));
    g.fillStyle = '#21130d'; g.fill(blob([[103, 0], [101, 6], [95, 5], [93, 0], [95, -5], [101, -6]])); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(100, -2.4, 1.6, 1.1, 0, 0, TAU); g.fill();
    mirror(g, () => { eye(g, 83, 14, 6, '#7a4a26', { ring: '#e0b98c' }); });
  });
  const leg = legPart(17, 8, ['#5f3b22', '#8e5d38', '#4b2c18'], '#3a2416', 5);
  return { body, w, wave: 16, flex: 1, bart: [93, 9], under: legs(leg, 40, -42, 21, 23) };
};

ART.parder = () => catArt({ seed: 31, cols: ['#c99a5c', '#e2bb7f', '#a87840', '#f0d3a0', '#8b6233'], base: ['#e4bd82', '#c8985a', '#a97a45'], iris: '#9fc06a', tail: 1, pattern(g, r, w) {
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const x = 34 - i * 14 + (k ? 6 : 0), s = k ? 1 : -1, h = halfAt(w, x), y = s * h * (.5 + (i % 2) * .1), R = 10 + r() * 3; if (h < 15) continue; const pts = []; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, q = R * (.8 + r() * .42); pts.push([x + Math.cos(a) * q * .82, y + Math.sin(a) * q]); } const p = blob(pts); g.fillStyle = 'rgba(120,80,40,.5)'; g.fill(p); g.strokeStyle = '#2a1a10'; g.lineWidth = 2.6; g.setLineDash([9 + r() * 6, 4]); g.stroke(p); g.setLineDash([]); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x + r() * 5 - 2, y + r() * 5 - 2, 1.7, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = 40 - i * 13; g.fillStyle = '#2a1a10'; g.fill(ell(x, (i % 2 ? 2.5 : -2.5), 5, 1.9, .1)); }
  for (let i = 0; i < 9; i++) { const x = -86 - i * 13; curve(g, [[x, -12], [x - 4, 0], [x, 12]], 5, '#2a1a10'); }
  mirror(g, () => { for (let i = 0; i < 4; i++) g.fill(ell(70 - i * 6, 5 + i * 3.2, 2.6, 1.4, .5)); });
} });
function muskel(g, xs, xh, y) { mirror(g, () => { for (const [x, a, b] of [[xs, 19, 11], [xh, 21, 12]]) { const q = g.createRadialGradient(x + 3, y, 2, x, y, a); q.addColorStop(0, 'rgba(255,240,205,.3)'); q.addColorStop(.6, 'rgba(255,240,205,.08)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.fill(ell(x, y, a, b + 4)); g.lineCap = 'round'; curve(g, [[x - a * .7, y - b * .5], [x - a * 1.05, y + 2], [x - a * .5, y + b]], 4.5, 'rgba(38,18,8,.2)'); } }); }
function catArt({ seed, cols, base, iris, tail, pattern, tufts, ruff, belly = '#fbeed6', earBack = '#4a2f1c', legCol }) {
  const T = tail ? [[-74, 18], [-90, 9], [-150, 8], [-196, 6], [-204, 0]] : [[-76, 19], [-86, 8], [-104, 6], [-111, 0]];
  const w = [[99, 0], [96, 12], [84, 24], [68, 29], [58, 25], [47, 17], [33, 27], [14, 30], [-14, 25], [-44, 33], [-62, 30], ...T];
  const body = part(tail ? -210 : -118, -56, 112, 56, seed, (g, r) => {
    if (ruff) mirror(g, () => { for (let i = 0; i < 26; i++) taper(g, 74 - r() * 26, 20 + r() * 5, 2.0 + r() * .7, 17, 2.4, cols[(r() * cols.length) | 0]); });
    mirror(g, () => { const e = blob([[70, 15], [72, 33], [60, 41], [48, 33], [50, 16]]); g.fillStyle = earBack; g.fill(e); const f = blob([[68, 18], [68, 30], [60, 35], [54, 30], [55, 19]]); g.fillStyle = '#d8a184'; g.fill(f); for (let i = 0; i < 16; i++) taper(g, 56 + r() * 11, 20 + r() * 5, 1.4 + r() * .5, 11, .7, belly);
      if (tufts) for (let i = 0; i < 7; i++) taper(g, 60 + r() * 4, 37, 1.5 + r() * .5, 15 + r() * 4, 1.4, '#1d1410'); });
    const p = prof(w); g.fillStyle = base[1]; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(99, 0, -110, 0); gr.addColorStop(0, base[0]); gr.addColorStop(.5, base[1]); gr.addColorStop(1, base[2]); g.fillStyle = gr; g.fillRect(-220, -60, 330, 120);
      fur(g, r, w, cols, 3400, 10, .8); pattern(g, r, w);
      fur(g, r, w, cols, 900, 9, .6); volume(g, w, '#2a1508', '#fff0cc', .72); muskel(g, 30, -48, 15); });
    if (!tail) { const q = prof([[-96, 0], [-97, 7], [-107, 6], [-112, 0]]); g.fillStyle = '#1d1410'; g.fill(q); }
    const m = blob([[101, 0], [98, 10], [88, 14], [78, 7], [78, -7], [88, -14], [98, -10]]); g.fillStyle = belly; g.fill(m); inClip(g, m, () => fur(g, r, [[101, 0], [96, 14], [80, 12], [77, 0]], ['#ffffff', mix(cols[0], cols[0], 0)], 140, 5, .5));
    g.fillStyle = '#b9605a'; g.fill(blob([[102, 0], [101, 4.6], [96, 3.6], [94, 0], [96, -3.6], [101, -4.6]])); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(100, -1.6, 1.3, .9, 0, 0, TAU); g.fill();
    mirror(g, () => { eye(g, 82, 14.5, 6.4, iris, { slit: .36 }); curve(g, [[76, 11], [82, 6.5], [90, 11]], 1.2, belly); for (let i = 0; i < 4; i++) { g.fillStyle = '#4b3220'; g.beginPath(); g.arc(93 - i * 2.6, 8 + i, .6, 0, TAU); g.fill(); } });
  });
  const leg = legPart(20, 10, [legCol || base[1], cols[1], cols[2]], base[0], seed + 1);
  return { body, w, wave: tail ? 13 : 6, flex: .8, bart: [92, 9], under: legs(leg, 34, -50, 24, 24) };
}

ART.garnele = () => {
  const w = [[72, 0], [66, 11], [44, 19], [16, 21], [-14, 18], [-44, 13], [-70, 8], [-78, 0]];
  const body = part(-108, -34, 104, 34, 41, (g, r) => {
    mirror(g, () => { const f = blob([[-70, 2], [-84, 8], [-102, 20], [-104, 8], [-88, 0]]); const fg = g.createLinearGradient(-70, 0, -104, 0); fg.addColorStop(0, '#d8303a'); fg.addColorStop(.6, '#ff7d62'); fg.addColorStop(1, '#fff0e6'); g.fillStyle = fg; g.fill(f); curve(g, [[-72, 3], [-98, 13]], 1, 'rgba(120,10,30,.6)'); });
    const c = blob([[-66, 5], [-104, 6], [-106, 0], [-104, -6], [-66, -5]]); g.fillStyle = '#e8453f'; g.fill(c);
    const p = prof(w); g.fillStyle = '#e23b3b'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(74, 0, -78, 0); gr.addColorStop(0, '#ff8763'); gr.addColorStop(.45, '#ea3f42'); gr.addColorStop(1, '#b31f38'); g.fillStyle = gr; g.fillRect(-90, -40, 180, 80);
      g.fillStyle = '#fff3e4'; g.fill(prof([[74, 0], [60, 5], [0, 6], [-78, 3.2], [-80, 0]])); mirror(g, () => { g.fillStyle = '#ffd9a8'; g.fill(blob([[60, 13], [10, 17], [-44, 11], [-44, 9], [10, 14], [58, 10]])); });
      for (let i = 0; i < 6; i++) { const x = 4 - i * 13; curve(g, [[x, -22], [x - 7, 0], [x, 22]], 1.6, 'rgba(110,8,30,.55)'); curve(g, [[x + 2.2, -20], [x - 4.6, 0], [x + 2.2, 20]], 1, 'rgba(255,240,220,.6)'); }
      speck(g, r, w, ['#ffffff', '#ffb39a', '#8c1230'], 200, .3, 1); volume(g, w, '#5a0620', '#ffffff', .75); });
    taper(g, 64, 0, 0, 34, 4, '#ff9d7a'); for (let i = 0; i < 5; i++) taper(g, 72 + i * 5, 0, -.9, 4, 1, '#ffe2cf');
    mirror(g, () => { curve(g, [[62, 9], [72, 13]], 3, '#c22a3c'); eye(g, 74, 13.5, 5.6, '#3c5f8a'); });
  });
  return { body, w, wave: 7, flex: 1, shrimp: 1 };
};
ART.druecker = () => {
  const w = [[96, 0], [90, 8], [66, 22], [30, 34], [-10, 33], [-50, 18], [-78, 9], [-88, 0]];
  const body = part(-128, -50, 104, 50, 51, (g, r) => {
    const t = blob([[-78, 0], [-92, 14], [-122, 28], [-112, 10], [-114, 0], [-112, -10], [-122, -28], [-92, -14]]), tg = g.createLinearGradient(-78, 0, -124, 0); tg.addColorStop(0, '#f2b331'); tg.addColorStop(.7, '#ff8a2a'); tg.addColorStop(1, '#1f5fae'); g.fillStyle = tg; g.fill(t); for (let i = -7; i <= 7; i++) curve(g, [[-82, i], [-118, i * 3.6]], .8, 'rgba(130,52,10,.5)');
    const p = prof(w); g.fillStyle = '#f0a92e'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(98, 0, -88, 0); gr.addColorStop(0, '#ffe07a'); gr.addColorStop(.35, '#f6b335'); gr.addColorStop(.75, '#2f86b8'); gr.addColorStop(1, '#1b4f92'); g.fillStyle = gr; g.fillRect(-130, -50, 240, 100);
      scales(g, w.slice(2), 6.5, ['#ffd261', '#e2922a', '#56b7d6', '#ffe9a0'], r, .55);
      mirror(g, () => { for (let i = 0; i < 3; i++) { curve(g, [[92 - i * 4, 5 + i], [70 - i * 6, 11 + i * 6], [46 - i * 8, 32]], 3, '#1d62b4'); curve(g, [[91 - i * 4, 5 + i], [70 - i * 6, 10 + i * 6], [47 - i * 8, 30]], 1, '#8fe3ff'); } });
      for (let i = 0; i < 4; i++) { const x = -6 - i * 17; g.fillStyle = 'rgba(18,40,96,.55)'; g.fill(blob([[x, -40], [x + 7, 0], [x, 40], [x - 8, 38], [x - 2, 0], [x - 8, -38]])); }
      volume(g, w, '#3a1c08', '#fffbe0', .75); });
    const d = blob([[16, 0], [4, 4.5], [-26, 3.5], [-60, 0], [-26, -3.5], [4, -4.5]]); g.fillStyle = '#1d4f97'; g.fill(d); for (let i = 0; i < 9; i++) curve(g, [[10 - i * 7, 0], [4 - i * 7, 0]], 1.4, '#7fd4f2');
    curve(g, [[94, -5], [99, 0], [94, 5]], 3, '#ff7f5c'); mirror(g, () => eye(g, 52, 21, 6.4, '#f7d44e'));
  });
  const fin = finPart([[-6, 0], [7, 0], [8, 20], [-6, 32], [-20, 24]], ['#f2a32e', '#ffe9a0', 'rgba(150,70,10,.45)'], 9, 3, [-24, -3, 12, 34]);
  return { body, w, wave: 9, flex: .8, under: [{ p: fin, x: 26, y: 29, kind: 'fin', ph: 0, s: 1 }, { p: fin, x: 26, y: -29, kind: 'fin', ph: 0, s: -1 }] };
};
ART.muraene = () => {
  const w = [[104, 0], [101, 9], [88, 16], [66, 18], [40, 19], [0, 19], [-60, 17], [-120, 12], [-170, 5], [-184, 0]];
  const body = part(-192, -34, 112, 34, 61, (g, r) => {
    const f = prof([[52, 0], [40, 25], [-60, 26], [-140, 19], [-184, 8], [-190, 0]]), fg = g.createLinearGradient(50, 0, -190, 0); fg.addColorStop(0, '#6d7a26'); fg.addColorStop(1, '#d9e05a'); g.fillStyle = fg; g.fill(f); inClip(g, f, () => { for (let x = 46; x > -192; x -= 4) mirror(g, () => curve(g, [[x, 10], [x - 9, 28]], .8, 'rgba(40,48,10,.5)')); });
    const p = prof(w); g.fillStyle = '#7f8f2e'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(104, 0, -184, 0); gr.addColorStop(0, '#c9cf5c'); gr.addColorStop(.4, '#8a9a34'); gr.addColorStop(1, '#56671f'); g.fillStyle = gr; g.fillRect(-200, -40, 320, 80);
      for (let i = 0; i < 270; i++) { const x = 100 - r() * 284, h = halfAt(w, x), y = (r() * 2 - 1) * h, R = 1.2 + r() * 3.4, pts = []; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, q = R * (.7 + r() * .6); pts.push([x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q]); } g.globalAlpha = .75; g.fillStyle = r() > .32 ? '#2f3a12' : '#e8ea86'; g.fill(blob(pts)); } g.globalAlpha = 1;
      volume(g, w, '#141a05', '#fbffc0', .85); });
    const d = blob([[56, 0], [40, 3], [-100, 3], [-184, 0], [-100, -3], [40, -3]]); g.fillStyle = 'rgba(216,226,96,.85)'; g.fill(d); for (let x = 48; x > -180; x -= 5) curve(g, [[x, 0], [x - 5, 1.6]], .8, 'rgba(60,72,16,.7)');
    mirror(g, () => { curve(g, [[103, 3], [94, 10], [76, 15]], 1.6, '#2a320c'); eye(g, 86, 11, 5, '#ffcf3f'); g.fillStyle = '#d9d255'; g.fill(ell(103, 4.5, 3, 1.7, .4)); g.fillStyle = '#3a4412'; g.beginPath(); g.arc(50, 14, 2.4, 0, TAU); g.fill(); });
  });
  return { body, w, wave: 26, flex: 1.3, k: 2.1 };
};
ART.manta = () => {
  const w = [[66, 0], [62, 20], [40, 34], [0, 36], [-40, 24], [-62, 9], [-120, 3], [-186, 1.4], [-190, 0]];
  const body = part(-194, -48, 104, 48, 71, (g, r) => {
    mirror(g, () => { const h = blob([[56, 20], [78, 17], [98, 21], [101, 28], [88, 31], [66, 33], [52, 32]]), hg = g.createLinearGradient(56, 0, 100, 0); hg.addColorStop(0, '#22385c'); hg.addColorStop(1, '#111f3a'); g.fillStyle = hg; g.fill(h); curve(g, [[62, 25], [80, 22], [97, 25]], 1.6, 'rgba(150,190,230,.55)'); });
    const p = prof(w); g.fillStyle = '#1d3152'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(66, 0, -190, 0); gr.addColorStop(0, '#3c5f8c'); gr.addColorStop(.3, '#243d66'); gr.addColorStop(1, '#101b33'); g.fillStyle = gr; g.fillRect(-200, -50, 280, 100);
      speck(g, r, w, ['#7fa7cf', '#0c1730', '#a9c9e6'], 700, .3, 1.2); mirror(g, () => { g.fillStyle = 'rgba(222,236,248,.9)'; g.fill(blob([[46, 14], [40, 32], [12, 35], [6, 24], [24, 15]])); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(80,110,150,.5)'; g.beginPath(); g.arc(8 + r() * 38, 14 + r() * 22, .5 + r(), 0, TAU); g.fill(); } });
      volume(g, w, '#040a18', '#b8d8f4', .7); });
    mirror(g, () => eye(g, 56, 31, 5, '#d9c27a')); curve(g, [[64, -14], [68, 0], [64, 14]], 2.4, '#0d1830');
  });
  const wing = part(-66, -10, 62, 112, 72, (g, r) => {
    const p = blob([[44, -4], [46, 18], [28, 56], [-14, 98], [-40, 108], [-34, 80], [-40, 44], [-56, 18], [-52, -4]]), gr = g.createLinearGradient(30, 0, -20, 108); gr.addColorStop(0, '#2b4872'); gr.addColorStop(.55, '#1c3156'); gr.addColorStop(1, '#0c1630'); g.fillStyle = gr; g.fill(p);
    inClip(g, p, () => { for (let i = 0; i < 26; i++) curve(g, [[30 - i * 3, 0], [20 - i * 2.6, 50], [-34, 108]], .7, 'rgba(140,180,220,.17)'); for (let i = 0; i < 380; i++) { g.fillStyle = r() > .5 ? 'rgba(160,195,230,.35)' : 'rgba(6,12,30,.4)'; g.beginPath(); g.arc(-60 + r() * 115, r() * 108, .4 + r() * 1.1, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(222,236,248,.88)'; g.fill(blob([[40, -4], [36, 16], [14, 34], [-6, 30], [2, 10], [14, -4]])); curve(g, [[46, 6], [34, 52], [-20, 104]], 5, 'rgba(120,165,210,.35)'); curve(g, [[-44, 20], [-34, 60], [-36, 104]], 6, 'rgba(4,8,22,.4)'); });
  });
  return { body, w, wave: 9, flex: .7, k: 1.4, under: [{ p: wing, x: 6, y: 24, kind: 'manta', ph: 0, s: 1 }, { p: wing, x: 6, y: -24, kind: 'manta', ph: 0, s: -1 }] };
};

ART.maus = () => {
  const w = [[76, 0], [72, 9], [58, 20], [38, 25], [14, 28], [-20, 35], [-46, 31], [-62, 14], [-68, 0]];
  const body = part(-74, -66, 92, 66, 81, (g, r) => {
    mirror(g, () => { const e = blob([[46, 14], [44, 40], [26, 60], [8, 54], [14, 32], [30, 16]]), eg = g.createLinearGradient(40, 14, 14, 58); eg.addColorStop(0, '#d9a070'); eg.addColorStop(1, '#a9724a'); g.fillStyle = eg; g.fill(e); const i = blob([[41, 20], [38, 40], [24, 53], [15, 48], [20, 33], [32, 21]]); g.fillStyle = '#f4b7a2'; g.fill(i); inClip(g, i, () => { for (let k = 0; k < 7; k++) curve(g, [[38, 20], [30 - k, 36], [40 - k * 5, 58]], .6, 'rgba(180,80,80,.45)'); }); });
    const p = prof(w); g.fillStyle = '#d6a164'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(76, 0, -68, 0); gr.addColorStop(0, '#efc793'); gr.addColorStop(.5, '#d9a566'); gr.addColorStop(1, '#b67e45'); g.fillStyle = gr; g.fillRect(-80, -40, 170, 80); fur(g, r, w, ['#f6dab0', '#c18a50', '#9c6a3a', '#e6b77c', '#fff0d2'], 2800, 9, .8); volume(g, w, '#5a3414', '#fff6dc', .8); });
    mirror(g, () => { g.fillStyle = 'rgba(255,248,232,.85)'; g.fill(blob([[68, 9], [54, 20], [46, 16], [56, 8]])); eye(g, 55, 16.5, 7.4, '#5a321c', { ring: '#fff0d6' }); });
    g.fillStyle = '#e88a86'; g.beginPath(); g.ellipse(77, 0, 3.6, 3.2, 0, 0, TAU); g.fill();
  });
  const leg = legPart(12, 6, ['#c58f56', '#e6b77c', '#9c6a3a'], '#f2c3a4', 5), hind = part(-34, -8, 34, 22, 6, (g, r) => { const p = blob([[-14, -4], [16, -6], [24, 6], [30, 12], [22, 17], [-8, 14], [-22, 6]]); g.fillStyle = '#c99257'; g.fill(p); inClip(g, p, () => { for (let i = 0; i < 80; i++) taper(g, -20 + r() * 40, -4 + r() * 16, 2.8 + r() * .5, 7, .7, ['#e6b77c', '#a5703c'][r() * 2 | 0]); }); g.fillStyle = '#f2c3a4'; g.fill(ell(24, 13, 8, 3.4, .1)); });
  return { body, w, wave: 3, flex: .5, bart: [69, 6], tailLine: { x: -64, len: 150, col: '#c08e5c', w: 4, tuft: 1 }, under: [{ p: leg, x: 40, y: 17, kind: 'leg', ph: 0, s: 1 }, { p: leg, x: 40, y: -17, kind: 'leg', ph: .4, s: -1 }, { p: hind, x: -22, y: 28, kind: 'leg', ph: Math.PI, s: 1 }, { p: hind, x: -22, y: -28, kind: 'leg', ph: Math.PI + .4, s: -1 }] };
};
function birdWing(cols, seed, big = 1) { return part(-92, -10, 46, 118, seed, (g, r) => { for (let i = 10; i >= 0; i--) { const t = i / 10; feather(g, lerp(14, -14, t), lerp(66, 8, t) * big, lerp(2.0, 2.95, t), lerp(66, 60, t) * big, 7.5, cols[0], cols[1], cols[3]); } for (let i = 9; i >= 0; i--) { const t = i / 9; feather(g, lerp(18, -2, t), lerp(60, 4, t) * big, lerp(1.95, 2.9, t), 36 * big, 7, cols[2], mix(cols[2], cols[0], .4), cols[3]); } const p = blob([[22, -4], [26, 20], [26, 46 * big], [18, 70 * big], [8, 64 * big], [6, 30], [-8, 0]]); g.fillStyle = cols[2]; g.fill(p); inClip(g, p, () => { for (let i = 0; i < 150; i++) taper(g, 4 + r() * 24, r() * 70, 2.3 + r() * .5, 9, 1.8, mix(cols[2], r() > .5 ? '#ffffff' : cols[3], .22)); }); }); }
ART.loeffler = () => {
  const w = [[58, 0], [54, 10], [42, 13], [24, 12], [6, 22], [-26, 28], [-56, 18], [-72, 8], [-76, 0]];
  const body = part(-112, -34, 124, 34, 91, (g, r) => {
    for (let i = -3; i <= 3; i++) feather(g, -62, i * 4, Math.PI - i * .11, 46, 6, '#ffd9dd', '#f58fa6', '#8a3050');
    const b = blob([[52, 5], [84, 4], [98, 10], [114, 12], [121, 0], [114, -12], [98, -10], [84, -4], [52, -5]]), bg = g.createLinearGradient(52, 0, 120, 0); bg.addColorStop(0, '#2c2a30'); bg.addColorStop(.6, '#4a474f'); bg.addColorStop(1, '#e0b13c'); g.fillStyle = bg; g.fill(b); inClip(g, b, () => { for (let i = 0; i < 12; i++) curve(g, [[56 + i * 5, -12], [58 + i * 5, 12]], .7, 'rgba(255,255,255,.18)'); curve(g, [[54, 0], [112, 0]], 1.4, 'rgba(255,235,180,.55)'); });
    const p = prof(w); g.fillStyle = '#fbdde0'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(58, 0, -76, 0); gr.addColorStop(0, '#fffaf4'); gr.addColorStop(.4, '#ffe9ea'); gr.addColorStop(1, '#f7a9b8'); g.fillStyle = gr; g.fillRect(-80, -34, 150, 68); fur(g, r, w, ['#ffffff', '#f7c3cb', '#ee93a8', '#fff2ee'], 1300, 13, 1.7); volume(g, w, '#a8506a', '#ffffff', .6); });
    for (let i = 0; i < 9; i++) taper(g, 38, (i - 4) * 1.6, Math.PI + (i - 4) * .1, 24, 1.8, i % 2 ? '#ffffff' : '#f3b2be');
    mirror(g, () => { g.fillStyle = '#f2b03c'; g.fill(ell(52, 7.5, 7, 4)); eye(g, 49, 8.5, 4.7, '#d8322e'); });
  });
  const wing = birdWing(['#f48ea6', '#c8486c', '#ffd3d8', '#8a2f50'], 93);
  return { body, w, wave: 2, flex: .5, bird: { col: '#d8763c', x: -20 }, over: [{ p: wing, x: 10, y: 14, kind: 'wing', ph: 0, s: 1 }, { p: wing, x: 10, y: -14, kind: 'wing', ph: 0, s: -1 }] };
};
ART.karakal = () => catArt({ seed: 101, cols: ['#c4713c', '#de8f55', '#a4572a', '#efb07c', '#7f411f'], base: ['#e8a269', '#c97642', '#a6592c'], iris: '#d8b13c', tail: 0, tufts: 1, earBack: '#2a1a14', pattern(g, r, w) { for (let i = 0; i < 8; i++) curve(g, [[50 - i * 2, 0], [20 - i * 8, 0]], 1.3, 'rgba(90,40,16,.25)'); mirror(g, () => { curve(g, [[90, 9], [82, 6], [72, 7]], 2.2, '#2a1a14'); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(110,52,24,.4)'; g.beginPath(); g.arc(20 - r() * 100, 18 + r() * 14, 1 + r() * 1.2, 0, TAU); g.fill(); } }); } });
ART.oryx = () => {
  const w = [[104, 0], [101, 8], [84, 13], [62, 15], [42, 15], [22, 26], [-20, 33], [-54, 30], [-74, 18], [-82, 0]];
  const body = part(-118, -52, 110, 52, 111, (g, r) => {
    for (let i = 0; i < 60; i++) taper(g, -78, (r() - .5) * 5, Math.PI + (r() - .5) * .35, 28 + r() * 10, 1.2, ['#211813', '#3c2c22', '#0f0b09'][r() * 3 | 0]);
    mirror(g, () => { const e = blob([[62, 12], [58, 34], [46, 42], [44, 28], [50, 13]]); g.fillStyle = '#d9c3a2'; g.fill(e); g.fillStyle = '#6b4a3a'; g.fill(blob([[59, 17], [55, 32], [49, 36], [49, 26], [54, 17]])); });
    const p = prof(w); g.fillStyle = '#d8bf98'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(104, 0, -82, 0); gr.addColorStop(0, '#f2e6d0'); gr.addColorStop(.4, '#dcc39c'); gr.addColorStop(1, '#bb9a70'); g.fillStyle = gr; g.fillRect(-90, -50, 200, 100); fur(g, r, w, ['#f7ecd6', '#c6a87e', '#a98a62', '#e6d2b0'], 3300, 9, .75);
      g.fillStyle = 'rgba(30,20,15,.82)'; g.fill(blob([[48, 3], [20, 4], [-50, 3.4], [-84, 5], [-84, -5], [-50, -3.4], [20, -4], [48, -3]])); mirror(g, () => { g.globalAlpha = .75; g.fill(blob([[16, 27], [-20, 31], [-54, 27], [-54, 34], [-20, 40], [18, 34]])); g.globalAlpha = 1; });
      volume(g, w, '#3b2614', '#fffaf0', .75); });
    g.fillStyle = '#221712'; g.fill(blob([[96, 0], [90, 8], [74, 7], [66, 0], [74, -7], [90, -8]])); mirror(g, () => { g.fillStyle = '#221712'; g.fill(blob([[92, 9], [78, 14], [64, 13], [78, 9]])); eye(g, 77, 13, 5.2, '#8a5a30', { ring: '#f3e6cf' }); }); g.fillStyle = '#fbf3e6'; g.fill(blob([[105, 0], [102, 7], [95, 6], [93, 0], [95, -6], [102, -7]])); g.fillStyle = '#2a1c18'; mirror(g, () => g.fill(ell(102, 3, 1.8, 1.1, .5)));
    mirror(g, () => { taper(g, 66, 6, Math.PI - .24, 150, 4.6, '#17110e', 3); for (let i = 0; i < 17; i++) { const t = i / 26, x = 64 - 146 * t, y = 6 + 36 * t; curve(g, [[x, y - 4 + t * 3], [x - 1.6, y + 4 - t * 3]], 1.5, 'rgba(150,130,112,.75)'); } curve(g, [[62, 5], [0, 19], [-60, 36]], .9, 'rgba(240,225,205,.5)'); });
  });
  const leg = legPart(17, 6.5, ['#e6d5b8', '#fbf3e4', '#bfa27a'], '#241914', 5);
  return { body, w, wave: 3, flex: .5, under: legs(leg, 28, -46, 19, 21) };
};

ART.eidechse = () => {
  const w = [[100, 0], [96, 9], [82, 17], [66, 19], [52, 14], [30, 20], [0, 23], [-30, 19], [-50, 11], [-90, 7], [-150, 2.6], [-170, 0]];
  const body = part(-174, -30, 108, 30, 121, (g, r) => {
    const p = prof(w); g.fillStyle = '#4f8a3a'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(100, 0, -170, 0); gr.addColorStop(0, '#5fb8a0'); gr.addColorStop(.25, '#7cc04a'); gr.addColorStop(.6, '#4c8a38'); gr.addColorStop(1, '#8a6a3a'); g.fillStyle = gr; g.fillRect(-180, -30, 290, 60);
      scales(g, w, 4.6, ['#9be06a', '#3f7a34', '#c5f08a', '#2f6430', '#72c8a8'], r, .6);
      for (let i = 0; i < 14; i++) { const x = 40 - i * 13, h = halfAt(w, x); g.fillStyle = 'rgba(26,48,18,.75)'; g.fill(blob([[x + 5, 0], [x, h * .42], [x - 5, 0], [x, -h * .42]])); mirror(g, () => { g.fillStyle = 'rgba(240,250,190,.8)'; g.beginPath(); g.arc(x - 6, h * .62, 1.7, 0, TAU); g.fill(); g.fillStyle = 'rgba(26,48,18,.55)'; g.fill(ell(x, h * .66, 3.6, 2.3)); }); }
      volume(g, w, '#0e2208', '#f4ffc8', .8); });
    g.strokeStyle = 'rgba(16,54,50,.55)'; g.lineWidth = 1; g.beginPath(); for (const [a, b] of [[88, 0], [76, 6], [76, -6], [66, 0]]) { g.moveTo(a + 6, b); g.lineTo(a, b + 5); g.lineTo(a - 6, b); g.lineTo(a, b - 5); g.closePath(); } g.stroke();
    mirror(g, () => { eye(g, 80, 14, 5.4, '#f0a030', { slit: .6 }); g.fillStyle = '#12322c'; g.beginPath(); g.arc(96, 4, 1.1, 0, TAU); g.fill(); g.fillStyle = '#2c4a2a'; g.fill(ell(62, 16.5, 2.2, 3)); });
  });
  const leg = part(-10, -7, 28, 34, 6, (g, r) => { curve(g, [[0, -2], [-5, 13], [6, 22]], 8.5, '#4d8a3c'); for (let i = 0; i < 5; i++) curve(g, [[5, 21], [10 + i * 2.6, 20 + (i - 1) * 3.4], [17 - Math.abs(i - 1.5) * 1.5, 14 + i * 4.4]], 2, '#79b64f'); for (let i = 0; i < 40; i++) { g.fillStyle = r() > .5 ? 'rgba(200,245,150,.6)' : 'rgba(30,70,24,.5)'; g.beginPath(); g.arc(-6 + r() * 9, r() * 20, .9, 0, TAU); g.fill(); } });
  return { body, w, wave: 20, flex: 1.2, k: 1.7, under: legs(leg, 40, -34, 13, 12) };
};
ART.taucher = () => {
  const w = [[60, 0], [56, 15], [40, 22], [20, 23], [-10, 29], [-44, 23], [-66, 11], [-72, 0]];
  const body = part(-98, -36, 104, 36, 131, (g, r) => {
    for (let i = -3; i <= 3; i++) feather(g, -56, i * 4.4, Math.PI - i * .13, 36, 6, '#20252e', '#0c0e14', '#6b7686');
    const p = prof(w); g.fillStyle = '#1b2029'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(60, 0, -72, 0); gr.addColorStop(0, '#343c4a'); gr.addColorStop(.5, '#1d232e'); gr.addColorStop(1, '#0c0f16'); g.fillStyle = gr; g.fillRect(-80, -36, 150, 72); fur(g, r, w, ['#465163', '#0c0f16', '#2a3240', '#5a6880'], 1400, 11, 1.4); volume(g, w, '#000006', '#8fa4c4', .6); });
    mirror(g, () => { const f = blob([[62, 7], [57, 20], [40, 23], [28, 16], [38, 7]]); g.fillStyle = '#f3efe8'; g.fill(f); inClip(g, f, () => { for (let i = 0; i < 90; i++) taper(g, 28 + r() * 34, 6 + r() * 17, 2.9 + r() * .4, 7, .8, r() > .5 ? '#ffffff' : '#c9c4bd'); }); curve(g, [[50, 15], [38, 18], [28, 16]], 1.6, '#2b303a'); g.fillStyle = '#e2572e'; g.beginPath(); g.arc(50, 15.5, 6.6, 0, TAU); g.fill(); eye(g, 50, 15.5, 4.6, '#6b4a34'); });
    const b = blob([[56, 10], [74, 9.5], [92, 5], [101, 0], [92, -5], [74, -9.5], [56, -10]]), bg = g.createLinearGradient(56, 0, 101, 0); bg.addColorStop(0, '#39506e'); bg.addColorStop(.3, '#4c6a8e'); bg.addColorStop(.34, '#ffd45a'); bg.addColorStop(.44, '#ffc13a'); bg.addColorStop(.48, '#f2602c'); bg.addColorStop(1, '#d8321e'); g.fillStyle = bg; g.fill(b); inClip(g, b, () => { for (const x of [80, 87]) curve(g, [[x, -12], [x + 4, 0], [x, 12]], 1.8, '#ffd45a'); const h = g.createLinearGradient(0, -10, 0, 10); h.addColorStop(0, 'rgba(60,0,0,.45)'); h.addColorStop(.5, 'rgba(255,255,255,.45)'); h.addColorStop(1, 'rgba(60,0,0,.45)'); g.fillStyle = h; g.fillRect(50, -12, 60, 24); });
  });
  const wing = birdWing(['#1a1f29', '#07090d', '#333c4b', '#8494ac'], 133, .86);
  return { body, w, wave: 2, flex: .5, bird: { col: '#f0762e', x: -26 }, over: [{ p: wing, x: 14, y: 16, kind: 'wing', ph: 0, s: 1 }, { p: wing, x: 14, y: -16, kind: 'wing', ph: 0, s: -1 }] };
};
ART.luchs = () => catArt({ seed: 141, cols: ['#b9a58c', '#dccbb2', '#8f7a62', '#efe4d2', '#c79f72'], base: ['#e4d3ba', '#c2a987', '#a18a6e'], iris: '#c9b03e', tail: 0, tufts: 1, ruff: 1, belly: '#ffffff', earBack: '#2a231f', pattern(g, r, w) { for (let i = 0; i < 80; i++) { const x = 44 - r() * 120, h = halfAt(w, x), y = (r() * 2 - 1) * h * .92; g.globalAlpha = .7; g.fillStyle = '#41322a'; g.fill(ell(x, y, 2 + r() * 2.6, 1.4 + r() * 1.4, r())); } g.globalAlpha = 1; mirror(g, () => { for (let i = 0; i < 3; i++) curve(g, [[78 - i * 3, 3 + i * 3], [66, 3 + i * 3.6], [54, 4 + i * 5]], 1.8, '#41322a'); }); } });
ART.steinbock = () => {
  const w = [[98, 0], [95, 10], [80, 17], [62, 18], [44, 19], [22, 33], [-14, 37], [-52, 34], [-72, 20], [-80, 0]];
  const body = part(-94, -70, 108, 70, 151, (g, r) => {
    taper(g, -74, 0, Math.PI, 20, 7, '#2a1f19');
    mirror(g, () => { const e = blob([[64, 14], [60, 34], [48, 40], [48, 24], [54, 14]]); g.fillStyle = '#8b7460'; g.fill(e); g.fillStyle = '#d8b49a'; g.fill(blob([[61, 18], [57, 32], [52, 34], [52, 24], [56, 18]])); });
    const p = prof(w); g.fillStyle = '#7d6a5a'; g.fill(p);
    inClip(g, p, () => { const gr = g.createLinearGradient(98, 0, -80, 0); gr.addColorStop(0, '#a8917a'); gr.addColorStop(.4, '#85705d'); gr.addColorStop(1, '#5a493d'); g.fillStyle = gr; g.fillRect(-90, -60, 200, 120); fur(g, r, w, ['#a99480', '#5c4b3f', '#c8b49c', '#3f332b', '#8b7663'], 4200, 12, .95); g.globalAlpha = .6; g.fillStyle = '#2f241e'; g.fill(blob([[40, 4], [-70, 5], [-84, 0], [-70, -5], [40, -4]])); g.globalAlpha = 1; volume(g, w, '#1a100a', '#fff0d8', .75); });
    const m = blob([[100, 0], [97, 9], [86, 11], [78, 0], [86, -11], [97, -9]]); g.fillStyle = '#d6c2aa'; g.fill(m); inClip(g, m, () => fur(g, r, [[100, 0], [95, 11], [80, 9], [77, 0]], ['#efe0ca', '#a08a74'], 120, 5, .6)); g.fillStyle = '#2a1c18'; mirror(g, () => { g.fill(ell(97, 3.4, 2.1, 1.3, .5)); eye(g, 78, 16, 5.4, '#d59a3a', { slit: .34 }); });
    mirror(g, () => { const c = [[70, 7], [58, 20], [34, 40], [2, 53], [-34, 52], [-60, 42]], P = i => { const k = Math.min(4.999, i * 5), a = k | 0, t = k - a, q = [c[Math.max(0, a - 1)], c[a], c[a + 1], c[Math.min(5, a + 2)]]; return [0, 1].map(j => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * t + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * t * t + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * t ** 3)); };
      for (let i = 100; i >= 0; i--) { const t = i / 100, [x, y] = P(t), R = lerp(10, 2.4, t), gr = g.createRadialGradient(x + R * .2, y - R * .35, R * .1, x, y, R); gr.addColorStop(0, '#d8bd92'); gr.addColorStop(.6, '#8d6c49'); gr.addColorStop(1, '#4a3322'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }
      for (let i = 1; i < 15; i++) { const t = i / 16, [x, y] = P(t), [x2, y2] = P(t + .02), R = lerp(10.6, 3, t), a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2; curve(g, [[x + Math.cos(a) * R, y + Math.sin(a) * R], [x - Math.cos(a) * R, y - Math.sin(a) * R]], 2.5, '#3a2718'); curve(g, [[x + 1.5 + Math.cos(a) * R * .8, y + Math.sin(a) * R * .8], [x + 1.5 - Math.cos(a) * R * .8, y - Math.sin(a) * R * .8]], 1, 'rgba(245,220,175,.7)'); } });
  });
  const leg = legPart(18, 8, ['#6b5748', '#8b7663', '#4a3a30'], '#1f1712', 5);
  return { body, w, wave: 3, flex: .5, under: legs(leg, 26, -44, 24, 24) };
};

// Spielwerte. geh: L Land, W Wasser, B beides, F fliegt. hit: Kopf, Körper, Schwachstelle in Einheiten [x, Radius]
const WELT = [
  { id: 'mangrove', name: 'Mangrove', farbe: '#5fae4a', info: 'Dichter Wald, viele Verstecke. Leicht.', tiere: ['krabbe', 'springer', 'otter', 'parder'] },
  { id: 'klippen', name: 'Klippen', farbe: '#a77bc0', info: 'Heide und Felsen, gute Sicht. Mittel.', tiere: ['eidechse', 'taucher', 'luchs', 'steinbock'] },
  { id: 'riff', name: 'Riff', farbe: '#25b3c4', info: 'Korallen, immer Wasser. Leicht.', tiere: ['garnele', 'druecker', 'muraene', 'manta'] },
  { id: 'salz', name: 'Salzpfanne', farbe: '#e79a6b', info: 'Weit und offen, viel Futter. Schwer.', tiere: ['maus', 'loeffler', 'karakal', 'oryx'] }];
const RANG = [null, { len: 62, hp: 60, v: 196, xp: 0, sicht: 600 }, { len: 88, hp: 95, v: 190, xp: 150, sicht: 690 }, { len: 118, hp: 145, v: 184, xp: 600, sicht: 800 }, { len: 158, hp: 220, v: 176, xp: 1700, sicht: 930 }];
const T = {
  krabbe: { name: 'Winkerkrabbe', geh: 'B', f: 'Winken', art: 'kegel', cd: 6, txt: 'Schwingt die große Schere. Wer davorsteht, läuft kurz falsch herum.', hit: [[52, 30], [[0, 52]], [-36, 32]] },
  springer: { name: 'Schlammspringer', geh: 'B', f: 'Hüpfer', art: 'sprung', cd: 4, txt: 'Weiter Sprung über Tiere und Steine.', hit: [[74, 28], [[24, 27], [-20, 20]], [-76, 28]] },
  otter: { name: 'Fischotter', geh: 'B', f: 'Rolle', art: 'rolle', cd: 5, txt: 'Schnelle Rolle. Dabei trifft dich niemand.', hit: [[80, 25], [[24, 30], [-26, 33]], [-78, 26]] },
  parder: { name: 'Nebelparder', geh: 'L', f: 'Ansprung', art: 'griff', cd: 8, txt: 'Springt vor und hält das erste Ziel fest.', hit: [[78, 28], [[20, 32], [-34, 34]], [-84, 27]] },
  garnele: { name: 'Putzergarnele', geh: 'W', f: 'Putzen', art: 'heilen', cd: 9, txt: 'Heilt dich. Jäger lassen dich 4 Sekunden in Ruhe.', hit: [[62, 22], [[14, 24], [-28, 20]], [-72, 24]] },
  druecker: { name: 'Drückerfisch', geh: 'W', f: 'Verkeilen', art: 'schild', cd: 8, txt: 'Stellt die Stacheln auf. Kaum Schaden für 2,5 Sekunden.', hit: [[74, 25], [[16, 35], [-28, 26]], [-86, 26]] },
  muraene: { name: 'Muräne', geh: 'W', f: 'Hinterhalt', art: 'stoss', cd: 5, txt: 'Blitzschneller Biss geradeaus.', hit: [[88, 20], [[40, 22], [-10, 22], [-64, 20]], [-126, 24]] },
  manta: { name: 'Manta', geh: 'W', f: 'Wendeschlag', art: 'ring', cd: 7, txt: 'Dreht sich und stößt alles ringsum weg.', hit: [[70, 32], [[8, 44], [-6, 40, 62], [-6, 40, -62]], [-62, 30]] },
  maus: { name: 'Springmaus', geh: 'L', f: 'Hakenschlag', art: 'haken', cd: 3.5, txt: 'Blitzschnelle Wende zum Zeiger.', hit: [[56, 26], [[0, 34]], [-48, 30]] },
  loeffler: { name: 'Löffler', geh: 'F', f: 'Seihen', art: 'sammeln', cd: 6, txt: 'Zieht alles Futter vor dir heran.', hit: [[60, 24], [[-6, 30]], [-66, 27]] },
  karakal: { name: 'Karakal', geh: 'L', f: 'Hochsprung', art: 'sprung', cd: 6, txt: 'Hoher Sprung. Die Landung trifft alles darunter.', dmg: 1, hit: [[78, 28], [[20, 32], [-34, 34]], [-84, 27]] },
  oryx: { name: 'Oryx', geh: 'L', f: 'Hornfront', art: 'schild', cd: 8, txt: 'Senkt die Hörner. Wer dich beißt, verletzt sich.', hit: [[82, 25], [[20, 29], [-34, 34]], [-80, 27]] },
  eidechse: { name: 'Felseidechse', geh: 'L', f: 'Schwanz abwerfen', art: 'koeder', cd: 9, txt: 'Lässt den Schwanz zurück und wird kurz unsichtbar.', hit: [[80, 21], [[34, 22], [-8, 23]], [-66, 22]] },
  taucher: { name: 'Papageitaucher', geh: 'F', f: 'Sturzflug', art: 'stoss', cd: 6, txt: 'Schießt nach vorn und trifft mit dem Schnabel.', hit: [[64, 24], [[0, 32]], [-60, 27]] },
  luchs: { name: 'Luchs', geh: 'L', f: 'Lauern', art: 'lauern', cd: 9, txt: 'Fast unsichtbar für 4 Sekunden. Erster Biss doppelt so stark.', hit: [[78, 28], [[20, 32], [-34, 34]], [-84, 27]] },
  steinbock: { name: 'Steinbock', geh: 'L', f: 'Kopfstoß', art: 'stoss', cd: 6, txt: 'Rammt mit den Hörnern und stößt weit weg.', kick: 1, hit: [[78, 27], [[18, 36], [-34, 38]], [-76, 28]] },
};
WELT.forEach((w, i) => w.tiere.forEach((k, r) => { T[k].id = k; T[k].welt = i; T[k].rang = r + 1; }));
