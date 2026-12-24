// Spielablauf. Werte und Regeln stehen in tiere.js, damit Roblox dieselbe Tabelle nutzen kann.
const S = { zeit: 0, T: FLUT, phase: 'flut', rest: 60, lauf: false, pause: false, tiere: [], futter: [], teile: [], spur: [], text: [], deko: [], spieler: null, cam: { x: -1000, y: -900, sicht: 760 }, shake: 0, opt: { ton: true, namen: true, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches, fein: true } };
const DAUER = { flut: 75, ebbt: 14, ebbe: 75, flutet: 14 }, NACH = { flut: 'ebbt', ebbt: 'ebbe', ebbe: 'flutet', flutet: 'flut' };
const BISS = [0, 26, 38, 56, 82], NAMEN = ['Mika', 'Nori', 'Tapsi', 'Juno', 'Koko', 'Pelle', 'Fips', 'Lumi', 'Bruno', 'Yuki', 'Mogli', 'Zazu', 'Rika', 'Olli', 'Tiko', 'Wanda', 'Balu', 'Kiwi', 'Smilla', 'Hugo', 'Nala', 'Pip', 'Rocco', 'Suri', 'Momo', 'Enzo', 'Luna', 'Taro', 'Bibo', 'Fenja', 'Karl', 'Piet', 'Lotti', 'Emil', 'Tuuli', 'Ravi', 'Ida', 'Noah', 'Selma', 'Oskar'];
const rnd = Math.random, wdiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const tiefe = (x, y) => S.T - hoehe(x, y);
let eid = 1;
function freierName() { const f = NAMEN.filter(n => !S.tiere.some(e => e.name === n)); return (f.length ? f : NAMEN)[(rnd() * (f.length || NAMEN.length)) | 0]; }
function neu(id, x, y, o = {}) { const t = T[id], R = RANG[t.rang]; return { n: eid++, id, x, y, vx: 0, vy: 0, rot: rnd() * TAU, bend: 0, phase: rnd() * 9, gang: 0, hp: R.hp, puste: 100, cd: 0, biss: 0, xp: R.xp, len: R.len * .6, z: 0, fly: 0, act: 0, blitz: 0, unver: 2.5, ctl: { a: rnd() * TAU, m: 0, sprint: false, act: false }, name: freierName(), ki: { t: rnd(), ziel: null, a: rnd() * TAU }, seit: 9, ...o }; }
const alpha = e => T[e.id].rang === 4 ? Math.min(8, Math.floor((e.xp - RANG[4].xp) / 700)) : 0;
const zlen = e => RANG[T[e.id].rang].len * (1 + alpha(e) * .035), maxhp = e => RANG[T[e.id].rang].hp * (1 + alpha(e) * .06);
function passt(id, x, y) { const g = T[id].geh, d = tiefe(x, y); if (Math.abs(x) > 2300 || Math.abs(y) > 2300) return -1; if (g === 'F') return d < .02 ? 1 : .5; if (g === 'B') return Math.abs(d) < .25 ? 1 : .4; if (g === 'W') return clamp((d - .03) * 12, -1, 1); return clamp((.01 - d) * 12, -1, 1); }
function ort(w, id, fern) { const q = INSEL[w]; for (let i = 0; i < 90; i++) { const a = rnd() * TAU, R = q.riff ? 260 + rnd() * 560 : Math.sqrt(rnd()) * q.r * .8, x = q.x + Math.cos(a) * R, y = q.y + Math.sin(a) * R; if (passt(id, x, y) < .3) continue; if (fern && Math.hypot(x - fern.x, y - fern.y) < 850) continue; if (S.deko.some(d => d.col && Math.hypot(d.x - x, d.y - y) < 90)) continue; if (!fern && S.tiere.some(e => Math.hypot(e.x - x, e.y - y) < 420)) continue; return [x, y]; } return [q.x + (q.riff ? 430 : 0), q.y]; }
function weltBauen() {
  buildHeight(); buildDeko(); const r = rng(77), put = (k, x, y, s, min) => { const D = DEKO[k], R = D.R * s; for (const d of S.deko) { const m = min ?? ((d.R + R) * (D.flach ? .3 : .72)); if (Math.hypot(d.x - x, d.y - y) < m) return; } S.deko.push({ k, x, y, s, R, a: r() * TAU, col: D.col ? D.col * s : 0, dach: D.dach, busch: D.busch, nass: D.nass, ph: r() * 9, al: 1 }); };
  const plan = [[['baum0', 30], ['baum1', 30], ['farn', 80], ['schilf', 60], ['fels0', 10], ['blume', 40]], [['fels0', 34], ['fels2', 34], ['kiefer', 26], ['heide', 95], ['blume', 40]], [['hirn', 46], ['geweih', 60], ['blau', 56], ['tang', 80], ['anemone', 50], ['fels1', 8]], [['kristall', 40], ['dorn', 34], ['fels1', 22]]];
  plan.forEach((l, w) => l.forEach(([k, n]) => { const q = INSEL[w]; for (let i = 0; i < n; i++) { const a = r() * TAU, R = q.riff ? 200 + r() * 760 : Math.sqrt(r()) * q.r * 1.02, x = q.x + Math.cos(a) * R, y = q.y + Math.sin(a) * R, h = hoehe(x, y); if (DEKO[k].nass ? h > -.32 : h < (k === 'schilf' ? .04 : .13)) continue; put(k, x, y, .75 + r() * .55); } }));
  for (let i = 0; i < 130; i++) { const x = (r() * 2 - 1) * 2150, y = (r() * 2 - 1) * 2150, h = hoehe(x, y); if (h > -.24 && h < .06) put(['fels1', 'tang', 'schilf', 'fels0'][(r() * 4) | 0], x, y, .5 + r() * .45); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = Math.cos(a) * 170 * (.6 + r() * .6), y = Math.sin(a) * 170 * (.6 + r() * .6); put(['farn', 'blume', 'schilf', 'fels1'][i % 4], x, y, .7 + r() * .3); }
  S.deko.sort((a, b) => a.R - b.R); for (let i = 0; i < 420; i++) futterNeu(); for (let i = 0; i < 34; i++) botNeu(i);
}
const FT = [['beere', 'beere', 'wurm', 'frucht'], ['beere', 'samen', 'beere', 'frucht'], ['plankton', 'plankton', 'muschel', 'perle'], ['samen', 'samen', 'wurm', 'frucht']];
function futterNeu() { for (let i = 0; i < 12; i++) { let x, y, k; const w = (rnd() * 5) | 0; if (w < 4) { const q = INSEL[w], a = rnd() * TAU, R = q.riff ? 180 + rnd() * 760 : Math.sqrt(rnd()) * q.r; x = q.x + Math.cos(a) * R; y = q.y + Math.sin(a) * R; const z = rnd(); k = FT[w][z < .42 ? 0 : z < .78 ? 1 : z < .94 ? 2 : 3]; } else { x = (rnd() * 2 - 1) * 2150; y = (rnd() * 2 - 1) * 2150; k = Math.hypot(x, y) < 330 ? (rnd() < .3 ? 'perle' : 'frucht') : ['wurm', 'muschel', 'plankton'][(rnd() * 3) | 0]; }
    const h = hoehe(x, y); if (Math.abs(h - S.T) < .02) continue; if (w === 2 ? h > -.31 : w < 4 && h < .1) continue; if (S.deko.some(d => d.col && Math.hypot(d.x - x, d.y - y) < d.col + 16)) continue; S.futter.push({ k, x, y, ph: rnd() * 9, w: 0 }); return; } }
