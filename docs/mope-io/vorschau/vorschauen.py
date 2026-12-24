"""Rendert die fünf Vorschau-Ideen zu "Krümel & Koloss" mit Blender.

Aufruf:  VORSCHAU_FONTS=<Ordner mit Fredoka-500/600/700.ttf> python3 vorschauen.py [Nummer ...]
Braucht: pip install bpy shapely   (bpy 5.x). Schrift: Fredoka, SIL Open Font License.
Das sind Konzeptbilder, kein Spielcode.
"""
import math
import os
import random
import sys

import tiere as T
from papier import (CREME, H, TINTE, W, affinity, aufkleber, bogen, dunkler, ell, flaeche, heller, keil,
                    linie, neu, papier, poly, rechteck, rendere, rund, text, unary_union)

HIER = os.path.dirname(os.path.abspath(__file__))
GRAS, GRAS2 = "#bcd97f", "#aacb6c"
WASSER, SCHLAMM = "#5fb3b8", "#8a7a5c"
GELB, ROT, BLAU = "#ffc94d", "#e8483b", "#3d7fc4"


def klecks(x, y, rx, ry, zufall, n=9, stark=.16):
    pts = [(x + rx * (1 + zufall.uniform(-stark, stark)) * math.cos(a), y + ry * (1 + zufall.uniform(-stark, stark)) * math.sin(a))
           for a in [2 * math.pi * i / n for i in range(n)]]
    return rund(poly(*pts).buffer(min(20, ry * .3), 16), min(60, ry * .5))


def tafel(x, y, w, h, r=22, farbe=CREME, alpha=1.0):
    flaeche(rechteck(x + 5, y - 7, w, h, r), TINTE, .22)
    flaeche(rechteck(x, y, w, h, r), farbe, alpha)


def ring(x, y, r, art, dicke=7):
    """Statusring: Beute gepunktet, Gefahr gezackt, neutral ohne Ring."""
    if art == "beute":
        g = unary_union([ell(x + r * math.cos(a), y + r * math.sin(a), dicke * .8)
                         for a in [2 * math.pi * i / max(10, int(r / 5)) for i in range(max(10, int(r / 5)))]])
        flaeche(g.buffer(3), CREME)
        flaeche(g, BLAU)
    elif art == "gefahr":
        n = max(14, int(r / 5.5))
        pts = [(x + rr * math.cos(a), y + rr * math.sin(a)) for i in range(2 * n)
               for a, rr in [(math.pi * i / n, r + (dicke * 1.9 if i % 2 else 0))]]
        g = poly(*pts).difference(ell(x, y, r - dicke * .7))
        flaeche(g.buffer(3), CREME)
        flaeche(g, ROT)


def krume(x, y, r, sorte):
    if sorte == 0:
        aufkleber([(ell(0, 0, 1), "#c23f5e", True), (ell(-.3, .35, .22), "#f08aa0", False)], x, y, r, rand=.22)
    elif sorte == 1:
        aufkleber([(rund(poly((-1.2, 0), (0, .75), (1.2, 0), (0, -.75)), .12), "#e6b549", True)], x, y, r, 30, rand=.22)
    elif sorte == 2:
        aufkleber([(rechteck(-.32, -1, .64, 1, .2), "#f2dfbd", True), (ell(0, .25, 1.05, .7), "#d9703a", True),
                   (ell(-.35, .35, .2), "#fbe6c4", False), (ell(.4, .3, .15), "#fbe6c4", False)], x, y, r, rand=.18)
    else:
        aufkleber([(rund(poly((-1.2, 0), (-.2, .7), (1.2, 0), (-.2, -.7)), .1), "#5e9a45", True),
                   (linie(.12, (-1, 0), (.9, 0)), "#3f7031", False)], x, y, r, 40, rand=.2)


def blume(x, y, r, farbe):
    for i in range(5):
        a = 2 * math.pi * i / 5
        flaeche(ell(x + r * .7 * math.cos(a), y + r * .7 * math.sin(a), r * .52), farbe)
    flaeche(ell(x, y, r * .42), "#f2a93b")


