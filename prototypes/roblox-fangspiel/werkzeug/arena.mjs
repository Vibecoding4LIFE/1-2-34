// Beschreibt die Arena nach der Bildvorlage und schreibt arena.model.json für Rojo.
// Achsen: +z = vorne (oranger Balkon), +x = rechts (grüner Balkon), Boden bei y = 0, Einheit Studs.
import { writeFileSync } from 'node:fs'

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const F = {
  asphalt: '#2b3040', insel: '#6f7686', wand: '#5b6478', wandHell: '#8791a6', dunkel: '#333a4c', rahmen: '#c3cad8',
  gitter: '#454c5e', pink: '#ff6fe6', cyan: '#54d4ff', orange: '#ff9d2e', gruen: '#3dffb0', gelb: '#ffd23e',
  weiss: '#f4f6fa', rot: '#e8452f', glas: '#2f9be0', lila: '#a45bff', stamm: '#8a6a4a', blatt: '#3fbf4a',
}
const teile = []
const punkte = []
const rad = Math.PI / 180

// Drehung als 3x3 (zeilenweise): erst Y, dann X, dann Z
function drehung(y = 0, x = 0, z = 0) {
  const [a, b, c] = [y * rad, x * rad, z * rad]
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]
  return [
    ca * cc + sa * sb * sc, -ca * sc + sa * sb * cc, sa * cb,
    cb * sc, cb * cc, -sb,
    -sa * cc + ca * sb * sc, sa * sc + ca * sb * cc, ca * cb,
  ]
}
const mal = (r, v) => [0, 3, 6].map((i) => r[i] * v[0] + r[i + 1] * v[1] + r[i + 2] * v[2])

function teil(name, pos, size, farbe, o = {}) {
  const t = {
    name, pos, size, farbe, r: o.r ?? drehung(o.y, o.x, o.z), klasse: o.klasse ?? 'Part', form: o.form,
    material: o.material ?? 'SmoothPlastic', transp: o.transp ?? 0, fest: o.fest ?? true, text: o.text, kinder: o.kinder,
  }
  teile.push(t)
  return t
}
const deko = (n, p, s, f, o = {}) => teil(n, p, s, f, { fest: false, ...o })
const neon = (n, p, s, f, o = {}) => deko(n, p, s, f, { material: 'Neon', ...o })
// Kinder in lokalen Koordinaten eines gedrehten Bezugspunkts
const lokal = (pos, yaw) => (v) => mal(drehung(yaw), v).map((q, i) => q + pos[i])

