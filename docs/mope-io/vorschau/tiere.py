"""Eigene Tierentwürfe als Papierlagen, Blick nach rechts, Körperkreis Radius 1."""
import math

from shapely import affinity

from papier import TINTE, bogen, dunkler, ell, keil, linie, poly, rund, spiegel, unary_union


def _augen(x, y, r=.1):
    return (spiegel(ell(x, y, r)), TINTE, False)


def blattlaus():
    g = "#8fcf5a"
    beine = spiegel(unary_union([linie(.09, (x, .5), (x + d, 1.12)) for x, d in ((.45, .25), (0, 0), (-.4, -.25))]))
    return [(beine, "#5c8a3a", False),
            (spiegel(bogen(.08, (.9, .2), (1.4, .5), (1.75, .95))), "#5c8a3a", False),
            (spiegel(linie(.16, (-.7, .35), (-1.25, .62))), "#5c8a3a", False),
            (unary_union([ell(-.18, 0, .95, .78), ell(.6, 0, .5, .46)]).buffer(.12).buffer(-.12), g, True),
            (unary_union([linie(.07, (x, -.45), (x + .07, 0), (x, .45)) for x in (-.65, -.3, .05)]), "#6fb03f", False),
            _augen(.86, .24, .1)]


def marienkaefer():
    beine = spiegel(unary_union([linie(.14, (x, .7), (x + d, 1.2)) for x, d in ((.4, .2), (0, 0), (-.45, -.2))]))
    schild = ell(-.1, 0, 1, .95)
    return [(beine, TINTE, False),
            (spiegel(bogen(.08, (1, .2), (1.3, .35), (1.42, .6))), TINTE, False),
            (ell(.82, 0, .42, .52), "#3a3850", True),
            (schild, "#e8483b", True),
            (linie(.07, (-1.08, 0), (.85, 0)), TINTE, False),
            (spiegel(unary_union([ell(.3, .45, .2), ell(-.3, .3, .17), ell(-.45, .68, .15)])), TINTE, False),
            (spiegel(ell(1.02, .27, .11)), "#fff6e3", False)]


def heuschrecke():
    return [(spiegel(linie(.16, (-.1, .25), (-.95, 1.15), (-1.75, .62))), "#5f8f2e", True),
            (spiegel(unary_union([linie(.1, (.5, .2), (.85, .85)), linie(.1, (.15, .25), (.2, .95))])), "#5f8f2e", False),
            (spiegel(bogen(.06, (1.2, .1), (1.7, .5), (1.6, 1.1))), "#5f8f2e", False),
            (rund(poly((-1.7, 0), (-.6, .4), (.7, .42), (1.3, .2), (1.3, -.2), (.7, -.42), (-.6, -.4)), .1), "#a9cf3f", True),
            (spiegel(rund(poly((-1.75, .06), (-.6, .3), (.4, .26), (.45, .05)), .05)), "#7fb032", False),
            (rund(poly((.45, .42), (.75, .44), (.75, -.44), (.45, -.42)), .06), "#c9e36a", False),
            _augen(1.08, .24, .1)]


def eidechse():
    return [(spiegel(unary_union([linie(.17, (.55, .3), (.75, .85), (1.05, .92)), linie(.17, (-.5, .3), (-.75, .85), (-.45, 1.02))])), "#4f9a4a", False),
            (keil(.62, .04, (-.7, 0), (-1.35, .12), (-1.95, -.28), (-2.5, .1)), "#58a552", True),
            (unary_union([ell(-.05, 0, .95, .5), ell(1.08, 0, .5, .36)]).buffer(.15).buffer(-.15), "#66b85d", True),
            (linie(.12, (-.8, 0), (.75, 0)), "#c79a4b", False),
            (spiegel(unary_union([ell(x, .24, .08) for x in (-.6, -.3, 0, .3, .6)])), "#33633a", False),
            _augen(1.2, .24, .09)]


def wiesel():
    f = "#c9793a"
    return [(keil(.4, .3, (-.95, 0), (-1.5, .25), (-2, .1)), f, True),
            (keil(.32, .06, (-1.95, .12), (-2.2, .02), (-2.45, -.1)), TINTE, False),
            (spiegel(unary_union([linie(.24, (.6, .3), (.85, .68)), linie(.26, (-.65, .3), (-.75, .74))])), dunkler(f, .72), False),
            (spiegel(ell(.95, .36, .19)), dunkler(f, .72), False),
            (unary_union([ell(-.25, 0, 1.05, .52), ell(1.1, 0, .55, .4)]).buffer(.2).buffer(-.2), f, True),
            (rund(poly((1.2, .3), (1.62, .12), (1.62, -.12), (1.2, -.3), (1.08, 0)), .05), "#fff1d8", False),
            (ell(1.62, 0, .1), TINTE, False), _augen(1.25, .2, .08)]


