"""Baut die Schrift „Tag or Run Block“: Block-Buchstaben mit gekappten, weich gerundeten Ecken.
Aufruf: python schrift_bauen.py <Zielordner>   (braucht fonttools und shapely)
Jeder Buchstabe besteht aus Strichen, die einer Mittellinie folgen. Dadurch ist er überall gleich dick und hat keine Zacken.
Zwei Schnitte: Block (voll) und Noppen (nur die Noppen, zum Drüberlegen)."""
import sys, os, math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Polygon, Point, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely import affinity
D, H = 170, 700          # Strichdicke, Höhe
AUSSEN, INNEN = 30, 12   # Rundung außen und in den Innenecken
KAPPE = 96               # so viel wird von jeder Ecke der Mittellinie abgeschnitten
SCHRAEG = 8              # Grad Neigung
U, M, O = D / 2, H / 2, H - D / 2   # Mittellinien unten, Mitte, oben

def weg(*p, k=KAPPE, d=D):
    """Strich durch die Punkte. Ecken werden gekappt; ein dritter Wert am Punkt setzt die Kappe einzeln."""
    zu = p[0][:2] == p[-1][:2] and len(p) > 2; q = list(p[:-1] if zu else p); n = len(q); aus = []
    for i, e in enumerate(q):
        if not zu and i in (0, n - 1): aus.append(e[:2]); continue
        a, b = q[i - 1], q[(i + 1) % n]; la, lb = math.dist(e[:2], a[:2]), math.dist(e[:2], b[:2])
        w = min(e[2] if len(e) > 2 else k, la * (.5 if zu or i > 1 else .9), lb * (.5 if zu or i < n - 2 else .9))
        aus += [e[:2]] if w == 0 else [(e[0] + (a[0] - e[0]) * w / la, e[1] + (a[1] - e[1]) * w / la), (e[0] + (b[0] - e[0]) * w / lb, e[1] + (b[1] - e[1]) * w / lb)]
    if zu: aus.append(aus[0])
    linie = LineString(aus); flaeche = linie.buffer(d / 2, cap_style='flat', join_style='mitre', mitre_limit=3)
    return flaeche, [linie]
def nur(form): return form, []            # Fläche ohne Noppen-Linie
def oben(*teile):                          # auf Zeilenhöhe zuschneiden
    f, l = plus(*teile); return f & box(-500, 0, 1500, H), l
def plus(*teile): return unary_union([t[0] for t in teile]), [x for t in teile for x in t[1]]
def ohne(t, form): return t[0] - form, t[1]
def bewege(t, x=0, y=0, sx=1, sy=1, w=0, um=(0, 0)):
    f = lambda g: affinity.translate(affinity.scale(affinity.rotate(g, w, origin=um), sx, sy, origin=(0, 0)), x, y)
    return f(t[0]), [f(a) for a in t[1]]