def grasbuschel(x, y, s, farbe):
    for d in (-.6, 0, .6):
        flaeche(keil(s * .22, s * .03, (x + d * s * .3, y), (x + d * s, y + s * (1 - abs(d) * .4))), farbe)


def busch(x, y, r, farbe="#5f9b4c", zufall=None):
    z = zufall or random.Random(int(x + y))
    g = unary_union([ell(x, y, r * .72)] + [ell(x + r * .62 * math.cos(a), y + r * .62 * math.sin(a), r * z.uniform(.36, .46))
                                          for a in [2 * math.pi * i / 8 for i in range(8)]])
    papier(g, farbe, r * .11)
    flaeche(unary_union([ell(x - r * .2, y + r * .25, r * .42), ell(x + r * .3, y - r * .05, r * .26)]), heller(farbe, .2))


def stein(x, y, r):
    papier(rund(poly((x - r, y - r * .3), (x - r * .5, y + r * .7), (x + r * .4, y + r * .8), (x + r, y + r * .1), (x + r * .5, y - r * .75), (x - r * .5, y - r * .8)), r * .15), "#a7a9b5", r * .14)
    flaeche(rund(poly((x - r * .5, y + r * .05), (x - r * .25, y + r * .5), (x + r * .3, y + r * .5), (x + r * .1, y + r * .1)), r * .06), "#c3c5cf")


def bau(x, y, r):
    papier(ell(x, y, r * 1.25, r), "#a9814f", r * .1)
    flaeche(ell(x, y, r * .85, r * .62), "#6b4a34")
    flaeche(ell(x, y - r * .06, r * .66, r * .44), "#3b2a2c")
    for a in range(0, 360, 45):
        flaeche(ell(x + r * 1.05 * math.cos(math.radians(a)), y + r * .82 * math.sin(math.radians(a)), r * .1), "#c9a36c")


def spuren(pts, farbe, s=9):
    for i, (x, y) in enumerate(pts):
        d = 11 if i % 2 else -11
        flaeche(unary_union([ell(x, y + d, s, s * .75)] + [ell(x + s * 1.1, y + d + k * s * .6, s * .28) for k in (-1, 0, 1)]), farbe)


def knopf(x, y, r, farbe, name, taste, fuellung=1.0):
    flaeche(ell(x + 5, y - 7, r + 7), TINTE, .22)
    flaeche(ell(x, y, r + 7), CREME)
    flaeche(ell(x, y, r), dunkler(farbe, .62))
    if fuellung < 1:
        n = 60
        pts = [(x, y)] + [(x + 2 * r * math.sin(2 * math.pi * fuellung * i / n), y + 2 * r * math.cos(2 * math.pi * fuellung * i / n)) for i in range(n + 1)]
        flaeche(ell(x, y, r).intersection(poly(*pts)), farbe)
    else:
        flaeche(ell(x, y, r), farbe)
    flaeche(rechteck(x - 21, y + r - 10, 42, 32, 10), TINTE)
    text(taste, x, y + r - 2, 24, CREME, "CENTER", 700)
    text(name, x, y - r - 38, 25, TINTE, "CENTER", 600)


def karte_klein(x, y, r):
    flaeche(ell(x + 5, y - 7, r + 8), TINTE, .22)
    flaeche(ell(x, y, r + 8), CREME)
    k = ell(x, y, r)
    flaeche(k, GRAS2)
    flaeche(k.intersection(poly((x + r * .1, y - r), (x + r * .35, y), (x + r * .2, y + r), (x + r * 2, y + r), (x + r * 2, y - r))), WASSER)
    for dx, dy in ((-.5, .3), (-.2, -.5), (-.6, -.25)):
        flaeche(ell(x + dx * r, y + dy * r, r * .11), "#5f9b4c")
    flaeche(ell(x - r * .15, y + r * .42, r * .09), "#6b4a34")
    flaeche(poly((x - 11, y - 9), (x + 14, y), (x - 11, y + 9), (x - 5, y)).buffer(4), CREME)
    flaeche(poly((x - 11, y - 9), (x + 14, y), (x - 11, y + 9), (x - 5, y)), ROT)