// ---------- Bausteine ----------
function kiste(x, z, s, farbe, y = 0, yaw = 0) {
  const L = lokal([x, y + s / 2, z], yaw)
  const leucht = farbe !== 'grau'
  teil('Kiste', L([0, 0, 0]), [s, s, s], leucht ? F[farbe] : F.gitter, {
    y: yaw, material: leucht ? 'Neon' : 'DiamondPlate', transp: leucht ? 0.15 : 0 })
  const k = 0.7, h = s / 2
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    deko('Kante', L([a * h, 0, b * h]), [k, s + k, k], F.rahmen, { y: yaw, material: 'Metal' })
    deko('Kante', L([0, a * h, b * h]), [s, k, k], F.rahmen, { y: yaw, material: 'Metal' })
    deko('Kante', L([a * h, b * h, 0]), [k, k, s], F.rahmen, { y: yaw, material: 'Metal' })
  }
  for (let i = 0; i < 4; i++) {
    const w = yaw + i * 90
    const M = lokal([x, y + s / 2, z], w)
    // Dreieck aus Gitter vor der Leuchtfläche, wie in der Vorlage
    if (leucht) deko('Gitter', M([h + 0.05, 0, 0]), [0.12, s, s], F.gitter, { y: w, klasse: 'WedgePart', material: 'DiamondPlate' })
    deko('Strebe', M([h + 0.1, 0, 0]), [0.35, s * 1.36, 0.6], F.rahmen, { r: drehung(w, 45), material: 'Metal' })
  }
}
function insel(x, z, b, t, yaw = 0) {
  teil('Insel', [x, 0.2, z], [b, 0.4, t], F.insel, { y: yaw, material: 'Concrete' })
  const L = lokal([x, 0.32, z], yaw)
  for (const a of [-1, 1]) {
    neon('Rand', L([0, 0, (a * t) / 2]), [b + 0.4, 0.3, 0.35], F.gelb, { y: yaw })
    neon('Rand', L([(a * b) / 2, 0, 0]), [0.35, 0.3, t], F.gelb, { y: yaw })
  }
}
function mauer(x, z, l, yaw = 0, h = 6) {
  const L = lokal([x, 0, z], yaw)
  teil('Mauer', L([0, h / 2, 0]), [l, h, 1.4], F.wandHell, { y: yaw, material: 'Concrete' })
  for (const a of [-1, 1]) deko('Pfosten', L([(a * l) / 2, h / 2 + 0.3, 0]), [1.4, h + 0.6, 2], F.rahmen, { y: yaw, material: 'Metal' })
}
// Zaun mit Spalt unten: nur im Slide passt man durch
function slideTor(x, z, l, yaw = 0) {
  const L = lokal([x, 0, z], yaw)
  teil('SlideTor', L([0, 6.8, 0]), [l, 6.6, 1.4], F.wandHell, { y: yaw, material: 'Concrete' })
  neon('SlideKante', L([0, 3.6, 0]), [l, 0.25, 1.6], F.cyan, { y: yaw })
  for (const a of [-1, 1]) teil('Pfosten', L([a * (l / 2 + 0.7), 5.05, 0]), [1.4, 10.1, 2], F.rahmen, { y: yaw, material: 'Metal' })
}
function fass(x, z, y = 0) {
  teil('Fass', [x, y + 1.6, z], [3.2, 2.4, 2.4], F.rot, { z: 90, form: 'Cylinder' })
  deko('FassRing', [x, y + 1.6, z], [0.4, 2.55, 2.55], F.weiss, { z: 90, form: 'Cylinder' })
}
// Rampe von (x,z) unten in Richtung yaw (lokal +z) nach oben
function rampe(x, z, breite, laenge, hoehe, yaw, farbe = F.wand) {
  const L = lokal([x, 0, z], yaw)
  teil('Rampe', L([0, hoehe / 2, laenge / 2]), [breite, hoehe, laenge], farbe, { y: yaw, klasse: 'WedgePart', material: 'Concrete' })
}
function balkon(yaw, farbe) {
  const L = lokal([0, 0, 0], yaw)
  teil('Balkon', L([0, 4.5, 70]), [36, 9, 16], F.wand, { y: yaw, material: 'Concrete' })
  for (const s of [-1, 1]) {
    const fuss = L([s * 35, 0, 66])
    rampe(fuss[0], fuss[2], 8, 17, 9, yaw - s * 90)
  }
  // Leuchtschild vorn, man kann hindurchspringen
  neon('Schild', L([0, 11.5, 62.2]), [36, 5, 0.3], farbe, { y: yaw, transp: 0.55 })
  neon('SchildKante', L([0, 14, 62.2]), [36, 0.25, 0.45], farbe, { y: yaw })
  neon('SchildKante', L([0, 9.1, 62.2]), [36, 0.25, 0.45], farbe, { y: yaw })
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1])
    neon('Pfeil', L([i * 7, 11.5 + s * 0.75, 62.2]), [2.6, 0.7, 0.4], farbe, { y: yaw, z: -s * 40, transp: 0.15 })
}
const strich = (x, z, b, t, yaw = 0) => deko('Markierung', [x, 0.03, z], [b, 0.06, t], F.weiss, { y: yaw })
function zebra(x, z, yaw, n = 4) {
  const L = lokal([x, 0, z], yaw)
  for (let i = 0; i < n; i++) { const p = L([(i - (n - 1) / 2) * 3, 0, 0]); strich(p[0], p[2], 1.6, 7, yaw) }
}
function bodenPfeil(x, z, yaw) {
  const L = lokal([x, 0, z], yaw)
  strich(...[0, 2].map((i) => L([0, 0, 0])[i]), 1, 6, yaw)
  for (const s of [-1, 1]) { const p = L([s * 0.9, 0, -2.6]); strich(p[0], p[2], 0.9, 3, yaw + s * 40) }
}

// ---------- Boden und Außenwand (Achteck) ----------
const A = 78, SEITE = 2 * A * Math.tan(22.5 * rad)
teil('Boden', [0, -1, 0], [260, 2, 260], F.asphalt, { material: 'Asphalt' })
const bunt = ['#ff4d4d', '#ffb02e', '#ffe14d', '#4de06a', '#3fc7ff', '#8a5bff', '#ff5fd0']
let zufall = 7
const zz = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647