def eck(x0, y0, x1, y1): return nur(box(x0, y0, x1, y1))
def poly(*p): return nur(Polygon(p))
B = 475          # rechte Mittellinie der meisten Buchstaben
STAMM = weg((U, 0), (U, H))
G = {}
G['A'] = plus(weg((U, 0), (U, O), (B, O), (B, 0), k=112), weg((U, 236), (B, 236), d=150))
G['B'] = plus(STAMM, weg((U, U), (B, U), (B, M), (U, M)), weg((U, M), (B - 22, M), (B - 22, O), (U, O)))
G['C'] = weg((B, 246), (B, U), (U, U), (U, O), (B, O), (B, 454), k=104)
G['D'] = plus(STAMM, weg((U, U), (B + 10, U), (B + 10, O), (U, O), k=130))
G['E'] = plus(STAMM, weg((U, U), (490, U)), weg((U, M), (440, M), d=140), weg((U, O), (490, O)))
G['F'] = plus(STAMM, weg((U, M - 20), (430, M - 20), d=140), weg((U, O), (485, O)))
G['G'] = weg((290, 322, 0), (B, 322, 0), (B, U), (U, U), (U, O), (B, O), (B, 474), k=104)
G['H'] = plus(STAMM, weg((B, 0), (B, H)), weg((U, M), (B, M)))
G['I'] = STAMM
G['J'] = weg((B - 40, H), (B - 40, U), (0, U))
G['K'] = oben(STAMM, weg((130, 255), (520, 760)), weg((250, 420), (520, -50)))
G['L'] = plus(STAMM, weg((U, U), (470, U)))
G['M'] = oben(STAMM, weg((634, 0), (634, H)), weg((56, 770), (355, 250, 0), (654, 770), d=146))
G['N'] = oben(STAMM, weg((B + 10, 0), (B + 10, H)), weg((66, 730), (B + 20, -30)))
G['O'] = weg((U, U), (B + 6, U), (B + 6, O), (U, O), (U, U), k=118)
G['P'] = plus(STAMM, weg((U, 250), (B, 250), (B, O), (U, O)))
G['Q'] = oben(G['O'], weg((330, 240), (600, -60), d=140))
G['R'] = oben(STAMM, weg((U, 270), (B - 6, 270), (B - 6, O), (U, O)), weg((290, 300), (508, -50)))
G['S'] = weg((B + 40, O), (U, O), (U, M), (B - 6, M), (B - 6, U), (0, U))
G['T'] = plus(weg((0, O), (550, O)), weg((275, 0), (275, O)))
G['U'] = weg((U, H), (U, U), (B, U), (B, H), k=118)
G['V'] = oben(weg((60, 740), (262, 0)), weg((522, 740), (320, 0)), poly((205, 0), (377, 0), (310, 260), (272, 260)))
G['W'] = oben(weg((56, 770), (200, 40, 0), (410, 740, 0), (620, 40, 0), (764, 770), d=140)); G['W'] = (G['W'][0] - box(290, 590, 530, 720), G['W'][1])
G['X'] = oben(weg((55, 760), (525, -60)), weg((525, 760), (55, -60)))
G['Y'] = oben(weg((50, 760), (290, 330)), weg((530, 760), (290, 330)), weg((290, 0), (290, 345)))
G['Z'] = plus(weg((20, O), (520, O)), oben(weg((425, O + 30), (115, U - 30))), weg((20, U), (520, U)))
G['Z'] = (G['Z'][0] & box(20, 0, 520, H), G['Z'][1])
G['ß'] = plus(weg((U, 0), (U, O), (B - 40, O), (B - 40, 382), (292, 382)), weg((300, 382), (B, 382), (B, U), (285, U)))
Z = 455          # rechte Mittellinie der Ziffern
G['0'] = weg((U, U), (Z - 14, U), (Z - 14, O), (U, O), (U, U), k=118)
G['1'] = plus(weg((230, U), (230, H)), oben(weg((250, 668), (30, 505), d=136)), weg((40, U), (420, U), d=148))
G['2'] = plus(weg((10, O), (Z, O), (Z, 408), (128, 60), k=96), weg((40, U), (Z + 60, U)))
G['3'] = plus(weg((0, O), (Z - 10, O), (Z - 10, M), (150, M)), weg((150, M), (Z, M), (Z, U), (0, U)))
G['4'] = plus(weg((392, 0), (392, H)), weg((30, 190), (556, 190), d=140), oben(weg((330, 740), (96, 200), d=146)), poly((20, 120), (150, 120), (150, 260), (40, 260)))
G['5'] = weg((Z + 50, O), (96, O, 0), (96, 408, 0), (Z, 408), (Z, U), (0, U))
G['6'] = weg((Z + 36, O), (U, O), (U, U), (Z, U), (Z, 396), (U, 396))
G['7'] = plus(weg((20, O), (Z + 48, O)), oben(weg((444, O + 20), (196, -40))))
G['7'] = (G['7'][0] & box(20, 0, Z + 48, H), G['7'][1])
G['8'] = plus(weg((U, U), (Z + 10, U), (Z + 10, M), (U, M), (U, U)), weg((U + 14, M), (Z - 4, M), (Z - 4, O), (U + 14, O), (U + 14, M)))
G['9'] = bewege(G['6'], w=180, um=((U + Z) / 2, M))
P = eck(0, 0, 160, 160); KOMMA = plus(P, poly((50, 30), (160, 30), (95, -125), (0, -125)))
G['.'] = P; G[','] = KOMMA; G[':'] = plus(P, eck(0, 330, 160, 490)); G[';'] = plus(KOMMA, eck(0, 330, 160, 490))
G['!'] = plus(P, poly((-8, H), (168, H), (150, 225), (10, 225)))
G['?'] = plus(eck(190, 0, 346, 150), weg((0, O), (Z - 20, O), (Z - 20, 385), (268, 385), (268, 212), k=80))
G['-'] = eck(0, 280, 300, 420); G['–'] = eck(0, 280, 460, 420); G['_'] = eck(0, -140, 480, -10); G['='] = plus(eck(0, 150, 420, 285), eck(0, 405, 420, 540))
G['+'] = plus(eck(0, 280, 460, 420), eck(160, 120, 300, 580)); G['×'] = bewege(G['+'], w=45, um=(230, 350)); G['*'] = bewege(G['×'], 0, 230, .62, .62)
G['/'] = poly((0, -40), (165, -40), (400, 740), (235, 740)); G['\\'] = bewege(G['/'], sx=-1)
G["'"] = eck(0, 470, 135, H); G['"'] = plus(eck(0, 470, 135, H), eck(200, 470, 335, H)); G['’'] = G["'"]; G['„'] = bewege(G['"'], 0, -590); G['“'] = G['”'] = G['"']
G['('] = poly((130, 740), (285, 740), (150, 590), (150, 110), (285, -40), (130, -40), (0, 100), (0, 600)); G[')'] = bewege(G['('], w=180, um=(150, 350))
G['['] = plus(eck(0, -40, 140, 740), eck(0, -40, 270, 85), eck(0, 615, 270, 740)); G[']'] = bewege(G['['], sx=-1)
G['#'] = plus(eck(110, 0, 230, H), eck(350, 0, 470, H), eck(0, 170, 580, 290), eck(0, 410, 580, 530))
G['%'] = plus(poly((130, 0), (265, 0), (480, H), (345, H)), eck(0, 480, 210, H), eck(400, 0, 610, 220))
G['&'] = plus(weg((U, U), (430, U), (430, M), (U, M), (U, U)), weg((U + 26, M), (400, M), (400, O), (U + 26, O), (U + 26, M)), oben(weg((330, 330), (640, -60), d=140)))
W3 = [poly((0, 640), (185, 640), (400, 350), (185, 60), (0, 60), (212, 350))]
G['>'] = W3[0]; G['<'] = bewege(W3[0], sx=-1); G['»'] = plus(W3[0], bewege(W3[0], 285)); G['«'] = bewege(G['»'], sx=-1)
G['→'] = plus(eck(0, 280, 400, 420), poly((330, 620), (670, 350), (330, 80))); G['←'] = bewege(G['→'], sx=-1); G['↑'] = bewege(G['→'], w=90, um=(335, 350)); G['↓'] = bewege(G['→'], w=-90, um=(335, 350))
G['•'] = eck(0, 260, 180, 440); G['€'] = plus(bewege(G['C'], 70), eck(0, 385, 400, 475), eck(0, 225, 400, 315))
for u, g in (('Ä', 'A'), ('Ö', 'O'), ('Ü', 'U')):
    t = bewege(G[g], sy=.83); m = (t[0].bounds[0] + t[0].bounds[2]) / 2; G[u] = plus(t, eck(m - 185, 628, m - 45, 768), eck(m + 45, 628, m + 185, 768))