# ---- Bild 1: Spielszene ------------------------------------------------------

def spielszene():
    z = random.Random(4)
    neu(GRAS)
    for _ in range(15):
        flaeche(klecks(z.uniform(0, W), z.uniform(0, H), z.uniform(90, 210), z.uniform(60, 130), z), GRAS2)
    ufer = rund(poly((1500, -40), (1430, 180), (1530, 380), (1440, 600), (1560, 800), (1480, 1130), (2000, 1130), (2000, -40)), 70)
    papier(ufer.buffer(38), SCHLAMM, 10)
    papier(ufer, WASSER, 8)
    for x, y in ((1660, 330), (1790, 560), (1620, 720)):
        flaeche(bogen(6, (x - 45, y), (x - 15, y + 12), (x + 15, y), (x + 45, y + 12)), heller(WASSER, .35))
    for x, y, r in ((1800, 400, 44), (1540, 330, 30)):
        papier(ell(x, y, r).difference(poly((x, y), (x + r * 1.4, y + r * .5), (x + r * 1.4, y - r * .2))), "#6fae5c", 6)
    for _ in range(26):
        x, y = z.uniform(30, 1380), z.uniform(20, 1050)
        grasbuschel(x, y, z.uniform(18, 30), "#8fb553")
    for x, y, f in ((370, 700, "#fff6e3"), (330, 640, "#fff6e3"), (1160, 800, "#e88ab0"), (1215, 760, "#e88ab0"), (820, 170, "#fff6e3"), (1080, 880, "#e88ab0")):
        blume(x, y, 15, f)
    stein(1270, 280, 62)
    bau(430, 480, 92)
    text("Bau", 430, 352, 30, "#5b4030", "CENTER", 700)
    spuren([(150 + i * 62, 190 + 8 * math.sin(i)) for i in range(7)], "#93b45b")

    # Vorratsschleppe hinter der Spielfigur
    weg = [(1000, 545), (935, 520), (872, 490), (812, 478), (750, 488), (692, 512), (636, 524)]
    flaeche(bogen(7, (1090, 578), *weg), CREME, .75)
    for i, (x, y) in enumerate(weg):
        krume(x, y, 21, (0, 1, 2, 3, 1, 0, 2)[i])
    aufkleber(T.wiesel(), 1175, 597, 58, 16)
    text("Meister Wiesel", 1175, 684, 27, TINTE, "CENTER", 600)
    # Diebin am Ende der Schleppe
    ring(586, 610, 66, "beute")
    aufkleber(T.marienkaefer(), 586, 610, 34, -60)
    text("klaut!", 462, 655, 30, BLAU, "CENTER", 700)
    # Gefahr
    ring(700, 865, 150, "gefahr", 9)
    aufkleber(T.dachs(), 700, 865, 82, -48)
    ring(1700, 540, 100, "gefahr", 8)
    aufkleber(T.fischotter(), 1694, 543, 47, 150)
    ring(1680, 320, 74, "beute")
    aufkleber(T.molch(), 1690, 335, 33, 60)
    busch(230, 850, 95)
    busch(1330, 960, 82)
    for x, y, s in ((300, 330, 0), (1340, 620, 1), (1240, 420, 3), (640, 300, 2), (980, 330, 1), (1080, 210, 0), (560, 180, 3)):
        krume(x, y, 17, s)

    # HUD
    tafel(28, H - 158, 430, 130)
    flaeche(ell(96, H - 93, 52), "#e8dcc2")
    n = 60
    for bis, f in ((1, "#d6c8a8"), (.38, "#f2a93b")):
        pts = [(96 + 52 * math.sin(2 * math.pi * bis * i / n), H - 93 + 52 * math.cos(2 * math.pi * bis * i / n)) for i in range(n + 1)]
        flaeche(bogen(10, *pts), f)
    aufkleber(T.wiesel(), 101, H - 93, 17, 0, schatten=False)
    text("Wiesel", 168, H - 82, 34, TINTE, "LEFT", 700)
    text("Stufe 5 von 6", 168, H - 112, 23, "#6b6880", "LEFT", 500)
    text("1 240 / 1 800", 440, H - 82, 25, "#a86a12", "RIGHT", 700)
    for i in range(5):
        flaeche(ell(182 + i * 31, H - 136, 10), ROT if i < 4 else "#d6c8a8")
    flaeche(ell(W / 2 + 5, H - 77, 62), TINTE, .22)
    flaeche(ell(W / 2, H - 70, 62), CREME)
    halb = ell(W / 2, H - 70, 53)
    flaeche(halb, "#36416e")
    flaeche(halb.intersection(rechteck(W / 2 - 60, H - 140, 60, 140)), "#8ed0ea")
    flaeche(ell(W / 2 - 27, H - 66, 14), GELB)
    flaeche(ell(W / 2 + 27, H - 66, 13).difference(ell(W / 2 + 33, H - 61, 11)), CREME)
    flaeche(poly((W / 2 - 9, H - 12), (W / 2 + 9, H - 12), (W / 2, H - 32)), ROT)
    tafel(W / 2 - 98, H - 178, 196, 40, 20)
    text("Nacht in 0:42", W / 2, H - 167, 25, TINTE, "CENTER", 600)
    karte_klein(W - 128, H - 122, 92)
    tafel(W - 298, H - 398, 270, 146)
    for i, (n_, p, f) in enumerate((("1  Moosfuchs", "4 210", TINTE), ("2  Tümpeltom", "3 875", TINTE), ("7  Meister Wiesel", "1 240", "#a86a12"))):
        text(n_, W - 280, H - 294 - i * 42, 23, f, "LEFT", 600)
        text(p, W - 44, H - 294 - i * 42, 23, f, "RIGHT", 700)
    tafel(28, 28, 470, 92)
    text("Schleppe", 50, 82, 25, TINTE, "LEFT", 700)
    text("7 von 10 · am Bau 210 wert", 162, 82, 22, "#6b6880", "LEFT", 500)
    for i in range(10):
        flaeche(rechteck(50 + i * 43, 44, 36, 22, 8), "#f2a93b" if i < 7 else "#dfd2b4")
    knopf(W - 118, 142, 66, "#e8743b", "Durchschlüpfen", "E", .72)
    aufkleber(T.wiesel(), W - 112, 136, 24, 20, schatten=False)
    knopf(W - 302, 122, 48, BLAU, "Abwerfen", "Q")
    krume(W - 302, 128, 17, 0)
    flaeche(unary_union([linie(6, (W - 302, 104), (W - 302, 88)), linie(6, (W - 312, 96), (W - 302, 86), (W - 292, 96))]), CREME)
    rendere(os.path.join(HIER, "01-spielszene.png"))


