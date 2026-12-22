"""Fahrzeuge schraeg von vorn (_ab = faehrt nach unten) und von hinten (_auf). Gebaut mit Nase nach +x, Breite 1.6.
Bildmitte = Mitte der Standflaeche; die Laenge am Boden bleibt trotz Kippung massstabsgetreu (Kollision passt)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians; KIPP = 34; FONT = os.environ.get('SCHRIFT', '')

def karosse(st, farbe, **k):
    """st = Schnitte von hinten nach vorn: (x, halbe Breite unten, halbe Breite Mitte, z Mitte, halbe Breite oben, z oben, z unten)"""
    P = []
    for x, wu, wm, zm, wo, zo, zu in st: P += [(x, -wu, zu), (x, -wm, zm), (x, -wo, zo), (x, 0, zo + .03), (x, wo, zo), (x, wm, zm), (x, wu, zu)]
    n = 7; F = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(st) - 1) for i in range(n)]; m = (len(st) - 1) * n
    return netz('karosse', P, F + [tuple(range(n - 1, -1, -1)), tuple(range(m, m + n))], farbe, **k)
def rad(x, y, r=.36, b=.26, nabe='creme'):
    s = 1 if y > 0 else -1; roehre((x, y - s * b / 2, r), (x, y + s * b / 2, r), r, r * .96, 'tinte', 10, streu=.03); roehre((x, y + s * b * .45, r), (x, y + s * (b / 2 + .04), r), r * .55, r * .42, nabe, 8)
def reifen(xs, y=.68, r=.36, **k): [rad(x, s * y, r, **k) for x in xs for s in (-1, 1)]
def flach(x, y, z, b, t, h, f, **k): return block(x, y, z, b, t, h, f, min(b, t, h) * .3, False, **k)
def front(x, y=.5, z=.62, gr=.17, grill=True):
    for s in (-1, 1): roehre((x - .08, s * y, z), (x + .07, s * y, z), gr, gr * .8, 'creme', 8); roehre((x + .06, s * y, z), (x + .09, s * y, z), gr * .72, gr * .6, 'gelb', 8, leucht=.35)
    if grill: [flach(x + .02, 0, z - .1 + i * .11, .1, .5, .06, 'tinte') for i in range(2)]
def heck(x, y=.55, z=.62): [flach(x - .03, s * y, z - .1, .1, .26, .22, 'koralle', leucht=.2) for s in (-1, 1)]; flach(x - .03, 0, z - .16, .08, .42, .2, 'creme')
def stoss(x, z=.3, b=1.5): flach(x, 0, z, .16, b, .16, 'creme')
def blume(x, y, z, f='gelb', r=.2):
    o = stern(0, r, r * .55, 'creme', .06, 6); o.location = (x, y, z); kugel(x, y, z + .06, r * .36, f, 1)
def kabine(st, dach, f):
    karosse(st, 'glas', streu=.09); x0, x1, w, z = dach; prisma([(x0, -w), (x1, -w), (x1 + .06, -w * .6), (x1 + .06, w * .6), (x1, w), (x0, w)], z, .12, f, .05, .03)
def auto(i, f):
    reifen((-1.0, 1.0), .7); W = .78
    karosse([(-1.58, .6, .66, .5, .5, .74, .24), (-1.3, .7, W, .56, .64, .86, .2), (-.3, .72, W, .56, .7, .92, .2), (.75, .72, W, .56, .66, .88, .2), (1.35, .68, .74, .52, .56, .76, .2), (1.6, .54, .6, .46, .4, .6, .26)], f)
    for x in (-1.0, 1.0): [prisma([(x + a * .46, 0) for a in ()] or vieleck(6, .46, 0, 1, .2, x, s * .76), .5, .2, f, .06) for s in (-1, 1)]
    if i == 4:                                                                                   # Cabrio
        flach(-.35, 0, .86, 1.3, 1.16, .1, 'tinte'); karosse([(.42, .6, .6, .95, .5, 1.0, .88), (.24, .56, .56, 1.1, .46, 1.3, .9)], 'glas')
        for s in (-1, 1): block(-.2, s * .3, .9, .42, .42, .16, 'creme', .06); block(-.45, s * .3, .94, .16, .42, .4, 'creme', .06)
        block(-1.02, 0, .88, .4, 1.2, .16, 'creme', .06)
    else:
        kabine([(-1.15, .62, .62, .92, .46, .98, .84), (-.85, .62, .6, 1.1, .5, 1.36, .84), (.25, .62, .6, 1.1, .5, 1.36, .84), (.72, .58, .56, .92, .44, .96, .84)], (-.86, .2, .52, 1.32), f)
        for s in (-1, 1): flach(-.28, s * .55, .88, .1, .1, .46, f)
        if i == 0: blume(-.35, 0, 1.52, r=.32)
        if i == 1: o = prisma([(-1.2, 0), (-.9, -.2), (.5, -.24), (.95, 0), (.5, .24), (-.9, .2)], 1.54, .1, 'gelb', .04, .02); flach(0, 0, 1.64, 1.6, .07, .03, 'koralle'); [flach(x, 0, 1.44, .08, .9, .1, 'tinte') for x in (-.7, .1)]
        if i == 2: block(-.3, 0, 1.44, .34, .7, .26, 'gelb', .08); [flach(-.3 + d, s * .28, .5, .3, .06, .1, 'creme') for d in (-.5, .1) for s in (-2.75, 2.75)]
        if i == 3: [flach(x, 0, 1.44, .08, .96, .08, 'tinte') for x in (-.75, .05)]; block(-.55, -.2, 1.52, .5, .46, .3, 'koralle', .07); block(-.45, .28, 1.52, .62, .36, .22, 'gelb', .06); block(.02, -.1, 1.52, .36, .5, .2, 'lavendel', .06)
    for s in (-1, 1): block(.5, s * .84, .9, .16, .2, .16, f, .04, False); flach(-.35, s * .79, .66, .2, .04, .06, 'creme')
    front(1.54, .42, .56); heck(-1.58, .48, .58); stoss(1.62, .22, 1.2); stoss(-1.62, .22, 1.2)
def renner(i, f):
    for x, r, b in ((-1.05, .42, .42), (1.05, .36, .34)):
        for s in (-1, 1): rad(x, s * .66, r, b, 'gelb'); flach(x, s * .36, .34, .1, .4, .08, 'tinte')
    karosse([(-1.5, .24, .28, .44, .16, .56, .2), (-.9, .4, .44, .5, .26, .78, .16), (-.1, .46, .5, .5, .34, .7, .16), (.7, .3, .34, .42, .2, .56, .18), (1.5, .14, .17, .34, .1, .4, .2)], f)
    for s in (-1, 1): karosse([(-.8, .2, .22, .4, .14, .52, .14), (.1, .2, .24, .4, .14, .5, .14), (.35, .1, .12, .3, .06, .36, .14)], f).location.y = s * .5
    prisma([(1.35, -.74), (1.62, -.7), (1.7, 0), (1.62, .7), (1.35, .74)], .2, .1, 'creme', .03); [flach(1.45, s * .74, .2, .34, .06, .26, f) for s in (-1, 1)]
    [flach(-1.5, s * .3, .55, .1, .06, .42, 'tinte') for s in (-1, 1)]; block(-1.52, 0, .96, .36, 1.42, .1, 'creme', .04); [flach(-1.52, s * .72, .82, .42, .06, .3, f) for s in (-1, 1)]
    kugel(-.22, 0, .82, .27, 'creme', 1); flach(-.02, 0, .8, .14, .34, .12, 'tinte'); karosse([(-1.1, .05, .05, .8, .02, 1.05, .7), (-.55, .09, .1, .8, .06, 1.0, .7)], f); prisma(vieleck(8, .2, 0, 1, 1, .5, 0), .6, .05, 'creme', .02)
def fahrerhaus(f, x=1.75):
    karosse([(x - .6, .72, .78, .8, .7, 1.56, .24), (x + .3, .72, .78, .8, .68, 1.52, .24), (x + .66, .68, .74, .74, .62, .92, .24), (x + .74, .62, .68, .6, .56, .74, .28)], f)
    karosse([(x + .33, .58, .6, 1.1, .54, 1.44, .92), (x + .7, .6, .62, .96, .5, .98, .9)], 'glas'); [flach(x + .05, s * .77, .98, .42, .05, .4, 'glas') for s in (-1, 1)]; [block(x + .4, s * .9, 1.0, .1, .16, .32, 'tinte', .04, False) for s in (-1, 1)]
    prisma([(x - .5, -.5), (x + .2, -.44), (x + .2, .44), (x - .5, .5)], 1.54, .14, 'creme', .06); front(x + .76, .5, .5, .16); stoss(x + .8, .2, 1.4)
def laster(i, f):
    reifen((-1.9, -1.1, 1.65), .68, .4); flach(-.4, 0, .34, 4.1, 1.0, .2, 'tinte'); fahrerhaus('creme' if i != 3 else 'mint'); heck(-2.5, .6, .56)
    if i == 0:                                                                                   # Eiswagen
        block(-.78, 0, .5, 3.4, 1.6, 1.15, f, .14, False); [flach(-.9, s * .82, .95, 1.5, .06, .5, 'glas') for s in (-1, 1)]
        for j in range(6): prisma([(-1.75 + j * .34, -.94), (-1.42 + j * .34, -.94), (-1.42 + j * .34, .94), (-1.75 + j * .34, .94)], 1.62, .1, ('creme', 'koralle')[j % 2], .04)
        roehre((-1.0, 0, 1.7), (-1.0, 0, 2.15), .1, .34, 'karton', 8); kugel(-1.0, 0, 2.32, .36, 'creme', 1); kugel(-1.0, 0, 2.62, .25, 'koralle', 1)
    elif i == 1:                                                                                 # Koffer mit Stern
        block(-.78, 0, .5, 3.4, 1.62, 1.35, f, .12, False); [flach(x, 0, 1.84, .07, 1.44, .05, 'himmel') for x in (-2.1, -1.4, -.1, .55)]; o = stern(0, .52, .25, 'gelb', .14); o.location = (-.78, 0, 1.9); o.rotation_euler = (0, 0, R(90)); [flach(-.78, s * .82, .9, 2.8, .04, .18, 'creme') for s in (-1, 1)]; flach(-2.49, 0, .6, .04, .06, 1.1, 'himmel')
    elif i == 2:                                                                                 # Kipper mit Steinen
        block(-.78, 0, .5, 3.4, 1.62, .3, f, .08, False); [flach(-.78, s * .76, .7, 3.4, .12, .7, f) for s in (-1, 1)]; flach(-2.42, 0, .7, .12, 1.62, .6, f); flach(.86, 0, .7, .12, 1.62, .86, f); [flach(x, s * .84, .66, .12, .08, .74, 'gelb') for x in (-2, -.8, .4) for s in (-1, 1)]
        rnd = random.Random(8); [kugel(-2.0 + j * .3, rnd.uniform(-.42, .42), 1.12 + rnd.random() * .2, .32 + rnd.random() * .12, ('stein', 'grau', 'karton')[j % 3], 1, seed=j) for j in range(10)]
    elif i == 3:                                                                                 # Tankwagen (Milch)
        roehre((-2.45, 0, 1.12), (.85, 0, 1.12), .74, .74, 'creme', 12); [roehre((x, 0, 1.12), (x + .22, 0, 1.12), .78, .78, f, 12) for x in (-2.2, -1.0, .35)]; [roehre((x, 0, 1.8), (x, 0, 1.98), .24, .2, 'grau', 8) for x in (-1.5, -.2)]
    else:                                                                                        # Pritsche mit Geschenken
        block(-.78, 0, .5, 3.4, 1.62, .24, f, .06, False); [flach(-.78, s * .77, .7, 3.4, .08, .3, f) for s in (-1, 1)]; flach(-2.44, 0, .7, .08, 1.6, .3, f)
        for x, y, b, h, c, d in ((-1.95, -.3, .8, .7, 'koralle', 'creme'), (-1.85, .42, .56, .5, 'gelb', 'lavendel'), (-1.0, .22, .92, .9, 'mint', 'gelb'), (-.95, -.5, .5, .46, 'himmel', 'creme'), (-.02, -.18, .95, .72, 'gelb', 'koralle'), (.1, .52, .5, .44, 'rosa', 'creme')):
            block(x, y, .72, b, b * .9, h, c, .06, False); flach(x, y, .73 + h, b * 1.0, .13, .04, d); flach(x, y, .73 + h, .13, b * .9, .04, d); o = stern(0, .2, .1, d, .1, 6); o.location = (x, y, .82 + h)
def bus():
    reifen((-1.7, 1.6), .7, .4); karosse([(-2.5, .7, .76, .9, .68, 1.5, .26), (-2.35, .74, .8, .95, .7, 1.66, .22), (2.1, .74, .8, .95, .7, 1.66, .22), (2.46, .7, .76, .9, .64, 1.3, .24), (2.52, .66, .7, .7, .6, .86, .28)], 'gelb')
    for x in (-1.9, -1.15, -.4, .35, 1.1): [flach(x, s * .765, 1.0, .56, .08, .46, 'glas') for s in (-1, 1)]
    karosse([(2.2, .6, .62, 1.2, .56, 1.6, .98), (2.56, .62, .64, 1.0, .56, 1.24, .92)], 'glas'); flach(-2.5, 0, 1.0, .06, 1.1, .42, 'glas'); [flach(-.1, s * .815, .66, 4.6, .04, .1, 'tinte') for s in (-1, 1)]
    for x in (-1.6, 0): block(x, 0, 1.68, .7, .7, .14, 'creme', .06)
    flach(.95, 0, 1.68, .5, .9, .1, 'creme'); [kugel(2.25, s * .5, 1.7, .11, 'koralle', 1, leucht=.3) for s in (-1, 1)]; [kugel(-2.3, s * .5, 1.7, .11, 'koralle', 1, leucht=.3) for s in (-1, 1)]; block(2.3, 0, 1.6, .16, .8, .22, 'tinte', .04, False); front(2.5, .5, .56, .16); stoss(2.58, .22, 1.44); stoss(-2.58, .22, 1.44); heck(-2.52, .56, .66); [block(2.45, s * .95, 1.1, .1, .16, .34, 'tinte', .04, False) for s in (-1, 1)]
def traktor():
    for s in (-1, 1): rad(-.75, s * .68, .66, .36, 'gelb'); rad(1.0, s * .6, .4, .26, 'gelb'); prisma([(-1.35, s * .68 - .2), (-.2, s * .68 - .2), (-.2, s * .68 + .2), (-1.35, s * .68 + .2)], 1.24, .12, 'gruen', .05)
    karosse([(-.1, .34, .4, .8, .34, 1.1, .4), (1.2, .32, .38, .76, .3, 1.02, .4), (1.5, .28, .32, .7, .24, .9, .44)], 'gruen'); block(-.7, 0, .5, 1.2, .9, .5, 'gruen', .1)
    karosse([(-1.2, .46, .5, 1.3, .44, 1.86, 1.0), (-.25, .46, .5, 1.3, .42, 1.86, 1.0), (-.05, .46, .48, 1.1, .42, 1.2, 1.0)], 'glas'); block(-.7, 0, 1.86, 1.25, 1.14, .14, 'creme', .06); roehre((.75, .16, 1.0), (.75, .16, 1.66), .07, .09, 'tinte', 6); front(1.5, .2, .74, .11); heck(-1.32, .3, .8)
    block(-1.62, 0, .5, .4, .9, .12, 'karton', .04, False); [flach(-1.62, s * .3, .62, .3, .2, .36, 'karton') for s in (-1, 0, 1)]
def wagen(i, f, lok=False):
    [flach(0, s * .72, .06, 3.7, .16, .26, 'tinte') for s in (-1, 1)]
    if lok:
        karosse([(-1.98, .72, .8, .8, .7, 1.5, .2), (.9, .72, .8, .8, .7, 1.5, .2), (1.55, .66, .72, .7, .56, 1.05, .2), (1.98, .4, .44, .5, .34, .62, .24)], f); karosse([(.85, .58, .6, 1.2, .54, 1.54, .9), (1.5, .52, .54, 1.0, .46, 1.08, .9)], 'glas'); prisma([(-1.9, -.5), (.6, -.5), (.75, 0), (.6, .5), (-1.9, .5)], 1.5, .14, 'creme', .06); [flach(x, s * .79, .9, .5, .06, .36, 'glas') for x in (-1.3, -.5, .3) for s in (-1, 1)]; [flach(-.4, s * .81, .56, 3.0, .04, .12, 'gelb') for s in (-1, 1)]; kugel(1.86, 0, .66, .17, 'gelb', 1, leucht=.5); prisma([(1.6, -.6), (2.0, -.2), (2.0, .2), (1.6, .6)], .08, .2, 'gelb', .05)
    else:
        karosse([(-1.94, .72, .8, .8, .68, 1.46, .2), (1.94, .72, .8, .8, .68, 1.46, .2)], f); prisma([(-1.8, -.42), (1.8, -.42), (1.8, .42), (-1.8, .42)], 1.46, .14, 'creme', .06); [flach(x, s * .79, .9, .6, .06, .36, 'glas') for x in (-1.3, -.45, .4, 1.25) for s in (-1, 1)]; [block(x, 0, 1.6, .5, .5, .12, 'grau', .05) for x in (-1.1, 1.1)]
def zeig(name, bauen, laenge, hoch, px=122):
    for ri in ('ab', 'auf'):
        if not will(f'{name}_{ri}'): continue
        H = laenge + 2 * hoch * math.sin(R(KIPP)) + .1; B = 2.1; szene(px, round(px * H / B / 2) * 2, B, True, KIPP, 48); bauen(); s = bpy.context.scene; e = leer()
        for o in list(s.objects):
            if o.type == 'MESH' and not o.parent: o.parent = e
        e.scale.x = 1 / math.cos(R(KIPP)); e.rotation_euler = (0, 0, R(-90 if ri == 'ab' else 90)); bild(f'{name}_{ri}')
FARBEN = ['rosa', 'blau', 'pfirsich', 'mint', 'lavendel']
for i, f in enumerate(FARBEN): zeig(f'pb_auto{i}', lambda: auto(i, f), 3.3, 1.8); zeig(f'pb_laster{i}', lambda: laster(i, f), 5.2, 2.9 if i == 0 else 2.0)
for i, f in enumerate(('koralle', 'himmel', 'mint')): zeig(f'pb_renner{i}', lambda: renner(i, f), 3.4, 1.2); zeig(f'pb_wagen{i}', lambda: wagen(i, ('gelb', 'mint', 'himmel')[i]), 4, 1.8)
zeig('pb_bus', bus, 5.2, 2.0); zeig('pb_traktor', traktor, 3.4, 2.1); zeig('pb_lok', lambda: wagen(0, 'koralle', True), 4, 1.8)
