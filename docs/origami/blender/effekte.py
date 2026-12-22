"""Effekt-Streifen (pe_*): Klecks, Rauch, Glitzer, Welle, Wasser, Blitz, Flamme, Konfetti, Wirbelsterne, Herz. Dazu Kart und Auto in Schluesselfarbe."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians; T = math.tau; K, K2, K3 = '#FF00FF', '#D800D8', '#B000B0'
aus = lambda t: 1 - (1 - t) ** 3                                      # schnell los, weich aus
def zack(n, r, ri, seed, dreh=0): rn = random.Random(seed); return [(math.cos(dreh + i * math.pi / n) * (r if i % 2 == 0 else ri) * (.8 + rn.random() * .4), math.sin(dreh + i * math.pi / n) * (r if i % 2 == 0 else ri) * (.8 + rn.random() * .4)) for i in range(2 * n)]
def dreieck(x, y, z, s, f, rnd, **k):
    if s < .03: return
    o = netz('fetzen', [(-s, -s * .7, 0), (s, -s * .8, .05), (s * .2, s, 0), (0, 0, s * .5)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (2, 1, 0)], f, **k); o.location = (x, y, z); o.rotation_euler = (rnd.random() * 1.2, rnd.random() * 1.2, rnd.random() * T)
def reihe(name, n, w, h, br, fn, **k):
    if not will(name): return
    for i in range(n): szene(w, h, br, samples=28, **k); fn((i + .5) / n, i, random.Random(5)); bild(f'{name}_{i:02d}')

def klecks(t, i, r):
    g = aus(min(1, t * 1.5)); prisma(zack(9, .55 + 1.15 * g, .4 + .7 * g, 3, .2), 0, .12 + .2 * (1 - t), K, .08, .1 * (1 - t) + .04, streu=.12)
    for j in range(11): a = j * T / 11 + r.random() * .4; d = (1.1 + r.random() * .85) * g; s = (.1 + r.random() * .14) * (1 if t < .8 else 1); prisma(vieleck(6, s, a, 1.4, 1, math.cos(a) * d, math.sin(a) * d), 0, .16, (K, K2)[j % 2], .04)
reihe('pe_klecks', 7, 200, 200, 4.4, klecks)
def rauch(t, i, r):
    g = aus(t); f = max(0, 1 - max(0, t - .35) / .62)
    for j in range(9): a = j * T / 9 + r.random() * .5; d = (.25 + r.random() * .5) * 1.7 * g; s = (.34 + r.random() * .28) * (.55 + .6 * g) * f; (s > .04) and kugel(math.cos(a) * d, math.sin(a) * d + .5 * t, j * .05, s, ('creme', 'papier', 'weiss')[j % 3], 1)
reihe('pe_rauch', 7, 150, 150, 4.2, rauch)
def glitzer(t, i, r):
    g = aus(t)
    for j in range(9):
        a = j * T / 9 + r.random() * .5; d = (.35 + r.random() * .75) * 1.7 * g; s = (.2 + r.random() * .32) * math.sin(min(1, t * 1.15 + r.random() * .12) * math.pi); 
        if s > .04: o = stern(0, s, s * .34, ('gelb', 'gold', 'creme')[j % 3], .16, 4, t * 2 + j); o.location = (math.cos(a) * d, math.sin(a) * d, 0)
    s = .95 * max(0, 1 - t * 1.9); s > .05 and stern(.2, s, s * .4, 'creme', .2, 4, t)
reihe('pe_glitzer', 7, 170, 170, 4.2, glitzer)
def welle(t, i, r):
    g = .35 + 1.6 * aus(t); dick = .42 * (1 - t) + .03; n = 18
    for j in range(n): a, b = j * T / n, (j + .86) * T / n; q = [(math.cos(a) * g, math.sin(a) * g, 0), (math.cos(b) * g, math.sin(b) * g, 0), (math.cos(b) * (g - dick), math.sin(b) * (g - dick), 0), (math.cos(a) * (g - dick), math.sin(a) * (g - dick), 0), (math.cos((a + b) / 2) * (g - dick / 2), math.sin((a + b) / 2) * (g - dick / 2), .2 * (1 - t))]; netz('w', q, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], ('creme', 'himmel')[j % 2])
reihe('pe_welle', 6, 200, 200, 4.3, welle)
def wasser(t, i, r):
    for j in range(13):
        a = R(25 + 130 * j / 12); v = 1.6 + r.random() * 1.3; x, z = math.cos(a) * v * t * 1.25, math.sin(a) * v * t * 1.9 - 3.2 * t * t; s = (.2 + r.random() * .16) * (1 - max(0, t - .6) / .45)
        if z > -.4 and s > .04: o = netz('tropfen', [(-s, 0, 0), (s, 0, 0), (0, 0, s * 1.9), (0, -s * .7, s * .3), (0, 0, -s * .7)], [(0, 3, 2), (3, 1, 2), (0, 4, 3), (4, 1, 3)], ('himmel', 'glas', 'blau')[j % 3]); o.location = (x, 0, z); o.rotation_euler = (0, math.atan2(x, 1.4) * .8, 0)
    g = aus(t)
    for q in range(2): e = .4 + (1.2 + .5 * q) * g; o = prisma([(math.cos(j * T / 12) * e, math.sin(j * T / 12) * e * .28) for j in range(12)], 0, .03, ('glas', 'weiss')[q], .01) if (t < .85 - q * .3) else None; o and setattr(o, 'rotation_euler', (R(80), 0, 0)); o and setattr(o, 'location', (0, .5 + q, -.35))
reihe('pe_wasser', 7, 180, 180, 4.0, wasser, oben=False)
def blitz(t, i, r):
    rn = random.Random(i * 3 + 1); p = [(rn.uniform(-.35, .35), 2.0 - j * .8) for j in range(6)]; b = (.3, .36, .3, .22, .12)[i]
    for a, c in zip(p, p[1:]): netz('b', [(a[0] - b, a[1], 0), (a[0] + b, a[1], 0), (c[0] + b * .8, c[1], 0), (c[0] - b * .8, c[1], 0), ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, .3)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'gelb', leucht=.35)
reihe('pe_blitz', 5, 100, 220, 2.0, blitz)
def flamme(t, i, r):
    a = t * T
    for s, f, z in ((1, 'koralle', 0), (.68, 'pfirsich', .2), (.38, 'gelb', .4)): netz('f', [(-.55 * s, -.9, z), (0, -1.15, z), (.55 * s, -.9, z), (.62 * s, -.1 * s, z), (.2 * s + .12 * math.sin(a + s * 3), (1.25 + .18 * math.sin(a * 2 + s)) * s, z), (-.3 * s, .3 * s, z), (-.62 * s, -.2 * s, z), (.0, -.35, z + .3)], [(j, (j + 1) % 7, 7) for j in range(7)], f, leucht=.12)
reihe('pe_flamme', 6, 90, 150, 1.6, flamme)
def konfetti(t, i, r):
    for j in range(34): a = R(90 + r.uniform(-62, 62)); v = 1.8 + r.random() * 2.6; x = math.cos(a) * v * aus(t) * .95; y = -1.7 + math.sin(a) * v * aus(t) * 1.0 - 1.1 * t * t; s = (.1 + r.random() * .09) * (1 if t < .75 else (1 - t) * 4); o = s > .02 and netz('k', [(-s, -s * 1.5, 0), (s, -s * 1.5, 0), (s, s * 1.5, 0), (-s, s * 1.5, 0), (0, 0, s * .8)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], ('rosa', 'mint', 'gelb', 'himmel', 'lavendel', 'koralle', 'pfirsich')[j % 7]); o and (setattr(o, 'location', (x, y, j * .02)), setattr(o, 'rotation_euler', (r.random() * 3 + t * 7, r.random() * 3 + t * 5, r.random() * 6)))
reihe('pe_konfetti', 9, 230, 200, 4.6, konfetti)
def wirbel(t, i, r):
    for j in range(3): a = (t + j / 3) * T; x, y = math.cos(a) * 1.25, math.sin(a) * .42; s = .42 - y * .22; o = stern(0, s, s * .48, 'gelb', .2); o.location = (x, y, -y); o.rotation_euler = (0, 0, a)
reihe('pe_wirbel', 8, 130, 70, 3.6, wirbel)
def herz(t, i, r):
    g = max(0, t - .18) * 1.4
    for s in (-1, 1):
        p = [(0, -.95), (s * .55, -.4), (s * .95, .15), (s * .9, .62), (s * .5, .85), (s * .12, .6), (0, .42), (s * .16, .1), (-s * .06, -.2), (s * .12, -.55)]; e = leer(); netz('h', [(x, y, 0) for x, y in p] + [(s * .5, .2, .4)], [(j, (j + 1) % 10, 10) for j in range(10)], 'koralle', eltern=e); e.location = (s * g * .85, -g * g * 1.1, 0); e.rotation_euler = (0, 0, -s * g * 1.1); q = 1 - max(0, t - .7) * 2.4; e.scale = (q, q, q)
reihe('pe_herz', 6, 130, 130, 3.4, herz)
def pustewind(t, i, r):
    for j in range(5): a = R(-26 + 13 * j); d = .3 + 3.0 * aus(t) * (1 - abs(j - 2) * .12); s = .34 * math.sin(min(1, t * 1.05) * math.pi); s > .04 and netz('p', [(d * math.cos(a) - 1.9 + s * 1.7, math.sin(a) * d, 0), (d * math.cos(a) - 1.9 - s, math.sin(a) * d + s, 0), (d * math.cos(a) - 1.9 - s * .4, math.sin(a) * d, .1), (d * math.cos(a) - 1.9 - s, math.sin(a) * d - s, 0)], [(0, 1, 2), (0, 2, 3)], ('creme', 'glas')[j % 2])
reihe('pe_puste', 6, 180, 150, 4.2, pustewind)

def kart():
    for x, y in ((-.95, .78), (-.95, -.78), (.95, .74), (.95, -.74)): roehre((x, y - .2, .3), (x, y + .2, .3), .34, .34, 'tinte', 10, streu=.05); roehre((x, y + (.2 if y > 0 else -.24), .3), (x, y + (.24 if y > 0 else -.2), .3), .17, .14, 'creme', 7)
    prisma([(-1.3, -.42), (-.6, -.62), (.5, -.5), (1.25, -.3), (1.42, 0), (1.25, .3), (.5, .5), (-.6, .62), (-1.3, .42)], .22, .34, K, .12, .05); netz('nase', [(.45, -.36, .56), (.45, .36, .56), (1.36, 0, .5), (.6, 0, .82)], [(0, 2, 3), (2, 1, 3), (1, 0, 3)], K2)
    prisma([(.9, -.72), (1.2, -.72), (1.3, 0), (1.2, .72), (.9, .72)], .2, .16, 'creme', .05); prisma([(-1.48, -.74), (-1.18, -.74), (-1.18, .74), (-1.48, .74)], .72, .14, K2, .05, .03); [block(-1.3, s * .45, .4, .1, .1, .36, 'tinte', .02) for s in (-1, 1)]
    prisma(vieleck(8, .5, .2, 1.1, 1, -.45), .5, .2, 'tinte', .06); prisma(vieleck(8, .36, .2, 1.1, 1, -.45), .62, .12, 'papier', .04); roehre((-1.3, .25, .45), (-1.62, .25, .5), .1, .13, 'stein', 7); roehre((-1.3, -.25, .45), (-1.62, -.25, .5), .1, .13, 'stein', 7)
if will('pe_kart'): szene(180, 138, 3.35, True, 0, 40); DETAIL['falz'] = .012; kart(); bild('pe_kart'); DETAIL['falz'] = 0
def wagen(f, f2, name):
    if not will(name): return
    szene(192, 156, 3.4, True, 0, 40); DETAIL['falz'] = .012
    for x in (-.85, .9): [roehre((x, s * .92 - .16, .3), (x, s * .92 + .16, .3), .34, .34, 'tinte', 10) for s in (-1, 1)]
    prisma([(-1.42, -.7), (-1.2, -.95), (1.1, -.95), (1.42, -.6), (1.52, 0), (1.42, .6), (1.1, .95), (-1.2, .95), (-1.42, .7)], .2, .5, f, .18, .06); prisma([(-1.0, -.62), (.5, -.62), (.72, 0), (.5, .62), (-1.0, .62)], .62, .34, f2, .14, .05)
    netz('scheibe', [(.52, -.6, .82), (.98, -.66, .7), (1.08, .0, .7), (.98, .66, .7), (.52, .6, .82), (.68, 0, .95)], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5)], 'glas'); prisma([(-1.62, -.8), (-1.36, -.8), (-1.36, .8), (-1.62, .8)], .86, .12, 'creme', .04, .02)
    for s in (-1, 1): kugel(1.4, s * .62, .52, .15, 'gelb', 1, leucht=.3); flach_ = block(-1.4, s * .6, .45, .1, .3, .14, 'koralle', .03, leucht=.2); prisma([(-1.1, s * .74 - .07), (1.05, s * .74 - .07), (1.05, s * .74 + .07), (-1.1, s * .74 + .07)], .68, .05, 'creme', .02)
    bild(name); DETAIL['falz'] = 0
wagen('#6FB2EE', '#4E92D6', 'pe_auto_blau'); wagen('#F0776C', '#D95B52', 'pe_auto_rot')

def pinsel(b):                                # drei Pinsel: Stiel aus Karton, Zwinge, Borsten in Schluesselfarbe
    e = leer(); e.rotation_euler = (0, 0, R(-40)); roehre((0, .25, 0), (0, 1.75, 0), .16 + b * .1, .07, 'holzhell', 7, eltern=e); roehre((0, -.1, 0), (0, .3, 0), .2 + b * .42, .17 + b * .12, 'stein', 8, eltern=e); w = .2 + b * .46
    netz('borsten', [(-w, -.1, 0), (w, -.1, 0), (w * 1.25, -.75, 0), (w * .35, -1.25 - b * .3, 0), (-w * .9, -.9, 0), (0, -.55, w * .9)], [(0, 5, 1), (1, 5, 2), (2, 5, 3), (3, 5, 4), (4, 5, 0)], K, eltern=e)
for i in range(3):
    if will(f'pe_pinsel_{i}'): szene(96, 96, 3.6, True, 0, 40); DETAIL['falz'] = .012; pinsel(i * .5); bild(f'pe_pinsel_{i}'); DETAIL['falz'] = 0
if will('pe_wolke'):                          # Wolke fuer den Hintergrund: gefaltete Baeusche mit flachem Boden
    szene(260, 130, 5.2, True, 0, 40); DETAIL['falz'] = .012
    for x, y, r, f in ((-1.55, -.3, .6, '#EAF2FA'), (-.7, .1, .92, 'weiss'), (.5, .0, .84, '#F4F8FC'), (1.5, -.32, .56, 'weiss')): kugel(x, y, 0, r, f, 1, 1, streu=.09)
    prisma([(-2.0, -.95), (1.95, -.95), (2.15, -.7), (1.7, -.48), (-1.75, -.48), (-2.2, -.7)], .2, .9, '#E3EDF7', .1, .06); bild('pe_wolke'); DETAIL['falz'] = 0
