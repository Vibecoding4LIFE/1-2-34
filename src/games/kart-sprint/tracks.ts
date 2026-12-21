// Kart-Sprint tracks: three hand-designed closed loops (control points + width), turned into a uniformly sampled centreline with
// tangents/normals/arc length. No DOM here – used by the host simulation and the client renderer.

export interface TrackDef {
  name: string;
  hw: number;                              // half width of the asphalt
  pts: [number, number][];                 // clockwise control points (closed Catmull-Rom)
  grass: string; ground: string;           // colours for the infield / strip
  decor: string[];                         // sprites used as scenery (seen from above)
}

export const GRASS = 70;                   // slow grass strip outside the asphalt before the hard barrier

export const TRACKS: TrackDef[] = [
  {
    name: 'Sonnen-Ring', hw: 105, grass: '#C3E2AE', ground: '#A9D39B', decor: ['baum_m', 'kaktus', 'stein_o', 'blume_o'],
    pts: [[0, -620], [520, -600], [940, -420], [1080, -60], [900, 300], [520, 420], [200, 260], [-100, 120], [-420, 280], [-800, 420], [-1100, 200], [-1120, -200], [-900, -500], [-500, -640]],
  },
  {
    name: 'Dschungel-Pfad', hw: 100, grass: '#AEDBB0', ground: '#8FC79A', decor: ['baum_m', 'busch_o', 'baum_r', 'stein_o'],
    pts: [[-900, -420], [-400, -520], [150, -460], [650, -300], [1000, -480], [1250, -200], [1100, 150], [700, 230], [350, 60], [0, 150], [-250, 420], [-650, 560], [-1000, 400], [-1180, 0]],
  },
  {
    name: 'Eis-Hufeisen', hw: 110, grass: '#E9F5FB', ground: '#A6DAF7', decor: ['baum_r', 'stein_o', 'busch_o'],
    pts: [[-1100, 300], [-1150, -250], [-800, -560], [0, -620], [800, -560], [1150, -250], [1100, 300], [850, 520], [600, 400], [560, 100], [420, -130], [0, -170], [-420, -130], [-560, 100], [-600, 400], [-850, 520]],
  },
];

export interface Track {
  def: TrackDef; idx: number; n: number; len: number; hw: number;
  x: Float32Array; y: Float32Array; tx: Float32Array; ty: Float32Array; nx: Float32Array; ny: Float32Array; s: Float32Array;
  min: [number, number]; max: [number, number];
}

const SPACING = 34;

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack(idx: number): Track {
  const def = TRACKS[idx % TRACKS.length], P = def.pts, m = P.length;
  // dense sampling of the spline, then resample at uniform arc length
  const dx: number[] = [], dy: number[] = [];
  for (let i = 0; i < m; i++) {
    const a = P[(i + m - 1) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m];
    for (let k = 0; k < 24; k++) { const t = k / 24; dx.push(catmull(a[0], b[0], c[0], d[0], t)); dy.push(catmull(a[1], b[1], c[1], d[1], t)); }
  }
  const dn = dx.length, cum: number[] = [0];
  for (let i = 1; i <= dn; i++) cum.push(cum[i - 1] + Math.hypot(dx[i % dn] - dx[i - 1], dy[i % dn] - dy[i - 1]));
  const total = cum[dn], n = Math.max(24, Math.round(total / SPACING)), step = total / n;
  const x = new Float32Array(n), y = new Float32Array(n), tx = new Float32Array(n), ty = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n), s = new Float32Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const target = i * step;
    while (j < dn - 1 && cum[j + 1] < target) j++;
    const f = (target - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    x[i] = dx[j] + (dx[(j + 1) % dn] - dx[j]) * f; y[i] = dy[j] + (dy[(j + 1) % dn] - dy[j]) * f; s[i] = target;
  }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, ux = x[b] - x[a], uy = y[b] - y[a], l = Math.hypot(ux, uy) || 1;
    tx[i] = ux / l; ty[i] = uy / l; nx[i] = -ty[i]; ny[i] = tx[i];
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) { minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]); minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]); }
  return { def, idx: idx % TRACKS.length, n, len: step * n, hw: def.hw, x, y, tx, ty, nx, ny, s, min: [minX, minY], max: [maxX, maxY] };
}

export interface Loc { i: number; t: number; s: number; lat: number; dist: number }

/** Find the closest point on the centreline, searching around the previous segment index (so shortcuts cannot teleport a kart). */
export function locate(tr: Track, px: number, py: number, hint: number, out: Loc): Loc {
  const n = tr.n;
  let best = Infinity, bi = hint, bt = 0;
  for (let k = -4; k <= 9; k++) {
    const i = (hint + k + n * 4) % n, j = (i + 1) % n;
    const ax = tr.x[i], ay = tr.y[i], vx = tr.x[j] - ax, vy = tr.y[j] - ay, l2 = vx * vx + vy * vy || 1;
    let t = ((px - ax) * vx + (py - ay) * vy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + vx * t - px, qy = ay + vy * t - py, d = qx * qx + qy * qy;
    if (d < best) { best = d; bi = i; bt = t; }
  }
  const j = (bi + 1) % n, segLen = tr.len / n;
  const cx = tr.x[bi] + (tr.x[j] - tr.x[bi]) * bt, cy = tr.y[bi] + (tr.y[j] - tr.y[bi]) * bt;
  const nxx = tr.nx[bi] + (tr.nx[j] - tr.nx[bi]) * bt, nyy = tr.ny[bi] + (tr.ny[j] - tr.ny[bi]) * bt;
  out.i = bi; out.t = bt; out.s = bi * segLen + bt * segLen; out.lat = (px - cx) * nxx + (py - cy) * nyy; out.dist = Math.sqrt(best);
  return out;
}

/** Point on the centreline at arc position s plus a lateral offset. */
export function pointAt(tr: Track, s: number, lat = 0): { x: number; y: number; a: number } {
  const seg = tr.len / tr.n, u = ((s % tr.len) + tr.len) % tr.len / seg, i = Math.floor(u) % tr.n, j = (i + 1) % tr.n, f = u - Math.floor(u);
  const x = tr.x[i] + (tr.x[j] - tr.x[i]) * f, y = tr.y[i] + (tr.y[j] - tr.y[i]) * f;
  const tx = tr.tx[i] + (tr.tx[j] - tr.tx[i]) * f, ty = tr.ty[i] + (tr.ty[j] - tr.ty[i]) * f, l = Math.hypot(tx, ty) || 1;
  return { x: x + (-ty / l) * lat, y: y + (tx / l) * lat, a: Math.atan2(ty, tx) };
}