def symbol(i, x, y):
    """Buch, Hemd, zwei Köpfe, Regler."""
    if i == 0:
        g = unary_union([rechteck(-14, -10, 13, 20, 3), rechteck(1, -10, 13, 20, 3)])
    elif i == 1:
        g = poly((-6, 11), (-15, 5), (-11, -2), (-8, 0), (-8, -12), (8, -12), (8, 0), (11, -2), (15, 5), (6, 11), (0, 7))
    elif i == 2:
        g = unary_union([ell(-7, 5, 5), ell(7, 5, 5), ell(-7, -8, 7, 6), ell(7, -8, 7, 6)])
    else:
        g = unary_union([linie(4, (-13, d), (13, d)) for d in (-8, 0, 8)] + [ell(-5, 8, 5), ell(6, 0, 5), ell(-3, -8, 5)])
    return affinity.translate(g, x, y)


# ---- Bild 2: Startbildschirm ---------------------------------------------------

def startbildschirm():
    z = random.Random(9)
    neu("#f6c777")
    flaeche(ell(1270, 640, 330), "#fbdc9a")
    flaeche(ell(1270, 640, 215), "#fff0c4")
    for x, y, rx, f in ((250, 210, 620, "#e7a45c"), (1650, 230, 700, "#dc9350")):
        flaeche(ell(x, y, rx, 330), f)
    papier(rund(poly((-60, -60), (-60, 330), (420, 400), (900, 300), (1400, 370), (1980, 300), (1980, -60)), 60), "#7da653", 14)
    aufkleber(T.wurzelkoloss(), 1270, 540, 212, 196)
    papier(rund(poly((-60, -60), (-60, 210), (500, 260), (1050, 190), (1500, 240), (1980, 170), (1980, -60)), 50), "#5f8f47", 14)
    for x in range(20, 1920, 62):
        grasbuschel(x, 175 + 40 * math.sin(x / 210), z.uniform(30, 56), "#4a7638")
    aufkleber(T.blattlaus(), 800, 296, 34, 22)
    flaeche(bogen(6, (750, 276), (715, 262), (690, 268)), CREME, .8)
    krume(722, 264, 14, 0)
    krume(685, 270, 14, 1)
    busch(60, 250, 120, "#47763b", z)
    busch(1870, 215, 140, "#47763b", z)

    # Logo als ausgeschnittene Wörter
    for s, x, y, g, f in (("Krümel", 92, 850, 175, ROT), ("& Koloss", 96, 690, 175, "#3f7a4a")):
        for dx, dy in [(12 * math.cos(a), 12 * math.sin(a)) for a in [math.pi * i / 8 for i in range(16)]]:
            text(s, x + dx, y + dy, g, CREME, "LEFT", 700)
        text(s, x, y, g, f, "LEFT", 700)
    tafel(92, 596, 560, 58, 20, TINTE)
    text("Sammle klein. Werde riesig. Bring es heim.", 372, 616, 27, CREME, "CENTER", 600)

    tafel(92, 392, 560, 178)
    text("Wo willst du anfangen?", 118, 528, 25, "#6b6880", "LEFT", 500)
    for i, (n, f, tier) in enumerate((("Wiese", GRAS, T.blattlaus), ("Moor", "#9fd3cf", T.wasserfloh))):
        x = 116 + i * 262
        flaeche(rechteck(x, 412, 250, 98, 18), TINTE if i == 0 else "#dfd2b4")
        flaeche(rechteck(x + 5, 417, 240, 88, 14), f)
        aufkleber(tier(), x + 58, 461, 23, schatten=False)
        text(n, x + 112, 451, 33, TINTE, "LEFT", 700)
    flaeche(rechteck(99, 260, 560, 110, 34), TINTE, .3)
    flaeche(rechteck(92, 268, 560, 110, 34), CREME)
    flaeche(rechteck(100, 276, 544, 94, 28), ROT)
    text("Los geht's", 372, 304, 58, CREME, "CENTER", 700)

    for i, (n, f) in enumerate((("Tierbuch", "#3d7fc4"), ("Kleiderkiste", "#8a5bb0"), ("Freunde", "#2f8f83"), ("Einstellungen", "#6b6880"))):
        y = H - 120 - i * 92
        tafel(W - 322, y, 290, 74, 22)
        flaeche(ell(W - 283, y + 37, 24), f)
        flaeche(symbol(i, W - 283, y + 37), CREME)
        text(n, W - 245, y + 27, 29, TINTE, "LEFT", 600)
    tafel(W - 452, 34, 420, 88)
    text("Heute im Freundesbau", W - 430, 84, 25, TINTE, "LEFT", 700)
    text("Bringt zusammen 500 Krumen heim", W - 430, 52, 22, "#6b6880", "LEFT", 500)
    rendere(os.path.join(HIER, "02-startbildschirm.png"))