def dachs():
    kopf = rund(poly((.45, .55), (1.15, .42), (1.75, .12), (1.75, -.12), (1.15, -.42), (.45, -.55)), .1)
    return [(keil(.36, .2, (-1.1, 0), (-1.55, .08)), "#d8d4cf", True),
            (spiegel(unary_union([linie(.34, (.55, .7), (.95, 1.08)), linie(.36, (-.6, .7), (-.78, 1.1))])), "#3a3850", False),
            (ell(-.15, 0, 1.15, .95), "#8b8a99", True),
            (spiegel(ell(.62, .55, .17)), "#3a3850", False),
            (kopf, "#fff6e3", False),
            (spiegel(rund(poly((.45, .42), (1.35, .3), (1.6, .1), (.45, .14)), .04)), "#3a3850", False),
            (ell(1.76, 0, .12), TINTE, False),
            (spiegel(ell(1.18, .235, .07)), "#fff6e3", False),
            (unary_union([linie(.07, (x, y), (x - .22, y)) for x, y in ((-.2, .4), (-.6, .15), (-.35, -.3), (-.8, -.35), (-.75, .5))]), "#6d6c7c", False)]


def wasserfloh():
    return [(spiegel(unary_union([bogen(.1, (.55, .3), (.8, .95), (.55, 1.4)), linie(.07, (.78, .85), (1.15, 1.25)), linie(.07, (.74, 1.05), (.98, 1.5))])), "#5fa8a0", False),
            (keil(.2, .02, (-.85, 0), (-1.5, 0)), "#5fa8a0", False),
            (unary_union([ell(-.1, 0, .95, .8), ell(.68, 0, .42, .4)]).buffer(.12).buffer(-.12), "#a8e0d2", True),
            (bogen(.16, (.45, .05), (-.1, .22), (-.55, -.05)), "#e08a5b", False),
            (spiegel(ell(-.35, .4, .13)), "#6fc0b0", False),
            (ell(.75, 0, .17), TINTE, False)]


def kaulquappe():
    f = "#4b5f7a"
    return [(keil(.75, .5, (-.55, 0), (-1.1, .18), (-1.7, -.16), (-2.2, .05)).buffer(.06), "#8fa6bf", True),
            (keil(.42, .05, (-.55, 0), (-1.1, .18), (-1.7, -.16), (-2.35, .08)), f, False),
            (ell(0, 0, 1, .82), f, True),
            (unary_union([ell(-.3, .35, .1), ell(-.05, -.4, .13), ell(-.5, -.12, .08), ell(.15, .3, .07)]), "#2f3d54", False),
            (spiegel(ell(.62, .42, .17)), "#fff6e3", False), (spiegel(ell(.67, .42, .09)), TINTE, False)]


def libelle():
    vorn = ell(0, 1.05, .3, .95, 14)
    hinten = ell(-.35, .95, .3, .85, -14)
    seg = unary_union([linie(.3, (x, 0), (x - .24, 0)) for x in (-.75, -1.2, -1.65, -2.1)])
    return [(spiegel(affinity.translate(vorn, .35)), "#bfe6ef", True), (spiegel(hinten), "#a5d6e6", True),
            (linie(.2, (-.4, 0), (-2.25, 0)), "#1f6f8f", False), (seg, "#35a0c4", False),
            (ell(.1, 0, .62, .42), "#35a0c4", True),
            (linie(.08, (-.35, 0), (.5, 0)), "#1f6f8f", False),
            (spiegel(ell(.78, .24, .3, .26)), "#d5563f", True)]


def molch():
    kamm = unary_union([poly((x, 0), (x - .16, .15), (x - .34, 0), (x - .16, -.15)) for x in (.6, .3, 0, -.3, -.6, -.9)])
    return [(spiegel(unary_union([linie(.17, (.5, .3), (.62, .85), (.9, 1)), linie(.17, (-.55, .3), (-.72, .85), (-.98, .95))])), "#e88a35", False),
            (keil(.78, .1, (-.7, 0), (-1.4, -.15), (-2.2, .15)), "#e88a35", False),
            (keil(.4, .05, (-.7, 0), (-1.4, -.15), (-2.2, .15)), "#39435c", False),
            (unary_union([ell(-.1, 0, 1, .55), ell(1, 0, .52, .45)]).buffer(.15).buffer(-.15), "#46536f", True),
            (kamm, "#e88a35", False),
            (spiegel(unary_union([ell(x, .36, .07) for x in (-.65, -.25, .15, .5)])), "#fff6e3", False),
            _augen(1.18, .28, .1)]