for (let k = 0; k < 8; k++) {
  const w = k * 45
  const L = lokal([0, 0, 0], w)
  teil('Wand', L([0, 7, A + 2]), [SEITE + 2, 14, 4], F.wand, { y: w, material: 'Concrete' })
  deko('Sockel', L([0, 1, A - 0.1]), [SEITE, 2, 0.4], F.dunkel, { y: w })
  for (const s of [-1, 0, 1]) deko('Fuge', L([s * 20, 7, A - 0.05]), [0.5, 14, 0.3], F.dunkel, { y: w })
  neon('Lichtband', L([0, 14.3, A + 0.4]), [SEITE + 1, 0.6, 0.6], [F.orange, F.gruen, F.gruen, F.cyan, F.lila, F.lila, F.cyan, F.orange][k], { y: w })
  teil('Grenze', L([0, 54, A + 1]), [SEITE + 4, 80, 2], F.weiss, { y: w, transp: 1 })
  // Tribüne mit bunten Zuschauern
  for (let s = 0; s < 4; s++) {
    const y = 13 + s * 4, z = A + 8 + s * 7, b = SEITE + 2 + s * 5
    deko('Stufe', L([0, y / 2 + 2, z]), [b, y + 4, 7], s % 2 ? F.dunkel : F.wand, { y: w })
    if (s === 3) continue
    const n = 9 + s
    for (let i = 0; i < n; i++) {
      if (zz() < 0.18) continue
      const x = (i - (n - 1) / 2) * (b / (n + 1)) + (zz() - 0.5) * 2
      const f = bunt[Math.floor(zz() * bunt.length)], hy = y + 4
      deko('Fan', L([x, hy + 1.8, z]), [1.8, 3.6, 1.2], f, { y: w })
      deko('Fan', L([x, hy + 4.4, z]), [1.3, 1.3, 1.3], f, { y: w })
      for (const a of [-1, 1]) deko('Fan', L([x + a * 1.4, hy + 4, z]), [0.7, 2.6, 0.7], f, { y: w, z: -a * 20 })
    }
  }
  // Dach und Stützen
  deko('Dach', L([0, 54, A + 28]), [SEITE + 28, 1.6, 34], F.dunkel, { y: w, x: 10 })
  neon('DachKante', L([0, 57.3, A + 11.3]), [SEITE + 13, 0.5, 0.5], F.cyan, { y: w })
  for (const s of [-1, 1]) deko('Stuetze', L([s * 24, 40, A + 32]), [2, 28, 2], F.wandHell, { y: w })
  // Schräge Pfeiler an den Ecken
  const E = lokal([0, 0, 0], w + 22.5)
  deko('Eckpfeiler', E([0, 27, A + 24]), [7, 50, 3], F.wandHell, { r: drehung(w + 22.5, 38), material: 'Concrete' })
}

// ---------- Balkone ----------
balkon(0, F.orange)
balkon(90, F.gruen)
// Gitterplattform vor dem grünen Balkon
teil('Gitterplattform', [55, 8.7, 2], [14, 0.6, 16], F.rahmen, { material: 'DiamondPlate' })
for (const z of [-5, 9]) teil('Pfosten', [49, 4.2, z], [1, 8.4, 1], F.rahmen, { material: 'Metal' })
kiste(56, 6, 5.5, 'cyan')
fass(51, 12)