# ---- Bild 3: Tierkatalog -------------------------------------------------------

def tierkatalog():
    neu("#f3e3c3")
    text("Tierbuch der ersten Version", 70, H - 100, 62, TINTE, "LEFT", 700)
    text("Zwei Wege, je sechs Stufen. Figur und Körperkreis wachsen von Stufe zu Stufe.", 72, H - 146, 27, "#6b6880", "LEFT", 500)
    faehig = (("Hüpfer", "Panzer zu", "Weitsprung", "Schwanz ab", "Durchschlüpfen", "Erdwall"),
              ("Zucken", "Schlammwolke", "Luftstopp", "Spurkleber", "Klammergriff", "Rutschbahn"))
    ab = (0, 60, 180, 420, 900, 1800)
    for r, (weg, tiere, f, f2) in enumerate((("Wiese", T.WIESE, "#cfe3a4", "#4f7f36"), ("Moor", T.MOOR, "#b9deda", "#2b6f75"))):
        y0 = 505 - r * 440
        papier(rechteck(50, y0, W - 100, 390, 34), f, 9)
        flaeche(rechteck(76, y0 + 324, 150, 48, 20), f2)
        text(weg, 151, y0 + 337, 32, CREME, "CENTER", 700)
        for i, (n, bau_) in enumerate(tiere):
            x = 205 + i * 302
            s = 26 + i * 5.6
            rad = s * 1.12
            flaeche(ell(x, y0 + 205, rad + 26), heller(f, .45))
            if i:
                flaeche(poly((x - 160, y0 + 216), (x - 142, y0 + 205), (x - 160, y0 + 194)), f2)
            aufkleber(bau_(), x + (0 if n not in ("Zauneidechse", "Wiesel", "Kaulquappe", "Libelle", "Kammmolch", "Fischotter") else s * .45), y0 + 205, s)
            text(f"{i + 1}  {n}", x, y0 + 70, 30, TINTE, "CENTER", 700)
            text(faehig[r][i], x, y0 + 42, 23, f2, "CENTER", 600)
            text(f"ab {ab[i]}", x, y0 + 17, 20, "#6b6880", "CENTER", 500)
    rendere(os.path.join(HIER, "03-tierkatalog.png"))