def weich(g):
    g = g.buffer(.5).buffer(-.5)
    a = min(AUSSEN, max(8, math.sqrt(g.area) / 7))
    g = g.buffer(INNEN, quad_segs=6).buffer(-INNEN, quad_segs=6); return g.buffer(-a, quad_segs=6).buffer(a, quad_segs=6)
def noppen(form, gr=48, abstand=92, rand=40):
    """Noppen im Raster. Es wird so gestreckt, dass an jeder Seite zwei gleichmäßige Reihen sitzen."""
    innen = form.buffer(-6); x0, y0, x1, y1 = form.bounds; aus = []
    def reihe(a, b): n = max(1, round((b - a - 2 * rand) / abstand)); return [a + rand + i * (b - a - 2 * rand) / n for i in range(n + 1)]
    for x in reihe(x0, x1):
        for y in reihe(y0, y1):
            n = box(x - gr / 2, y - gr / 2, x + gr / 2, y + gr / 2).buffer(-10).buffer(10, quad_segs=4)
            if innen.contains(n): aus.append(n)
    return unary_union(aus) if aus else Polygon()
def umriss(z):
    """Fertige Fläche und Noppen eines Zeichens, schon geneigt und an den linken Rand gerückt."""
    form = weich(G[z][0]); n = noppen(form); x = 34 - form.bounds[0]
    leg = lambda g: affinity.translate(affinity.skew(g, SCHRAEG, 0, origin=(0, 0)), x, 0) if not g.is_empty else g
    return leg(form), leg(n), form.bounds[2] - form.bounds[0] + 68