// Pro Welt höchstens 2 Tiere der Stufe 4 und 3 der Stufe 3
const voll = (w, r) => S.tiere.filter(e => e !== S.spieler && !e.tot && T[e.id].welt === w && T[e.id].rang === r).length >= [0, 99, 99, 3, 2][r];
function botNeu(i) { const w = i % 4, z = rnd(); let r = z < .4 ? 1 : z < .72 ? 2 : z < .9 ? 3 : 4; while (voll(w, r)) r--; const id = WELT[w].tiere[r - 1], [x, y] = ort(w, id, S.spieler || { x: 1e5, y: 0 }); const e = neu(id, x, y, { heim: i, unver: 0 }); e.xp += rnd() * 90 * r; e.len = zlen(e); S.tiere.push(e); }

// ---- Trefferkreise: Kopf beißt, Körper steckt ein, Schwanz ist die Schwachstelle
function kreis(e, x, r, y = 0) { const k = e.len / 200, c = Math.cos(e.rot), s = Math.sin(e.rot); return [e.x + (x * c - y * s) * k, e.y + (x * s + y * c) * k, r * k]; }
const kopf = e => kreis(e, ...T[e.id].hit[0]), schwanz = e => kreis(e, ...T[e.id].hit[2]);
function beruehrt(p, e, plus = 0) { const h = T[e.id].hit; for (const q of [[h[0][0], h[0][1]], ...h[1], h[2]]) { const c = kreis(e, q[0], q[1], q[2] || 0); if (Math.hypot(c[0] - p[0], c[1] - p[1]) < c[2] + p[2] + plus) return true; } return false; }
function verh(a, b) { const d = T[a.id].rang - T[b.id].rang; return d > 0 ? 'beute' : d < 0 ? 'feind' : 'gleich'; }
const sichtbar = e => !(e.unsicht > 0) && !(e.versteckt && e.seit > 1.2);
function funken(x, y, n, col, v = 120, o = {}) { if (Math.abs(x - S.cam.x) > 1300 || Math.abs(y - S.cam.y) > 900) return; for (let i = 0; i < n && S.teile.length < 420; i++) { const a = rnd() * TAU, q = v * (.35 + rnd() * .8); S.teile.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, d: (o.d || .5) * (.6 + rnd() * .7), r: (o.r || 4) * (.6 + rnd() * .8), col: Array.isArray(col) ? col[(rnd() * col.length) | 0] : col, art: o.art || 'p' }); } }
const ring = (x, y, r, col, d = .45, w = 5) => S.teile.push({ x, y, vx: 0, vy: 0, t: 0, d, r, col, art: 'ring', w });
function sag(x, y, s, col = '#fff', g = 17) { S.text.push({ x, y, s, col, g, t: 0 }); }
function schaden(e, m, von, art) {
  if (e.unver > 0 || e.hp <= 0) return false; if (e.schild > 0) { m *= .2; if (von && T[e.id].id === 'oryx' && von !== e) { von.hp -= 20; von.blitz = .2; } }
  e.hp -= m; e.blitz = .22; e.seit = 0; const p = S.spieler;
  if (Math.hypot(e.x - S.cam.x, e.y - S.cam.y) < 900) { sag(e.x, e.y - e.len * .3, '−' + Math.round(m), e === p ? '#ff8f80' : '#ffe08a'); if (m > 4) funken(e.x, e.y, 9, ['#fff', '#ffd9a8', '#ff8b6a'], 190, { r: 3.4 }); }
  if (e === p && m > 4) { S.shake = Math.max(S.shake, 9); Ton.aua(); UI.schlag(); } else if (von === p) { S.shake = Math.max(S.shake, 4); Ton.biss(); }
  if (e.hp <= 0) stirb(e, von, art); return true;
}
function gewinn(e, n) { e.xp += n; e.hp = Math.min(maxhp(e), e.hp + n * .12); if (e === S.spieler) S.lauf_xp = (S.lauf_xp || 0) + n; }
function stirb(e, von, art) {
  e.tot = true; const r = T[e.id].rang; funken(e.x, e.y, 26, ['#fff', '#ffe7c4', '#d9c3a0'], 230, { r: 7, d: .7, art: 'wolke' });
  for (let i = 0; i < 2 + r * 2; i++) S.futter.push({ k: 'fleisch', x: e.x + (rnd() - .5) * e.len * .8, y: e.y + (rnd() - .5) * e.len * .8, ph: rnd() * 9, w: 0, ende: 25 });
  if (von && !von.tot) { const n = 30 * r * r; gewinn(von, n); von.puste = Math.min(100, von.puste + 30); if (von === S.spieler) { sag(von.x, von.y - von.len * .55, '+' + n, '#ffe27a', 24); S.jagd++; } }
  if (e === S.spieler) { S.spieler = null; S.ende = { id: e.id, xp: Math.round(e.xp), von: von ? von.name + ', ' + T[von.id].name : art || 'das Meer', rang: r, zeit: S.zeit - S.t0, jagd: S.jagd, id2: von && von.id }; Ton.tod(); S.cam.halt = 1.1; UI.tod(); }
}
function stossWeg(e, x, y, v) { const a = Math.atan2(e.y - y, e.x - x); e.vx += Math.cos(a) * v; e.vy += Math.sin(a) * v; e.stumm = .25; }
function faehigkeit(e) {
  const t = T[e.id]; if (e.cd > 0 || e.fest > 0) return; e.cd = t.cd; e.act = 1; e.seit = 0; const c = Math.cos(e.rot), s = Math.sin(e.rot), nah = Math.hypot(e.x - S.cam.x, e.y - S.cam.y) < 900, dash = (v, d, o) => { e.dash = { vx: c * v, vy: s * v, d, t: d, ...o }; }; if (e === S.spieler) Ton.dash();
  const alle = (r, f) => { for (const o of S.tiere) if (o !== e && !o.tot && Math.hypot(o.x - e.x, o.y - e.y) < r + o.len * .3) f(o); };
  switch (t.art) {
    case 'kegel': if (nah) for (let i = 0; i < 3; i++) S.teile.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: -i * .1, d: .55, r: 190, a: e.rot, art: 'kegel', col: '#ffd27a' }); alle(210, o => { if (Math.abs(wdiff(Math.atan2(o.y - e.y, o.x - e.x), e.rot)) < .75) { o.wirr = 2.2; o.blitz = .1; } }); break;
    case 'sprung': e.sprung = { t: 0, d: .55, dmg: t.dmg }; dash(560, .55, {}); break;
    case 'rolle': dash(620, .38, {}); e.unver = Math.max(e.unver, .42); e.dreh = .38; break;
    case 'griff': dash(700, .3, { griff: 1 }); break;
    case 'stoss': dash(t.kick ? 640 : 760, .32, { stoss: 1, kick: t.kick }); break;
    case 'haken': e.rot = e.ctl.a; dash(0, .24, {}); e.dash.vx = Math.cos(e.rot) * 720; e.dash.vy = Math.sin(e.rot) * 720; break;
    case 'heilen': e.hp = Math.min(maxhp(e), e.hp + maxhp(e) * .45); e.freund = 4; if (nah) for (let i = 0; i < 9; i++) S.teile.push({ x: e.x + (rnd() - .5) * 60, y: e.y + (rnd() - .5) * 50, vx: 0, vy: -40, t: -i * .05, d: .8, r: 6, col: '#9dffb8', art: 'plus' }); break;
    case 'schild': e.schild = 2.5; break;
    case 'ring': e.dreh = .5; ring(e.x, e.y, 230, '#c8efff', .5, 9); alle(200, o => { stossWeg(o, e.x, e.y, 720); if (verh(e, o) !== 'feind') schaden(o, 22, e); }); break;
    case 'sammeln': e.seih = 1.4; break;
    case 'koeder': e.unsicht = 2.6; S.teile.push({ x: e.x - c * e.len * .5, y: e.y - s * e.len * .5, vx: 0, vy: 0, t: 0, d: 3, a: e.rot, r: e.len * .4, art: 'schwanz', col: '#6fae4a' }); for (const o of S.tiere) if (o.ki.ziel === e) { o.ki.ziel = null; o.ki.t = 1.4; } break;
    case 'lauern': e.unsicht = 4; e.wucht = 4.6; break;
  }
}
function beissen(e) {
  if (e.biss > 0 || e.z > .15 || e.fest > 0) return; const p = kopf(e); if (e.dash && e.dash.stoss) p[2] *= 1.5;
  for (const o of S.tiere) { if (o === e || o.tot || o.unver > 0 || o.z > .3) continue; const R = (e.len + o.len) * .62; if (Math.abs(o.x - e.x) > R || Math.abs(o.y - e.y) > R) continue;
    const v = verh(e, o), r = T[e.id].rang; let m = 0, hinten = false;
    if (v !== 'feind') { if (beruehrt(p, o)) m = BISS[r] * (v === 'gleich' ? .55 : 1) * (e.wucht > 0 ? 2 : 1) * (e.dash && e.dash.stoss ? 1.35 : 1); }
    else { const q = schwanz(o); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + p[2]) { m = maxhp(o) * .12; hinten = true; } }
    if (!m) continue; e.biss = v === 'gleich' ? .7 : .6; e.act = 1; e.seit = 0; const tr = schaden(o, m, e);
    if (tr && !o.tot) { const kick = e.dash && e.dash.kick ? 900 : 260; stossWeg(o, e.x, e.y, kick); if (e.dash && e.dash.griff) { o.fest = 1.1; e.dash.t = 0; } if (hinten) { e.puste = Math.min(100, e.puste + 45); gewinn(e, 12 * r); if (e === S.spieler) sag(e.x, e.y - 40, 'Schwanz erwischt', '#9fe8ff', 18); } }
    if (e.wucht > 0) { e.wucht = 0; e.unsicht = 0; } return; }
}
// ---- Computertiere
function suche(e) { // sucht aus 12 Richtungen die, die zum Tier passt
  const k = e.ki, t = T[e.id]; k.t = .16 + rnd() * .14; let droh = null, dd = 1e9, ziel = null, best = 0; const sicht = 250 + t.rang * 55;
  for (const o of S.tiere) { if (o === e || o.tot || !sichtbar(o)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y) - (o.len + e.len) * .3; if (d > sicht) continue; const v = verh(e, o); if (v === 'feind' && !(e.freund > 0)) { if (d < dd) { dd = d; droh = o; } } else if (v === 'beute' && !(o.unver > 0) && !(o.freund > 0) && passt(e.id, o.x, o.y) > 0) { const w = (sicht - d) / sicht * (o === S.spieler ? (t.rang - T[o.id].rang > 2 ? .2 : .7) : .8) * (e.hp / maxhp(e)); if (w > best && (k.satt || 0) <= 0) { best = w; ziel = o; } } }
  k.droh = droh; k.ziel = ziel; let a = k.a; e.ctl.sprint = false; e.ctl.m = .62; e.ctl.act = false;
  if (droh) { a = Math.atan2(e.y - droh.y, e.x - droh.x); e.ctl.m = 1; e.ctl.sprint = dd < 170 && e.puste > 12; if (dd < 90 && rnd() < .35 && t.art !== 'sammeln') e.ctl.act = true; if (T[droh.id].rang === t.rang + 1 && dd < 30 && rnd() < .2) { const q = schwanz(droh); a = Math.atan2(q[1] - e.y, q[0] - e.x); } }
  else if (ziel && best > .2) { const d = Math.hypot(ziel.x - e.x, ziel.y - e.y); a = Math.atan2(ziel.y + ziel.vy * .25 - e.y, ziel.x + ziel.vx * .25 - e.x); e.ctl.m = 1; e.ctl.sprint = d < 260 && e.puste > 30; if (d < 190 && rnd() < .3 && Math.abs(wdiff(a, e.rot)) < .4) e.ctl.act = true; k.hetz = (k.hetz || 0) + k.t; if (k.hetz > 6) { k.satt = 5; k.hetz = 0; } }
  else { k.hetz = 0; let f = null, m = 380; for (const q of S.futter) { if (FUTTER[q.k].rang > t.rang) continue; const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < m && passt(e.id, q.x, q.y) > 0) { m = d; f = q; } } if (f) { a = Math.atan2(f.y - e.y, f.x - e.x); if (t.art === 'sammeln' && m < 160 && rnd() < .2) e.ctl.act = true; } else if (rnd() < .12) a = k.a + (rnd() - .5) * 2; if (t.art === 'heilen' && e.hp < maxhp(e) * .6) e.ctl.act = true; }
  k.satt = (k.satt || 0) - k.t; let bw = -1e9, ba = a; const L = 70 + e.len * .5, hier = passt(e.id, e.x, e.y), W = INSEL[t.welt];
  if (hier < .1) { let g = 0; if (t.geh === 'W') { for (let i = 0; i < 16; i++) { const q = i / 16 * TAU; for (const R of [160, 340, 640]) { const w = passt(e.id, e.x + Math.cos(q) * R, e.y + Math.sin(q) * R) - R / 2200; if (w > bw) { bw = w; ba = q; } } } } else ba = Math.atan2(W.y - e.y, W.x - e.x); k.a = ba; e.ctl.a = ba; e.ctl.m = 1; e.ctl.sprint = e.puste > 25; return; }
  for (let i = 0; i < 12; i++) { const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, c = Math.cos(q), s = Math.sin(q); let w = Math.cos(q - a) * 1.2 + Math.min(0, passt(e.id, e.x + c * L, e.y + s * L)) * 3 + Math.min(0, passt(e.id, e.x + c * L * 2.2, e.y + s * L * 2.2)) * 1.3; for (const d of S.nah || []) if (d.col) { const x = d.x - e.x, y = d.y - e.y, v = x * c + y * s; if (v > 0 && v < L * 1.6 && Math.abs(-x * s + y * c) < d.col + e.len * .2) w -= 1.4; } if (w > bw) { bw = w; ba = q; } }
  k.a = ba; e.ctl.a = ba;
}
function bewege(e, dt) {
  const t = T[e.id], R = RANG[t.rang], c = e.ctl, p = e === S.spieler; for (const k of ['cd', 'biss', 'unver', 'fest', 'wirr', 'schild', 'unsicht', 'freund', 'seih', 'wucht', 'stumm', 'blitz', 'dreh']) if (e[k] > 0) { e[k] -= dt; if (k === 'cd' && e.cd <= 0 && p) Ton.bereit(); }
  e.act = Math.max(0, e.act - dt * 3.2); e.seit += dt; e.len += (zlen(e) - e.len) * Math.min(1, dt * 3);
  const d = tiefe(e.x, e.y), nass = d > .015; e.d = d; e.nass = nass; let f = 1; const flieg = t.geh === 'F' && (nass || (c.sprint && c.m > .3 && e.puste > 0)); e.fly += ((flieg ? 1 : 0) - e.fly) * Math.min(1, dt * 5);
  if (t.geh === 'L' && nass) f = lerp(.72, .5, clamp(d * 6, 0, 1)); if (t.geh === 'W' && !nass) f = .42; if (t.geh === 'B' && d > .3) f = .85; if (e.fly > .5) f = 1.1;
  const spr = c.sprint && c.m > .2 && e.puste > 0 && !e.leer; if (spr) { e.puste -= dt * 27; if (e.puste <= 0) { e.puste = 0; e.leer = true; } } else { e.puste = Math.min(100, e.puste + dt * (c.m < .15 ? 26 : 15)); if (e.puste > 22) e.leer = false; }
  // falsches Element: erst Luft, dann Leben
  const falsch = (t.geh === 'L' && d > .1) || (t.geh === 'W' && !nass); e.luft = clamp((e.luft ?? 1) + (falsch ? -dt / 9 : dt / 2.5), 0, 1); if (e.luft <= 0) { e.hp -= maxhp(e) * .07 * dt; if (p && rnd() < dt * 2) e.blitz = .12; if (e.hp <= 0) return stirb(e, null, t.geh === 'W' ? 'die Ebbe' : 'die Flut'); }
  if (e.seit > 6) e.hp = Math.min(maxhp(e), e.hp + maxhp(e) * .025 * dt); if (e.hp > maxhp(e)) e.hp = maxhp(e);
  let a = c.a; if (e.wirr > 0) a += Math.PI; const wd = wdiff(a, e.rot), tr = (7.6 - t.rang * .85) * (e.dash ? .25 : 1), step = clamp(wd, -tr * dt, tr * dt); if (c.m > .08 && !(e.fest > 0)) e.rot += step; e.bend += ((c.m > .08 ? clamp(wd * .55, -.62, .62) : 0) - e.bend) * Math.min(1, dt * 7);
  const v = e.fest > 0 ? 0 : R.v * f * c.m * (spr ? 1.75 : 1) * (e.unsicht > 0 && t.art === 'lauern' ? .85 : 1), gr = e.stumm > 0 ? 3 : 8.5, tx = Math.cos(e.rot) * v, ty = Math.sin(e.rot) * v; e.vx += (tx - e.vx) * Math.min(1, dt * gr); e.vy += (ty - e.vy) * Math.min(1, dt * gr);
  if (e.dash) { e.dash.t -= dt; const k = clamp(e.dash.t / e.dash.d, 0, 1) * .75 + .25; e.vx = e.dash.vx * k; e.vy = e.dash.vy * k; if (e.dash.t <= 0) e.dash = null; }
  if (e.sprung) { e.sprung.t += dt; const q = e.sprung.t / e.sprung.d; e.z = Math.sin(clamp(q, 0, 1) * Math.PI); if (q >= 1) { e.z = 0; funken(e.x, e.y, 12, nass ? '#e8fbff' : '#d8c6a2', 170, { art: 'wolke', r: 6 }); ring(e.x, e.y, e.len * .9, '#fff', .3, 4); if (e.sprung.dmg) for (const o of S.tiere) if (o !== e && !o.tot && verh(e, o) !== 'feind' && Math.hypot(o.x - e.x, o.y - e.y) < e.len * .6 + o.len * .3) schaden(o, BISS[t.rang] * .8, e); e.sprung = null; } }
  e.x += e.vx * dt; e.y += e.vy * dt; const G = 2330; e.x = clamp(e.x, -G, G); e.y = clamp(e.y, -G, G);
  if (e.z < .3 && e.fly < .6) for (const o of S.deko) { if (!o.col) continue; const r = o.col + e.len * .15, x = e.x - o.x, y = e.y - o.y; if (x > r || x < -r || y > r || y < -r) continue; const q = Math.hypot(x, y) || 1; if (q < r) { e.x = o.x + x / q * r; e.y = o.y + y / q * r; } }
  e.versteckt = false; if (e.fly < .4 && e.len < 135) for (const o of S.deko) if (o.busch && Math.abs(o.x - e.x) < o.R && Math.hypot(o.x - e.x, o.y - e.y) < o.R * .62) { e.versteckt = true; o.wackel = Math.min(1, (o.wackel || 0) + Math.hypot(e.vx, e.vy) * dt * .02); break; }
  const sp = Math.hypot(e.vx, e.vy); e.gang = sp / 170; e.phase += dt * (2.2 + sp * (t.geh === 'W' || nass ? .04 : .062) * (120 / (e.len + 40)));
  // Spuren und Wellen
  e.spur = (e.spur || 0) + sp * dt; if (e.spur > (nass ? 34 : 25) && Math.abs(e.x - S.cam.x) < 900 && Math.abs(e.y - S.cam.y) < 700) { e.spur = 0; const bx = e.x - Math.cos(e.rot) * e.len * .2, by = e.y - Math.sin(e.rot) * e.len * .2; if (nass) { if (e.fly < .5 && S.teile.length < 380) S.teile.push({ x: bx, y: by, vx: 0, vy: 0, t: 0, d: 1.1, r: e.len * .5, col: '#dff8ff', art: 'ring', w: 2, al: .4 }); if (spr || e.dash) funken(bx, by, 3, '#e8fbff', 70, { r: 3.4 }); } else if (e.fly < .5) { e.seite = -(e.seite || 1); const o = e.len * .12 * e.seite; S.spur.push({ x: bx - Math.sin(e.rot) * o, y: by + Math.cos(e.rot) * o, a: e.rot, r: e.len * .035 + 1.6, t: 0 }); if (S.spur.length > 260) S.spur.shift(); if (spr || e.dash) funken(bx, by, 2, '#d8c6a2', 50, { r: 6, art: 'wolke' }); } }
  // Fressen
  const K = kopf(e), rk = K[2] + 13; if (e.z < .3) for (let i = S.futter.length - 1; i >= 0; i--) { const q = S.futter[i], F = FUTTER[q.k]; if (F.rang > t.rang || Math.abs(q.x - K[0]) > 230) continue; const dx = K[0] - q.x, dy = K[1] - q.y, D = Math.hypot(dx, dy); if (e.seih > 0 && D < 230) { q.x += dx * dt * 5; q.y += dy * dt * 5; } if (D < rk) { S.futter.splice(i, 1); gewinn(e, F.xp); e.puste = Math.min(100, e.puste + 7); e.act = Math.max(e.act, .4); if (p) { S.kette = S.zeit - (S.ktz || 0) < 1.6 ? Math.min(9, S.kette + 1) : 0; S.ktz = S.zeit; Ton.essen(S.kette); sag(q.x, q.y - 14, '+' + F.xp, '#fff4c9', 15); funken(q.x, q.y, 5, ['#fff3c4', '#ffd36a'], 90, { r: 2.6 }); } } }
  beissen(e); if (c.act) { faehigkeit(e); c.act = false; }
}
function gezeiten(dt) { S.rest -= dt; if (S.rest <= 0) { S.phase = NACH[S.phase]; S.rest += DAUER[S.phase]; if (S.phase === 'ebbt' || S.phase === 'flutet') { if (S.lauf) { Ton.flut(); UI.meldung(S.phase === 'ebbt' ? 'Das Wasser geht zurück' : 'Die Flut kommt', S.phase === 'ebbt' ? 'Der Meeresboden wird frei. Fische brauchen jetzt die Lagune.' : 'Landtiere: zurück auf die Inseln.', S.phase); } } }
  const k = 1 - S.rest / DAUER[S.phase], w = k * k * (3 - 2 * k); S.T = (S.phase === 'flut' ? FLUT : S.phase === 'ebbe' ? EBBE : S.phase === 'ebbt' ? lerp(FLUT, EBBE, w) : lerp(EBBE, FLUT, w)) + Math.sin(S.zeit * .5) * .004; }