# ---- Bild 4: Karte ---------------------------------------------------------------

def karte():
    z = random.Random(12)
    neu("#2f3a5c")
    text("Vier Lebensräume, ein Riesenbaum", 70, H - 98, 60, CREME, "LEFT", 700)
    cx, cy = 760, 470
    insel = rund(poly((230, 130), (170, 480), (260, 830), (640, 920), (1080, 890), (1340, 700), (1370, 300), (1180, 90), (700, 50)), 90)
    papier(insel.buffer(26), "#e9d6a8", 16)
    mitte = (cx, cy)
    teile = (("Wiese", GRAS, poly(mitte, (-100, 560), (0, 1200), (900, 1200))),
             ("Moor", "#6fb7b4", poly(mitte, (900, 1200), (1700, 1200), (1700, 380))),
             ("Höhle", "#6d668c", poly(mitte, (1700, 380), (1700, -200), (620, -200))),
             ("Dünen", "#f0c878", poly(mitte, (620, -200), (-100, -200), (-100, 560))))
    felder = {n: g.intersection(insel) for n, _, g in teile}
    for n, f, _ in teile:
        flaeche(felder[n], f)
        flaeche(felder[n].difference(affinity.translate(felder[n], -5, 7)), dunkler(f, .88))
    # Fluss vom Moor durch den Riesenbaum in die Dünen
    fluss = bogen(30, (1210, 760), (1010, 640), (860, 560), (700, 420), (520, 330), (330, 300)).intersection(insel)
    flaeche(fluss.buffer(7), heller("#4aa3b8", .4))
    flaeche(fluss, "#4aa3b8")
    for x, y, r in ((400, 640, 42), (330, 560, 30), (560, 790, 36), (520, 640, 26), (690, 800, 28)):
        busch(x, y, r, "#5f9b4c", z)
    for x, y in ((450, 740), (620, 690), (360, 720)):
        blume(x, y, 12, CREME)
    for x, y, rx in ((1060, 780, 80), (1190, 560, 62), (930, 760, 34)):
        papier(klecks(x, y, rx, rx * .6, z), "#4aa3b8", 5)
        flaeche(bogen(4, (x - 24, y), (x - 8, y + 7), (x + 8, y), (x + 24, y + 7)), CREME, .8)
    for x, y in ((960, 810), (1130, 600), (1270, 590), (1010, 690)):
        for d in (-9, 0, 9):
            flaeche(linie(4, (x + d, y), (x + d * 1.4, y + 34)), "#3c6b4a")
            flaeche(ell(x + d * 1.35, y + 34, 5, 11), "#7a4f33")
    flaeche(felder["Höhle"].buffer(-34), "#524c70")
    for x, y, r in ((1010, 300, 95), (1200, 380, 60), (1130, 170, 70)):
        flaeche(ell(x, y, r), "#8f83b8", .45)
        flaeche(ell(x, y, r * .55), GELB, .35)
        for d, h in ((-20, 34), (2, 52), (22, 30)):
            flaeche(rund(poly((x + d - 9, y - 14), (x + d - 7, y + h * .5), (x + d, y + h), (x + d + 8, y + h * .5), (x + d + 9, y - 14)), 1), "#f3e2a0")
    for x, y, w in ((380, 210, 150), (560, 150, 130), (320, 400, 110), (520, 260, 100)):
        flaeche(bogen(9, (x - w / 2, y), (x - w / 5, y + 22), (x + w / 5, y + 4), (x + w / 2, y + 18)), "#d9a950")
    for x, y in ((430, 140), (630, 230)):
        flaeche(unary_union([linie(15, (x, y), (x, y + 58)), linie(11, (x, y + 22), (x + 22, y + 26), (x + 22, y + 46)), linie(11, (x, y + 14), (x - 20, y + 18), (x - 20, y + 36))]), "#5e8f56")
    # Riesenbaum in der Mitte
    papier(unary_union([keil(60, 12, (cx, cy), (cx + 150 * math.cos(a) * .6, cy + 150 * math.sin(a) * .6), (cx + 165 * math.cos(a + .2), cy + 165 * math.sin(a + .2)))
                        for a in [2 * math.pi * i / 7 for i in range(7)]]), "#7b5a3e", 9)
    busch(cx, cy, 122, "#3f7a4a", z)
    baue = ((470, 540), (700, 890 - 20), (1280, 470), (890, 850), (870, 180), (1290, 240), (250, 300), (640, 110))
    for x, y in baue:
        bau(x, y, 23)
    for n, x, y, f in (("Wiese", 300, 800, "#4f7f36"), ("Moor", 1160, 860, "#2b6f75"), ("Höhle", 1200, 90, "#4a3f73"), ("Dünen", 250, 170, "#a86a12")):
        flaeche(rechteck(x - 90, y - 18, 180, 60, 24), CREME)
        text(n, x, y, 36, f, "CENTER", 700)
    text("Riesenbaum", cx, cy - 10, 29, CREME, "CENTER", 700)

    tafel(1450, 96, 420, 800, 30)
    zeilen = (("Wiese", "#4f7f36", "Offen, viel Futter,\nstark am Tag. Hohes Gras\nverdeckt kleine Tiere."),
              ("Moor", "#2b6f75", "Wasser und Schlamm.\nSpuren bleiben hier\nam längsten sichtbar."),
              ("Höhle", "#4a3f73", "Dunkel, man sieht nur\nden eigenen Lichtkegel.\nStark in der Nacht."),
              ("Dünen", "#a86a12", "Weit und trocken.\nWind schiebt liegende\nKrumen langsam weiter."))
    for i, (n, f, t) in enumerate(zeilen):
        y = 838 - i * 164
        flaeche(ell(1490, y + 10, 14), f)
        text(n, 1516, y, 33, f, "LEFT", 700)
        text(t, 1516, y - 34, 23, TINTE, "LEFT", 500, zeilen=1.12)
    bau(1494, 146, 20)
    text("Bau: hier werden\nVorräte zu Wachstum.", 1530, 152, 23, TINTE, "LEFT", 500, zeilen=1.12)
    rendere(os.path.join(HIER, "04-lebensraeume.png"))