def zeichne(g):
    pen = TTGlyphPen(None)
    for p in ([] if g.is_empty else g.geoms if hasattr(g, 'geoms') else [g]):
        if p.geom_type != 'Polygon' or p.area < 60: continue
        p = orient(p.simplify(.5), -1)
        for r in (p.exterior, *p.interiors):
            c = [(round(x), round(y)) for x, y in r.coords[:-1]]; pen.moveTo(c[0]); [pen.lineTo(q) for q in c[1:]]; pen.closePath()
    return pen.glyph()
def bau(stil, ziel):
    namen, karte = ['.notdef', 'space'], {32: 'space', 160: 'space'}
    gl, mass = {'.notdef': zeichne(umriss('O')[0]), 'space': TTGlyphPen(None).glyph()}, {'.notdef': (640, 0), 'space': (220, 0)}
    for z in G:
        n = f'uni{ord(z):04X}'; form, nop, breite = umriss(z); namen.append(n); gl[n] = zeichne(form if stil == 'Block' else nop); mass[n] = (round(breite), 0); karte[ord(z)] = n
        k = z.lower()
        if len(k) == 1 and k != z: karte[ord(k)] = n
    # Unsichtbar, nur damit beide Schnitte dieselben Außenmaße haben (Blender skaliert danach)
    namen.append('masse'); gl['masse'] = zeichne(unary_union([box(-60, -180, -30, -150), box(1000, 970, 1030, 1000)])); mass['masse'] = (1000, 0)
    karte[0x1E9E] = karte[ord('ß')]
    f = FontBuilder(1000, isTTF=True); f.setupGlyphOrder(namen); f.setupCharacterMap(karte); f.setupGlyf(gl)
    f.setupHorizontalMetrics({n: (a, f.font['glyf'][n].xMin if f.font['glyf'][n].numberOfContours else 0) for n, (a, _) in mass.items()})
    f.setupHorizontalHeader(ascent=860, descent=-180); fam = 'Tag or Run ' + stil
    f.setupNameTable(dict(familyName=fam, styleName='Regular', uniqueFontIdentifier=fam + ' 3.0', fullName=fam, psName='TagOrRun-' + stil, version='Version 3.0'))
    f.setupOS2(sTypoAscender=860, sTypoDescender=-180, usWinAscent=900, usWinDescent=200, usWeightClass=900); f.setupPost(italicAngle=-SCHRAEG)
    f.save(os.path.join(ziel, f'TagOrRun-{stil}.ttf'))
if __name__ == '__main__':
    for stil in ('Block', 'Noppen'): bau(stil, sys.argv[1])
