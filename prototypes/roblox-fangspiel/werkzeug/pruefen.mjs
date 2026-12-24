// Prüft die Map ohne Roblox: Ist alles erreichbar, sind Slide-Stellen und Kletterwände richtig? Aufruf: node werkzeug/pruefen.mjs
import { teile, punkte } from './arena.mjs'
const N = 82, fest = teile.filter((t) => t.fest)
// Feste Bereiche [unten, oben] über einem Punkt
function saeule(x, z) {
  const aus = []
  for (const t of fest) {
    const d = [x - t.pos[0], 0, z - t.pos[2]], [a, h, b] = t.size, r = t.r
    if (t.form) { if (Math.hypot(d[0], d[2]) < b / 2) aus.push([t.pos[1] - a / 2, t.pos[1] + a / 2]); continue }
    const lx = r[0] * d[0] + r[6] * d[2], lz = r[2] * d[0] + r[8] * d[2]
    if (Math.abs(lx) > a / 2 || Math.abs(lz) > b / 2) continue
    aus.push([t.pos[1] - h / 2, t.pos[1] - h / 2 + (t.klasse === 'WedgePart' ? h * (lz / b + 0.5) : h)])
  }
  return aus
}
const wand = (x, z) => teile.some((t) => t.tag === 'Kletterwand' && Math.hypot(x - t.pos[0], z - t.pos[2]) < t.size[0] / 2 + 3)
const M = new Map(), key = (x, z) => x * 1000 + z
for (let x = -N; x <= N; x++) for (let z = -N; z <= N; z++) M.set(key(x, z), saeule(x, z))
// Boden an einer Stelle: höchste Fläche im Umkreis von 1 Stud, die nicht höher als "bis" ist
function frei(x, z, y, hoch) { // passt ein Körper mit Radius 1 hier hin?
  for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [u, o] of M.get(key(x + i, z + j)) ?? [[-9, 99]]) if (o > y + 0.9 && u < y + hoch) return false
  return true
}
const boeden = (x, z) => [...new Set(M.get(key(x, z)).map((s) => Math.round(s[1] * 10) / 10))].filter((y) => y >= 0)
const RICHTUNG = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// Alle erreichbaren Stellen. Mit "kanten" wird gemerkt, von wo man wohin kommt
function laufe(start, { slide, klettern, kanten }) {
  const da = new Set(), offen = [start]
  while (offen.length) {
    const [x, z, y] = offen.pop(), k = `${x},${z},${y}`
    if (da.has(k)) continue
    da.add(k)
    const geh = (a, b, n) => { offen.push([a, b, n]); if (kanten) { const q = `${a},${b},${n}`; if (!kanten.has(q)) kanten.set(q, []); kanten.get(q).push(k) } }
    for (const [i, j] of RICHTUNG) for (let w = 1; w <= 4; w++) {
      const X = x + i * w, Z = z + j * w
      if (Math.abs(X) >= N || Math.abs(Z) >= N) break
      for (const n of boeden(X, Z)) {
        const auf = n - y
        if (w === 1 && auf <= 0.9) { if (frei(X, Z, n, slide && Math.abs(auf) < 1 ? 2.6 : 5)) geh(X, Z, n) }
        // von schmalen Kanten herunterspringen
        else if (w > 1 && auf < -0.9 && frei(X, Z, y, 5) && frei(X, Z, n, 5)) geh(X, Z, n)
        // springen oder klettern: erst senkrecht hoch, dann hinüber
        else if (w > 1 && auf > 0.9 && auf <= (klettern && wand(x, z) ? 15.5 : 6.6) && frei(x, z, y, 5 + auf) && frei(X, Z, n, 5)) geh(X, Z, n)
      }
    }
  }
  return da
}
const an = (m, x, z, y0, y1) => [...m].some((k) => { const [a, b, c] = k.split(',').map(Number); return Math.hypot(a - x, b - z) < 2.5 && c >= y0 && c <= y1 })
const start = [0, 70, 9], kanten = new Map(), alles = laufe(start, { slide: true, klettern: true, kanten }), normal = laufe([0, 45, 0], {}), nurSlide = laufe([0, 45, 0], { slide: true })
let fehler = 0
const pruefe = (name, ok) => { if (!ok) fehler++; console.log(ok ? 'ok    ' : 'FEHLER', name) }
pruefe('Vom Start in die Arena', an(alles, 0, 45, 0, 1))
punkte.forEach((p, i) => pruefe(`Fluchtpunkt ${i + 1} (${p[0]}, ${p[2]}) zu Fuß erreichbar`, an(normal, p[0], p[2], p[1] - 2, p[1] + 0.5)))
for (const [n, x, z] of [['Tunnel', -40, 17], ['Balken', 13, 6], ['Slide-Tor', 38, -10]]) {
  const hier = (m) => [...m].some((k) => { const [a, b, c] = k.split(',').map(Number); return Math.abs(a - x) < 1.5 && Math.abs(b - z) < 1.5 && c < 1 })
  pruefe(`${n}: geduckt offen`, hier(nurSlide)); pruefe(`${n}: aufrecht zu`, !hier(normal))
}
teile.filter((t) => t.tag === 'Kletterwand').forEach((t) => {
  pruefe(`Kletterwand (${t.pos[0]}, ${t.pos[2]}) mit Leertaste ×2 hoch`, an(alles, t.pos[0], t.pos[2], 14, 16)); pruefe('  ohne Klettern nicht', !an(normal, t.pos[0], t.pos[2], 14, 16))
})
// Sackgassen: rückwärts von der Mitte aus suchen. Was dabei fehlt, kommt nicht mehr zurück
const zurueck = new Set(), offen = ['0,45,0']
while (offen.length) { const k = offen.pop(); if (zurueck.has(k)) continue; zurueck.add(k); offen.push(...(kanten.get(k) ?? [])) }
const haengt = [...alles].filter((k) => !zurueck.has(k))
pruefe(`Keine Sackgasse (${alles.size} Stellen)`, haengt.length === 0); if (haengt.length) console.log('   ', haengt.slice(0, 12).join(' | '))
console.log(fehler ? `${fehler} Fehler` : 'Alles in Ordnung'); process.exitCode = fehler ? 1 : 0