# ---- Bild 5: Trefferflächen -------------------------------------------------------

def treffer():
    neu("#e4ead2")
    text("Trefferflächen und Statusringe", 70, H - 98, 60, TINTE, "LEFT", 700)
    text("Entwurf: einfache Formen, die auf dem Server billig zu prüfen sind.", 72, H - 143, 27, "#6b6880", "LEFT", 500)
    papier(rechteck(50, 390, 1130, 510, 34), "#f7efdb", 9)
    x, y, s = 720, 640, 118
    # Schleppe
    ks = [(400, 610), (300, 640), (200, 615)]
    flaeche(bogen(8, (560, 640), *ks), "#c9b98f")
    for i, (a, b) in enumerate(ks):
        flaeche(ell(a, b, 47), "#f2a93b", .4)
        krume(a, b, 27, i)
    aufkleber(T.dachs(), x, y, s)
    kreis = ell(x, y, s * 1.12)
    flaeche(kreis, BLAU, .3)
    flaeche(kreis.difference(ell(x, y, s * 1.12 - 6)), BLAU)
    n, r0 = 30, s * 2.05
    sektor = poly((x, y), *[(x + r0 * math.cos(math.radians(-32 + 64 * i / n)), y + r0 * math.sin(math.radians(-32 + 64 * i / n))) for i in range(n + 1)])
    flaeche(sektor.difference(kreis), ROT, .4)
    flaeche(sektor.difference(kreis).buffer(3).difference(sektor.difference(kreis).buffer(-3)), ROT)
    for tx, ty, t, f, a in ((720, 838, "Körperkreis: hier wirst du getroffen", BLAU, "CENTER"), (1035, 452, "Maulbereich, 64 Grad:\nhier beißt du zu", ROT, "CENTER"), (300, 480, "Schleppe: jede Krume\nkann geklaut werden", "#a86a12", "CENTER")):
        text(t, tx, ty, 29, f, a, 700)
    text("Pfoten, Ohren und Schwanz ragen heraus und zählen nicht.", 500, 412, 22, "#6b6880", "CENTER", 500)

    papier(rechteck(1220, 390, 650, 510, 34), "#f7efdb", 9)
    text("Gleiche Regel für jede Form", 1545, 846, 31, TINTE, "CENTER", 700)
    for i, (n_, f) in enumerate((("Kaulquappe", T.kaulquappe), ("Libelle", T.libelle), ("Flusskrebs", T.flusskrebs), ("Eidechse", T.eidechse))):
        xx, yy = 1395 + (i % 2) * 310, 730 - (i // 2) * 215
        aufkleber(f(), xx, yy, 48)
        rr = {"Kaulquappe": .92, "Libelle": .72, "Flusskrebs": .85, "Eidechse": .8}[n_] * 48
        flaeche(ell(xx, yy, rr), BLAU, .28)
        flaeche(ell(xx, yy, rr).difference(ell(xx, yy, rr - 4)), BLAU)
        text(n_, xx, yy - 98 if i > 1 else yy - 126, 23, "#6b6880", "CENTER", 600)

    papier(rechteck(50, 45, W - 100, 300, 34), "#cfe3a4", 9)
    for i, (art, name, info, tier, g) in enumerate((("beute", "Beute", "Gepunkteter blauer Ring:\ndarfst du fressen.", T.marienkaefer, 47),
                                                ("neutral", "Neutral", "Kein Ring: ihr könnt euch\nnur wegschieben.", T.eidechse, 50),
                                                ("gefahr", "Gefahr", "Gezackter roter Ring:\nkann dich fressen.", T.dachs, 58))):
        xx = 205 + i * 610
        ring(xx, 195, 98, art, 8)
        aufkleber(tier(), xx + (18 if art == "neutral" else 0), 195, g)
        text(name, xx + 140, 225, 38, {"beute": BLAU, "neutral": "#4f5a3c", "gefahr": "#c5352a"}[art], "LEFT", 700)
        text(info, xx + 140, 184, 24, TINTE, "LEFT", 500, zeilen=1.12)
    rendere(os.path.join(HIER, "05-trefferflaechen.png"))


BILDER = [spielszene, startbildschirm, tierkatalog, karte, treffer]

if __name__ == "__main__":
    for nr in [int(a) for a in sys.argv[1:]] or range(1, len(BILDER) + 1):
        BILDER[nr - 1]()
