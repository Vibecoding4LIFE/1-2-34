"""Einzelteile fuer bestimmte Spiele: Ochse, Papierbaelle, Eisscholle, Bande, Scheinwerfer, Tanzbuehne."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians
def loft(schnitte, farbe, n=8, e=None, **k):
    """Schnitte: (x, y, z, Radius x, Radius z) hintereinander entlang y."""
    P = [(x + math.cos((i + .5) * math.tau / n) * rx, y, z + math.sin((i + .5) * math.tau / n) * rz) for x, y, z, rx, rz in schnitte for i in range(n)]; m = len(schnitte)
    return netz('loft', P, [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(m - 1) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range((m - 1) * n, m * n))], farbe, eltern=e, **k)
def ochse(vorn):
    f, h = '#C98F63', '#E9C39C'
    loft([(0, .9, -.25, .75, .75), (0, .5, -.3, 1.0, .95), (0, -.3, -.35, 1.05, 1.0), (0, -.75, -.3, .8, .8)], f, 10, streu=.1)
    for s in (-1, 1): roehre((s * .55, -.3, -1.0), (s * .6, -.35, -1.75), .24, .2, f, 7); roehre((s * .6, -.35, -1.74), (s * .6, -.35, -1.9), .22, .24, 'tinte', 7)
    if vorn:
        loft([(0, -.6, .35, .6, .6), (0, -.95, .35, .72, .66), (0, -1.35, .15, .56, .5), (0, -1.6, .05, .46, .36)], f, 8, streu=.1); loft([(0, -1.55, -.05, .5, .34), (0, -1.78, -.08, .42, .28)], h, 8)
        for s in (-1, 1):
            kugel(s * .19, -1.82, -.03, .07, 'tinte', 1); kugel(s * .34, -1.4, .48, .17, 'weiss', 1); kugel(s * .33, -1.55, .46, .09, 'tinte', 1); netz('braue', [(s * .1, -1.6, .62), (s * .56, -1.5, .78), (s * .54, -1.45, .9), (s * .1, -1.55, .74)], [(0, 1, 2, 3)], 'tinte', .02)
            roehre((s * .5, -.95, .85), (s * 1.0, -1.0, 1.0), .15, .12, 'creme', 6); roehre((s * .98, -1.0, .98), (s * 1.2, -1.05, 1.5), .12, .02, 'creme', 6); netz('ohr', [(s * .62, -.95, .55), (s * 1.25, -.9, .45), (s * .7, -.95, .22), (s * .8, -1.05, .42)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], f)
        netz('pony', [(-.35, -1.25, .85), (.35, -1.25, .85), (0, -1.5, .52), (0, -1.0, 1.1)], [(0, 1, 2), (0, 3, 1)], '#8A5A3A')
    else:
        for s in (-1, 1): roehre((s * .5, .9, .62), (s * 1.0, .9, .85), .15, .12, 'creme', 6); roehre((s * .98, .9, .83), (s * 1.2, .9, 1.35), .12, .02, 'creme', 6); netz('ohr', [(s * .6, .6, .4), (s * 1.15, .6, .3), (s * .65, .6, .05)], [(0, 1, 2)], f)
        loft([(0, .4, .42, .55, .5), (0, .8, .45, .62, .56)], f, 8); 
if will('pd_ochse_vorn'): szene(260, 300, 3.2, False); ochse(True); bild('pd_ochse_vorn')
if will('pd_ochse_hinten'): szene(260, 300, 3.2, False); ochse(False); bild('pd_ochse_hinten')
for nm, f in (('weiss', 'creme'), ('gold', 'gold')):
    if will('pd_ball_' + nm):
        szene(120, 120, 2.3); rnd = random.Random(6); import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); [setattr(v, 'co', v.co * (.86 + rnd.random() * .26)) for v in bm.verts]; bm.verts.ensure_lookup_table(); P = [tuple(v.co) for v in bm.verts]; F = [tuple(v.index for v in q.verts) for q in bm.faces]; netz('ball', P, F, f, .12, seed=4); bild('pd_ball_' + nm)
if will('pd_scholle'):
    szene(460, 460, 2.3, True, 14); rnd = random.Random(3); n = 26; r = [1 + (.035 if i % 2 else -.02) for i in range(n)]; p = [(math.cos(i * math.tau / n) * r[i], math.sin(i * math.tau / n) * r[i]) for i in range(n)]; prisma(p, -.1, .34, 'himmel', .08); q = [(x * .97, y * .97) for x, y in p]
    P = [(x, y, .26) for x, y in q]; k = len(P)
    for ri, m in ((.66, 13), (.32, 7)): P += [(math.cos((i + .3 * m) * math.tau / m) * ri, math.sin((i + .3 * m) * math.tau / m) * ri, .27 + rnd.random() * .05) for i in range(m)]
    P.append((0, 0, .3)); from mathutils.geometry import delaunay_2d_cdt as d; t = d([Vector(v[:2]) for v in P], [], [], 0, .0001); netz('eis', [(v.x, v.y, min(P, key=lambda w: (w[0] - v.x) ** 2 + (w[1] - v.y) ** 2)[2]) for v in t[0]], [tuple(f) for f in t[2]], '#F2FBFF', .05, seed=2); bild('pd_scholle')
if will('pd_buehne'):
    szene(460, 460, 2.3, True, 14); prisma(vieleck(28, 1.05), -.12, .36, 'nacht', .06)
    for i in range(14): a, b = i * math.tau / 14, (i + 1) * math.tau / 14; netz('s', [(0, 0, .3), (math.cos(a), math.sin(a), .25), (math.cos((a + b) / 2) * 1.0, math.sin((a + b) / 2), .29), (math.cos(b), math.sin(b), .25)], [(0, 1, 2), (0, 2, 3)], ('lavendel', '#9C86D2')[i % 2], .05, seed=i)
    bild('pd_buehne')
if will('pd_lampe'): szene(120, 150, 2.5, False); roehre((0, 0, -1.4), (0, 0, -.3), .1, .08, 'tinte', 6); e = leer(); roehre((0, .5, .3), (0, -.45, .3), .55, .8, 'lavendel', 10, eltern=e); roehre((0, -.44, .3), (0, -.52, .3), .68, .62, 'gelb', 10, eltern=e, leucht=.5); e.rotation_euler = (R(12), 0, 0); bild('pd_lampe')
if will('pd_bande'): szene(48, 256, .6); block(0, 0, 0, .54, 3.14, .4, 'holz', .1); bild('pd_bande')
