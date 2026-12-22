"""Bewegtes fuer Hintergruende, Spiele und Oberflaeche: Fahnen, Voegel, Schmetterlinge, Windrad, Fische, Knoepfe ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians
def dreieck(*p, f, e=None, **k): return netz('d', p, [tuple(range(len(p)))], f, k.pop('streu', .03), e, **k)
def tuch(ph, farbe, x0, z0, B, H, spitz=False, n=7, muster=None):
    """Stoff aus Papier: Falten laufen von der Stange nach aussen."""
    for r, (a, b, c) in enumerate(muster or [(0, 1, farbe)]):
        P, F = [], []
        for i in range(n + 1):
            x = i / n; y = math.sin(ph - x * 5) * .4 * x; hang = math.sin(ph - x * 5 + 1) * .2 * x - .1 * x; x *= .94 + .06 * math.cos(ph); h = H * (1 - x if spitz else 1)
            P += [(x0 + x * B, y, z0 + hang + (H - h) / 2 - H + h * (1 - a) ), (x0 + x * B, y, z0 + hang + (H - h) / 2 - H + h * (1 - b))]
        for i in range(n): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        netz('tuch', P, F, c, .05, seed=3 + r)
def reihe(name, n, w, h, breite, bau, oben=False, **k):
    for i in range(n):
        if will(name): szene(w, h, breite, oben, samples=k.get('samples', 28)); bau(i * math.tau / n, i); bild(f'{name}_{i:02d}')
# Fahnen
for nm, f in (('rot', 'koralle'), ('blau', 'blau'), ('gelb', 'gelb')):
    def bau(ph, i, f=f): roehre((-.8, 0, -1.3), (-.8, 0, 1.25), .07, .06, 'creme', 6); kugel(-.8, 0, 1.27, .12, 'gold', 1); tuch(ph, f, -.74, 1.15, 1.6, .95, True)
    reihe(f'pc_wimpel_{nm}', 8, 96, 132, 2.0, bau)
def ziel(ph, i):
    roehre((-1.3, 0, -1.5), (-1.3, 0, 1.45), .07, .06, 'creme', 6); kugel(-1.3, 0, 1.47, .13, 'gold', 1); n = 8
    for a in range(4):
        P, F = [], []
        for q in range(n + 1): x = q / n; y = math.sin(ph - x * 5) * .4 * x; v = math.sin(ph - x * 5 + 1) * .2 * x - .08 * x; P += [(-1.24 + x * 2.4, y, 1.3 + v - a * .38), (-1.24 + x * 2.4, y, 1.3 + v - (a + 1) * .38)]
        for t in (0, 1): netz('z', P, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(n) if (q + a) % 2 == t], ('creme', 'tinte')[t], .03)
reihe('pc_ziel', 8, 132, 146, 2.9, ziel)
def sack(ph, i):
    roehre((-1.15, 0, -1.5), (-1.15, 0, 1.0), .07, .06, 'creme', 6); a = Vector((-1.1, 0, .85))
    for j in range(5): b = a + Vector((.46, 0, math.sin(ph - j * .9) * .1 - .04)); roehre(a, b, .36 - j * .05, .36 - (j + 1) * .05, ('koralle', 'creme')[j % 2], 8); a = b
reihe('pc_windsack', 8, 132, 132, 2.9, sack)
# Kranich: Fluegelschlag
def kranich(ph, i):
    e = leer(); u = math.sin(ph) * 40 + 12
    netz('leib', [(-.8, 0, .1), (-.1, -.24, -.16), (-.1, .24, -.16), (.55, 0, .02), (-.1, 0, .26)], [(0, 1, 4), (0, 4, 2), (1, 3, 4), (3, 2, 4), (0, 2, 1), (1, 2, 3)], 'creme', .08, e); roehre((.42, 0, .02), (1.0, 0, .62), .13, .07, 'creme', 5, eltern=e); roehre((.95, 0, .62), (1.42, 0, .4), .12, .01, 'koralle', 5, eltern=e); roehre((-.65, 0, .1), (-1.35, 0, .62), .13, .02, 'creme', 5, eltern=e)
    for s in (-1, 1): w = netz('fluegel', [(-.5, 0, .1), (.42, 0, .1), (-.35, s * 1.25, .1), (-.05, s * .5, .22)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], ('rosa', 'lavendel')[s > 0], .1, e); w.rotation_euler = (R(s * u), 0, 0)
    e.rotation_euler = (R(38), 0, R(-10)); e.location.z = -math.sin(ph) * .08
reihe('pc_kranich', 8, 120, 96, 3.0, kranich)
def falter(ph, i):
    e = leer(); u = 18 + 58 * (.5 + .5 * math.sin(ph)); roehre((0, -.5, 0), (0, .55, 0), .05, .08, 'tinte', 6, eltern=e)
    for s in (-1, 1):
        w = leer(e); netz('o', [(0, .4, 0), (s * 1.0, .95, 0), (s * 1.05, .2, 0), (0, 0, 0), (s * .5, .4, .08)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'pfirsich', .08, w); netz('u', [(0, 0, 0), (s * .85, .05, 0), (s * .7, -.75, 0), (0, -.35, 0), (s * .4, -.2, .07)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'gelb', .08, w); w.rotation_euler = (0, R(-s * u), 0)
reihe('pc_falter', 6, 72, 72, 2.4, falter, True)
def fisch(ph, i):
    a = math.sin(ph); netz('leib', [(1.0, 0, 0), (.1, 0, .55), (-.6, a * .06, 0), (.1, 0, -.5), (.2, -.28, .02)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'pfirsich', .1); netz('schwanz', [(-.55, a * .06, 0), (-1.15, a * .3, .42), (-.95, a * .22, 0), (-1.15, a * .3, -.42)], [(0, 1, 2), (0, 2, 3)], 'koralle', .06); kugel(.55, -.22, .12, .08, 'tinte', 1)
reihe('pc_fisch', 6, 96, 60, 2.6, fisch)
# Einzelteile
if will('pc_windrad'):
    szene(160, 160, 2.4, True)
    for i in range(6): a = i * math.tau / 6; q = lambda r, w: (math.cos(a + w) * r, math.sin(a + w) * r); netz('blatt', [(0, 0, .05), (*q(1.05, 0), .05), (*q(.95, .75), .28), (*q(.5, .5), .34)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], ('koralle', 'creme', 'gelb', 'creme', 'himmel', 'creme')[i], .06)
    kugel(0, 0, .36, .16, 'gold', 1); bild('pc_windrad')
if will('pc_flocke'):
    szene(72, 72, 2.3, True)
    for i in range(6): o = prisma([(.05, -.1), (1.0, -.06), (1.08, 0), (1.0, .06), (.05, .1)], 0, .14, 'weiss', .05, .04); o.rotation_euler = (0, 0, i * math.tau / 6); q = prisma([(.5, -.05), (.8, .3), (.7, .34), (.42, .05)], 0, .12, 'himmel', .03); q.rotation_euler = (0, 0, i * math.tau / 6); q2 = prisma([(.42, -.05), (.7, -.34), (.8, -.3), (.5, .05)], 0, .12, 'himmel', .03); q2.rotation_euler = (0, 0, i * math.tau / 6)
    bild('pc_flocke')
if will('pc_blatt'): szene(64, 64, 2.3, True); netz('b', [(-1, -.3, 0), (-.2, -.62, .1), (1.0, .2, 0), (0, .55, .1), (0, 0, .34)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'pfirsich', .1); bild('pc_blatt')
if will('pc_ballon'):
    szene(110, 160, 2.5, False); n = 10; prof = [(.12, -.75), (.55, -.45), (.95, .15), (.9, .7), (.55, 1.1), (.1, 1.25)]
    for c in range(n):
        P = [(math.cos((c + d) * math.tau / n) * r, math.sin((c + d) * math.tau / n) * r, z + .45) for r, z in prof for d in (0, 1)]; netz('b', P, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(5)], ('rosa', 'creme', 'gelb', 'creme', 'himmel')[c % 5], .04)
    block(0, 0, -1.35, .5, .5, .4, 'karton', .06); [roehre((x * .2, -.2, -.96), (x * .5, -.4, -.1), .02, .02, 'tinte', 4) for x in (-1, 1)]; bild('pc_ballon')
if will('pc_stern'): szene(96, 96, 2.3, True); stern(0, 1.08, .5, 'gelb', .34); bild('pc_stern')
# Runde Spielknoepfe: Ruhe und gedrueckt
for nm, f in (('gelb', 'gelb'), ('rosa', 'rosa'), ('blau', 'blau'), ('mint', 'gruen')):
    for z in (0, 1):
        if will(f'pc_knopf_{nm}'): szene(196, 196, 2.42, True, 16, 40); prisma(vieleck(14, 1.12), 0, .22, 'creme', .1); prisma(vieleck(14, .98), .1, .24 if z else .62, f, .16, .05); bild(f'pc_knopf_{nm}_{z:02d}')
