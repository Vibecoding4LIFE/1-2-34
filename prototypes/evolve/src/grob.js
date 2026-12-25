// Grober Grundbaustein: jedes Tier ein Kreis mit zwei bis drei klaren Merkmalen, Umgebung aus einfachen Formen.
// Überschreibt ART (vor dem Export) sowie die Bilder in DEKO und FUTTER (nach weltBauen).
const grobeWelt = (() => {
const K = (g, x, y, r, c, ry = r, rot = 0) => { g.fillStyle = c; g.fill(ell(x, y, r, ry, rot)); };
const V = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
const L = (g, pts, b, c) => curve(g, pts, b, c);
const GR = 64; // Radius des Tierkreises
const grobAugen = (g, x = 34, y = 26, r = 13) => mirror(g, () => { K(g, x, y, r, '#ffffff'); K(g, x + 4, y, r * .62, '#111111'); });
function grob(id, ink, farbe, { hinten, muster, vorn, auge = [], under = [], over = [], box = [-150, -110, 130, 110] }) {
  ART[id] = () => ({ ink, wave: 0, flex: 0, w: [[GR, 0], [0, GR], [-GR, 0]], under, over,
    body: part(...box, 1, g => { hinten && hinten(g); K(g, 0, 0, GR, farbe); muster && inClip(g, ell(0, 0, GR), () => muster(g)); vorn && vorn(g); grobAugen(g, ...auge); }) });
}
const fuss = c => { const p = part(-16, -16, 16, 16, 1, g => K(g, 0, 0, 13, c)); return beine(p, 34, -34, 54, 54); };
const seiten = (p, x, y, kind, a = 0) => [1, -1].map(s => ({ p, x, y: y * s, kind, ph: 0, s, a }));
const flossen = c => seiten(part(-26, -6, 18, 44, 1, g => V(g, [[-10, 0], [12, 0], [-18, 38]], c)), 4, 54, 'fin');
const schwanzflosse = c => g => V(g, [[-50, 0], [-108, 38], [-94, 0], [-108, -38]], c);
const flecken = (g, c, r = 8) => mirror(g, () => { for (const [x, y] of [[-8, 18], [-34, 14], [-20, 42], [8, 46], [-48, 34]]) K(g, x, y, r, c); });
const spitzohr = (g, c, i) => mirror(g, () => { V(g, [[34, 44], [-2, 54], [14, 96]], c); if (i) V(g, [[25, 74], [5, 76], [14, 100]], i); });
const fluegel = c => seiten(part(-64, -10, 26, 66, 1, g => K(g, -16, 26, 44, c, 24, -.35)), 6, 44, 'wing');

// Mangrove
grob('krabbe', '#5e1435', '#e0406f', { auge: [44, 20, 13],
  under: [18, -4, -26].flatMap((x, i) => seiten(part(-10, -6, 12, 40, 1, g => L(g, [[0, 0], [2, 34]], 11, '#b52a56')), x, 54, 'glied', -.35 + i * .4)),
  over: [[1, 27], [-1, 19]].map(([s, r]) => ({ p: part(-12, -34, 66, 34, 1, g => { L(g, [[0, 0], [30, 0]], 13, '#b52a56'); K(g, 36, 0, r, '#ff9a3c'); V(g, [[38, 0], [70, -11], [70, 11]], '#5e1435'); }), x: 36, y: 50 * s, kind: 'claw', ph: s > 0 ? 0 : 1, s, a: .1 })) });
grob('springer', '#1f443b', '#4fae90', { hinten: schwanzflosse('#2f8f88'), muster: g => K(g, -14, 0, 36, '#ff9a3c', 9), under: flossen('#2f8f88'), auge: [42, 36, 17] });
grob('otter', '#3a2010', '#8d5631', { hinten: g => { V(g, [[-44, 24], [-138, 0], [-44, -24]], '#6b3f22'); mirror(g, () => K(g, 24, 58, 13, '#6b3f22')); }, muster: g => K(g, 58, 0, 28, '#f0d3a8', 32), vorn: g => K(g, 60, 0, 8, '#2a1810'), under: fuss('#6b3f22') });
grob('parder', '#4c2f14', '#e0a955', { hinten: g => { L(g, [[-50, 0], [-138, 0]], 20, '#e0a955'); for (const x of [-84, -108, -134]) L(g, [[x, -8], [x, 8]], 10, '#5a3a1e'); mirror(g, () => K(g, 24, 58, 16, '#5a3a1e')); }, muster: g => { flecken(g, '#5a3a1e', 10); flecken(g, '#c48c49', 5); K(g, 62, 0, 20, '#fff0d2', 22); }, vorn: g => K(g, 62, 0, 7, '#3a2010'), under: fuss('#e0a955') });
// Klippen
grob('eidechse', '#1f4a1c', '#5cb84a', { hinten: g => V(g, [[-40, 32], [-148, 0], [-40, -32]], '#3f8f36'), muster: g => { V(g, [[22, -70], [22, 70], [80, 70], [80, -70]], '#43c0c0'); for (const x of [6, -18, -42]) K(g, x, 0, 8, '#2f7028'); }, under: fuss('#3f8f36') });
grob('taucher', '#0c0f14', '#2d3440', { hinten: g => V(g, [[-46, 24], [-96, 20], [-96, -20], [-46, -24]], '#1b2028'), muster: g => K(g, 48, 0, 32, '#ffffff', 46), vorn: g => { V(g, [[54, 19], [110, 0], [54, -19]], '#ff7a2e'); V(g, [[70, 14], [80, 10], [80, -10], [70, -14]], '#ffd34d'); }, under: [], over: fluegel('#1b2028'), auge: [38, 28, 11] });
grob('luchs', '#4a3f36', '#cbbda9', { hinten: g => { L(g, [[-54, 0], [-84, 0]], 24, '#1e1816'); spitzohr(g, '#a99a86', '#1e1816'); }, muster: g => { flecken(g, '#6b5c4f', 7); K(g, 62, 0, 22, '#ffffff', 40); }, vorn: g => K(g, 62, 0, 7, '#4a2a26'), under: fuss('#a99a86') });
grob('steinbock', '#33241a', '#8a6b55', { hinten: g => mirror(g, () => K(g, 34, 62, 15, '#6d5241', 8, 1)), muster: g => K(g, 60, 0, 22, '#d9c4ae', 24), vorn: g => { K(g, 64, 0, 7, '#33241a'); mirror(g, () => { L(g, [[24, 10], [-20, 14], [-62, 66]], 19, '#33241a'); L(g, [[24, 10], [-20, 14], [-62, 66]], 14, '#e3c78f'); }); }, under: fuss('#6d5241'), auge: [38, 30, 12] });
// Riff
grob('garnele', '#6e101e', '#ea4a43', { hinten: g => { schwanzflosse('#ff9478')(g); mirror(g, () => L(g, [[50, 14], [118, 20], [92, 88]], 6, '#ff9478')); }, muster: g => { K(g, 0, 0, 70, '#ffffff', 11); for (const x of [-10, -34]) L(g, [[x, -64], [x, 64]], 7, '#b5242f'); }, under: [14, -8, -30].flatMap(x => seiten(part(-8, -6, 10, 26, 1, g => L(g, [[0, 0], [0, 20]], 7, '#ff9478')), x, 54, 'glied', .1)) });
grob('druecker', '#5a3408', '#ffc53d', { hinten: schwanzflosse('#ff9a3c'), muster: g => { V(g, [[2, -70], [2, 70], [-70, 70], [-70, -70]], '#2f86d0'); }, vorn: g => K(g, 60, 0, 9, '#ff7a6b', 13), under: flossen('#ff9a3c') });
grob('muraene', '#3c4410', '#b9cc3f', { hinten: g => { L(g, [[-30, 0], [-140, 0]], 46, '#b9cc3f'); for (const x of [-78, -104, -130]) K(g, x, x % 4 ? 9 : -9, 8, '#5f6e1c'); }, muster: g => flecken(g, '#5f6e1c', 9), auge: [42, 26, 11], box: [-180, -110, 130, 110] });
grob('manta', '#0f1c40', '#2f56a8', { hinten: g => { L(g, [[-50, 0], [-140, 0]], 8, '#1f3b78'); mirror(g, () => { V(g, [[40, 40], [-44, 36], [-40, 124]], '#1f3b78'); L(g, [[50, 26], [92, 20]], 16, '#1f3b78'); }); }, muster: g => mirror(g, () => K(g, 0, 26, 22, '#ffffff', 10, .5)), auge: [42, 34, 11], box: [-150, -132, 130, 132] });
// Salzpfanne
grob('maus', '#5c3b17', '#e2b46c', { hinten: g => { L(g, [[-50, 0], [-128, 0]], 8, '#c08f4a'); K(g, -130, 0, 15, '#5c3b17', 11); mirror(g, () => { K(g, 18, 66, 32, '#c08f4a'); K(g, 20, 66, 20, '#f7a8a8'); }); }, vorn: g => K(g, 63, 0, 8, '#f27a8c'), under: fuss('#c08f4a') });
grob('loeffler', '#7a2647', '#f58fb4', { hinten: g => V(g, [[-46, 24], [-96, 20], [-96, -20], [-46, -24]], '#d95f8c'), muster: g => K(g, 50, 0, 30, '#ffffff', 44), vorn: g => { L(g, [[56, 0], [98, 0]], 14, '#4a4a58'); K(g, 106, 0, 18, '#ffcc3d'); }, over: fluegel('#d95f8c'), auge: [38, 28, 11], box: [-150, -110, 136, 110] });
grob('karakal', '#5a2a12', '#e0803f', { hinten: g => { L(g, [[-54, 0], [-100, 0]], 20, '#b95f2a'); spitzohr(g, '#1c1210'); }, muster: g => K(g, 62, 0, 22, '#fff1dd', 34), vorn: g => K(g, 62, 0, 7, '#1c1210'), under: fuss('#b95f2a') });
grob('oryx', '#33271c', '#dcc79a', { hinten: g => { L(g, [[-54, 0], [-96, 0]], 9, '#33271c'); K(g, -102, 0, 15, '#33271c', 11); mirror(g, () => K(g, 34, 62, 16, '#bfa877', 9, 1)); }, muster: g => { K(g, 58, 0, 34, '#ffffff', 50); L(g, [[74, 0], [30, 0]], 20, '#33271c'); }, vorn: g => mirror(g, () => { L(g, [[24, 12], [-84, 40]], 11, '#33271c'); }), under: fuss('#bfa877'), auge: [36, 32, 12] });

// Umgebung: eine Form und höchstens zwei Farben je Sache, mit dunkler Kontur
return () => {
  const neu = (k, ink, fn) => { const D = DEKO[k]; D.p = outlined(part(-D.R, -D.R, D.R, D.R, 1, fn, 1.5), k === 'blume' ? 1.5 : 4, ink); };
  const stern = (g, n, r, i, c, w = 0) => V(g, Array.from({ length: n * 2 }, (_, k) => { const a = k / (n * 2) * TAU + w, q = k % 2 ? i : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), c);
  const strahlen = (g, n, r, b, c, kopf) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; L(g, [[0, 0], [x, y]], b, c); if (kopf) K(g, x, y, b * .8, kopf); } };
  const wolke = (g, R, n, c, h) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; K(g, Math.cos(a) * R * .68, Math.sin(a) * R * .68, R * .34, c); } K(g, 0, 0, R * .75, c); K(g, -R * .12, -R * .14, R * .48, h); };
  const stein = (g, c, h) => { V(g, [[50, -8], [34, 38], [-14, 48], [-50, 22], [-44, -28], [-4, -50], [36, -38]], c); V(g, [[22, -18], [8, 10], [-26, 8], [-30, -18], [-4, -36]], h); };
  neu('baum0', '#1e3a17', g => wolke(g, 122, 9, '#3f7d2c', '#5b9e40')); neu('baum1', '#123524', g => wolke(g, 122, 9, '#22673a', '#38884f'));
  neu('kiefer', '#0e2a1e', g => { stern(g, 9, 98, 66, '#1f5a40'); stern(g, 9, 56, 38, '#37805c', .3); });
  neu('farn', '#1e4a17', g => stern(g, 7, 52, 20, '#2f8f35')); neu('schilf', '#4a4a16', g => stern(g, 10, 47, 16, '#b5b03c'));
  neu('heide', '#3c2a52', g => { K(g, 0, 0, 40, '#8d5fb8'); for (let i = 0; i < 5; i++) K(g, Math.cos(i * 1.257) * 21, Math.sin(i * 1.257) * 21, 8, '#dcaef0'); });
  neu('fels0', '#3a3c40', g => stein(g, '#8c9096', '#b4b8bd')); neu('fels1', '#4a4036', g => stein(g, '#9a8b78', '#c0b19c')); neu('fels2', '#34363f', g => stein(g, '#7b7f8c', '#a4a9b6'));
  neu('hirn', '#6b3410', g => { K(g, 0, 0, 40, '#e8893a'); g.strokeStyle = '#a85a1c'; g.lineWidth = 6; g.stroke(ell(0, 0, 22)); });
  neu('geweih', '#5e1b3a', g => strahlen(g, 8, 44, 11, '#e0598a', '#ffb3cc')); neu('blau', '#23265e', g => strahlen(g, 8, 44, 11, '#6d74d6', '#b9c8ff'));
  neu('tang', '#0b3a28', g => stern(g, 6, 50, 15, '#23a05a')); neu('anemone', '#0d4744', g => { strahlen(g, 9, 27, 9, '#2fc4b2'); K(g, 0, 0, 12, '#ff8fc0'); });
  neu('kristall', '#8a5a55', g => { stern(g, 6, 50, 26, '#ffd9d2'); stern(g, 6, 24, 12, '#ffffff'); });
  neu('dorn', '#4a3a20', g => stern(g, 13, 48, 28, '#a99a4e')); neu('blume', '#8a6a20', g => { for (let i = 0; i < 5; i++) K(g, Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 6, '#ffffff'); K(g, 0, 0, 5, '#ffc53d'); });
  const f = (k, fn) => { FUTTER[k].p = outlined(part(-22, -22, 22, 22, 1, fn, 2), 2.5, '#2a1a14'); };
  f('beere', g => K(g, 0, 0, 10, '#e02b55')); f('plankton', g => K(g, 0, 0, 9, '#5ff0d8')); f('samen', g => K(g, 0, 0, 10, '#ffd257', 6, .6));
  f('muschel', g => V(g, [[-14, -4], [-7, -12], [7, -12], [14, -4], [0, 12]], '#ffa8b8')); f('wurm', g => L(g, [[-12, 6], [0, -14], [12, 6]], 8, '#e0705a'));
  f('frucht', g => { K(g, 0, 0, 14, '#ff9a1f'); K(g, 0, -12, 7, '#3f8f2c', 4); }); f('perle', g => { K(g, 0, 0, 14, '#ffffff'); K(g, 0, 0, 8, '#9fe8ff'); });
  f('fleisch', g => { L(g, [[0, 0], [15, 0]], 7, '#ffffff'); K(g, -4, 0, 11, '#d0392f'); });
};
})();