def flusskrebs():
    f = "#b5523b"
    schere = unary_union([ell(1.55, .82, .46, .28, 18), poly((1.6, .85), (2.05, .75), (2.05, 1.1))]).difference(poly((1.65, .88), (2.2, .8), (2.2, 1.02)))
    faecher = unary_union([ell(-1.75, y, .36, .17, a) for y, a in ((0, 0), (.26, -28), (-.26, 28))])
    schwanz = [(ell(-.55 - i * .3, 0, .24, .58 - i * .09), f if i % 2 else "#c9654a", True) for i in range(4)]
    return [(spiegel(linie(.15, (.5, .4), (1, .78), (1.3, .78))), "#8c3d2c", False),
            (spiegel(unary_union([linie(.1, (x, .4), (x - .1, .98)) for x in (.25, -.05, -.32)])), "#8c3d2c", False),
            (spiegel(bogen(.05, (.95, .1), (1.6, .3), (2.1, .42))), "#8c3d2c", False),
            (faecher, "#8c3d2c", True), *schwanz[::-1],
            (rund(poly((-.4, .52), (.55, .48), (1.08, .1), (1.08, -.1), (.55, -.48), (-.4, -.52)), .14), f, True),
            (bogen(.06, (.1, .4), (-.02, 0), (.1, -.4)), "#8c3d2c", False),
            (spiegel(schere), "#d0694d", True), _augen(.82, .26, .1)]


def fischotter():
    f = "#7a5138"
    return [(keil(.75, .12, (-.95, 0), (-1.6, .16), (-2.35, -.06)), f, True),
            (spiegel(unary_union([ell(.75, .72, .26, .18, 40), ell(-.8, .7, .3, .2, 140)])), "#54362a", False),
            (spiegel(ell(.98, .4, .13)), "#54362a", False),
            (unary_union([ell(-.2, 0, 1.12, .62), ell(1.12, 0, .52, .46)]).buffer(.2).buffer(-.2), f, True),
            (ell(-.25, 0, .7, .26), "#8f6346", False),
            (ell(1.5, 0, .24, .32), "#f0d9b8", False), (ell(1.62, 0, .1, .14), TINTE, False),
            (spiegel(linie(.03, (1.45, .24), (1.4, .62))), "#f0d9b8", False), _augen(1.2, .23, .08)]


def wurzelkoloss():
    m = "#6f9a4e"
    panzer = rund(poly(*[(1.15 * math.cos(a), 1.02 * math.sin(a)) for a in [math.radians(20 + 40 * i) for i in range(9)]]), .1)
    wurzeln = spiegel(unary_union([keil(.42, .1, (.6, .7), (1.0, 1.2), (1.35, 1.32)), keil(.45, .1, (0, .8), (.02, 1.35), (.25, 1.6)), keil(.42, .1, (-.6, .7), (-.95, 1.2), (-.85, 1.5))]))
    platten = unary_union([bogen(.05, (.55, -.75), (.4, 0), (.55, .75)), bogen(.05, (-.4, -.85), (-.5, 0), (-.4, .85)), linie(.05, (-.48, 0), (.42, 0))])
    kopf = rund(poly((.9, .42), (1.55, .36), (1.85, .16), (1.85, -.16), (1.55, -.36), (.9, -.42)), .08)
    baeume = [(-.12, .48, .26), (-.72, .22, .22), (.05, -.45, .3), (.72, .3, .17), (-.7, -.4, .18)]
    lag = [(wurzeln, "#7b5a3e", True), (keil(.4, .06, (-1, 0), (-1.5, .15), (-1.9, -.05)), "#7b5a3e", True),
           (spiegel(keil(.16, .04, (1.5, .28), (1.8, .62), (2.2, .72))), "#5b4030", False),
           (kopf, "#8f6b49", True), (panzer, m, True), (platten, "#54793b", False)]
    for x, y, r in baeume:
        lag += [(ell(x, y, r), "#3f7a4a", True), (ell(x - r * .15, y + r * .15, r * .55), "#5d9c58", False)]
    return lag + [(spiegel(ell(1.5, .2, .09)), "#ffd45c", False)]


WIESE = [("Blattlaus", blattlaus), ("Marienkäfer", marienkaefer), ("Heuschrecke", heuschrecke),
         ("Zauneidechse", eidechse), ("Wiesel", wiesel), ("Dachs", dachs)]
MOOR = [("Wasserfloh", wasserfloh), ("Kaulquappe", kaulquappe), ("Libelle", libelle),
        ("Kammmolch", molch), ("Flusskrebs", flusskrebs), ("Fischotter", fischotter)]
