import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ───────── Hilfen ─────────
const Q = new URLSearchParams(location.search);
const FAST = Q.has('fast');            // nur für Tests: alles schneller
const AUTO = Q.has('auto');            // nur für Tests: "Du" spielt selbst
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, FAST ? ms / 10 : ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ease = { out: (t) => 1 - (1 - t) ** 3, io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) };
let store = {};
try { store = JSON.parse(localStorage.getItem('spieltisch') || '{}'); } catch { /* geblockt */ }
const save = () => { try { localStorage.setItem('spieltisch', JSON.stringify(store)); } catch { /* geblockt */ } };
const keys = Object.assign({ roll: 'Space', cam: 'KeyC', item: 'KeyI' }, store.keys);
const opt = Object.assign({ sound: true, haptic: true, follow: true }, store.opt);
const buzz = (ms) => { if (opt.haptic && navigator.vibrate) navigator.vibrate(ms); };

// ───────── Ton (synthetisch, keine Dateien) ─────────
let ac;
function tone(f, d = 0.12, type = 'sine', v = 0.12, f2) {
  if (!opt.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + d);
    g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  } catch { /* kein Ton */ }
}
const sfx = {
  hop: () => tone(rnd(330, 400), 0.09, 'triangle', 0.1),
  clack: () => { tone(180, 0.06, 'square', 0.1); tone(120, 0.1, 'sine', 0.12); },
  coin: () => { tone(880, 0.08, 'square', 0.07); setTimeout(() => tone(1320, 0.14, 'square', 0.07), 70); },
  bad: () => tone(220, 0.25, 'sawtooth', 0.08, 110),
  star: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.12), i * 90)),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 130)),
};

// ───────── Szene ─────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x082e31); scene.fog = new THREE.Fog(0x082e31, 40, 110);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.09;
controls.minDistance = 9; controls.maxDistance = 34; controls.maxPolarAngle = Math.PI * 0.46; controls.minPolarAngle = 0.25;
controls.rotateSpeed = 0.7;
const HOME = { pos: new THREE.Vector3(0, 19, 15.5), target: new THREE.Vector3(0, 0, 0) };
camera.position.copy(HOME.pos); controls.target.copy(HOME.target);

scene.add(new THREE.HemisphereLight(0xfff1d6, 0x0b3d41, 0.85));
const sun = new THREE.DirectionalLight(0xffe7bd, 2.1);
sun.position.set(-8, 22, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 55 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun);
const warm = new THREE.PointLight(0xffb15a, 90, 40, 2); warm.position.set(8, 6, -6); scene.add(warm);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
// Filz
const feltTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#0e4a4f'; g.fillRect(0, 0, w, h);
  const id = g.getImageData(0, 0, w, h);
  for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 34; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  g.putImageData(id, 0, 0);
}, 26);
const table = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: feltTex, roughness: 1 }));
table.rotation.x = -Math.PI / 2; table.position.y = -0.52; table.receiveShadow = true; scene.add(table);
// Holz
const woodTex = (base, dark) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = dark; g.globalAlpha = rnd(0.05, 0.2); g.lineWidth = rnd(1, 4); g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-8, 8), w * 0.6, y + rnd(-8, 8), w, y + rnd(-6, 6)); g.stroke(); }
  g.globalAlpha = 1;
}, 2);
const boardWood = new THREE.MeshStandardMaterial({ map: woodTex('#8a5a32', '#4a2c12'), roughness: 0.6 });
const slab = new THREE.Mesh(new RoundedBoxGeometry(16.6, 0.9, 18.6, 3, 0.2), boardWood);
slab.position.y = -0.45; slab.castShadow = slab.receiveShadow = true; scene.add(slab);
const card = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.08, 17.4), new THREE.MeshStandardMaterial({ color: 0xe9dcbc, roughness: 0.95 }));
card.position.y = 0.02; card.receiveShadow = true; scene.add(card);

