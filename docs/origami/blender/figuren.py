"""Spielfiguren: zwoelf Falttiere mit Gelenken. Die Spielerfarbe wird als Schluesselfarbe Magenta gerendert und im Spiel umgefaerbt.
Ausgabe je Tier: f<nr>_<bild>.png (Bewegungen), h<nr>_v / h<nr>_s (Kopf von vorn / seitlich), g<nr> (grosses Bild)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians
K, K2, K3 = '#FF00FF', '#D400D4', '#A000A0'       # Spielerfarbe hell / mittel / dunkel
CR, DU, WE = '#FFF3DF', '#3B3038', '#FFFFFF'
TIERE = ['hase', 'fuchs', 'baer', 'katze', 'frosch', 'panda', 'pinguin', 'dino', 'elefant', 'loewe', 'einhorn', 'koala']

def form(ringe, farbe, n=8, e=None, dreh=.5, **k):
    """Gefalteter Koerper aus waagrechten Ringen (z, rx, ry, y-Versatz), jede Seite in zwei Dreiecke geknickt."""
    P, F = [], []
    for a, (z, rx, ry, yo) in enumerate(ringe):
        for i in range(n): w = (i + dreh + (a % 2) * .5) * math.tau / n; P.append((math.cos(w) * rx, math.sin(w) * ry + yo, z))
    for a in range(len(ringe) - 1):
        for i in range(n):
            j = (i + 1) % n; u, v = a * n, (a + 1) * n
            F += [(u + i, u + j, v + i), (u + j, v + j, v + i)] if a % 2 == 0 else [(u + i, v + j, v + i), (u + i, u + j, v + j)]
    m = len(ringe); F += [tuple(range(n - 1, -1, -1)), tuple(range((m - 1) * n, m * n))]
    return netz('form', P, F, farbe, eltern=e, **{'streu': .12, **k})

def flach(pts, dick, farbe, e, **k):
    """Gefaltetes Blatt: Vieleck (x,z) mit erhobener Mitte nach vorn (-y) und hinten."""
    n = len(pts); cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
    P = [(x, 0, z) for x, z in pts] + [(cx, -dick, cz), (cx, dick, cz)]
    return netz('flach', P, [(i, (i + 1) % n, n) for i in range(n)] + [((i + 1) % n, i, n + 1) for i in range(n)], farbe, eltern=e, **{'streu': .1, **k})

def g(x, y, z, eltern): o = leer(eltern); o.location = (x, y, z); return o

GES = {}                                                              # Gesichter: Name -> Teile, die nur dort zu sehen sind
def nur(gesicht, *teile): GES.setdefault(gesicht, []).extend(teile)
def zeig(gesicht):
    for n, t in GES.items():
        for o in t: o.hide_render = n != gesicht
def bogen(e, x, y, z, b, h, dick=.03):
    q = [(-b, -h * .5), (-b * .5, h * .3), (0, h * .5), (b * .5, h * .3), (b, -h * .5)]
    return [roehre((x + u[0], y + abs(u[0]) * .3, z + u[1]), (x + v[0], y + abs(v[0]) * .3, z + v[1]), dick, dick, DU, 6, eltern=e, streu=0) for u, v in zip(q, q[1:])]
def auge(e, x, y, z, r=.135, w=1.0):
    a = g(x, y, z, e); a.rotation_euler = (0, 0, R(26) * (1 if x > 0 else -1))
    o = kugel(0, 0, 0, r, DU, 2, 1.35, eltern=a, streu=0); o.scale = (w, .5, 1); s = kugel(-.035, -r * .52, r * .55, r * .34, WE, 1, eltern=a, streu=0, leucht=1); s2 = kugel(.04, -r * .5, -r * .35, r * .17, WE, 1, eltern=a, streu=0, leucht=1)
    nur('normal', o, s, s2); nur('zu', *bogen(a, 0, -r * .6, -.03, r * 1.05, -r * .55)); nur('froh', *bogen(a, 0, -r * .6, .02, r * 1.05, r * 1.0, .036))
    for q in (-1, 1): nur('au', roehre((-r * .85, -r * .55, q * r * .85), (r * .85, -r * .55, -q * r * .85), .036, .036, DU, 6, eltern=a, streu=0))
    if DETAIL['falz']:
        b = netz('braue', [(-.12, -.05, r * 1.75), (.12, -.05, r * 1.75), (.09, -.09, r * 2.15), (-.09, -.09, r * 2.15)], [(0, 1, 2, 3)], K3 if e.get('hell') is None else DU, eltern=a, streu=0); b.rotation_euler = (0, R(9 if x > 0 else -9), 0)
        sx = 1 if x > 0 else -1; netz('wange', [(sx * .1, .02, -.3), (sx * .3, .16, -.26), (sx * .27, .14, -.4), (sx * .13, .04, -.42)], [(0, 1, 2, 3)], '#FF9C86', eltern=a, streu=.02)
    return a

def nase(e, y, z, b=.13, farbe=DU): return netz('nase', [(-b, y, z + b * .5), (b, y, z + b * .5), (0, y + .02, z - b * .6), (0, y - b * .7, z + b * .15)], [(0, 3, 1), (1, 3, 2), (2, 3, 0), (0, 1, 2)], farbe, eltern=e)
def mund(e, y, z, b=.12):
    p = [(-b * 1.5, .06, b * .55), (-b * .7, .0, -b * .1), (0, -.02, -b * .28), (b * .7, .0, -b * .1), (b * 1.5, .06, b * .55)]
    for u, v in zip(p, p[1:]): roehre((u[0], y - .03 + u[1], z + u[2]), (v[0], y - .03 + v[1], z + v[2]), .024, .024, DU, 5, eltern=e, streu=0)
    o = netz('auf', [(-b * 1.1, y - .05, z - .0), (b * 1.1, y - .05, z - .0), (b * .8, y - .07, z - b * 1.3), (0, y - .08, z - b * 1.9), (-b * .8, y - .07, z - b * 1.3)], [(0, 1, 2, 3, 4)], '#7A3434', eltern=e, streu=0); u = netz('zunge', [(-b * .6, y - .085, z - b * 1.1), (b * .6, y - .085, z - b * 1.1), (0, y - .09, z - b * 1.75)], [(0, 1, 2)], '#FF8F78', eltern=e, streu=0); nur('froh', o, u); nur('au', *[kugel(0, y - .05, z - b * .5, b * .6, '#7A3434', 1, 1.2, eltern=e, streu=0)])

def baue(t):
    w = leer(); r = dict(wurzel=w); rumpf = g(0, 0, .62, w); r['rumpf'] = rumpf
    bauch, haupt, arm, bein, fuss = CR, K, K, K, K2
    if t == 'panda': haupt, arm, bein, fuss = CR, K, K, K2
    if t == 'pinguin': fuss = '#FFB046'
    kb = CR if t == 'panda' else K
    form([(-.12, .36, .32, 0), (.12, .56, .48, 0), (.5, .54, .46, 0), (.86, .36, .33, 0), (1.0, .2, .2, 0)], kb, 8, rumpf)
    form([(-.04, .2, .1, -.36), (.16, .37, .14, -.42), (.5, .35, .13, -.41), (.78, .17, .09, -.31)], bauch, 7, rumpf, streu=.04)
    # Halstuch in Spielerfarbe: man erkennt die Farbe auch bei Panda und Pinguin
    if t in ('panda', 'pinguin'):
        form([(.8, .45, .42, 0), (.9, .5, .47, 0), (1.0, .4, .38, 0)], K, 9, rumpf); tz = g(.28, -.42, .84, rumpf); flach([(-.1, .05), (.12, .05), (.2, -.42), (0, -.34), (-.08, -.46)], .06, K2, tz)
    # Beine
    for s, n in ((-1, 'bl'), (1, 'br')):
        b = g(s * .27, 0, .66, w); r[n] = b
        if t == 'pinguin': form([(-.5, .13, .13, 0), (-.1, .2, .2, 0)], K, 6, b)
        else: form([(-.52, .18, .18, 0), (-.25, .2, .2, 0), (.06, .25, .25, 0)], bein, 6, b)
        f = g(0, 0, -.5, b); r['f' + n[1]] = f
        netz('fuss', [(-.2, .18, -.14), (.2, .18, -.14), (.23, -.26, -.14), (-.23, -.26, -.14), (-.15, .14, .1), (.15, .14, .1), (.17, -.12, .1), (-.17, -.12, .1), (0, -.36, -.12), (0, -.24, .02)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7), (2, 8, 9), (8, 3, 9), (2, 9, 6), (9, 3, 7), (6, 9, 7), (0, 3, 8, 2, 1)], fuss, eltern=f)
    # Arme
    for s, n in ((-1, 'al'), (1, 'ar')):
        a = g(s * .44, 0, 1.38, w); r[n] = a
        if t == 'pinguin': fl = g(0, 0, 0, a); flach([(-.1, .08), (.1, .08), (.17, -.35), (.02, -.72), (-.15, -.35)], .09, K, fl); fl.rotation_euler = (0, 0, R(90))
        else: form([(-.62, .1, .1, 0), (-.52, .17, .17, 0), (-.34, .15, .15, 0), (.0, .13, .13, 0), (.08, .06, .06, 0)], arm, 6, a); form([(-.68, .08, .08, 0), (-.6, .15, .15, 0), (-.5, .165, .165, 0)], K2 if t != 'panda' else K3, 6, a)
    # Kopf
    k = g(0, -.02, 1.6, w); r['kopf'] = k; GES.clear()
    if t == 'panda': k['hell'] = 1
    H = CR if t in ('panda',) else K
    if t != 'frosch' and t != 'einhorn' and t != 'dino':
        form([(-.06, .3, .28, 0), (.12, .64, .53, 0), (.38, .78, .635, 0), (.66, .77, .635, 0), (.94, .61, .53, .02), (1.16, .3, .28, .04)], H, 11, k, dreh=.25)
        if DETAIL['falz'] and t != 'katze': netz('stirn', [(0, -.66, .66), (.15, -.57, .9), (0, -.42, 1.12), (-.15, -.57, .9), (0, -.63, .9)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], K2, eltern=k, streu=.12)
    yv = -.6
    if t in ('hase', 'baer', 'katze', 'koala', 'panda', 'loewe'):
        form([(.1, .14, .1, yv + .1), (.2, .27, .17, yv + .04), (.36, .24, .16, yv + .04), (.46, .1, .1, yv + .1)], CR, 7, k, streu=.04)
    if t == 'hase':
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .27, .05, 1.0, k); r[n] = o; flach([(-.15, 0), (.15, 0), (.22, .55), (.04, 1.12), (-.18, .6)], .11, K, o); i = g(0, -.075, .1, o); flach([(-.08, .02), (.08, .02), (.11, .45), (.02, .8), (-.09, .45)], .05, '#FFD9C2', i); o['ruhe'] = R(s * 11)
        for s in (-1, 1): auge(k, s * .33, yv - .0, .56)
        nase(k, yv - .13, .4, .09, '#E8745F'); mund(k, yv - .13, .32, .09); netz('zahn', [(-.06, yv - .12, .25), (.06, yv - .12, .25), (.05, yv - .1, .12), (-.05, yv - .1, .12)], [(0, 1, 2, 3)], WE, eltern=k); s = g(0, .5, .15, rumpf); r['schwanz'] = s; kugel(0, .08, 0, .2, CR, 1, eltern=s)
    if t == 'fuchs':
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .42, 0, .98, k); r[n] = o; flach([(-.24, -.06), (.24, -.1), (.05 * s, .58)], .14, K, o); i = g(s * .01, -.09, .05, o); flach([(-.11, 0), (.12, 0), (.02 * s, .3)], .05, DU, i); o['ruhe'] = R(s * 12)
        for s in (-1, 1): netz('backe', [(0, yv - .07, .44), (s * .34, yv - .02, .42), (s * .82, -.2, .52), (s * .7, -.36, .12), (s * .12, yv - .02, .06)], [(0, 1, 4), (1, 2, 3), (1, 3, 4)], CR, eltern=k, streu=.04)
        o = netz('schnauze', [(-.22, yv + .1, .46), (.22, yv + .1, .46), (.18, yv + .1, .2), (-.18, yv + .1, .2), (0, yv - .42, .33), (0, yv - .05, .56)], [(0, 5, 4), (5, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], CR, eltern=k); nase(k, yv - .4, .36, .1)
        for s in (-1, 1): auge(k, s * .32, yv + .01, .62)
        s = g(0, .38, .1, rumpf); r['schwanz'] = s; s1 = loftz([(0, 0, .1), (.3, .12, .2), (.62, .42, .3), (.85, .85, .24)], K, s); loftz([(.84, .83, .245), (.92, 1.1, .16), (.92, 1.34, .02)], CR, s)
    if t in ('baer', 'panda', 'koala', 'loewe'):
        gr = dict(baer=.25, panda=.26, koala=.42, loewe=.2)[t]; ax = dict(baer=.5, panda=.5, koala=.74, loewe=.46)[t]; az = dict(baer=1.02, panda=1.02, koala=.86, loewe=1.0)[t]
        for s, n in ((-1, 'ol'), (1, 'or')):
            o = g(s * ax, .06 if t != 'loewe' else -.12, az, k); r[n] = o; q = [(math.cos((i + .5) * math.tau / 8) * gr, math.sin((i + .5) * math.tau / 8) * gr + .04) for i in range(8)]
            flach(q, .13, K if t != 'panda' else K, o); i = g(0, -.09, .0, o); flach([(x * .6, z * .6) for x, z in q], .06, '#FFE3CC' if t != 'panda' else K3, i); o['ruhe'] = R(s * 6)
        if t == 'panda':
            for s in (-1, 1): i = g(s * .33, yv + .035, .56, k); i.rotation_euler = (0, R(s * 24), R(26 * s)); flach([(math.cos(j * math.tau / 7) * .2, math.sin(j * math.tau / 7) * .26) for j in range(7)], .05, K2, i)
        for s in (-1, 1): auge(k, s * .32, yv - (.05 if t == 'panda' else 0), .58)
        if t == 'koala': o = form([(.22, .1, .08, yv - .06), (.32, .17, .13, yv - .08), (.55, .13, .1, yv - .04), (.62, .05, .05, yv)], DU, 7, k)
        else: nase(k, yv - .13, .4, .12)
        mund(k, yv - .13, .3 if t != 'koala' else .2, .09)
        if t == 'loewe':
            m = g(0, .1, .52, k); m.rotation_euler = (0, 0, 0)
            for i in range(13): q = i * math.tau / 13; o = g(math.cos(q) * .66, 0, math.sin(q) * .62, m); o.rotation_euler = (0, -q + R(90), 0); flach([(-.24, -.1), (.24, -.1), (.03, .48)], .16, (K2, K3)[i % 2], o)
            s = g(0, .4, .1, rumpf); r['schwanz'] = s; roehre((0, 0, 0), (0, .5, .3), .05, .05, K, 6, eltern=s); roehre((0, .5, .3), (0, .72, .7), .05, .04, K, 6, eltern=s); kugel(0, .74, .78, .15, K3, 1, 1.3, eltern=s)
        else: s = g(0, .48, .15, rumpf); r['schwanz'] = s; kugel(0, .04, 0, .15, K if t != 'panda' else K2, 1, eltern=s)
    if t == 'katze':
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .43, 0, 1.0, k); r[n] = o; flach([(-.23, -.08), (.23, -.12), (.1 * s, .44)], .13, K, o); i = g(s * .01, -.085, .03, o); flach([(-.11, 0), (.11, 0), (.05 * s, .24)], .05, '#FFD9C2', i); o['ruhe'] = R(s * 9)
        for s in (-1, 1):
            auge(k, s * .33, yv, .58)
            for q in (-1, 0, 1): roehre((s * .28, yv - .02, .32 + q * .05), (s * .82, yv - .02, .34 + q * .13), .014, .008, DU, 4, eltern=k, streu=0)
        for q in (-.16, 0, .16): netz('streif', [(q - .05, -.44 - (.03 if q == 0 else 0), 1.02), (q + .05, -.44 - (.03 if q == 0 else 0), 1.02), (q, -.6, .8)], [(0, 1, 2)], K3, eltern=k)
        nase(k, yv - .13, .4, .08, '#E8745F'); mund(k, yv - .13, .32, .09); s = g(0, .4, .1, rumpf); r['schwanz'] = s; loftz([(0, 0, .1), (.35, .05, .1), (.6, .3, .1), (.62, .7, .1), (.45, 1.0, .06)], K, s)
    if t == 'frosch':
        form([(-.06, .3, .28, 0), (.12, .74, .56, 0), (.4, .86, .62, 0), (.72, .7, .54, .02), (.92, .36, .3, .04)], K, 9, k, dreh=.25); form([(.02, .34, .14, -.36), (.18, .6, .16, -.46), (.33, .6, .14, -.5)], CR, 8, k, streu=.04)
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .4, -.18, .84, k); r[n] = o; kugel(0, 0, .1, .27, K, 1, eltern=o); kugel(0, -.13, .12, .2, WE, 2, eltern=o, streu=0); nur('normal', kugel(0, -.29, .13, .12, DU, 2, 1.3, eltern=o, streu=0), kugel(-.04, -.4, .2, .04, WE, 1, eltern=o, streu=0, leucht=1)); nur('zu', *bogen(o, 0, -.36, .1, .14, -.07)); nur('froh', *bogen(o, 0, -.36, .13, .14, .13, .036)); [nur('au', roehre((-.11, -.36, .12 + q * .11), (.11, -.36, .12 - q * .11), .034, .034, DU, 6, eltern=o, streu=0)) for q in (-1, 1)]; o['ruhe'] = 0
        for s in (-1, 1): roehre((0, -.655, .33), (s * .3, -.6, .36), .022, .022, DU, 5, eltern=k, streu=0); roehre((s * .3, -.6, .36), (s * .5, -.47, .46), .022, .012, DU, 5, eltern=k, streu=0); netz('backe', [(s * .62, -.42, .3), (s * .46, -.55, .3), (s * .54, -.5, .4)], [(0, 1, 2)], '#FF9C86', eltern=k)
    if t == 'pinguin':
        form([(.12, .3, .2, -.4), (.3, .6, .3, -.36), (.6, .62, .3, -.36), (.8, .46, .24, -.34), (.88, .2, .14, -.36)], CR, 9, k, streu=.04); netz('stirn', [(-.17, -.56, .98), (.17, -.56, .98), (0, -.71, .62)], [(0, 1, 2)], K, eltern=k)
        for s in (-1, 1): auge(k, s * .27, yv - .0, .6)
        netz('schnabel', [(-.17, yv + .04, .42), (.17, yv + .04, .42), (0, yv, .52), (0, yv - .34, .36), (0, yv + .02, .28)], [(0, 2, 3), (2, 1, 3), (1, 4, 3), (4, 0, 3)], '#FFB046', eltern=k)
        o = g(0, .05, 1.14, k); r['ol'] = o; flach([(-.08, 0), (.08, 0), (.16, .3)], .06, K2, o); flach([(-.08, 0), (.08, 0), (-.08, .36)], .06, K, o); o['ruhe'] = 0; s = g(0, .44, .0, rumpf); r['schwanz'] = s; netz('sw', [(-.14, 0, .1), (.14, 0, .1), (0, .34, -.04), (0, 0, -.08)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], K2, eltern=s)
    if t == 'dino':
        form([(-.06, .28, .28, 0), (.16, .56, .56, -.06), (.52, .64, .62, -.06), (.9, .5, .5, 0), (1.1, .22, .26, .04)], K, 8, k, dreh=.25); form([(.02, .3, .22, -.62), (.14, .44, .36, -.66), (.34, .42, .34, -.64), (.46, .22, .2, -.56)], K, 8, k); form([(.0, .28, .2, -.64), (.1, .43, .34, -.68), (.17, .44, .35, -.67)], CR, 8, k, streu=.04)
        for s in (-1, 1): auge(k, s * .36, -.52, .66); kugel(s * .13, -.97, .38, .03, DU, 1, eltern=k, streu=0); netz('zahn', [(s * .2, -1.0, .19), (s * .3, -.95, .19), (s * .25, -.99, .08)], [(0, 1, 2)], WE, eltern=k)
        for i, (y, z) in enumerate(((-.16, 1.08), (.2, 1.06), (.48, .78), (.58, .42))): o = g(0, y, z, k); o.rotation_euler = (R(-30 * i + 10), 0, R(90)); flach([(-.17, -.04), (.17, -.04), (0, .34)], .08, '#FFC94F', o)
        for z in (.75, .4): o = g(0, .4, z, rumpf); o.rotation_euler = (R(-70), 0, R(90)); flach([(-.16, -.06), (.16, -.06), (0, .28)], .07, '#FFC94F', o)
        s = g(0, .34, .06, rumpf); r['schwanz'] = s; loftz([(-.1, .02, .34), (.35, -.12, .24), (.75, -.14, .14), (1.1, .06, .03)], K, s)
    if t == 'elefant':
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .6, .06, .58, k); r[n] = o; flach([(0, .44), (s * .42, .56), (s * .78, .2), (s * .68, -.36), (s * .3, -.52), (0, -.24)], .1, K, o); i = g(s * .03, -.06, .0, o); flach([(s * .06, .28), (s * .38, .4), (s * .6, .13), (s * .52, -.24), (s * .26, -.34), (s * .06, -.14)], .05, '#FFD9C2', i); o['ruhe'] = 0
        for s in (-1, 1): auge(k, s * .33, yv + .02, .66); netz('zahn', [(s * .2, yv + .02, .26), (s * .32, yv + .06, .27), (s * .27, yv - .2, .14), (s * .26, yv + .04, .15)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], WE, eltern=k)
        o = g(0, yv + .1, .5, k); r['ruessel'] = o; loftz2([(0, 0, .22), (-.26, -.16, .17), (-.4, -.44, .14), (-.52, -.7, .13), (-.76, -.78, .14)], K, o); s = g(0, .46, .3, rumpf); r['schwanz'] = s; roehre((0, 0, 0), (0, .2, -.35), .04, .03, K, 5, eltern=s); kugel(0, .22, -.4, .07, K3, 1, eltern=s)
    if t == 'einhorn':
        form([(-.06, .3, .3, 0), (.2, .5, .5, -.02), (.6, .58, .56, -.02), (.98, .46, .48, .02), (1.16, .22, .26, .06)], K, 8, k, dreh=.25); form([(.0, .24, .2, -.5), (.14, .38, .32, -.56), (.36, .37, .32, -.52), (.52, .26, .22, -.42)], CR, 8, k, streu=.04)
        for s, n in ((-1, 'ol'), (1, 'or')): o = g(s * .34, .04, 1.04, k); r[n] = o; flach([(-.12, -.06), (.12, -.06), (.06 * s, .34)], .1, K, o); o['ruhe'] = R(s * 14)
        for s in (-1, 1): auge(k, s * .37, -.47, .64); kugel(s * .13, -.86, .3, .032, DU, 1, eltern=k, streu=0)
        mund(k, -.89, .18, .08); roehre((0, -.3, 1.02), (0, -.52, 1.72), .13, .015, '#FFCB45', 6, eltern=k)
        for i, (y, z, d) in enumerate(((-.2, 1.12, 20), (.16, 1.12, -20), (.42, .9, -55), (.52, .56, -85), (.5, .22, -110))): o = g(0, y, z, k); o.rotation_euler = (R(d), 0, R(90)); flach([(-.24, -.1), (.24, -.1), (.12, .3), (-.1, .24)], .14, ('#FFF3DF', K3)[i % 2], o)
        s = g(0, .42, .2, rumpf); r['schwanz'] = s; loftz([(0, 0, .08), (.3, .1, .16), (.55, -.1, .2), (.66, -.5, .04)], K3, s)
    return r

def loftz(p, farbe, e, n=6):
    """Schlauch im Raum (y, z, Radius)."""
    P = []; 
    for i, (y, z, rr) in enumerate(p):
        a, b = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; d = Vector((0, b[0] - a[0], b[1] - a[1])).normalized(); q = d.cross(Vector((1, 0, 0)))
        for j in range(n): w = (j + (i % 2) * .5) * math.tau / n; P.append(tuple(Vector((0, y, z)) + Vector((1, 0, 0)) * math.cos(w) * rr + q * math.sin(w) * rr))
    F = [f for a in range(len(p) - 1) for j in range(n) for f in ((a * n + j, a * n + (j + 1) % n, (a + 1) * n + j), (a * n + (j + 1) % n, (a + 1) * n + (j + 1) % n, (a + 1) * n + j))] + [tuple(range(n)), tuple(range((len(p) - 1) * n, len(p) * n))]
    return netz('schlauch', P, F, farbe, eltern=e)
loftz2 = loftz

GRUND = dict(z=0, vor=0, kopf=0, kopfz=0, kopfs=0, al=0, ar=0, als=14, ars=14, bl=0, br=0, hl=0, hr=0, fl=0, fr=0, ohr=0, schwanz=0, sq=1, dreh=0, kipp=0, x=0)
def pose(r, **k):
    v = {**GRUND, **k}; w = r['wurzel']; w.location = (v['x'], 0, v['z']); w.scale = (1 + (1 - v['sq']) * .6, 1 + (1 - v['sq']) * .6, v['sq']); w.rotation_euler = (R(v['kipp']), 0, R(v['blick'] + v['dreh']))
    vor = R(v['vor']); r['rumpf'].rotation_euler = (vor, 0, 0)
    def dr(x, z): return (x, -math.sin(vor) * (z - .62), .62 + math.cos(vor) * (z - .62))
    r['kopf'].location = dr(0, 1.6); r['kopf'].rotation_euler = (R(v['kopf']) + vor * .3, R(v['kopfs']), R(v['kopfz']))
    for n, s in (('al', -1), ('ar', 1)): r[n].location = dr(s * .44, 1.38); r[n].rotation_euler = (R(v[n]), R(-s * v[n + 's']), 0)
    for n, s in (('bl', -1), ('br', 1)): r[n].location = (s * .27, 0, .66 + v['h' + n[1]]); r[n].rotation_euler = (R(v[n]), 0, 0); r['f' + n[1]].rotation_euler = (R(v['f' + n[1]]), 0, 0)
    for n in ('ol', 'or'):
        if n in r: r[n].rotation_euler = (R(v['ohr']), r[n]['ruhe'] + (R(v['ohr'] * .5) if n == 'ol' else -R(v['ohr'] * .5)), 0)
    if 'ruessel' in r: r['ruessel'].rotation_euler = (R(v['ohr'] * 1.4), 0, R(v['schwanz'] * .4))
    if 'schwanz' in r: r['schwanz'].rotation_euler = (R(v['ohr'] * -.8), 0, R(v['schwanz']))

def lauf(i, n=8, blick=58):
    p = i / n * math.tau; s, c = math.sin(p), math.cos(p)
    # Bein schwingt, das vordere hebt sich; Arme gegengleich, Koerper federt zweimal je Zyklus
    return dict(blick=blick, z=.1 * abs(math.sin(p)) + .02, vor=13, kopf=-6 + 5 * math.cos(2 * p), kopfs=3 * s, bl=-s * 52, br=s * 52, hl=max(0, c) * .22, hr=max(0, -c) * .22, fl=max(0, c) * 38, fr=max(0, -c) * 38, al=s * 62, ar=-s * 62, als=20, ars=20, ohr=16 * math.cos(2 * p + .8), schwanz=16 * s, sq=1 + .035 * math.cos(2 * p + math.pi), dreh=6 * s)
S = 58
def misch(a, b, t):                          # Zwischenbild: jede Gelenkstellung auf halbem Weg
    a, b = {**GRUND, **a}, {**GRUND, **b}; return {k: a[k] * (1 - t) + b[k] * t for k in b if k in a}
def steh_(i, n=6): q = i / n * math.tau; s, c = math.sin(q), math.cos(q); return dict(blick=S, sq=1 + .02 * s, kopf=2 * s, kopfs=3 * c, al=4 * s, ar=4 * s, schwanz=18 * s, ohr=4 * c)
def jubel(i, n=8):                           # zwei weiche Huepfer, die Arme winken gegengleich
    q = i / n * math.tau; h = abs(math.sin(q)); w = math.cos(q); return dict(blick=18, z=.27 * h, sq=.91 + .15 * h, al=-10, ar=-10, als=139 + 12 * w, ars=139 - 12 * w, kopf=-12, kopfs=8 * w, ohr=16 - 28 * h, schwanz=24 * w, bl=16 * math.sin(q), br=-16 * math.sin(q), fl=14 * h, fr=14 * h)
RUHE = steh_(0)
AIR = dict(blick=S, z=.18, sq=1.09, al=-150, ar=-150, als=26, ars=26, bl=24, br=-14, fl=30, fr=26, kopf=-10, ohr=-18, vor=6)
FALL = dict(blick=S, z=.12, sq=1.03, al=-95, ar=-95, als=58, ars=58, bl=-28, br=26, hl=.1, hr=.1, kopf=8, ohr=30, vor=4)
LAND = dict(blick=S, z=0, sq=.8, al=34, ar=34, als=44, ars=44, kopf=10, ohr=22)
HIT = dict(blick=S, vor=-24, kopf=-16, al=-70, ar=-110, als=50, ars=50, bl=-34, br=8, ohr=-26, kipp=-8, z=.04)
LIEGT = dict(blick=S, kipp=-82, z=.42, x=1.15, al=-150, ar=-120, als=40, ars=60, bl=-20, br=14, ohr=-14, kopf=-10)
SCH = [dict(blick=S, vor=20, kopf=-4, al=-88, ar=-88, als=4, ars=4, bl=34, br=-26, fr=22, ohr=8), dict(blick=S, vor=30, kopf=-10, al=-92, ar=-92, als=2, ars=2, bl=44, br=-34, fr=30, ohr=16, z=.0)]
ZIEH = [dict(blick=S, vor=-26, kopf=10, al=-74, ar=-88, als=2, ars=2, bl=-34, br=-16, fl=26, fr=14, ohr=6), dict(blick=S, vor=-36, kopf=20, al=-80, ar=-94, als=2, ars=2, bl=-44, br=-22, fl=34, fr=20, ohr=16)]
SITZ = dict(blick=S, z=-.34, bl=-88, br=-88, al=-62, ar=-62, als=8, ars=8, vor=4)
TRAUR = dict(blick=30, vor=16, kopf=26, al=10, ar=10, als=8, ars=8, ohr=28, sq=.96)
ZIEL = dict(blick=S, vor=6, al=-150, ar=30, als=16, ars=22, bl=-26, br=26, fr=24, ohr=-10)
WURF = dict(blick=S, vor=26, al=-50, ar=40, als=6, ars=26, bl=-40, br=34, fr=34, ohr=18)
BILDER = [lauf(i, 12) for i in range(12)] + [steh_(i) for i in range(6)] + [AIR, FALL, LAND]              # 0-11 laufen, 12-17 stehen, 18-20 Luft, Fallen, Landen
BILDER += [jubel(i) for i in range(8)] + [HIT, misch(HIT, LIEGT, .5), LIEGT]                             # 21-28 jubeln, 29 getroffen, 30-31 umfallen, liegen
BILDER += [SCH[0], misch(*SCH, .5), SCH[1], ZIEH[0], misch(*ZIEH, .5), ZIEH[1]]                          # 32-34 schieben, 35-37 ziehen
BILDER += [misch(RUHE, SITZ, .5), SITZ, misch(RUHE, TRAUR, .5), TRAUR, misch(RUHE, ZIEL, .5), ZIEL, misch(ZIEL, WURF, .5), WURF, misch(LAND, RUHE, .5), misch(RUHE, HIT, .5)]  # 38-47 Zwischenbilder und Haltungen
BILDER += [{**lauf(i, 10, b), 'dreh': 4 * math.sin(i / 10 * math.tau)} for b in (0, 180) for i in range(10)]  # 48-57 laufen nach vorn, 58-67 nach hinten
GESICHT = {**{i: 'froh' for i in range(21, 29)}, 29: 'au', 30: 'au', 31: 'au', 47: 'au', 41: 'zu'}
B, HH = 136, 168
FEIN, GROSS = 2.0, 2.4                                             # Aufloesung der Bewegungsbilder im Spiel / auf Siegertreppe und Profil
GROSSE = list(range(12, 18)) + list(range(21, 29))                   # stehen und jubeln
RAND = int(os.environ.get('RAND', 0))                                # zusaetzlicher Rand in px: fuer hohe Spruenge, Ohren, Hoerner und liegende Figuren
EINZELN = set(filter(None, os.environ.get('EINZELN', '').split(',')))   # nur diese Bilder, z. B. f0_23,p0_22

def kamera(w, h, breite, mitte, tilt=12, x=0):
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w, h; c = s.camera; c.data.ortho_scale = breite * max(w, h) / w; t = R(tilt)
    c.location = (x, -20 * math.cos(t), mitte + 20 * math.sin(t)); c.rotation_euler = (math.pi / 2 - t, 0, 0)

def nur_kopf(r):
    for o in list(bpy.context.scene.objects):
        p = o; drin = False
        while p: drin |= p == r['kopf']; p = p.parent
        if o.type == 'MESH' and not drin: bpy.data.objects.remove(o)

for nr, t in enumerate(TIERE):
    if will(f'f{nr}_'):
        szene(round(B * FEIN), round(HH * FEIN), 3.3, False, samples=20); DETAIL['falz'] = .012; r = baue(t); zeig('normal'); bpy.context.scene.render.use_persistent_data = True; kamera(round(B * FEIN) + 2 * RAND, round(HH * FEIN) + 2 * RAND, 3.3 * (round(B * FEIN) + 2 * RAND) / round(B * FEIN), 1.72)
        for i, b in enumerate(BILDER):
            if EINZELN and f'f{nr}_{i:02d}' not in EINZELN: continue
            zeig(GESICHT.get(i, 'normal')); pose(r, **b); bild(f'f{nr}_{i:02d}')
    if will(f'p{nr}_'):
        szene(round(B * GROSS), round(HH * GROSS), 3.3, False, samples=36); DETAIL['falz'] = .013; r = baue(t); zeig('normal'); bpy.context.scene.render.use_persistent_data = True; kamera(round(B * GROSS) + 2 * RAND, round(HH * GROSS) + 2 * RAND, 3.3 * (round(B * GROSS) + 2 * RAND) / round(B * GROSS), 1.72)
        for i in GROSSE:
            if EINZELN and f'p{nr}_{i:02d}' not in EINZELN: continue
            zeig(GESICHT.get(i, 'normal')); pose(r, **BILDER[i]); bild(f'p{nr}_{i:02d}')
    if will(f'g{nr}_') or will(f'h{nr}_'):
        szene(360, 420, 3.35, False, samples=40); DETAIL['falz'] = .013; r = baue(t); zeig('normal'); sc = bpy.context.scene; sc.render.use_persistent_data = True; kamera(360, 420, 3.35, 1.72)
        pose(r, blick=24, als=16, ars=128, ar=-14, kopfs=5, kopf=-4, ohr=6, schwanz=14); bild(f'g{nr}_0')
        nur_kopf(r); m = dict(hase=2.45, loewe=2.12, einhorn=2.35, frosch=2.12, koala=2.12, elefant=2.1).get(t, 2.2); br = dict(hase=2.35, loewe=2.4, einhorn=2.3, koala=2.45, elefant=2.95).get(t, 2.1)
        kamera(300, 300, br, m, 6); pose(r, blick=0)
        for n in ('normal', 'zu', 'froh', 'au'): zeig(n); bild(f'h{nr}_v_{n}')
        sc.render.use_persistent_data = False; zeig('normal'); pose(r, blick=48)
        for o in sc.objects: o.hide_render |= o.name.startswith(('braue', 'wange')) and o.parent.location.x > 0
        bild(f'h{nr}_s_normal')