// ---------- Hindernisse nach Vorlage ----------
// vorne rechts: große pinke Kiste mit Mauer
insel(18, 34, 24, 18, -12)
kiste(16, 34, 10, 'pink', 0.4, -12)
mauer(33, 38, 13, -12)
// Mitte: graue und pinke Kiste
insel(0, 6, 26, 15)
kiste(-5, 6, 9, 'grau', 0.4)
kiste(4.2, 6, 9, 'pink', 0.4)
fass(11, 1, 0.4); fass(-16, 1)
// links: dunkler Block mit Slide-Tunnel, oben Kisten
teil('Block', [-40, 4.25, 27], [22, 8.5, 12], F.dunkel, { material: 'Concrete' })
teil('Block', [-40, 4.25, 5], [22, 8.5, 18], F.dunkel, { material: 'Concrete' })
teil('Block', [-40, 6.1, 17.5], [22, 4.8, 7], F.dunkel, { material: 'Concrete' })
for (const s of [-1, 1]) neon('TunnelKante', [-40 + s * 11.1, 3.6, 17.5], [0.3, 0.4, 7], F.cyan)
rampe(-46, -21, 8, 17, 8.5, 0, F.dunkel)
kiste(-33.5, 29, 7, 'grau', 8.5)
kiste(-45, 1, 7, 'grau', 8.5)
teil('Stufe', [-26, 2.25, 28], [6, 4.5, 8], F.wand, { material: 'Concrete' })
// dahinter: zwei pinke Kisten mit Mauer
insel(-28, -16, 22, 12)
kiste(-32, -16, 8, 'pink', 0.4)
kiste(-23.8, -16, 8, 'pink', 0.4)
mauer(-14, -16, 9, 90)
// vorne links
kiste(-44, 47, 7, 'pink', 0, 25)
mauer(-20, 44, 13, 60)
// hinten Mitte
insel(6, -34, 32, 14)
kiste(-4, -36, 6, 'cyan', 0.4)
kiste(6, -33, 8, 'cyan', 0.4)
kiste(14.2, -33, 8, 'grau', 0.4)
kiste(19.6, -30, 4, 'cyan', 0.4)
fass(1, -29, 0.4)
mauer(-22, -40, 12)
mauer(27, -16, 11, 20)
// rechts: Kistenreihe mit Slide-Tor
insel(38, -18, 16, 24)
kiste(38, -24, 9, 'cyan', 0.4)
slideTor(38, -10, 9, 0)
kiste(38, 16, 6.5, 'cyan', 0, 10)
mauer(28, 14, 11, 90)
fass(44, 30)
// hinten: Bauwerk an der Wand
teil('Bau', [0, 4, -72], [46, 8, 12], F.wand, { material: 'Concrete' })
teil('BauTurm', [0, 13, -75], [16, 10, 6], F.dunkel, { material: 'Concrete' })
neon('BauLicht', [0, 13, -71.8], [10, 5, 0.3], F.lila, { transp: 0.3 })
rampe(35, -70, 8, 12, 8, -90)
rampe(-35, -70, 8, 12, 8, 90)
teil('Bruestung', [-14, 9.5, -66.5], [16, 3, 1], F.wandHell, { material: 'Concrete' })
teil('Bruestung', [14, 9.5, -66.5], [16, 3, 1], F.wandHell, { material: 'Concrete' })
kiste(19, -73, 4, 'grau', 8)

// ---------- Straßenmarkierungen ----------
zebra(-6, 44, 0); zebra(48, 24, 90, 5); zebra(56, -22, 90, 5); zebra(6, 52, 0, 3)
bodenPfeil(4, 24, 100); bodenPfeil(44, 40, 45); bodenPfeil(-16, -4, 100); bodenPfeil(24, -4, -80); bodenPfeil(-58, 30, 0)
for (let i = 0; i < 40; i++) {
  const w = i * 9
  const p = lokal([0, 0, 0], w)([0, 0, 57])
  if (i % 2 === 0 && Math.abs(p[0]) < 57) strich(p[0], p[2], 3.4, 0.5, w)
}

// ---------- Kulisse ----------
function tafel(k, x, y, z, b, h, farbe, text) {
  const w = k * 45, L = lokal([0, 0, 0], w)
  deko('TafelRahmen', L([x, y, z + 0.5]), [b + 2, h + 2, 0.8], F.gruen, { y: w })
  deko('Tafel', L([x, y, z]), [b, h, 0.6], farbe, { y: w, text })
}
tafel(3, 0, 41, A + 12, 34, 14, '#ff3f9e', 'FANG MICH!')
tafel(4, -4, 38, A + 14, 22, 11, '#23c9b8', '1 VS 1')
tafel(5, 0, 41, A + 12, 34, 14, '#7a4dff', '3 VS 3')
tafel(2, 0, 41, A + 12, 26, 14, '#ff9d2e', 'LAUF!')
tafel(6, 0, 41, A + 12, 26, 14, '#2f9be0', '2 VS 2')
// VIP-Glasbau hinten links
{ const L = lokal([0, 0, 0], 210); deko('VIP', L([0, 62, A + 32]), [54, 18, 14], F.glas, { y: 210, material: 'Glass', transp: 0.15 }); deko('VIPDach', L([0, 72, A + 30]), [62, 2, 22], F.dunkel, { y: 210, x: 6 }) }
// Traversen mit Scheinwerfern und Lichtstrahlen
const strahl = [[F.pink, -30], [F.gelb, 0], [F.cyan, 30]]
for (const z of [-50]) {
  for (const dy of [0, 4]) deko('Traverse', [0, 48 + dy, z], [170, 0.7, 0.7], F.rahmen, { material: 'Metal' })
  for (let i = -20; i <= 20; i++) deko('Traverse', [i * 4.2, 50, z], [0.4, 5.6, 0.4], F.rahmen, { z: i % 2 ? 45 : -45, material: 'Metal' })
  for (const [f, x] of strahl) {
    deko('Scheinwerfer', [x, 46.5, z], [2.4, 2.4, 3], F.dunkel, { x: 30 })
    neon('Strahl', [x, 25, z + 12], [48, 3, 3], f, { r: mul3(drehung(0, -28), drehung(0, 0, 90)), form: 'Cylinder', transp: 0.86 })
  }
}
function mul3(a, b) { const s = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return s }
// Palmen und Hochhäuser
for (let i = 0; i < 12; i++) {
  const w = i * 30 + 12, p = lokal([0, 0, 0], w)([0, 0, 142]), h = 66 + (i % 3) * 6
  deko('Stamm', [p[0], h / 2, p[2]], [h, 3, 3], F.stamm, { z: 90, form: 'Cylinder' })
  for (let b = 0; b < 7; b++) {
    const wb = b * 51.4 + i * 13, q = lokal([p[0], h, p[2]], wb)
    deko('Blatt', q([0, 0.5, 6]), [4, 0.8, 13], F.blatt, { y: wb, x: 12 })
    deko('Blatt', q([0, -5, 15]), [3, 0.7, 9], F.blatt, { y: wb, x: 55 })
  }
}
for (let i = 0; i < 14; i++) {
  const w = i * 25.7, p = lokal([0, 0, 0], w)([0, 0, 215 + (i % 3) * 25]), h = 110 + ((i * 37) % 60)
  deko('Hochhaus', [p[0], h / 2, p[2]], [38, h, 30], i % 2 ? '#5fb4e6' : '#8fcdf0', { y: w })
  for (let e = 1; e < 9; e++) deko('Fensterband', [p[0], (h * e) / 9, p[2]], [38.6, 2.4, 30.6], F.weiss, { y: w })
}
teil('Umland', [0, -2.5, 0], [700, 1, 700], '#4d7a5a', { fest: false })