function rechne(dt) {
  S.zeit += dt; gezeiten(dt); for (const e of S.tiere) { if (e.tot) continue; if (e !== S.spieler) { e.ki.t -= dt; if (e.ki.t <= 0) { S.nah = S.deko.filter(d => d.col && Math.abs(d.x - e.x) < 260 && Math.abs(d.y - e.y) < 260); suche(e); } } bewege(e, dt); }
  for (let i = 0; i < S.tiere.length; i++) for (let j = i + 1; j < S.tiere.length; j++) { const a = S.tiere[i], b = S.tiere[j], x = b.x - a.x, y = b.y - a.y, r = (a.len + b.len) * .17; if (Math.abs(x) > r || Math.abs(y) > r || a.z > .3 || b.z > .3) continue; const d = Math.hypot(x, y) || 1; if (d < r) { const q = (r - d) * .5, m = b.len / (a.len + b.len); a.x -= x / d * q * m; a.y -= y / d * q * m; b.x += x / d * q * (1 - m); b.y += y / d * q * (1 - m); } }
  const tote = S.tiere.filter(e => e.tot); if (tote.length) { S.tiere = S.tiere.filter(e => !e.tot); for (const e of tote) if (e.heim != null) S.warte.push({ i: e.heim, t: 4 + rnd() * 5 }); }
  S.warte = S.warte.filter(q => (q.t -= dt) > 0 || (botNeu(q.i), false));
  // Computertiere entwickeln sich ebenfalls
  for (const e of S.tiere) if (e !== S.spieler) { const r = T[e.id].rang; if (r < 4 && e.xp >= RANG[r + 1].xp) { if (voll(T[e.id].welt, r + 1)) { e.xp = RANG[r + 1].xp - 1; continue; } e.id = WELT[T[e.id].welt].tiere[r]; e.hp = maxhp(e); e.cd = 2; ring(e.x, e.y, 120, '#ffe27a', .6, 5); } }
  for (let i = S.futter.length - 1; i >= 0; i--) { const q = S.futter[i]; q.w = Math.min(1, q.w + dt * 3); if (q.ende && (q.ende -= dt) <= 0) S.futter.splice(i, 1); } if (S.futter.length < 430) futterNeu();
  for (const q of S.teile) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 3 * dt; q.vy *= 1 - 3 * dt; } S.teile = S.teile.filter(q => q.t < q.d); for (const q of S.spur) q.t += dt; while (S.spur.length && S.spur[0].t > 7) S.spur.shift(); for (const q of S.text) q.t += dt; S.text = S.text.filter(q => q.t < 1); for (const d of S.deko) if (d.wackel) d.wackel = Math.max(0, d.wackel - dt * 1.6);
}
S.warte = [];
function los(id, name) { S.jagd = 0; S.t0 = S.zeit; const xp = S.erbe || 0; S.erbe = 0; const [x, y] = ort(T[id].welt, id); const e = S.spieler = neu(id, x, y, { name: name || 'Du', unver: 4, luft: 1 }); e.xp = Math.max(e.xp, xp); S.tiere.push(e); S.lauf = true; S.cam.halt = 0; UI.gespielt(id); }
function entwickle(id) { const e = S.spieler, t = T[id]; if (!e || t.rang !== T[e.id].rang + 1 || e.xp < RANG[t.rang].xp) return; const reise = t.welt !== T[e.id].welt || passt(id, e.x, e.y) < .2; e.id = id; e.hp = maxhp(e); e.puste = 100; e.luft = 1; e.cd = 0; e.unver = 3.5; e.dash = e.sprung = null; e.z = 0; if (reise) { const p = ort(t.welt, id); e.x = p[0]; e.y = p[1]; e.vx = e.vy = 0; S.cam.x = e.x; S.cam.y = e.y; } ring(e.x, e.y, 260, '#ffe27a', .7, 9); ring(e.x, e.y, 170, '#ffffff', .5, 5); funken(e.x, e.y, 34, ['#ffe27a', '#fff', '#9fe8ff'], 330, { r: 5, d: .8 }); Ton.stufe(); UI.gespielt(id); UI.meldung(t.name, t.f + ': ' + t.txt, 'stufe'); }