// ───────── Brett ─────────
const TYPES = {
  go: { c: 0xf1e6cc, g: 'GO', name: 'Start' }, c: { c: 0x3b8ea5, g: '+3', name: '+3 Münzen' }, p: { c: 0xc8452d, g: '−3', name: '−3 Münzen' },
  y: { c: 0xd9a441, g: '★', name: 'Stern kaufen (10 Münzen)' }, m: { c: 0x5aa469, g: '▶', name: 'Minispiel' }, v: { c: 0x8b5fa8, g: '?', name: 'Ereignis' },
  o: { c: 0xe08a3c, g: '◆', name: 'Item' }, z: { c: 0xf1e6cc, g: 'ZIEL', name: 'Ziel' },
};
const GRID = 2.4;
const at = (c, r) => new THREE.Vector3((c - 2.5) * GRID, 0.06, (r - 3) * GRID);
const PATH = [];
const rowL = (r, t) => t.forEach((ty, i) => PATH.push([i, r, ty]));
const rowR = (r, t) => t.forEach((ty, i) => PATH.push([5 - i, r, ty]));
rowL(0, ['go', 'c', 'm', 'v', 'c', 'o']); PATH.push([5, 1, 'p']);
rowR(2, ['y', 'c', 'm', 'p', 'v', 'c']); PATH.push([0, 3, 'o']);
rowL(4, ['m', 'c', 'v', 'y', 'p', 'c']); PATH.push([5, 5, 'm']);
rowR(6, ['v', 'c', 'o', 'p', 'm', 'z']);
const tiles = PATH.map(([c, r, t]) => ({ type: t, pos: at(c, r) }));
const glyphTex = (txt, col) => canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = col; g.font = `800 ${txt.length > 2 ? 40 : 62}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 68); });
const tileGroup = new THREE.Group(); scene.add(tileGroup);
const pickables = [];
tiles.forEach((t, i) => {
  const d = TYPES[t.type];
  const m = new THREE.Mesh(new RoundedBoxGeometry(2, 0.34, 2, 3, 0.1), new THREE.MeshStandardMaterial({ color: d.c, roughness: 0.75 }));
  m.position.copy(t.pos); m.position.y = 0.2; m.castShadow = m.receiveShadow = true; m.userData = { tile: i }; tileGroup.add(m); pickables.push(m);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: glyphTex(d.g, t.type === 'go' || t.type === 'z' || t.type === 'y' ? '#231a12' : '#fff6e0'), transparent: true }));
  gl.rotation.x = -Math.PI / 2; gl.position.set(t.pos.x, 0.375, t.pos.z); tileGroup.add(gl);
  if (i < tiles.length - 1) { // Verbindungssteg
    const n = tiles[i + 1].pos, mid = t.pos.clone().add(n).multiplyScalar(0.5), len = t.pos.distanceTo(n) - 1.9;
    const st = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(n.x - t.pos.x) > 0.1 ? len : 0.55, 0.12, Math.abs(n.z - t.pos.z) > 0.1 ? len : 0.55), new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 }));
    st.position.set(mid.x, 0.12, mid.z); st.receiveShadow = true; tileGroup.add(st);
  }
});

// ───────── Spielfiguren aus Holz ─────────
const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.85, roughness: 0.28 });
const dark = new THREE.MeshStandardMaterial({ color: 0x1c1208, roughness: 0.4 });
const white = new THREE.MeshStandardMaterial({ color: 0xfaf4e6, roughness: 0.5 });
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.52 });
const sph = (r, m, sx = 1, sy = 1, sz = 1) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); x.scale.set(sx, sy, sz); return x; };
const eyes = (g, y, z, dx, r = 0.075) => [-1, 1].forEach((s) => { const e = sph(r, dark); e.position.set(s * dx, y, z); g.add(e); const h = sph(r * 0.35, white); h.position.set(s * dx + 0.02, y + 0.03, z + r * 0.8); g.add(h); });
function makePawn(kind, color) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.22, 32), mat(color)); base.position.y = 0.11; g.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 10, 40), brassMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.22; g.add(ring);
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0.0, 0], [0.5, 0], [0.42, 0.25], [0.26, 0.62], [0.3, 0.8], [0.0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), 32), mat(color));
  body.position.y = 0.22; g.add(body);
  const head = new THREE.Group(); head.position.y = 1.35; g.add(head);
  const skin = { fuchs: 0xe8782f, panda: 0xf7f2e6, krake: 0xff6fa5, roboter: 0x7da2ff, frosch: 0x4ccf6a, einhorn: 0xfaf4ec }[kind];
  const sm = mat(skin);
  if (kind === 'roboter') {
    const hb = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.8, 0.85, 3, 0.15), sm); head.add(hb);
    const sc = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.38, 0.1, 2, 0.05), dark); sc.position.set(0, 0.04, 0.4); head.add(sc);
    [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.05), new THREE.MeshBasicMaterial({ color: 0x35f2ff })); e.position.set(s * 0.18, 0.05, 0.46); head.add(e); });
    const an = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), dark); an.position.y = 0.55; head.add(an);
    const bl = sph(0.09, mat(0xffd23f)); bl.position.y = 0.76; head.add(bl);
  } else {
    head.add(sph(0.56, sm, 1, kind === 'krake' ? 1.15 : 0.95, 1));
    if (kind === 'fuchs') {
      [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), sm); ear.position.set(s * 0.36, 0.55, 0); ear.rotation.z = -s * 0.25; head.add(ear); const ie = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), dark); ie.position.set(s * 0.36, 0.52, 0.06); ie.rotation.z = -s * 0.25; head.add(ie); });
      const mz = sph(0.3, white, 1, 0.75, 0.8); mz.position.set(0, -0.14, 0.38); head.add(mz); const ns = sph(0.07, dark); ns.position.set(0, -0.04, 0.64); head.add(ns); eyes(head, 0.1, 0.5, 0.2);
    } else if (kind === 'panda') {
      [-1, 1].forEach((s) => { const e = sph(0.2, dark); e.position.set(s * 0.42, 0.42, -0.05); head.add(e); const p = sph(0.17, dark, 1, 1.25, 0.5); p.position.set(s * 0.22, 0.06, 0.5); p.rotation.z = s * 0.4; head.add(p); });
      eyes(head, 0.07, 0.56, 0.22, 0.06); const ns = sph(0.08, dark, 1.2, 0.8, 1); ns.position.set(0, -0.12, 0.55); head.add(ns);
    } else if (kind === 'krake') {
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const t = sph(0.14, sm, 1, 1.7, 1); t.position.set(Math.cos(a) * 0.4, -0.55, Math.sin(a) * 0.4); head.add(t); }
      eyes(head, 0.05, 0.5, 0.24, 0.13); [-1, 1].forEach((s) => { const c = sph(0.07, mat(0xff9bc0), 1, 0.6, 0.4); c.position.set(s * 0.42, -0.1, 0.42); head.add(c); });
    } else if (kind === 'frosch') {
      [-1, 1].forEach((s) => { const b = sph(0.22, sm); b.position.set(s * 0.3, 0.45, 0.12); head.add(b); const w = sph(0.15, white); w.position.set(s * 0.3, 0.48, 0.25); head.add(w); const pu = sph(0.08, dark); pu.position.set(s * 0.3, 0.48, 0.38); head.add(pu); });
      const mo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 24, Math.PI), dark); mo.position.set(0, -0.08, 0.5); mo.rotation.z = Math.PI; head.add(mo);
    } else if (kind === 'einhorn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 12), mat(0xffd23f)); horn.position.set(0, 0.7, 0.1); horn.rotation.x = 0.15; head.add(horn);
      [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), sm); ear.position.set(s * 0.33, 0.5, 0); ear.rotation.z = -s * 0.3; head.add(ear); });
      const mane = mat(0xff8ce0); [0, 1, 2, 3].forEach((i) => { const m = sph(0.2, mane); m.position.set(-0.45 + 0.04 * i, 0.3 - i * 0.22, -0.2); head.add(m); });
      const fl = sph(0.26, mane, 1.3, 0.6, 0.8); fl.position.set(0, 0.36, 0.3); head.add(fl); eyes(head, 0.02, 0.5, 0.2);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.head = head;
  return g;
}
function nameTag(text, css) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 80, (g) => {
    g.fillStyle = '#f1e6cc'; g.beginPath(); g.roundRect(8, 8, 240, 64, 22); g.fill(); g.fillStyle = css; g.fillRect(8, 8, 18, 64);
    g.fillStyle = '#231a12'; g.font = '700 38px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 138, 42);
  }), depthTest: false, transparent: true }));
  s.scale.set(1.9, 0.6, 1); s.renderOrder = 10; return s;
}

// ───────── Spielstand ─────────
const ROSTER = [
  { name: 'Du', kind: 'panda', color: 0xff3d7f, css: '#ff3d7f', bot: false }, { name: 'Lisa', kind: 'fuchs', color: 0x8b5cff, css: '#8b5cff', bot: true },
  { name: 'Tom', kind: 'krake', color: 0x2ec5ff, css: '#2ec5ff', bot: true }, { name: 'Mia', kind: 'roboter', color: 0xffb000, css: '#ffb000', bot: true },
];
const ROUNDS = 10;
const players = ROSTER.map((r) => {
  const mesh = makePawn(r.kind, r.color); const tag = nameTag(r.name, r.css); tag.position.y = 2.85; mesh.add(tag); scene.add(mesh);
  return { ...r, pos: 0, coins: 5, stars: 0, doubles: 0, mesh };
});
let round = 1, turn = 0, over = false, useDouble = false, busy = false;

function slotPos(p) { // Figuren auf demselben Feld stehen nebeneinander
  const same = players.filter((o) => o.pos === p.pos); const k = same.indexOf(p); const t = tiles[p.pos].pos;
  if (same.length === 1) return t.clone().setY(0.37);
  const a = (k / same.length) * Math.PI * 2 + 0.6; return new THREE.Vector3(t.x + Math.cos(a) * 0.55, 0.37, t.z + Math.sin(a) * 0.55);
}
function place() { players.forEach((p) => p.mesh.position.copy(slotPos(p))); }
place();

// ───────── Tweens ─────────
const tweens = new Set();
function tween(sec, fn, ez = (t) => t) {
  return new Promise((res) => { const t0 = performance.now(); const o = { step(now) { const t = Math.min(1, (now - t0) / ((FAST ? sec / 8 : sec) * 1000)); fn(ez(t), t); if (t >= 1) { tweens.delete(o); res(); } } }; tweens.add(o); });
}

// ───────── Würfel ─────────
const FACE = [[1, 0, 0, 3], [-1, 0, 0, 4], [0, 1, 0, 1], [0, -1, 0, 6], [0, 0, 1, 2], [0, 0, -1, 5]];
const PIPS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] };
const pipTex = (n) => canvasTex(128, 128, (g) => { g.fillStyle = '#f7efd8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#231a12'; PIPS[n].forEach(([x, y]) => { g.beginPath(); g.arc(x * 32, y * 32, n === 1 ? 17 : 11, 0, 7); g.fill(); }); });
function makeDie() {
  const m = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.1, 1.1, 4, 0.18), FACE.map((f) => new THREE.MeshStandardMaterial({ map: pipTex(f[3]), roughness: 0.4 })));
  m.castShadow = true; m.visible = false; scene.add(m); return m;
}
const dice = [makeDie(), makeDie()];
const DICE_REST = [new THREE.Vector3(-1.4, 0.65, 0), new THREE.Vector3(1.4, 0.65, 0)];
const faceN = (v) => { const f = FACE.find((x) => x[3] === v); return new THREE.Vector3(f[0], f[1], f[2]); };
async function rollDie(die, v, rest) {
  die.visible = true; const start = rest.clone().add(new THREE.Vector3(rnd(-3, 3), 7, 9));
  const qT = new THREE.Quaternion().setFromUnitVectors(faceN(v), new THREE.Vector3(0, 1, 0));
  qT.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28)));
  const ax = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); const qs = new THREE.Quaternion();
  sfx.clack();
  await tween(1.15, (t) => {
    die.position.lerpVectors(start, rest, ease.out(t)); die.position.y = rest.y + Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t) * 3.2;
    qs.setFromAxisAngle(ax, (1 - t) ** 2 * 11); die.quaternion.copy(qs).multiply(qT);
  });
  sfx.clack();
}

// ───────── Kamera ─────────
function look(pos, target, sec = 0.9) {
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  return tween(sec, (t) => { camera.position.lerpVectors(p0, pos, t); controls.target.lerpVectors(t0, target, t); }, ease.io);
}
function followTarget(p) { // sanft zum aktiven Spieler, Blickrichtung bleibt dem Spieler überlassen
  if (!opt.follow || over) return;
  const tp = p.mesh.position, d = tp.clone().sub(controls.target).multiplyScalar(0.06);
  controls.target.add(d); camera.position.add(d);
}

// ───────── HUD ─────────
let toastT;
function toast(msg, ms = 1500) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), FAST ? 60 : ms); return sleep(ms); }
function hud() {
  $('round').textContent = `Runde ${Math.min(round, ROUNDS)}/${ROUNDS}`;
  $('cards').innerHTML = players.map((p, i) => `<div class="pc ${i === turn && !over ? 'on' : ''}" style="--c:${p.css}"><b>${p.name}</b><span>${p.coins}M ★${p.stars}${p.doubles ? ' ◆' : ''}</span></div>`).join('');
  const mine = !players[turn].bot && !busy && !over;
  $('broll').disabled = !mine; $('bitem').style.display = players[0].doubles && !over ? '' : 'none';
  $('bitem').style.outline = useDouble ? '3px solid #d9a441' : 'none'; $('bitem').textContent = useDouble ? 'Doppelt: an' : 'Doppel-Würfel';
  $('bcam').classList.toggle('on', opt.follow); $('bcam').setAttribute('aria-label', opt.follow ? 'Kamera folgt: an' : 'Kamera folgt: aus');
}
const askStar = (coins) => new Promise((res) => { $('mcoins').textContent = coins; $('mstar').classList.add('show'); const done = (v) => () => { $('mstar').classList.remove('show'); res(v); }; $('ystar').onclick = done(true); $('nstar').onclick = done(false); });

// ───────── Spielablauf ─────────
async function hop(p, steps) {
  for (let s = 0; s < steps; s++) {
    const from = p.mesh.position.clone(); p.pos = (p.pos + 1) % tiles.length; const to = slotPos(p);
    sfx.hop(); await tween(0.3, (t) => {
      p.mesh.position.lerpVectors(from, to, t); p.mesh.position.y = 0.37 + Math.sin(t * Math.PI) * 1.0;
      const st = Math.sin(t * Math.PI); p.mesh.scale.set(1 - st * 0.08, 1 + st * 0.14, 1 - st * 0.08);
    });
    p.mesh.scale.set(1, 1, 1);
  }
  await tween(0.16, (t) => { const q = Math.sin(t * Math.PI); p.mesh.scale.set(1 + q * 0.16, 1 - q * 0.2, 1 + q * 0.16); }); p.mesh.scale.set(1, 1, 1);
  place(); buzz(15);
}
async function land(p) {
  const t = tiles[p.pos].type;
  if (t === 'c') { p.coins += 3; sfx.coin(); await toast(`${p.name}: +3 Münzen`); }
  else if (t === 'p') { const l = Math.min(3, p.coins); p.coins -= l; sfx.bad(); await toast(`${p.name}: −${l} Münzen`); }
  else if (t === 'y') {
    if (p.coins < 10) { await toast(`${p.name} hat zu wenig Münzen für einen Stern (10 nötig)`); }
    else {
      const buy = AUTO || p.bot ? true : await askStar(p.coins);
      if (buy) { p.coins -= 10; p.stars++; sfx.star(); buzz(60); await toast(`${p.name} kauft einen Stern!`, 1700); } else await toast(`${p.name} spart die Münzen`);
    }
  } else if (t === 'm') {
    const w = pick(players); w.coins += 4; sfx.coin(); await toast(`Minispiel (hier käme eines der 25): ${w.name} gewinnt +4`, 1900);
  } else if (t === 'v') {
    const e = pick([0, 1, 2]);
    if (e === 0) { players.forEach((o) => (o.coins += 2)); sfx.coin(); await toast('Münzregen! Alle bekommen +2', 1700); }
    else if (e === 1) { await toast(`${p.name} hat Rückenwind: 2 Felder vor`, 1500); await hop(p, 2); const t2 = tiles[p.pos].type; if (t2 === 'c') { p.coins += 3; sfx.coin(); } }
    else { const l = Math.min(2, p.coins); p.coins -= l; sfx.bad(); await toast(`Pech: ${p.name} verliert ${l} Münzen`, 1500); }
  } else if (t === 'o') { p.doubles++; sfx.star(); await toast(`${p.name} findet einen Doppel-Würfel`, 1600); }
  hud();
}
async function takeTurn() {
  const p = players[turn]; busy = true; hud();
  if (opt.follow) await look(p.mesh.position.clone().add(new THREE.Vector3(3, 21, 15)), p.mesh.position.clone(), 0.8);
  await toast(`${p.name} ist dran`, 700);
  const dbl = p.doubles > 0 && (p.bot ? p.coins >= 0 && Math.random() < 0.7 : useDouble);
  if (dbl) { p.doubles--; useDouble = false; }
  const vals = dbl ? [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)] : [1 + Math.floor(Math.random() * 6)];
  dice[0].visible = dice[1].visible = false;
  const rests = dbl ? DICE_REST : [new THREE.Vector3(0, 0.65, 0)];
  await Promise.all(vals.map((v, i) => rollDie(dice[i], v, rests[i])));
  const total = vals.reduce((a, b) => a + b, 0); buzz(30);
  await toast(`${p.name} würfelt ${dbl ? vals.join(' + ') + ' = ' : ''}${total}`, 800);
  dice.forEach((d) => (d.visible = false));
  await hop(p, total); await land(p);
  turn = (turn + 1) % players.length; if (turn === 0) round++;
  busy = false; hud();
  if (round > ROUNDS) return finish();
  nextTurn();
}
function nextTurn() {
  const p = players[turn];
  if (p.bot || AUTO) setTimeout(takeTurn, FAST ? 5 : 450);
  else { busy = false; hud(); }
}
$('broll').onclick = () => { if (!players[turn].bot && !busy && !over) takeTurn(); };
$('bitem').onclick = () => { useDouble = !useDouble; hud(); };
$('bcam').onclick = () => { opt.follow = !opt.follow; store.opt = opt; save(); if (!opt.follow) look(HOME.pos, HOME.target, 0.8); hud(); toast(opt.follow ? 'Kamera folgt der Figur' : 'Kamera: Übersicht', 900); };

// ───────── Siegerbühne ─────────
const stage = new THREE.Group(); stage.position.set(60, 0, 0); scene.add(stage);
const stageFloor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.4, 0.5, 48), new THREE.MeshStandardMaterial({ map: woodTex('#7a4b27', '#3f230e'), roughness: 0.55 })); stageFloor.position.y = -0.25; stageFloor.receiveShadow = true; stage.add(stageFloor);
const spot = new THREE.SpotLight(0xffe2a8, 260, 40, 0.5, 0.5, 1.4); spot.position.set(60, 18, 8); spot.target.position.set(60, 2, 0); spot.castShadow = true; scene.add(spot, spot.target);
const podium = []; const podiumPawns = [];
[[0, 2.0, 2], [-2.8, 1.3, 1], [2.8, 0.9, 3]].forEach(([x, h, nr]) => { // 1. Mitte, 2. links, 3. rechts
  const b = new THREE.Mesh(new RoundedBoxGeometry(2.4, h, 2.4, 3, 0.1), new THREE.MeshStandardMaterial({ color: nr === 1 ? 0xd9a441 : nr === 2 ? 0xc9ccd2 : 0xb0703c, metalness: nr === 1 ? 0.6 : 0.3, roughness: 0.4 }));
  b.position.set(x, h / 2, 0); b.castShadow = b.receiveShadow = true; stage.add(b); podium.push({ x, h, nr });
});
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.18, 0.28), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220);
const cData = Array.from({ length: 220 }, () => ({ p: new THREE.Vector3(rnd(-6, 6), rnd(6, 16), rnd(-5, 5)), v: new THREE.Vector3(rnd(-0.6, 0.6), rnd(-3, -1.5), rnd(-0.6, 0.6)), r: new THREE.Vector3(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: rnd(1, 5) }));
cData.forEach((d, i) => confetti.setColorAt(i, new THREE.Color(pick([0xd9a441, 0xc8452d, 0x3b8ea5, 0x5aa469, 0xff3d7f, 0xf1e6cc]))));
confetti.position.copy(stage.position); confetti.visible = false; confetti.frustumCulled = false; scene.add(confetti);
let confettiOn = false; const dm = new THREE.Object3D();

function ranking() { return [...players].sort((a, b) => b.stars - a.stars || b.coins - a.coins); }
function buildPodium() {
  podiumPawns.forEach((m) => stage.remove(m)); podiumPawns.length = 0;
  const r = ranking();
  [[0, 0], [-2.8, 1], [2.8, 2]].forEach(([x, k], i) => {
    const pl = r[k]; const h = podium.find((p) => p.x === x).h; const m = makePawn(pl.kind, pl.color); const tag = nameTag(pl.name, pl.css); tag.position.y = 2.85; m.add(tag);
    m.position.set(x, h, 0.1); m.scale.setScalar(k === 0 ? 1.25 : 1); stage.add(m); podiumPawns.push(m); m.userData.k = k;
  });
}
async function showStage() {
  buildPodium(); confetti.visible = true; confettiOn = true; sfx.win();
  await look(new THREE.Vector3(60, 5.5, 12), new THREE.Vector3(60, 1.8, 0), 1.6);
}
async function finish() {
  over = true; busy = true; hud(); dice.forEach((d) => (d.visible = false));
  const r = ranking(); const win = r[0];
  $('wtitle').textContent = `${win.name === 'Du' ? 'Du gewinnst' : win.name + ' gewinnt'}!`;
  $('ranks').innerHTML = r.map((p, i) => `<div class="rank" style="--c:${p.css}"><b>${i + 1}.</b><i></i><span>${p.name}</span><span style="flex:none">★ ${p.stars} · ${p.coins} M</span></div>`).join('');
  await showStage(); $('mfin').classList.add('show');
}
$('again').onclick = () => location.reload();
$('cfin').onclick = () => $('mfin').classList.remove('show');
$('bfin').onclick = async () => { if (!over) { toast('Vorschau der Siegerbühne mit dem aktuellen Stand', 1600); } buildPodium(); confetti.visible = true; confettiOn = true; await look(new THREE.Vector3(60, 5.5, 12), new THREE.Vector3(60, 1.8, 0), 1.4); if (!over) { await sleep(2600); confettiOn = false; confetti.visible = false; await look(HOME.pos, HOME.target, 1.2); } };

// ───────── Einstellungen / Tasten ─────────
const kname = (c) => c.replace('Key', '').replace('Space', 'Leertaste').replace('Arrow', 'Pfeil ').replace('Digit', '');
let waitKey = null;
function setUI() {
  document.querySelectorAll('[data-k]').forEach((b) => { b.textContent = waitKey === b.dataset.k ? 'Taste drücken …' : kname(keys[b.dataset.k]); b.classList.toggle('wait', waitKey === b.dataset.k); });
  document.querySelectorAll('[data-t]').forEach((b) => { b.textContent = opt[b.dataset.t] ? 'An' : 'Aus'; });
}
document.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { waitKey = b.dataset.k; setUI(); }));
document.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { opt[b.dataset.t] = !opt[b.dataset.t]; store.opt = opt; save(); setUI(); }));
$('bset').onclick = () => { setUI(); $('mset').classList.add('show'); };
$('cset').onclick = () => { waitKey = null; $('mset').classList.remove('show'); };
addEventListener('keydown', (e) => {
  if (waitKey) { e.preventDefault(); if (e.code !== 'Escape') { keys[waitKey] = e.code; store.keys = keys; save(); } waitKey = null; setUI(); return; }
  if (e.repeat) return;
  if (e.code === keys.roll) { e.preventDefault(); $('broll').click(); }
  else if (e.code === keys.cam) $('bcam').click();
  else if (e.code === keys.item) $('bitem').click();
  else if (e.code === 'ArrowLeft') rotate(-0.25); else if (e.code === 'ArrowRight') rotate(0.25);
  else if (e.code === 'Equal' || e.code === 'NumpadAdd') zoom(0.85); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoom(1.18);
});
function rotate(a) { const o = camera.position.clone().sub(controls.target); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); camera.position.copy(controls.target).add(o); }
function zoom(f) { const o = camera.position.clone().sub(controls.target); const L = THREE.MathUtils.clamp(o.length() * f, controls.minDistance, controls.maxDistance); camera.position.copy(controls.target).add(o.setLength(L)); }

// Antippen: Figur oder Feld zeigt Info (Geste statt Extra-Knopf)
const ray = new THREE.Raycaster(); let down = null;
canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY, t: performance.now() }));
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 400) return; down = null;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const meshes = []; players.forEach((p) => p.mesh.traverse((o) => { if (o.isMesh) { o.userData.pl = p; meshes.push(o); } }));
  const hp = ray.intersectObjects(meshes, false)[0];
  if (hp) { const p = hp.object.userData.pl; toast(`${p.name}: ${p.coins} Münzen, ${p.stars} Stern${p.stars === 1 ? '' : 'e'}${p.doubles ? ', Doppel-Würfel' : ''}`, 1600); buzz(10); return; }
  const ht = ray.intersectObjects(pickables, false)[0]; if (ht) toast(TYPES[tiles[ht.object.userData.tile].type].name, 1400);
});

// ───────── Schleife ─────────
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 56 : 42; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tweens.forEach((o) => o.step(now));
  if (busy && !over) followTarget(players[turn]);
  players.forEach((p, i) => { const h = p.mesh.userData.head; h.rotation.z = Math.sin(now / 700 + i) * 0.03; if (i === turn && !busy && !over) p.mesh.position.y = 0.37 + Math.abs(Math.sin(now / 260)) * 0.25; });
  podiumPawns.forEach((m) => { m.position.y += 0; const h = m.userData.head; h.rotation.y = Math.sin(now / 500 + m.userData.k) * 0.25; if (m.userData.k === 0) m.position.y = podium[0].h + Math.abs(Math.sin(now / 240)) * 0.35; });
  if (confettiOn) {
    cData.forEach((d, i) => { d.p.addScaledVector(d.v, dt); d.r.x += d.w * dt; d.r.y += d.w * 0.7 * dt; if (d.p.y < 0) { d.p.y = rnd(10, 16); d.p.x = rnd(-6, 6); } dm.position.copy(d.p); dm.rotation.set(d.r.x, d.r.y, d.r.z); dm.updateMatrix(); confetti.setMatrixAt(i, dm.matrix); });
    confetti.instanceMatrix.needsUpdate = true;
  }
  controls.update(); renderer.render(scene, camera);
});
$('load').remove(); hud();
window.__game = { players, get round() { return round; }, get over() { return over; }, tiles };
if (AUTO) setTimeout(takeTurn, 300); else nextTurn();