// ---------- Fluchtpunkte für den Bot ----------
for (const [x, z, y = 0] of [
  [0, 48], [32, 52], [52, 36], [-32, 58], [-58, 36], [-64, 8], [-62, -18], [-42, -48], [-20, -54], [10, -54], [36, -52],
  [60, -24], [22, -8], [50, -8], [20, 18], [-18, 16], [-14, 30], [-12, -26], [28, -42], [-50, -30],
  [0, 70, 9], [70, 0, 9], [-40, 14, 8.5], [-16, -71, 8],
]) punkte.push([x, y + 1, z])

// ---------- Ausgabe ----------
const rund = (v) => Math.round(v * 1e4) / 1e4
const inst = (t) => {
  const p = {
    Anchored: true, CanCollide: t.fest, CanQuery: t.fest, CanTouch: false,
    CastShadow: t.transp < 0.3 && t.material !== 'Neon',
    Size: t.size.map(rund), CFrame: [...t.pos, ...t.r].map(rund), Color: hex(t.farbe), Material: t.material, Transparency: t.transp,
    TopSurface: 'Smooth', BottomSurface: 'Smooth',
  }
  if (t.form) p.Shape = t.form
  const n = { Name: t.name, ClassName: t.klasse, Properties: p }
  if (t.text) n.Children = [{ Name: 'Schrift', ClassName: 'SurfaceGui', Properties: { Face: 'Front', SizingMode: 'PixelsPerStud', PixelsPerStud: 20 },
    Children: [{ Name: 'Text', ClassName: 'TextLabel', Properties: { Size: { UDim2: [[1, 0], [1, 0]] }, BackgroundTransparency: 1, Text: t.text, TextScaled: true, TextColor3: [1, 1, 1], Font: 'GothamBold' } }] }]
  return n
}
const marke = (name, pos, cls = 'Part') => ({ Name: name, ClassName: cls, Properties: { Anchored: true, CanCollide: false, CanQuery: false, CanTouch: false, Transparency: 1, Size: [4, 1, 4], CFrame: [...pos, 1, 0, 0, 0, 1, 0, 0, 0, 1] } })
export { teile, punkte }
const start = marke('SpielerStart', [0, 9.5, 70], 'SpawnLocation')
start.Properties.Neutral = true
start.Properties.Duration = 0
const gruppen = {}
for (const t of teile) (gruppen[t.fest ? 'Feste Teile' : 'Deko'] ??= []).push(inst(t))
writeFileSync(new URL('../arena.model.json', import.meta.url), JSON.stringify({
  ClassName: 'Folder',
  Children: [
    ...Object.entries(gruppen).map(([Name, Children]) => ({ Name, ClassName: 'Folder', Children })),
    { Name: 'Fluchtpunkte', ClassName: 'Folder', Children: punkte.map((p, i) => marke(`P${i + 1}`, p)) },
    start,
    marke('BotStart', [0, 0.5, -52]),
  ],
}))
console.log(`${teile.length} Teile, davon ${teile.filter((t) => t.fest).length} fest, ${punkte.length} Fluchtpunkte`)
