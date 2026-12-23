"""Alle Symbole als Faltwerk-Koerper. blender -b --factory-startup -P dinge.py -t 1 -- <ziel> name,name"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from faltwerk import *
D = {}; K = {}
def ding(**k):
    def g(f): D[f.__name__[2:]] = f; K[f.__name__[2:]] = k; return f
    return g
def auge(x, y, z, r=.15, weiss=True, blick=(0, 0)):
    if weiss: achsig([(r * 1.25, .03), (r * 1.2, -.02), (0, -.04)], 10, 'weiss', 'y', pos=(x, y, z), kante=.004)
    achsig([(r * .82, .03), (r * .76, -.05), (0, -.08)], 9, 'tinte', 'y', pos=(x + blick[0], y - .03, z + blick[1]), kante=0); ball(x + blick[0] - r * .25, y - .12, z + blick[1] + r * .3, r * .22, '#FFFFFF')
def schraube(x, y, z, r=.05, f='gold'): achsig([(r, 0), (r * .8, -.05), (0, -.06)], 7, f, 'y', pos=(x, y, z), kante=.004)

@ding()
def d_tv():
    kasten(0, 0, -.1, 2.0, 1.0, 1.35, 'rot', .1); kasten(-.24, -.5, -.08, 1.36, .1, 1.1, 'creme', .06, falten=0); achsig([(.78, .02), (.72, -.05), (.4, -.11), (0, -.13)], 8, 'navy', 'y', R(22.5), sx=.78, sy=.6, pos=(-.24, -.56, -.08), versetzt=False)
    kasten(.7, -.49, -.08, .42, .06, 1.1, 'holzd', .03, falten=0)
    for z in (.26, -.02): achsig([(.14, 0), (.12, -.1), (0, -.12)], 8, 'gold', 'y', pos=(.7, -.54, z))
    for i in range(4): kasten(.7, -.54, -.28 - i * .09, .28, .05, .045, 'creme', .01, falten=0)
    huelle([(-.3, .2, .58), (.3, .2, .58), (-.3, -.2, .58), (.3, -.2, .58), (-.16, .1, .72), (.16, .1, .72), (-.16, -.1, .72), (.16, -.1, .72)], 'navyd')
    for s in (-1, 1): rohr([(s * .06, 0, .68), (s * .62, 0, 1.3)], .035, 'navy', 5); ball(s * .64, 0, 1.33, .09, 'gold')
    for x in (-.72, .72):
        for y in (-.32, .32): huelle([(x - .12, y - .1, -.76), (x + .12, y - .1, -.76), (x + .12, y + .1, -.76), (x - .12, y + .1, -.76), (x - .06, y - .05, -.95), (x + .06, y - .05, -.95), (x + .06, y + .05, -.95), (x - .06, y + .05, -.95)], 'tinte')
@ding(seite=-16)
def d_robot():
    kasten(0, 0, 0, 1.6, 1.2, 1.4, 'blau', .24, falten=.02); kasten(0, -.6, -.04, 1.22, .1, .96, 'creme', .05, falten=0); platte(rund(recht(0, -.04, 1.1, .84), .2), .05, 'weiss', -.67)
    for x in (-.27, .27): auge(x, -.69, .08, .2)
    platte([(-.2, -.2), (.2, -.2), (.13, -.34), (0, -.4), (-.13, -.34)], .04, 'tinte', -.71)
    for s in (-1, 1): achsig([(.3, 0), (.3, .12), (.2, .2), (0, .22)], 8, 'gold', 'x', pos=(s * .79, 0, 0), dreh=(0, 0, 0 if s > 0 else 180))
    achsig([(.26, .68), (.2, .8), (.08, .86), (.07, 1.12)], 7, 'navy'); ball(0, 0, 1.24, .2, 'rot', 2, .02)
@ding(seite=-34, hoehe=20)
def d_gift():
    kasten(0, 0, -.35, 1.5, 1.5, 1.2, 'rot', .03, falten=.02); kasten(0, 0, .36, 1.68, 1.68, .36, 'rot', .03, falten=.02)
    for a, b in ((.3, 1.53), (1.53, .3)): kasten(0, 0, -.35, a, b * 1.03, 1.21, 'gold', .01)
    for a, b in ((.32, 1.72), (1.72, .32)): kasten(0, 0, .37, a, b, .38, 'gold', .01)
    for s in (-1, 1):
        for w in (0, 1): q = [(0, .1), (s * .32, .5), (s * .74, .56), (s * .82, .26), (s * .5, .06)]; platte(q if s > 0 else q[::-1], .34 - w * .16, 'gold' if not w else 'orange', -.17 + w * .08 - (0 if w else 0), .05 if not w else 0, pos=(0, 0, .52), mass=1 if not w else (.99, 1.06, .99))
        platte([(0, 0), (s * .2, -.05), (s * .62, -.02), (s * .55, .1), (s * .66, .2), (s * .15, .16)][::s], .07, 'gold', -.5, pos=(0, 0, .54), dreh=(-66, 0, 0))
    kasten(0, 0, .72, .26, .42, .28, 'gold', .06, falten=.04)
@ding(seite=-20)
def d_lock():
    rohr([(-.5, 0, 0), (-.5, 0, .55), (-.36, 0, .9), (0, 0, 1.05), (.36, 0, .9), (.5, 0, .55), (.5, 0, 0)], .15, 'navy', 6, dreh0=R(30), versetzt=False); kasten(0, 0, -.42, 1.7, .72, 1.25, 'gold', .2, falten=.03)
    platte(eck(8, .24, 0, -.3, 22), .05, 'orange', -.42); platte(eck(8, .14, 0, -.28, 22), .05, 'tinte', -.45); platte([(-.07, -.32), (-.12, -.74), (.12, -.74), (.07, -.32)], .06, 'tinte', -.44)
    for x in (-.62, .62): schraube(x, -.38, -.84, .06, 'orange'); schraube(x, -.38, .0, .06, 'orange')
@ding(hoehe=24, seite=-14)
def d_drum():
    achsig([(.96, -.55), (.96, .28)], 14, 'blau', versetzt=False, streu=.09); [achsig([(1.02, z), (1.04, z + .1), (1.0, z + .16)], 14, 'creme', versetzt=False) for z in (-.68, .24)]; achsig([(.94, .36), (.9, .42), (0, .4)], 14, 'weiss', versetzt=False)
    for i in range(14):
        w = (i + .5) * tau / 14; a, b = w - tau / 28, w + tau / 28; rohr([(math.cos(a if i % 2 else b) * .99, math.sin(a if i % 2 else b) * .99, .22), (math.cos(b if i % 2 else a) * .99, math.sin(b if i % 2 else a) * .99, -.5)], .025, 'gold', 4)
        if i % 2: kasten(math.cos(a) * 1.03, math.sin(a) * 1.03, .28, .12, .12, .22, 'gold', .03, falten=0)
    for s in (-1, 1): rohr([(s * .08, -.2, .5), (s * .98, .1, 1.08)], [.055, .075], 'holzh', 6); ball(s * .06, -.21, .49, .11, 'holz', 1)
@ding(seite=-26)
def d_radio():
    kasten(0, 0, -.2, 2.1, .62, 1.25, 'holz', .06, falten=.012); kasten(0, -.32, -.2, 1.88, .08, 1.03, 'creme', .03, falten=0); achsig([(.41, 0), (.4, -.06), (.36, -.08)], 14, 'holzd', 'y', pos=(-.46, -.36, -.22)); achsig([(.34, 0), (.33, -.06), (0, -.07)], 14, 'navy', 'y', pos=(-.46, -.39, -.22))
    for i in range(6): b = math.sqrt(max(.01, .3 ** 2 - (i * .1 - .25) ** 2)) * 2; kasten(-.46, -.47, -.47 + i * .1, b, .03, .035, 'navyd', .005, falten=0)
    kasten(.42, -.38, .08, .84, .05, .24, 'weiss', .02, falten=0); [kasten(.12 + i * .1, -.41, .08, .018, .02, .13 if i % 3 else .18, 'tinte', 0.002, falten=0, kante=0) for i in range(7)]; kasten(.5, -.42, .08, .035, .03, .22, 'rot', .005, falten=0)
    for x, r in ((.26, .13), (.66, .17)): achsig([(r, 0), (r * .85, -.13), (0, -.15)], 8, 'gold', 'y', pos=(x, -.36, -.38))
    rohr([(.72, .1, .4), (-.3, .1, 1.05)], [.04, .025], 'grau', 5); ball(-.34, .1, 1.08, .07, 'grau'); kasten(.72, .1, .46, .16, .16, .16, 'navy', .03)
@ding(seite=-18, hoehe=-6)
def d_bell():
    achsig([(.92, -.72), (.95, -.62), (.66, -.3), (.56, .2), (.42, .58), (.2, .74), (0, .78)], 9, 'gold', R(8), pos=(0, 0, 0), dreh=(-14, 12, 0)); achsig([(.84, -.721), (0, -.6)], 9, 'holzd', pos=(0, 0, 0), dreh=(-14, 12, 0)); ball(-.2, .1, -.86, .22, 'orange', 1)
    rohr([(math.cos(i * tau / 8) * .15 + .15, .0, math.sin(i * tau / 8) * .17 + .92) for i in range(8)], .05, 'orange', 5, zu=True)
@ding(seite=-22)
def d_calendar():
    for i in range(5): kasten(.02 + i * .012, .16 - i * .06, -.12 - i * .012, 1.7, .05, 1.5, 'creme' if i < 4 else 'weiss', .02, falten=0)
    kasten(.06, -.14, .52, 1.76, .1, .44, 'rot', .03, falten=.015)
    for i in range(4):
        for j in range(3): x, z = -.56 + i * .41 + .06, .06 - j * .32; kasten(x, -.125, z, .27, .06, .21, ('blauh', 'gelb', 'gruen', 'rosah', 'lila', 'orange')[(i * 2 + j * 3) % 6], .015, falten=0)
    platte(sternform(.15, .065, 5, .32, -.26), .03, 'rot', -.2, .04)
    for x in (-.45, .57): rohr([(x, math.cos(w) * .17 - .02, math.sin(w) * .22 + .74) for w in [i * tau / 8 for i in range(8)]], .045, 'graud', 5, zu=True)
@ding(seite=-14, hoehe=10)
def d_cash():
    achsig([(.5, -.98), (.9, -.8), (1.02, -.35), (.8, .15), (.4, .45), (.32, .56), (.5, .72), (.62, .98), (.4, .92)], 9, 'holzh', R(4), sy=.82, streu=.08); rohr([(math.cos(w) * .38, math.sin(w) * .33, .53 + .02 * math.sin(w * 3)) for w in [i * tau / 12 for i in range(12)]], .065, 'creme', 6, zu=True); rohr([(.1, -.36, .5), (.22, -.5, .3), (.3, -.6, .12)], .045, 'creme', 5); rohr([(-.02, -.36, .5), (-.1, -.5, .28)], .045, 'creme', 5)
    achsig([(.42, 0), (.4, -.1), (.32, -.12)], 12, 'gold', 'y', pos=(0, -.8, -.36), dreh=(-8, 0, 0)); platte(sternform(.27, .12), .05, 'orange', 0, .07, pos=(0, -.95, -.34), dreh=(-8, 0, 0))
@ding(seite=-8, hoehe=4)
def d_boom():
    q = random.Random(4)
    for r, ri, f, y, n, w in ((1.1, .62, 'rot', 0, 11, 90), (.86, .5, 'orange', -.16, 10, 80), (.62, .34, 'gelb', -.32, 9, 96), (.3, .17, 'weiss', -.48, 7, 90)): p = [(math.cos(R(w) + i * math.pi / n) * (r * q.uniform(.86, 1.06) if i % 2 == 0 else ri), math.sin(R(w) + i * math.pi / n) * (r * q.uniform(.86, 1.06) if i % 2 == 0 else ri)) for i in range(2 * n)]; platte(p, .08, f, y, .14)
@ding(seite=-16, hoehe=6)
def d_ox():
    huelle([(-.52, -.1, .62), (.52, -.1, .62), (-.6, -.05, .15), (.6, -.05, .15), (0, -.42, .55), (0, -.5, .1), (-.42, -.4, -.35), (.42, -.4, -.35), (-.4, .3, -.4), (.4, .3, -.4), (-.5, .4, .5), (.5, .4, .5), (0, .1, .78), (-.3, -.36, .3), (.3, -.36, .3)], 'holz'); huelle([(-.4, -.52, -.28), (.4, -.52, -.28), (-.46, -.5, -.6), (.46, -.5, -.6), (0, -.74, -.36), (0, -.72, -.66), (-.26, -.6, -.84), (.26, -.6, -.84), (-.36, 0, -.35), (.36, 0, -.35), (-.3, 0, -.8), (.3, 0, -.8)], 'rosah')
    for s in (-1, 1): rohr([(s * .4, .1, .66), (s * .8, .06, .74), (s * 1.02, 0, 1.02), (s * .94, -.02, 1.36)], [.17, .15, .1, .02], 'creme', 6); huelle([(s * .5, .1, .5), (s * .52, .1, .3), (s * .9, -.02, .5), (s * 1.12, .02, .3), (s * .86, -.02, .16), (s * .8, .16, .34)], 'holzd'); huelle([(s * .62, -.02, .43), (s * .9, -.09, .43), (s * 1.0, -.05, .31), (s * .84, -.08, .22), (s * .64, .02, .32)], 'rosah'); auge(s * .3, -.43, .22, .12, False); platte(eck(7, .07, s * .19, -.55, sz=1.3), .04, 'holzd', -.71)
    huelle([(-.22, -.2, .74), (.22, -.2, .74), (0, -.5, .38), (0, 0, .9), (-.14, -.4, .6), (.14, -.42, .58)], 'holzd')
@ding(seite=-30, hoehe=14)
def d_torch():
    w = (0, -52, 0); achsig([(.2, -.1), (.62, .95), (.56, .92), (0, .5)], 8, 'gelb', dreh=w, pos=(-.1, 0, -.05)); achsig([(.24, -1.15), (.26, -.5), (.26, -.32), (.4, -.12), (.42, .08), (.36, .1)], 8, 'navy', dreh=w, pos=(-.1, 0, -.05), versetzt=False); achsig([(.43, -.1), (.45, -.02), (.43, .06)], 8, 'gold', dreh=w, pos=(-.1, 0, -.05), versetzt=False); achsig([(.28, -1.2), (.29, -1.06)], 8, 'gold', dreh=w, pos=(-.1, 0, -.05), versetzt=False); achsig([(.275, -.62), (.275, -.54)], 8, 'graud', dreh=w, pos=(-.1, 0, -.05), versetzt=False)
    kasten(.36, -.26, -.27, .2, .12, .1, 'rot', .03, dreh=(0, 38, 0))
@ding(seite=-20, hoehe=16)
def d_shoe():
    huelle([(-.72, -.34, -.5), (-.72, .34, -.5), (.3, -.36, -.5), (.3, .36, -.5), (.82, -.26, -.5), (.82, .26, -.5), (.88, 0, -.44), (.8, -.24, -.24), (.8, .24, -.24), (.5, -.26, -.02), (.5, .26, -.02), (.1, -.26, .16), (.1, .26, .16), (-.72, -.32, .1), (-.72, .32, .1)], 'holz', falten=.03); huelle([(-.74, -.3, -.1), (-.74, .3, -.1), (.2, -.27, .1), (.2, .27, .1), (.04, -.3, .72), (.04, .3, .72), (-.72, -.34, .72), (-.72, .34, .72), (-.84, 0, .72)], 'holz', falten=.03, seed=3); huelle([(-.78, -.38, .66), (-.78, .38, .66), (.1, -.35, .66), (.1, .35, .66), (.06, -.36, .9), (.06, .36, .9), (-.8, -.4, .9), (-.8, .4, .9), (-.92, 0, .8)], 'navy'); huelle([(-.6, -.24, .9), (-.6, .24, .9), (-.05, -.2, .9), (-.05, .2, .9), (-.3, 0, .915)], 'tinte', kante=0)
    huelle([(-.8, -.42, -.66), (-.8, .42, -.66), (.3, -.44, -.66), (.3, .44, -.66), (.9, -.3, -.66), (.9, .3, -.66), (1.0, 0, -.62), (.98, 0, -.46), (.88, -.31, -.46), (.88, .31, -.46), (.3, -.43, -.46), (.3, .43, -.46), (-.8, -.41, -.46), (-.8, .41, -.46)], 'navy'); [kasten(-.68 + i * .3, 0, -.72, .2, .84 - (i > 4) * .3, .14, 'navyd', .03, falten=0) for i in range(6)]
    P = [(.06, .56), (.13, .32), (.25, .12), (.44, 0)]
    for i, (x, z) in enumerate(P):
        for s in (-1, 1): achsig([(.05, .04), (.05, -.02), (0, -.03)], 6, 'creme', 'y', pos=(x - .05, s * .3 - .02, z), kante=0)
        if i < 3: a, b = P[i + 1]; [rohr([(x + .0, s * .28, z + .02), (x + .1, 0, (z + b) / 2 + .1), (a + .0, -s * .28, b + .02)], .035, 'gold', 5) for s in (-1, 1)]
    for s in (-1, 1): rohr([(.1, s * .1, .6), (.3, s * .3, .7), (.4, s * .42, .56), (.2, s * .24, .54)], .033, 'gold', 5)
@ding(seite=-10, hoehe=34)
def d_gamepad():
    huelle([(s * x, y, z) for s in (-1, 1) for x, y, z in ((.62, -.24, .42), (.62, .24, .42), (.9, -.2, .2), (.9, .2, .2), (1.05, -.16, -.35), (1.05, .16, -.35), (.3, -.3, .4), (.3, .3, .4), (.3, -.24, -.2), (.3, .24, -.2))], 'navy', falten=.025)
    for s in (-1, 1): huelle([(s * x, y, z) for x, y, z in ((.5, -.27, .1), (.5, .24, .1), (1.02, -.22, .0), (1.02, .2, .0), (1.14, -.2, -.52), (1.14, .18, -.52), (.98, -.12, -.78), (.98, .12, -.78), (.74, -.14, -.74), (.74, .14, -.74), (.44, -.24, -.3), (.44, .2, -.3))], 'navy', falten=.03, seed=2); kasten(s * .58, .05, .47, .4, .3, .14, 'navyd', .04)
    kasten(-.56, -.31, .12, .42, .12, .14, 'creme', .025, falten=0); kasten(-.56, -.312, .12, .14, .122, .42, 'creme', .025, falten=0)
    for x, z, f in ((.56, .28, 'gelb'), (.72, .12, 'rot'), (.4, .12, 'blau'), (.56, -.04, 'gruen')): achsig([(.095, .1), (.09, -.05), (0, -.08)], 8, f, 'y', pos=(x, -.3, z), kante=.005)
    [kasten(x, -.32, .14, .13, .05, .06, 'graud', .015, falten=0) for x in (-.12, .1)]
@ding(seite=0, hoehe=42)
def d_book():
    for s in (-1, 1):
        huelle([(0, -.86, -.14), (0, .86, -.14), (s * 1.24, -.86, -.02), (s * 1.24, .86, -.02), (0, -.86, -.2), (0, .86, -.2), (s * 1.24, -.86, -.08), (s * 1.24, .86, -.08)], 'blau')
        for i in range(5):
            h = i * .055; e = i * .035; Q = [(0, -.1 + h), (s * .22, .1 + h * 1.25), (s * .62, .12 + h * 1.2), (s * (1.15 - e), .02 + h)]; P = [(x, y, z + d) for y in (-.78, .78) for d in (0, .03) for x, z in Q]; G = []
            for j in range(3): G += [(4 + j, 5 + j, 13 + j, 12 + j), (j, j + 1, 9 + j, 8 + j), (j, j + 1, 5 + j, 4 + j), (8 + j, 9 + j, 13 + j, 12 + j)]
            G += [(3, 7, 15, 11), (0, 4, 12, 8)]; netz(P, G, 'weiss' if i % 2 else 'creme', kante=.006, seed=i + 2, streu=.03)
        for j in range(5): kasten(s * .62, .5 - j * .25, .4, .56 - (j == 4) * .2, .06, .02, 'holzh', .005, falten=0, dreh=(0, s * 7, 0), kante=0)
    platte([(.3, 0), (.44, 0), (.44, -.5), (.37, -.4), (.3, -.5)], .03, 'rot', -.93, pos=(0, 0, .0))
@ding(seite=-14, hoehe=14)
def d_siren():
    achsig([(.86, -.92), (.86, -.6), (.74, -.5)], 8, 'navy', R(22.5), versetzt=False); achsig([(.64, -.5), (.6, .05), (.46, .34), (.2, .48), (0, .5)], 8, 'rot', R(10)); achsig([(.9, -.95), (.9, -.86)], 8, 'navyd', R(22.5), versetzt=False)
    for w in (12, 48, 90, 132, 168): a, b = R(w - 6), R(w + 6); r1, r2 = .78, 1.16; m = R(w); huelle([(math.cos(m) * r1, y, math.sin(m) * r1) for y in (-.03, .03)] + [(math.cos(c) * r2, y, math.sin(c) * r2) for c in (R(w - 7), R(w + 7)) for y in (-.05, .05)], 'gelb')
@ding(seite=-18, hoehe=6)
def d_ghost():
    n = 10; P = []; G = []; zz = (-.92, -.4, .2, .66, .95); rr = (.78, .66, .62, .5, .24)
    for i, (z, r) in enumerate(zip(zz, rr)): P += [(math.cos((j + (i % 2) * .5) * tau / n) * r * (1.12 if i == 0 and j % 2 else 1), math.sin((j + (i % 2) * .5) * tau / n) * r * .8, z - (.16 if i == 0 and j % 2 else 0)) for j in range(n)]
    for i in range(4):
        for j in range(n): a, b, q = i * n, (i + 1) * n, (j + 1) % n; G += [(a + j, a + q, b + j), (a + q, b + q, b + j)] if i % 2 == 0 else [(a + j, b + q, b + j), (a + j, a + q, b + q)]
    P.append((0, 0, 1.03)); G += [(4 * n + j, 4 * n + (j + 1) % n, 5 * n) for j in range(n)]; G.append(tuple(range(n - 1, -1, -1))); netz(P, G, 'weiss', kante=.006, streu=.03)
    for s in (-1, 1): huelle([(s * .5, -.2, .2), (s * .5, .16, .2), (s * .5, 0, -.2), (s * .92, -.24, .3), (s * 1.02, -.14, .46), (s * .8, -.1, .06), (s * .84, .06, .34)], 'weiss', streu=.03); platte(eck(8, .11, s * .21, .4, sz=1.45), .06, 'navyd', -.57); platte(eck(7, .09, s * .4, .16, sz=.65), .04, 'rosah', -.555)
    platte([(-.17, .16), (.17, .16), (.1, -.02), (0, -.07), (-.1, -.02)], .06, 'navyd', -.6); platte([(-.08, .0), (.08, .0), (0, -.05)], .02, 'rot', -.62, kante=0)
@ding(seite=-32, hoehe=24)
def d_ice():
    q = random.Random(2); huelle([(sx * (.86 - .1 * q.random()), sy * (.86 - .1 * q.random()), sz * (.86 - .1 * q.random())) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)] + [(0, -.98, .1), (.98, 0, -.08), (.05, .04, .98), (.86, -.4, .5), (-.4, -.9, -.4), (.2, -.93, .6), (.94, .4, .3)], 'eis', streu=.13, kante=.018); [platte(dre(recht(0, 0, .42 - i * .16, .07), 40, -.36 + i * .1, .42 - i * .14), .02, '#FFFFFF', -.96) for i in range(2)]
@ding(seite=-18, hoehe=10)
def d_pencil():
    w = (0, 45, 0); achsig([(.27, -.72), (.27, .62)], 6, 'gelb', versetzt=False, dreh=w, streu=.03); achsig([(.27, .62), (.08, 1.02)], 6, 'haut', versetzt=False, dreh=(0, 45, 0)); achsig([(.09, 1.0), (0, 1.2)], 6, 'tinte', versetzt=False, dreh=w); achsig([(.29, -.98), (.29, -.72)], 6, 'grau', versetzt=False, dreh=w); [achsig([(.305, z), (.305, z + .05)], 6, 'graud', versetzt=False, dreh=w) for z in (-.94, -.8)]; achsig([(.24, -1.24), (.27, -1.14), (.27, -.98)], 6, 'rosa', versetzt=False, dreh=w)
@ding(seite=-14, hoehe=20)
def d_palette():
    p = rund([(-1.0, .1), (-.7, .68), (-.05, .92), (.62, .78), (1.0, .28), (.9, -.12), (.42, -.18), (.3, -.42), (.36, -.74), (-.1, -.9), (-.66, -.66)], .14); platte(p, .14, 'holzh', 0)
    for x, z, f, i in ((-.62, .16, 'rot', 1), (-.32, .54, 'gelb', 2), (.2, .62, 'gruen', 3), (.66, .34, 'blau', 4), (-.52, -.32, 'lila', 5)): achsig([(.21, 0), (.17, -.07), (.08, -.12), (0, -.13)], 8, f, 'y', R(i * 17), pos=(x, 0, z), kante=.006)
    platte(eck(9, .13, .0, -.52), .02, 'holzd', -.012, kante=0); rohr([(.1, -.22, -.3), (.95, -.22, -1.0)][::-1], [.03, .055], 'blau', 6); rohr([(.1, -.22, -.3), (.0, -.22, -.22)], .06, 'grau', 6); achsig([(.055, 0), (.085, .1), (0, .28)], 6, 'orange', pos=(.0, -.22, -.22), dreh=(0, -50, 0))
@ding(seite=-16)
def d_ticket():
    p = [(-1, -.55), (1, -.55), (1, -.17), (.84, 0), (1, .17), (1, .55), (-1, .55), (-1, .17), (-.84, 0), (-1, -.17)]; w = (0, -16, 0); platte(p, .16, 'gold', 0, dreh=w); platte(rund(recht(0, 0, 1.42, .82), .06), .04, 'orange', -.03, dreh=w); platte(rund(recht(0, 0, 1.32, .72), .06), .05, 'gelb', -.06, .025, dreh=w); platte(sternform(.3, .13), .06, 'weiss', -.12, .08, dreh=w); [platte(recht(x, z, .06, .1), .03, 'holzd', -.02, dreh=w, kante=0) for x in (-.78, .78) for z in (-.42, -.2, .2, .42)]
@ding(seite=-32, hoehe=20)
def d_stats():
    kasten(0, 0, -.95, 2.2, .9, .16, 'creme', .03); [kasten(-.68 + i * .68, 0, -.87 + h / 2, .5, .5, h, f, .05, falten=.05) for i, (h, f) in enumerate(((.75, 'blau'), (1.2, 'gelb'), (1.75, 'rot')))]
    rohr([(-.95, -.2, .25), (-.35, -.2, .62), (0, -.2, .5), (.55, -.2, 1.15)], .045, 'navy', 5); huelle([(.5, -.27, 1.3), (.78, -.27, 1.3), (.72, -.27, 1.02), (.5, -.12, 1.3), (.78, -.12, 1.3), (.72, -.12, 1.02)], 'navy')
def kegelmann(x, y, z, q, f): achsig([(.62 * q, -1.0 * q), (.64 * q, -.86 * q), (.36 * q, -.1 * q), (.24 * q, .2 * q), (.36 * q, .26 * q), (.26 * q, .34 * q)], 9, f, R(12), pos=(x, y, z)); ball(x, y, z + .66 * q, .42 * q, f, 2, .012)
@ding(hoehe=12)
def d_player(): kegelmann(0, 0, 0, 1, 'blau')
@ding(hoehe=14)
def d_players(): kegelmann(-.66, .35, .1, .85, 'rosa'); kegelmann(.66, .35, .1, .85, 'gruen'); kegelmann(0, -.3, -.08, .95, 'blau')
@ding(seite=-14, hoehe=8)
def d_scroll():
    netz([(x, -.02 + .05 * math.sin(i * 1.3), z) for i, z in enumerate((-.8, -.4, 0, .4, .8)) for x in (-.68, .68)] + [(x, .04 + .05 * math.sin(i * 1.3), z) for i, z in enumerate((-.8, -.4, 0, .4, .8)) for x in (-.68, .68)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(4)] + [(10 + 2 * i, 12 + 2 * i, 13 + 2 * i, 11 + 2 * i) for i in range(4)] + [(2 * i + 1, 11 + 2 * i, 13 + 2 * i, 2 * i + 3) for i in range(4)] + [(2 * i, 2 * i + 2, 12 + 2 * i, 10 + 2 * i) for i in range(4)] + [(0, 10, 11, 1), (8, 9, 19, 18)], 'weiss')
    for z, s in ((.86, 1), (-.86, -1)): achsig([(.2, -.84), (.2, .84)], 9, 'creme', 'x', pos=(0, 0, z), versetzt=False); [achsig([(.12, 0), (.12, .06), (.07, .1), (.1, .18), (0, .2)], 7, 'rot', 'x', pos=(q * .84, 0, z), dreh=(0, 0, 0 if q > 0 else 180)) for q in (-1, 1)]
    [kasten(-.1 * (i == 3), -.12, .46 - i * .26, .96 - .3 * (i == 3), .05, .08, 'holzh', .015, falten=0) for i in range(4)]
@ding(seite=-18, hoehe=14)
def d_link():
    for x, z, f, w, y in ((-.42, -.3, 'blau', 38, 0), (.42, .3, 'rosa', 38, 0)):
        q = [(math.cos(a) * .34 + (.3 if math.cos(a) > 0 else -.3), math.sin(a) * .34) for a in [i * tau / 10 + .31 for i in range(10)]]; c, s = math.cos(R(w)), math.sin(R(w)); k = 1 if f == 'blau' else -1; rohr([(a * c - b * s + x, k * .17 * (a / .64) * -1, a * s + b * c + z) for a, b in q], .15, f, 6, zu=True)
@ding(seite=-12, hoehe=10)
def d_frost():
    for i in range(6):
        w = 60 * i + 90; huelle([(*[(a * math.cos(R(w)) - b * math.sin(R(w)), y, a * math.sin(R(w)) + b * math.cos(R(w)))][0],) for a, b, y in ((0, -.09, 0), (0, .09, 0), (1.0, -.075, 0), (1.0, .075, 0), (1.1, 0, 0), (0, 0, -.16), (1.0, 0, -.1), (0, 0, .1), (1, 0, .08))], 'eis')
        for r, l in ((.42, .34), (.7, .3)):
            for s in (-1, 1): v = w + s * 52; x, z = math.cos(R(w)) * r, math.sin(R(w)) * r; huelle([(x + a * math.cos(R(v)) - b * math.sin(R(v)), y, z + a * math.sin(R(v)) + b * math.cos(R(v))) for a, b, y in ((0, -.06, 0), (0, .06, 0), (l, -.05, 0), (l, .05, 0), (l + .06, 0, 0), (0, 0, -.12), (l, 0, -.08), (0, 0, .08), (l, 0, .06))], 'blauh')
    platte(eck(6, .22, w=30), .12, 'weiss', -.16, .1)
@ding(seite=-16)
def d_search():
    rohr([(math.cos(i * tau / 12) * .62 - .24, 0, math.sin(i * tau / 12) * .62 + .26) for i in range(12)], .13, 'lila', 6, zu=True); achsig([(.58, .03), (.5, -.03), (0, -.1)], 12, 'eis', 'y', pos=(-.24, 0, .26)); platte(dre(recht(0, 0, .34, .08), 42, -.42, .46), .03, '#FFFFFF', -.1, kante=0); rohr([(.2, 0, -.2), (.36, 0, -.36)], .1, 'gold', 7); rohr([(.34, 0, -.34), (.46, 0, -.46), (.98, 0, -.98)], [.13, .17, .19], 'holz', 7)
@ding(seite=-14, hoehe=14)
def d_ruler():
    P = [(-.8, .92), (.78, .5), (-.78, -.28), (.72, -.82)]
    for i, (a, b) in enumerate(zip(P, P[1:])):
        l = math.dist(a, b); w = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); y = -.08 * (i % 2); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); platte(dre(rund(recht(0, 0, l + .3, .34), .1), w, *m), .1, 'orange' if i % 2 else 'gelb', y); [platte(dre(recht(-l / 2 + .16 + j * (l - .32) / 8, .09 if w < 90 and w > -90 else -.09, .035, .16 if j % 2 else .1), w, *m), .02, 'tinte', y - .015, kante=0) for j in range(9)]
    [schraube(x, -.1, z, .1, 'graud') for x, z in P]
def bogenpfeil(f, w0):
    P = [(math.cos(R(w0 + i * 24)) * .7, math.sin(R(w0 + i * 24)) * .7) for i in range(6)]; A = [(x * 1.24, z * 1.24) for x, z in P] + [(x * .76, z * .76) for x, z in P[::-1]]; n = len(A); netz([(x, -.1, z) for x, z in A] + [(x, .1, z) for x, z in A] + [(x, -.2, z) for x, z in P], [(i, i + 1, 24 + i + 1, 24 + i) for i in range(5)] + [(11 - i, 24 + i, 24 + i + 1, 10 - i) for i in range(5)] + [(0, 24, 11), (5, 6, 29)] + [(i, 12 + i, 12 + (i + 1) % 12, (i + 1) % 12) for i in range(12)] + [(12 + i, 23 - i, 22 - i, 13 + i) for i in range(5)], f)
    e = R(w0 + 120); r = lambda a, q: (math.cos(e + a) * q, math.sin(e + a) * q); t = [r(-.02, 1.16), r(.62, .74), r(-.02, .3)]; platte([(x, z) for x, z in t], .2, f, -.1, .12)
@ding(seite=-12)
def d_trade(): bogenpfeil('gruen', 28); bogenpfeil('blau', 208)
@ding(seite=-26, hoehe=20)
def d_check(): p = [(-1.0, -.02), (-.66, .3), (-.24, -.16), (.66, .84), (1.0, .52), (-.24, -.84)]; netz([(x, -.12, z) for x, z in p] + [(x, .22, z) for x, z in p] + [(-.83, -.22, .13), (-.24, -.26, -.5), (.83, -.22, .68)], [(0, 1, 12), (1, 2, 13, 12), (2, 3, 14, 13), (3, 4, 14), (4, 5, 13, 14), (5, 0, 12, 13)] + [(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)] + [(6, 11, 8, 7), (11, 10, 9, 8)], 'gruen')
@ding(seite=-26, hoehe=20)
def d_x():
    a, b = .25, .95; p = [(a, 0), (b, b - a), (b - a, b), (0, a), (-b + a, b), (-b, b - a), (-a, 0), (-b, -b + a), (-b + a, -b), (0, -a), (b - a, -b), (b, -b + a)]; m = [(.82, .82), (-.82, .82), (-.82, -.82), (.82, -.82)]; netz([(x, -.12, z) for x, z in p] + [(x, .22, z) for x, z in p] + [(0, -.26, 0)] + [(x, -.2, z) for x, z in m], [g for i in range(4) for o in (3 * i,) for g in ((o, o + 1, 25 + i, 24), (o + 1, o + 2, 25 + i), (o + 2, (o + 3) % 12, 24, 25 + i))] + [(i, 12 + i, 12 + (i + 1) % 12, (i + 1) % 12) for i in range(12)] + [(23 - i) for i in ()] + [tuple(range(23, 11, -1))], 'rot')
@ding(seite=-14, hoehe=6)
def d_eyes(): [(ball(x, 0, 0, .6, 'weiss', 2, .008, mass=(.82, .7, 1.08)), achsig([(.27, .06), (.25, -.04), (0, -.09)], 10, 'navy', 'y', pos=(x + .14, -.41, -.02), sy=1.25), ball(x + .07, -.52, .13, .075, '#FFFFFF')) for x in (-.52, .52)]
@ding(seite=-16, hoehe=12)
def d_party():
    w = (0, 42, 0); n = 8; Z = [(0.02, -1.5), (.2, -1.0), (.37, -.55), (.54, -.12), (.68, .24)]
    for i, (a, b) in enumerate(zip(Z, Z[1:])): achsig([a, b], n, ('orange', 'gelb')[i % 2], dreh=w, pos=(-.1, 0, -.1), versetzt=False)
    achsig([(.64, .23), (0, -.1)], n, 'holzd', dreh=w, pos=(-.1, 0, -.1), versetzt=False); q = random.Random(8); C = ('rosa', 'blau', 'gruen', 'lila', 'rot', 'gelb')
    for i, g in enumerate((16, 44, 74)): a = R(g); e = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-e.z, 0, e.x)); W = [Vector((.12, -.05, .12)) + e * (.2 + j * .2) + s * (.13 if j % 2 else -.13) for j in range(5)]; [huelle([W[j] + s * d + Vector((0, y, 0)) for d in (-.05, .15) for y in (-.05, .05)] + [W[j + 1] + s * d + Vector((0, y, 0)) for d in (-.05, .15) for y in (-.05, .05)], C[i + 1]) for j in range(4)]
    for i in range(14): a, d = R(q.uniform(4, 86)), q.uniform(.72, 1.35); platte(eck((3, 4, 5)[i % 3], .13, 0, 0, q.uniform(0, 90)), .04, C[i % 6], 0, .03, pos=(.06 + math.cos(a) * d, q.uniform(-.3, .2), .06 + math.sin(a) * d), dreh=(q.uniform(-40, 40), 0, q.uniform(-40, 40)))
@ding(seite=-22, hoehe=14)
def d_clapper():
    kasten(0, 0, -.3, 2.0, .3, 1.25, 'navy', .04)
    def leiste(z, w, px=0): 
        kasten(px, -.02, z, 2.0, .3, .3, 'navyd', .03, dreh=(0, w, 0), falten=0); c, s = math.cos(R(-w)), math.sin(R(-w))
        for i in range(4): u = -.72 + i * .5; platte([(u - .16, -.14), (u + .08, -.14), (u + .2, .14), (u - .04, .14)], .04, 'weiss', -.19, pos=(px, 0, z), dreh=(0, w, 0))
    leiste(.48, 0); leiste(.98, -17, .02); achsig([(.12, .04), (.1, -.1), (0, -.13)], 7, 'gold', 'y', pos=(-.88, -.18, .6)); [kasten(0, -.17, z, 1.66, .03, .035, 'grau', .005, falten=0, kante=0) for z in (.02, -.32)]; platte([(-.2, -.86), (.24, -.62), (-.2, -.38)], .06, 'rot', -.2, .03)
def hand(x, z, w, y, f, sp=0, arm='blau'):
    g = dict(pos=(x, y, z), dreh=(0, w, 0)); huelle([(-.3, -.1, -.4), (.3, -.1, -.4), (-.36, -.12, .1), (.36, -.12, .1), (-.3, .1, -.4), (.3, .1, -.4), (-.36, .1, .1), (.36, .1, .1), (0, -.18, -.1)], f, **g)
    for i, h in enumerate((.52, .64, .62, .5)): huelle([(-.35 + i * .18 + a, b, c) for a in (0, .165) for b in (-.11, .09) for c in (.05, h)] + [(-.35 + i * .18 + .082, -.13, .3), (-.35 + i * .18 + .082, -.01, h + .06)], f, seed=i + 2, **g)
    huelle([(.26, -.1, -.3), (.26, .08, -.3), (.32, -.1, .02), (.32, .08, .02), (.56, -.1, .22), (.56, .06, .22), (.64, -.08, .1), (.64, .06, .1)], f, **g); huelle([(-.34, -.15, -.62), (.34, -.15, -.62), (-.34, .15, -.62), (.34, .15, -.62), (-.34, -.15, -.38), (.34, -.15, -.38), (-.34, .15, -.38), (.34, .15, -.38)], arm, **g)
@ding(seite=-10, hoehe=6)
def d_clap():
    hand(.3, -.2, 30, .2, 'hautd', arm='blau'); hand(-.12, -.22, 22, -.12, 'haut', arm='rot')
    for a in (68, 92, 116): huelle([(math.cos(R(a)) * r - math.sin(R(a)) * s + .22, y, math.sin(R(a)) * r + math.cos(R(a)) * s - .12) for r, s in ((.82, 0), (1.14, -.07), (1.14, .07)) for y in (-.03, .03)], 'gelb')
@ding(seite=-14, hoehe=10)
def d_poop():
    achsig([(.86, -.86), (1.0, -.66), (.86, -.38), (.66, -.34)], 11, 'holz', pos=(0, 0, 0), sy=.85); achsig([(.7, -.4), (.8, -.18), (.66, .1), (.48, .12)], 10, 'holz', R(8), pos=(.02, 0, 0), sy=.85, seed=2); achsig([(.5, .06), (.56, .24), (.4, .46), (.28, .5)], 9, 'holz', R(4), sy=.88, seed=3); rohr([(0, 0, .4), (.06, 0, .66), (.02, 0, .86), (-.16, 0, 1.02)], [.32, .22, .12, .02], 'holz', 7)
    for x in (-.27, .27): auge(x, -.66, -.04, .17, blick=(.02, 0))
    platte([(-.28, -.4), (.28, -.4), (.17, -.58), (0, -.64), (-.17, -.58)], .06, 'tinte', -.84); platte([(-.12, -.55), (.12, -.55), (0, -.62)], .02, 'rot', -.86, kante=0)
@ding(seite=-30, hoehe=22)
def d_grad():
    achsig([(.62, -.62), (.6, -.06), (.55, .12)], 8, 'navy', R(22.5)); huelle([(1.12, 0, .12), (0, 1.12, .12), (-1.12, 0, .12), (0, -1.12, .12), (1.12, 0, .22), (0, 1.12, .22), (-1.12, 0, .22), (0, -1.12, .22)], 'navy', falten=.03); achsig([(.1, .24), (.08, .32), (0, .34)], 7, 'gold'); rohr([(0, 0, .3), (.55, -.42, .26), (.62, -.5, .1), (.62, -.5, -.3)], .035, 'gold', 5); achsig([(.07, -.3), (.1, -.38), (.07, -.44), (.16, -.8)], 7, 'gelb', pos=(.62, -.5, 0)); achsig([(.625, -.62), (.63, -.5)], 8, 'gold', R(22.5), versetzt=False)
@ding(seite=-12, hoehe=10)
def d_bolt():
    p = [(.1, 1.1), (-.78, -.1), (-.22, -.1), (-.46, -1.1), (.5, .22), (-.02, .22), (.46, 1.1)]; netz([(x, -.08, z) for x, z in p] + [(x, .14, z) for x, z in p] + [(-.12, -.24, .3), (-.12, -.22, .02)], [(0, 1, 14), (1, 2, 15, 14), (2, 3, 15), (3, 4, 15), (4, 5, 14, 15), (5, 6, 14), (6, 0, 14)] + [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)] + [(7, 13, 12, 8), (8, 12, 11, 9), (9, 11, 10)], 'gelb', kante=.02)
@ding(seite=-12, hoehe=10)
def d_x2():
    p = [(.1, 1.1), (-.78, -.1), (-.22, -.1), (-.46, -1.1), (.5, .22), (-.02, .22), (.46, 1.1)]; netz([(x, -.08, z) for x, z in p] + [(x, .14, z) for x, z in p] + [(-.12, -.24, .3), (-.12, -.22, .02)], [(0, 1, 14), (1, 2, 15, 14), (2, 3, 15), (3, 4, 15), (4, 5, 14, 15), (5, 6, 14), (6, 0, 14)] + [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)] + [(7, 13, 12, 8), (8, 12, 11, 9), (9, 11, 10)], 'gelb', kante=.02); achsig([(.56, 0), (.55, -.12), (.47, -.17)], 12, 'rot', 'y', pos=(.52, -.2, -.6)); schrift('x2', .62, 'weiss', .52, -.4, -.6, .04)
def pfeil(w):
    p = [(-1.0, -.32), (.06, -.32), (.06, -.8), (1.02, 0), (.06, .8), (.06, .32), (-1.0, .32)]; Z = p + [(-1.0, 0), (.06, 0)]; Q = [(dre([a], w)[0]) for a in Z]; netz([(x, -.14, z) for x, z in Q[:7]] + [(x, .2, z) for x, z in Q[:7]] + [(x, -.26, z) for x, z in Q[7:]], [(0, 1, 15, 14), (1, 2, 15), (2, 3, 15), (3, 4, 15), (4, 5, 15), (5, 6, 14, 15), (6, 0, 14)] + [(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)] + [(13, 12, 8, 7), (12, 11, 10, 9, 8)], 'lila', kante=.016)
for _n, _w in (('arrow', 0), ('arrowU', 90), ('arrowL', 180), ('arrowD', 270)): D[_n] = lambda _w=_w: pfeil(_w); K[_n] = dict(seite=-18, hoehe=16)
# ---- Gesichter: zehneckige Papierkuppel, Augen, Brauen und Mund einzeln aufgeklebt
def kuppel(f): achsig([(.62, .3), (1.0, .06), (.66, -.3), (0, -.44)], 10, f, 'y', streu=.07, kante=.011)
def O(p, d, f, y=-.5, **k): return platte(p, d, f, y, **k)
def augen(blick=(0, 0), z=.17, r=.15): [auge(x, -.42, z, r, blick=blick) for x in (-.31, .31)]
def brauen(w=0, z=.46): [O(dre(rund(recht(0, 0, .3, .08), .03), -s * (w if w else -7), s * .32, z), .05, 'tinte', -.44) for s in (-1, 1)]
def band(P, b, f='tinte', y=-.47): [O(dre(rund(recht(0, 0, math.dist(a, c) + b * .7, b), b * .3), math.degrees(math.atan2(c[1] - a[1], c[0] - a[0])), (a[0] + c[0]) / 2, (a[1] + c[1]) / 2), .05, f, y - i * .002, kante=.004) for i, (a, c) in enumerate(zip(P, P[1:]))]
def laecheln(t=.13, b=.3, z=-.32, f=1): band([(-b, z + t * f), (-b * .45, z), (b * .45, z), (b, z + t * f)], .085)
def zu(z=.17, f=1): [band([(s * .33 - .17, z - .07 * f), (s * .33, z + .1 * f), (s * .33 + .17, z - .07 * f)], .085) for s in (-1, 1)]
def lachen(z=-.12, b=.48): O([(-b, z), (b, z), (b * .86, z - .26), (b * .4, z - .46), (-b * .4, z - .46), (-b * .86, z - .26)], .06, 'tinte', -.47); O([(-b * .82, z - .03), (b * .82, z - .03), (b * .76, z - .14), (-b * .76, z - .14)], .05, 'weiss', -.5); O([(-b * .5, z - .3), (0, z - .24), (b * .5, z - .3), (b * .36, z - .42), (-b * .36, z - .42)], .05, 'rot', -.5, spitze=.02)
def traene(x, z, w=0, m=1): huelle([(x + (a * math.cos(R(w)) - c * math.sin(R(w))) * m, y, z + (a * math.sin(R(w)) + c * math.cos(R(w))) * m) for a, y, c in ((0, -.5, .34), (.15, -.46, 0), (-.15, -.46, 0), (.1, -.46, -.13), (-.1, -.46, -.13), (0, -.62, -.04), (0, -.36, 0))], 'blau')
G = dict(seite=-10, hoehe=6)
def gesicht(n):
    def g(f): D[n] = f; K[n] = G; return f
    return g
@gesicht('smile')
def _(): kuppel('gelb'); augen(); brauen(); laecheln()
@gesicht('laugh')
def _(): kuppel('gelb'); zu(.22); lachen(); traene(-.8, -.02, -28); traene(.8, -.02, 28)
@gesicht('shock')
def _(): kuppel('blauh'); [auge(x, -.42, .2, .21) for x in (-.34, .34)]; brauen(10, .6); O(eck(9, .2, 0, -.42, sz=1.35), .06, 'tinte', -.47); O(eck(7, .12, 0, -.54, sz=.7), .04, 'rot', -.5)
@gesicht('cool')
def _(): kuppel('gelb'); [O(rund([(s * .06, .36), (s * .74, .36), (s * .66, .02), (s * .5, -.08), (s * .2, -.08), (s * .1, .04)][::s], .04), .1, 'tinte', -.5, spitze=.03) for s in (-1, 1)]; O(recht(0, .32, 1.7, .1), .08, 'tinte', -.47); [O(dre(recht(0, 0, .2, .05), 50, x, .2), .02, 'graud', -.58, kante=0) for x in (-.46, .3)]; band([(-.3, -.36), (.02, -.44), (.36, -.24)], .09)
@gesicht('sad')
def _(): kuppel('blauh'); augen((0, -.03)); brauen(24, .5); laecheln(f=-1, z=-.3); traene(.56, -.2, 0, .8)
@gesicht('mad')
def _(): kuppel('rot'); augen(z=.12); brauen(-24, .38); laecheln(f=-1, z=-.32)
@gesicht('halo')
def _(): kuppel('gelb'); zu(); laecheln(); rohr([(math.cos(i * tau / 14) * .62, math.sin(i * tau / 14) * .5, 1.16) for i in range(14)], .07, 'gelb', 5, zu=True)
@gesicht('smilesmall')
def _(): kuppel('gelb'); zu(); laecheln(); [achsig([(.16, .02), (.13, -.03), (0, -.05)], 8, 'rosa', 'y', pos=(x, -.36, -.12)) for x in (-.62, .62)]
@gesicht('smirk')
def _(): kuppel('gelb'); augen((.05, 0)); [O([(x - .22, .42), (x + .22, .42), (x + .22, .2), (x - .22, .2)], .16, 'gold', -.58) for x in (-.31, .31)]; band([(-.24, -.4), (.14, -.4), (.42, -.2)], .09); brauen(-6, .54)
@gesicht('roll')
def _(): kuppel('gelb'); [auge(x, -.42, .2, .2, blick=(.03, .1)) for x in (-.32, .32)]; band([(-.26, -.38), (.26, -.38)], .09); brauen(4, .6)
@gesicht('sweatsmile')
def _(): kuppel('gelb'); zu(.22); lachen(); traene(.76, .52, 18, 1.15)
@gesicht('zip')
def _():
    kuppel('gelb'); augen(); brauen(12, .48); O(recht(0, -.36, 1.02, .2), .05, 'navy', -.44); [O(recht(-.45 + i * .11, -.36 + (.045 if i % 2 else -.045), .07, .15), .05, 'grau', -.48, kante=.003) for i in range(9)]; kasten(.54, -.53, -.4, .16, .08, .2, 'graud', .03); platte(rund(recht(.58, -.62, .16, .28), .05), .05, 'gold', -.56)
@gesicht('liar')
def _(): kuppel('gelb'); augen((.05, 0)); brauen(10, .5); rohr([(.02, -.4, .0), (.5, -.74, .0), (1.25, -1.05, .03)], [.14, .11, .09], 'holzh', 7); ball(1.27, -1.06, .03, .1, 'holzh', 1); band([(-.34, -.44), (.18, -.44)], .085)
@ding(seite=-10, hoehe=4)
def d_detective():
    huelle([(-.86, -.1, -1.05), (.86, -.1, -1.05), (-.86, .5, -1.05), (.86, .5, -1.05), (-.5, 0, -.52), (.5, 0, -.52), (-.4, .4, -.5), (.4, .4, -.5), (0, -.36, -1.05), (0, -.2, -.6)], 'holzh', falten=.05); achsig([(.38, -.62), (.6, -.42), (.62, .1), (.52, .4)], 9, 'haut', sy=.9)
    for s in (-1, 1): platte([(s * .04, -.98), (s * .72, -.5), (s * .5, -.3), (s * .2, -.56)][::s], .08, 'holz', -.52, .04); platte([(0, .05 - .38), (s * .3, -.28), (s * .34, -.4), (s * .1, -.42)][::s], .05, 'holzd', -.62); rohr([(s * .25 + math.cos(i * tau / 9) * .19, -.6, .02 + math.sin(i * tau / 9) * .19) for i in range(9)], .035, 'tinte', 5, zu=True); achsig([(.18, 0), (0, -.02)], 9, 'blauh', 'y', pos=(s * .25, -.58, .02), kante=0); achsig([(.06, 0), (0, -.03)], 7, 'tinte', 'y', pos=(s * .25 + .02, -.615, .0), kante=0); platte(dre(recht(0, 0, .3, .07), -s * 10, s * .26, .27), .05, 'holzd', -.6)
    huelle([(-.08, -.56, -.1), (.08, -.56, -.1), (-.13, -.54, -.27), (.13, -.54, -.27), (0, -.78, -.22), (0, -.54, .02)], 'hautd'); achsig([(1.06, .3), (1.0, .36), (.6, .42)], 11, 'holz', sy=.86); achsig([(.62, .38), (.6, .62), (.5, .98), (.3, .94), (0, .86)], 8, 'holz', R(22), sy=.84); achsig([(.64, .4), (.63, .56)], 8, 'tinte', R(22), sy=.85, versetzt=False)
@ding(seite=-12, hoehe=6)
def d_monkey():
    ball(0, .05, 0, .86, 'holz', 2, .01, mass=(1, .8, .98)); [(achsig([(.3, .1), (.32, -.04), (0, -.06)], 9, 'holz', 'y', pos=(s * .88, .05, .08)), achsig([(.19, .1), (.18, -.1), (0, -.06)], 9, 'haut', 'y', pos=(s * .88, .0, .08))) for s in (-1, 1)]
    platte(rund([(-.56, .26), (-.3, .46), (0, .28), (.3, .46), (.56, .26), (.5, -.1), (-.5, -.1)], .08), .14, 'haut', -.72, .04, mitte=(0, .12)); huelle([(s * x, y, z) for s in (-1, 1) for x, y, z in ((.5, -.55, -.1), (.54, -.5, -.4), (.3, -.45, -.72), (.22, -.92, -.18), (.26, -.9, -.44), (.2, -.72, -.66))], 'haut'); [auge(x, -.75, .18, .13, False) for x in (-.23, .23)]; [platte(eck(6, .045, s * .08, -.16), .03, 'holzd', -.945, kante=0) for s in (-1, 1)]; band([(-.2, -.34), (-.08, -.42), (.08, -.42), (.2, -.34)], .06, y=-.93); huelle([(-.16, -.3, .78), (.16, -.3, .78), (0, -.5, .74), (-.1, -.1, 1.06), (.14, -.2, 1.1), (0, .1, .8)], 'holzd')
def boxe(): achsig([(.28, -.72), (.3, -.32), (.34, -.3)], 8, 'navy', 'x', R(22), versetzt=False, pos=(-.36, 0, 0)); achsig([(.32, -.3), (.84, .46), (.88, .5), (.72, .46), (.2, .06), (0, .0)], 9, 'lila', 'x', pos=(-.36, 0, 0)); achsig([(.22, .1), (.16, .24), (0, .28)], 8, 'gold', 'x', pos=(-.36, 0, 0))
@ding(seite=-44, hoehe=12)
def d_sound(): boxe(); [rohr([(math.cos(R(a)) * r - .1, 0, math.sin(R(a)) * r) for a in range(-48, 49, 16)], .085, 'gelb', 5) for r in (.92, 1.28)]
@ding(seite=-44, hoehe=12)
def d_mute(): boxe(); [kasten(.72, -.1, 0, 1.0, .16, .24, 'rot', .04, dreh=(0, w, 40 * 0)) for w in (45, -45)]
@ding(seite=-24)
def d_phone(): kasten(0, 0, 0, 1.16, .2, 2.05, 'navy', .1); platte(rund(recht(0, .05, .96, 1.56), .06), .04, 'blauh', -.13, .02); platte(sternform(.34, .15, 5, 0, .16), .05, 'gelb', -.17, .08); [platte(rund(recht(0, z, b, .1), .03), .03, 'weiss', -.16) for z, b in ((-.34, .6), (-.52, .4))]; achsig([(.09, .02), (.07, -.03), (0, -.03)], 8, 'grau', 'y', pos=(0, -.11, -.88)); platte(recht(0, .92, .26, .05), .03, 'grau', -.12, kante=0); kasten(.6, 0, .4, .06, .1, .3, 'graud', .02)
@ding(seite=-18, hoehe=12)
def d_paper():
    platte([(-.6, -.88), (.86, -.88), (.86, .72), (.46, 1.08), (-.6, 1.08)], .04, 'creme', .1); platte([(-.74, -1.0), (.72, -1.0), (.72, .5), (.28, .96), (-.74, .96)], .05, 'weiss', 0); netz([(.28, -.01, .96), (.72, -.01, .5), (.26, -.13, .46), (.28, .0, .94), (.7, .0, .5)], [(0, 1, 2), (3, 2, 4), (0, 2, 3), (1, 4, 2)], 'lila'); [platte(rund(recht(-.04 - q, z, 1.02 - 2 * q, .1), .03), .03, 'blau', -.025) for z, q in ((.2, 0), (-.08, 0), (-.36, 0), (-.64, .16))]; platte(sternform(.17, .075, 5, -.42, .62), .03, 'gelb', -.025, .04)
@ding(seite=-14, hoehe=8)
def d_finger():
    huelle([(-.42, -.18, -.62), (.42, -.18, -.62), (-.42, .2, -.62), (.42, .2, -.62), (-.5, -.22, -.12), (.5, -.22, -.12), (-.5, .2, -.12), (.5, .2, -.12), (-.42, -.18, .1), (.42, -.18, .1), (.4, .16, .1), (-.42, .16, .1)], 'haut'); rohr([(-.3, 0, -.05), (-.3, -.01, .42), (-.28, 0, .82), (-.27, .01, .98)], [.17, .155, .14, .07], 'haut', 7); platte(eck(6, .08, -.28, .86, sz=1.3), .03, 'rosah', -.14)
    [huelle([(x + a, y, z) for a in (-.115, .115) for y, z in ((-.36, -.05), (-.34, -.34), (-.16, .2), (.05, .2), (-.16, -.4), (-.38, -.2))], 'haut', seed=i) for i, x in enumerate((-.03, .21, .44))]; huelle([(-.5, -.2, -.36), (-.42, -.38, -.4), (-.2, -.46, -.14), (.06, -.46, -.24), (.04, -.42, -.42), (-.3, -.24, -.52), (-.3, -.3, -.1)], 'hautd'); kasten(0, 0, -.8, 1.06, .62, .42, 'blau', .06); kasten(0, 0, -.62, 1.1, .66, .1, 'weiss', .02)
    for a in (28, 90, 152): huelle([(math.cos(R(a)) * r - math.sin(R(a)) * s - .28, y, math.sin(R(a)) * r + math.cos(R(a)) * s + .86) for r, s in ((.26, 0), (.52, -.07), (.52, .07)) for y in (-.03, .03)], 'gelb')
@ding(seite=-14, hoehe=22)
def d_pizza():
    p = [(-.92, .62), (0, -1.1), (.92, .62)]; platte(p, .14, 'holzh', .04); platte([(-.86, .6), (0, -.98), (.86, .6)], .1, 'gelb', -.04, .03, mitte=(.1, .1)); rohr([(-.98, .02, .62), (-.5, .02, .78), (0, .02, .83), (.5, .02, .78), (.98, .02, .62)], [.15, .19, .2, .19, .15], 'holz', 7); [achsig([(.19, .02), (.17, -.05), (0, -.06)], 9, 'rot', 'y', pos=(x, -.07, z)) for x, z in ((-.4, .32), (.4, .24), (-.04, -.24))]
    for x, z, w in ((.02, .4, 20), (.06, -.62, 60), (-.34, -.02, -50), (.36, -.12, 130)): platte(dre([(-.17, 0), (0, -.09), (.17, 0), (0, .09)], w, x, z), .03, 'gruen', -.09, .05)
@ding(seite=-22, hoehe=18)
def d_cookie():
    achsig([(.92, .16), (1.0, 0), (.9, -.14), (.5, -.22), (0, -.24)], 13, 'holzh', 'y', streu=.08); q = random.Random(3)
    for i, (x, z) in enumerate(((-.42, .42), (.2, .56), (.56, .1), (.02, .06), (-.6, -.12), (-.18, -.44), (.36, -.42), (.1, -.74), (-.06, .86))): ball(x, -.24 + .1 * math.hypot(x, z), z, .165, 'holzd', 1, .15, seed=i)
@ding(seite=-12, hoehe=14)
def d_clover():
    for i in range(4): p = [(0, .05), (.26, .24), (.5, .56), (.46, .88), (.22, .98), (0, .7), (-.22, .98), (-.46, .88), (-.5, .56), (-.26, .24)]; q = dre(p, 90 * i + 45); n = 10; g = [dre([(0, .72)], 90 * i + 45)[0], dre([(.24, .56)], 90 * i + 45)[0], dre([(-.24, .56)], 90 * i + 45)[0]]; netz([(x, -.02, z) for x, z in q] + [(x, .08, z) for x, z in q] + [(q[5][0], .06, q[5][1])] + [(x, -.16, z) for x, z in g[1:]], [(0, 21, 20)] + [(a, b, 21) for a, b in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5))] + [(a, b, 22) for a, b in ((5, 6), (6, 7), (7, 8), (8, 9), (9, 0))] + [(5, 20, 21), (5, 22, 20), (0, 20, 22)] + [(j, 10 + j, 10 + (j + 1) % 10, (j + 1) % 10) for j in range(10)] + [tuple(range(19, 9, -1))], 'gruen', streu=.07)
    rohr([(0, .1, 0), (.1, .1, -.5), (.32, .1, -.92), (.5, .1, -1.14)], [.05, .06, .07, .1], 'gruend', 6)
@ding(seite=-20, hoehe=14)
def d_planet():
    ball(0, 0, 0, 1, 'blau', 2, 0, streu=.08)
    def land(p, f='gruen'):
        P = []; m = [Vector((0, 0, 0)), Vector((0, 0, 0))]
        for r in (.97, 1.05): P += [Vector((math.sin(R(a)) * math.cos(R(b)), -math.cos(R(a)) * math.cos(R(b)), math.sin(R(b)))) * r for a, b in p]
        n = len(p); c = sum(P[n:], Vector()) / n; P.append(c.normalized() * 1.09); netz(P, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)], f)
    land([(-60, 60), (-20, 66), (-8, 46), (-24, 34), (-30, 16), (-46, 30), (-66, 40)]); land([(-26, 8), (-6, 2), (-4, -18), (-18, -46), (-26, -22)]); land([(26, 62), (60, 58), (72, 30), (54, 24), (40, 34), (22, 40)]); land([(24, 26), (48, 18), (52, -6), (40, -34), (30, -12), (16, 6)])
@ding(seite=-14, hoehe=8)
def d_arm():
    rohr([(.98, 0, -.52), (.5, 0, -.5), (-.1, 0, -.52), (-.62, 0, -.5)], [.4, .42, .36, .26], 'haut', 8); ball(.24, -.04, -.26, .4, 'haut', 2, .02, mass=(1.1, .9, .82)); rohr([(-.6, 0, -.62), (-.66, 0, -.2), (-.54, 0, .24), (-.44, 0, .44)], [.27, .3, .24, .19], 'haut', 8, seed=2)
    huelle([(-.72, -.26, .4), (-.16, -.26, .4), (-.76, .24, .4), (-.16, .24, .4), (-.8, -.28, .78), (-.12, -.3, .78), (-.8, .24, .78), (-.12, .24, .78), (-.68, -.22, .98), (-.24, -.22, .98), (-.68, .2, .98), (-.24, .2, .98)], 'haut'); [huelle([(-.2 + a, y, .92 - i * .15 + b) for a in (0, .22) for y in (-.34, .1) for b in (-.065, .065)], 'haut', seed=i + 4) for i in range(4)]; huelle([(-.62, -.28, .5), (-.6, -.42, .62), (-.1, -.44, .72), (-.02, -.4, .6), (-.2, -.28, .48)], 'hautd'); huelle([(x, y, z) for x in (.72, 1.12) for y in (-.46, .46) for z in (-1.0, -.06)], 'rot', falten=.05)
@ding(seite=-12, hoehe=14)
def d_paw(): huelle([(s * x, y, z) for s in (-1, 1) for x, y, z in ((.72, 0, -.62), (.5, 0, -.98), (.3, 0, .1), (.6, 0, -.24), (.52, .18, -.5), (.24, .18, -.1), (.36, -.2, -.6), (.2, -.22, -.24))] + [(0, 0, -.78), (0, -.26, -.5), (0, 0, .14)], 'holz'); [ball(x, .02, z, .33, 'holz', 2, .02, mass=(.86, .7, 1.16), seed=i) for i, (x, z) in enumerate(((-.84, .12), (-.32, .58), (.32, .58), (.84, .12)))]
@ding(seite=-14, hoehe=12)
def d_jar():
    achsig([(.62, -1.0), (.78, -.86), (.8, .3), (.6, .56), (.58, .62)], 10, 'eis', versetzt=False, streu=.02); m = bpy.context.scene.collection.objects[-1]; bm = bmesh.new(); bm.from_mesh(m.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -.18 and -.84 < f.calc_center_median().z < .28], context='FACES'); bm.to_mesh(m.data); bm.free(); q = random.Random(5)
    for i in range(80): a, r = q.uniform(math.pi * 1.02, math.pi * 1.98), q.uniform(.38, .66); ball(math.cos(a) * r, math.sin(a) * r, -.8 + (i % 10) * .11, .15, ('rot', 'gruen', 'lila', 'gelb', 'blau', 'orange')[i % 6], 1, .06, mass=(1.2, .9, .8), seed=i)
    achsig([(.36, -.9), (.36, .5)], 8, 'orange', kante=0)
    for x in (-.52, .52): kasten(x, -.6, -.28, .05, .05, 1.16, 'weiss', .01, falten=0)
    achsig([(.7, .6), (.72, .66), (.72, .9), (.62, .98), (0, 1.0)], 10, 'orange', versetzt=False); platte(rund(recht(0, -.42, .7, .36), .06), .04, 'weiss', -.8); platte(eck(3, .1, 0, -.42, 90), .03, 'rot', -.83)
S_ = dict(seite=-18, hoehe=12)
@ding(seite=-18, hoehe=14)
def d_wheel():
    n = 12
    for i in range(n):
        a, b = i * tau / n, (i + 1) * tau / n; c = 'rot' if i % 2 else 'weiss'; e = lambda w, r, z: (math.cos(w) * r, math.sin(w) * r, z); netz([e(a, .78, -.95), e(b, .78, -.95), e(b, .82, .05), e(a, .82, .05)], [(0, 1, 2, 3)], c, kante=0); netz([e(a, .98, .0), e(b, .98, .0), e(b, .5, .42), e(a, .5, .42), (0, 0, .98)], [(0, 1, 2, 3), (3, 2, 4)], c, kante=.008); m = (a + b) / 2; netz([e(a, .99, .02), e(b, .99, .02), e(b, 1.0, -.1), e(m, 1.02, -.22), e(a, 1.0, -.1)], [(0, 1, 2, 3, 4)], 'gelb' if i % 2 else 'orange', kante=0)
    for s in (-1, 1): netz([(s * .02, -.84, .0), (s * .3, -.8, .0), (s * .42, -.86, -.95), (s * .26, -.9, -.95)], [(0, 1, 2, 3)], 'rot', kante=0)
    netz([(0, -.82, .0), (-.3, -.81, -.95), (.3, -.81, -.95)], [(0, 1, 2)], 'tinte', kante=0); rohr([(0, 0, .9), (0, 0, 1.4)], .03, 'holz', 5); netz([(.02, 0, 1.4), (.5, -.08, 1.28), (.02, 0, 1.12), (.25, .06, 1.27)], [(0, 1, 3), (1, 2, 3), (0, 3, 2)], 'gelb'); ball(0, 0, .97, .09, 'gold')
@ding(seite=-30, hoehe=18)
def d_podium():
    for x, h, f, n in ((-.72, 1.0, 'grau', '2'), (0, 1.5, 'gelb', '1'), (.72, .7, 'holzh', '3')): kasten(x, 0, -.8 + h / 2, .7, .8, h, f, .05, falten=.0); schrift(n, .52, 'weiss', x, -.44, -.8 + h * .55, .04); kasten(x, -.02, -.8 + h + .03, .76, .88, .1, 'weiss', .02)
    kasten(0, 0, -.88, 2.3, 1.0, .14, 'navy', .03)
@ding(seite=-14, hoehe=16)
def d_hockey():
    w = 28; huelle([(x, y, z) for x, z in ((.72, 1.1), (.94, 1.02), (-.16, -.72), (-.36, -.56)) for y in (-.08, .08)], 'holzh'); huelle([(x, y, z) for x, z in ((-.12, -.62), (-.36, -.44), (-1.02, -.58), (-1.04, -.84), (-.24, -.92)) for y in (-.095, .095)], 'holzh', seed=2); huelle([(x, y, z) for x, z in ((-.5, -.44), (-1.03, -.55), (-1.05, -.87), (-.5, -.92)) for y in (-.11, .11)], 'navy'); huelle([(x, y, z) for x, z in ((.71, 1.13), (.96, 1.04), (.76, .56), (.52, .67)) for y in (-.11, .11)], 'rot'); achsig([(.36, -.96), (.38, -.92), (.38, -.76), (.35, -.72)], 12, 'tinte', pos=(.55, -.4, 0), versetzt=False)
def wuerfel(z, F_, g=1):
    for i, c in enumerate(z): x, h = -.52 + (i % 2) * 1.04, .52 - (i // 2) * 1.04; kasten(x, 0, h, .96, .5, .96, F_[i], .12, falten=0); platte(rund(recht(x, h, .74, .74), .08), .04, 'weiss', -.28); schrift(c, .72, F_[i], x, -.33, h, .04)
@ding(seite=-20, hoehe=16)
def d_numbers(): wuerfel('1234', ('rot', 'blau', 'gruen', 'orange'))
@ding(seite=-20, hoehe=16)
def d_letters(): wuerfel('ABCD', ('gruen', 'lila', 'blau', 'rot'))
@ding(seite=-20, hoehe=16)
def d_ten(): kasten(0, 0, 0, 1.9, .5, 1.7, 'lila', .2); platte(rund(recht(0, 0, 1.5, 1.3), .14), .04, 'weiss', -.3); schrift('10', 1.05, 'lila', 0, -.36, 0, .05)
@ding(seite=-12, hoehe=12)
def d_spiral(): rohr([(math.cos(i * .62) * (.06 + i * .046), -.3 + i * .012, math.sin(i * .62) * (.06 + i * .046)) for i in range(22)], [.07 + i * .004 for i in range(22)], 'blau', 6, streu=.09)
@ding(seite=-14, hoehe=20)
def d_snake():
    W = [(1.02, -.1, -.86), (.8, -.5, -.86), (.2, -.72, -.84), (-.5, -.6, -.82), (-.86, -.1, -.78), (-.6, .42, -.72), (.1, .56, -.66), (.62, .3, -.58), (.56, -.1, -.42), (.1, -.24, -.2), (-.2, -.16, .16), (-.08, -.12, .5), (.06, -.24, .74)]; rohr(W, [.03, .13, .21, .25, .26, .27, .27, .27, .26, .25, .23, .21, .21], 'gruen', 7, streu=.09)
    huelle([(-.12, -.1, .72), (.3, -.06, .72), (-.18, -.2, .98), (.34, -.16, .98), (0, 0, 1.12), (.2, 0, 1.12), (-.1, -.66, .72), (.12, -.68, .72), (-.12, -.6, .88), (.16, -.62, .88), (.02, -.3, .62), (.02, -.4, 1.06)], 'gruen'); auge(-.1, -.44, .96, .1); auge(.2, -.44, .96, .1); rohr([(0, -.64, .74), (-.02, -.86, .66)], .03, 'rot', 4); [rohr([(-.02, -.84, .67), (-.02 + s * .08, -1.0, .6)], .02, 'rot', 4) for s in (-1, 1)]
@ding(seite=-16, hoehe=14)
def d_brain():
    q = random.Random(6)
    for s in (-1, 1):
        ball(s * .36, 0, .06, .7, 'rosa', 2, .02, mass=(.82, 1.0, .98), seed=s + 5)
        for i, P in enumerate((((.08, .72), (.3, .6), (.2, .36), (.5, .3)), ((.14, .16), (.42, .1), (.3, -.14), (.62, -.04)), ((.62, .56), (.74, .32), (.9, .2)), ((.12, -.12), (.2, -.34), (.5, -.3), (.58, -.5)), ((.76, .02), (.86, -.2), (.72, -.34)))): rohr([(s * x, -.02 - .72 * math.sqrt(max(.02, 1 - ((x - .36) / .6) ** 2 - ((z - .06) / .72) ** 2)), z) for x, z in P], .085, 'rosah', 5, seed=i)
    huelle([(-.3, .1, -.5), (.3, .1, -.5), (-.24, .5, -.5), (.24, .5, -.5), (-.12, .1, -.96), (.12, .1, -.96), (0, .4, -.9)], 'rosa')
@ding(seite=-26, hoehe=16)
def d_blocks():
    q = random.Random(2)
    for r in range(5):
        for i in range(4):
            x = -.78 + i * .52 + (.26 if r % 2 else 0); b = .48
            if r % 2 and i == 3: x, b = -.65 - .26, .22
            if r == 4 and i > 1: continue
            kasten(x, q.uniform(-.03, .03), -.72 + r * .34, b, .5, .3, ('rot', 'rotd', '#D9583F')[q.randrange(3)], .03, falten=.015, kante=.01)
@ding(seite=-14, hoehe=14)
def d_rock(): q = random.Random(9); huelle([(-1.0, -.1, -.68), (1.0, -.2, -.68), (.4, -.7, -.68), (-.5, -.64, -.68), (.3, .6, -.68), (-.6, .5, -.68), (-.84, -.36, -.1), (-.3, -.62, .24), (.42, -.6, .12), (.94, -.2, -.1), (-.2, -.1, .74), (.3, -.1, .62), (.62, .2, .3), (-.6, .2, .3)], 'stein', streu=.08); huelle([(.5, -.98, -.7), (1.08, -.8, -.7), (.8, -.5, -.7), (.56, -.86, -.4), (.96, -.72, -.36), (.76, -.6, -.26)], 'grau')
@ding(seite=-14, hoehe=10)
def d_moon():
    A = [(math.cos(R(w)) * 1.0, math.sin(R(w)) * 1.0) for w in range(56, 305, 31)]; B_ = [(math.cos(R(w)) * .76 + .42, math.sin(R(w)) * .74) for w in range(80, 281, 25)]; n = len(A); M_ = [((a[0] * .5 + b[0] * .5), (a[1] * .5 + b[1] * .5)) for a, b in zip(A, B_)]; P = [(x, 0, z) for x, z in A + B_] + [(x, -.26 * math.sin(math.pi * i / (n - 1)) - .02, z) for i, (x, z) in enumerate(M_)] + [(x, .2, z) for x, z in M_]; Z = []
    for i in range(n - 1): Z += [(i, i + 1, 2 * n + i), (i + 1, 2 * n + i + 1, 2 * n + i), (n + i, 2 * n + i, n + i + 1), (n + i + 1, 2 * n + i, 2 * n + i + 1), (i, 3 * n + i, i + 1), (i + 1, 3 * n + i, 3 * n + i + 1), (n + i, n + i + 1, 3 * n + i), (n + i + 1, 3 * n + i + 1, 3 * n + i)]
    netz(P, Z, 'gelb', kante=.01, winkel=60); [platte(sternform(r, r * .44, 5, x, z), .06, 'weiss', -.05, .09) for x, z, r in ((.52, .2, .27), (.86, -.3, .14))]
@ding(seite=-14, hoehe=12)
def d_tophat(): achsig([(1.05, -.62), (1.0, -.54), (.62, -.56)], 12, 'navy', sy=.86); achsig([(.6, -.58), (.58, .1), (.68, .86), (.6, .9), (0, .88)], 10, 'navy', sy=.86); achsig([(.615, -.54), (.6, -.2)], 10, 'rot', sy=.87, versetzt=False); platte([(-.0, -.42), (.24, -.28), (.2, -.52)], .05, 'gold', -.6, .03, pos=(0, 0, .04)); platte([(0, -.42), (-.24, -.28), (-.2, -.52)][::-1], .05, 'gold', -.6, .03, pos=(0, 0, .04)); kasten(0, -.6, -.36, .12, .1, .14, 'gold', .03)
@ding(seite=-36, hoehe=16)
def d_cap():
    achsig([(.82, -.34), (.84, -.1), (.66, .36), (.34, .62), (0, .7)], 10, 'rot', R(18)); ball(0, 0, .73, .11, 'weiss'); achsig([(.835, -.36), (.85, -.24)], 10, 'weiss', R(18), versetzt=False); n = 7; W = [R(-90 + (i - 3) * 17) for i in range(n)]; P = [(math.cos(w) * .8, math.sin(w) * .8, -.3) for w in W] + [(math.cos(w) * (1.12 + .45 * math.cos(w + math.pi / 2)), math.sin(w) * (1.12 + .45 * math.cos(w + math.pi / 2)), -.42 - .1 * abs(i - 3) / 3) for i, w in enumerate(W)]; P += [(x, y, z - .07) for x, y, z in P]; netz(P, [(i, 7 + i, 8 + i, i + 1) for i in range(6)] + [(14 + i, 15 + i, 22 + i, 21 + i) for i in range(6)] + [(7 + i, 21 + i, 22 + i, 8 + i) for i in range(6)], 'weiss', kante=.01); platte(sternform(.24, .1), .06, 'weiss', 0, .06, pos=(0, -.78, .14), dreh=(-22, 0, 0))
@ding(seite=-14, hoehe=22)
def d_sunhat():
    n = 16; achsig([(1.2, -.44), (1.18, -.38), (.62, -.24)], n, '#E5BE78', sy=.9, streu=.08); achsig([(.64, -.3), (.6, .1), (.44, .42), (.2, .52), (0, .52)], 11, '#EFCB88', sy=.9, streu=.07); achsig([(.655, -.27), (.625, -.02)], 11, 'rosa', sy=.91, versetzt=False)
    for x, z, q in ((.34, -.12, 1), (.62, .02, .66)): [platte(dre([(0, .03), (.09, .12), (0, .26), (-.09, .12)], 72 * i, 0, 0), .04, 'rot' if q == 1 else 'weiss', 0, .04, pos=(x, -.62 + .2 * (q < 1), z), mass=q) for i in range(5)]; ball(x, -.68 + .2 * (q < 1), z, .08 * q, 'gelb')
@ding(seite=-24, hoehe=16)
def d_helmet():
    achsig([(1.04, -.5), (1.02, -.4), (.86, -.36)], 12, 'gold'); achsig([(.86, -.42), (.84, -.05), (.62, .38), (.3, .6), (0, .64)], 10, 'gelb'); [rohr([(x, math.cos(R(a)) * -.9, -.36 + math.sin(R(a)) * (1.04 - abs(x) * .16)) for a in range(8, 175, 18)], .13, 'gold', 6) for x in (0,)]; huelle([(x, y, z) for x, y, z in ((-.5, -1.0, -.5), (.5, -1.0, -.5), (-.34, -1.24, -.52), (.34, -1.24, -.52), (-.5, -.94, -.38), (.5, -.94, -.38), (-.34, -1.2, -.44), (.34, -1.2, -.44))], 'gold')
@ding(seite=-20, hoehe=10)
def d_glove():
    huelle([(-.42, -.3, -.36), (.42, -.3, -.36), (-.42, .3, -.36), (.42, .3, -.36), (-.6, -.36, .2), (.7, -.4, .1), (-.6, .36, .2), (.7, .36, .1), (-.5, -.3, .8), (.72, -.36, .66), (-.5, .3, .8), (.72, .3, .66), (0, -.5, .3), (-.1, 0, 1.06), (.44, 0, 1.0), (.84, 0, .4)], 'rot', falten=.04); huelle([(-.5, -.34, -.2), (-.84, -.32, .0), (-.98, -.2, .4), (-.8, -.1, .62), (-.5, -.44, .44), (-.36, -.52, .1), (-.6, .1, .1), (-.72, .1, .44), (-.42, -.4, -.24)], 'rot', seed=4); achsig([(.5, -.98), (.54, -.9), (.5, -.44), (.44, -.38)], 9, 'weiss', versetzt=False); achsig([(.55, -.8), (.54, -.66)], 9, 'blau', versetzt=False); platte(sternform(.17, .075), .04, 'gelb', 0, .05, pos=(.2, -.55, .32), dreh=(4, 0, 8))
@ding(seite=-30, hoehe=10)
def d_door():
    kasten(0, .05, 0, 1.36, .3, 2.2, 'holzd', .03); kasten(0, -.08, -.04, 1.08, .16, 1.96, 'holzh', .02); [(platte(recht(0, z, .78, h), .03, 'holzd', -.175), platte(recht(0, z, .68, h - .1), .05, 'holz', -.2, .04)) for z, h in ((.42, .84), (-.5, .7))]; achsig([(.1, .02), (.06, -.06), (.11, -.12), (0, -.2)], 8, 'gold', 'y', pos=(.42, -.16, -.06)); [kasten(-.56, -.17, z, .08, .06, .22, 'gold', .015, falten=0) for z in (.66, -.66)]; kasten(0, -.12, -1.14, 1.5, .6, .12, 'stein', .03)
@ding(seite=-14, hoehe=8)
def d_lantern():
    achsig([(.36, -.6), (.74, -.36), (.88, 0), (.74, .36), (.36, .6)], 12, 'rot', versetzt=False, streu=.09); [rohr([(math.cos(w) * r, math.sin(w) * r, z) for r, z in ((.37, -.6), (.75, -.36), (.895, 0), (.75, .36), (.37, .6))], .02, 'gold', 4) for w in [i * tau / 12 for i in range(12)]]; [achsig([(.4, z), (.42, z + .05), (.42, z + .15), (.38, z + .2)], 12, 'gold', versetzt=False) for z in (-.8, .6)]; rohr([(math.cos(i * tau / 8) * .12, 0, .92 + math.sin(i * tau / 8) * .14) for i in range(8)], .035, 'orange', 5, zu=True); achsig([(.12, -.8), (.14, -.9), (.08, -.94), (.18, -1.36)], 8, 'orange')
@ding(seite=-34, hoehe=10)
def d_dish():
    huelle([(-.5, -.4, -1.0), (.5, -.4, -1.0), (-.5, .4, -1.0), (.5, .4, -1.0), (-.12, -.1, -.2), (.12, -.1, -.2), (-.12, .12, -.2), (.12, .12, -.2)], 'navy'); g = dict(pos=(0, 0, .22), dreh=(-38, 0, 0)); achsig([(.95, -.34), (.7, -.08), (.36, .08), (0, .12)], 12, 'weiss', 'y', **g); achsig([(.96, -.35), (.98, -.3), (.74, -.02), (.4, .15), (.2, .2)], 12, 'graud', 'y', **g)
    [rohr([(math.cos(R(a)) * .7, -.1, math.sin(R(a)) * .7), (0, -.78, 0)], .03, 'navy', 5, **g) for a in (90, 210, 330)]; achsig([(.1, -.7), (.13, -.8), (0, -.95)], 7, 'rot', 'y', **g)
@ding(seite=-8, hoehe=34)
def d_ladybug():
    [huelle([(s * x, y, z) for x, y, z in ((.04, -.5, .5), (.04, -.34, -.86), (.4, -.12, -.84), (.78, -.02, -.3), (.8, -.02, .2), (.52, -.12, .52), (.3, -.56, .3), (.3, -.52, -.3), (.56, -.36, 0), (.05, -.62, -.1), (.04, .05, -.8), (.04, .05, .5), (.6, .05, -.4))], 'rot', streu=.07) for s in (-1, 1)]; huelle([(s * x, y, z) for s in (-1, 1) for x, y, z in ((.44, .0, .5), (.42, -.2, .56), (.24, -.36, .6), (.34, -.12, .92), (.18, -.22, 1.0), (.2, 0, 1.0))], 'tinte')
    for s in (-1, 1): [achsig([(r, .05), (r * .9, -.03), (0, -.05)], 8, 'tinte', 'y', pos=(s * x, y, z), dreh=(0, 0, s * w), kante=0) for x, y, z, r, w in ((.34, -.5, .22, .13, 24), (.56, -.33, -.2, .12, 46), (.26, -.48, -.42, .13, 18))]; auge(s * .17, -.32, .8, .09); rohr([(s * .14, -.12, .98), (s * .24, -.16, 1.2), (s * .36, -.2, 1.26)], .025, 'tinte', 4, kante=0); ball(s * .37, -.2, 1.27, .055, 'tinte'); [rohr([(s * .6, .06, z), (s * .96, .04, z + d), (s * 1.02, .1, z + d - .14)], .035, 'tinte', 4, kante=0) for z, d in ((.36, .14), (-.05, .0), (-.46, -.12))]
@ding(seite=-14, hoehe=8)
def d_rainbow():
    for i, f in enumerate(('rot', 'orange', 'gelb', 'gruen', 'blau', 'lila')):
        a, b, n = 1.1 - i * .12, .98 - i * .12, 11; platte([(math.cos(math.pi * k / n) * a, math.sin(math.pi * k / n) * a - .4) for k in range(n + 1)] + [(math.cos(math.pi - math.pi * k / n) * b, math.sin(math.pi * k / n) * b - .4) for k in range(n + 1)], .3 - i * .02, f, -.02 * i, kante=.007)
    for s in (-1, 1): [ball(s * x, y, z, r, 'weiss', 1, .03, seed=i) for i, (x, y, z, r) in enumerate(((.8, -.12, -.44, .32), (1.12, -.05, -.52, .22), (.5, -.1, -.54, .22), (.82, -.3, -.6, .22)))]
@ding(seite=-14, hoehe=10)
def d_chili(): rohr([(.62, 0, .56), (.5, 0, .22), (.22, 0, -.18), (-.2, 0, -.52), (-.66, 0, -.76), (-1.0, 0, -.8)], [.28, .33, .3, .23, .13, .02], 'rot', 7, streu=.09); achsig([(.38, -.12), (.3, .05), (.1, .14)], 7, 'gruen', pos=(.66, 0, .62), dreh=(0, 20, 0)); rohr([(.68, 0, .7), (.74, 0, .96), (.92, 0, 1.16)], [.07, .06, .08], 'gruend', 6)
@ding(seite=-12, hoehe=12)
def d_anger():
    for i in range(4): q = dre([(.14, .14), (.95, .14), (.95, .44), (.56, .46), (.46, .56), (.44, .95), (.14, .95)], 90 * i); m = dre([(.36, .36)], 90 * i)[0]; platte(q, .24, 'rot', -.06, .1, mitte=m)
@ding(seite=-10, hoehe=10)
def d_friend():
    g = dict(streu=.06); rohr([(-1.1, 0, -.2), (-.6, 0, -.06)], [.36, .32], 'blau', 6, **g); rohr([(1.1, 0, -.2), (.6, 0, -.06)], [.36, .32], 'rosa', 6, **g); [achsig([(.35, 0), (.35, .1)], 6, 'weiss', 'x', versetzt=False, pos=(s * .58 - .05, 0, -.055), dreh=(0, s * 16, 0)) for s in (-1, 1)]
    huelle([(.55, -.18, .16), (.55, .2, .16), (.55, -.18, -.24), (.55, .2, -.24), (.1, -.16, .3), (.1, .22, .3), (-.24, -.12, .16), (-.24, .2, .16), (-.2, .1, -.3), (.1, -.1, -.34), (.1, .2, -.34)], 'hautd'); huelle([(-.55, -.2, .16), (-.55, .18, .16), (-.55, -.2, -.24), (-.55, .18, -.24), (-.1, -.3, .24), (-.1, .1, .3), (.1, -.32, .06), (-.02, -.3, -.24)], 'haut'); [huelle([(-.08 + i * .11 + a, y, z - i * .035) for a in (0, .1) for y, z in ((-.36, .22), (-.2, .3), (-.38, -.12), (-.2, -.24))], 'haut', seed=i, dreh=(0, 0, 0)) for i in range(4)]; huelle([(-.36, -.2, .16), (-.3, -.34, .24), (.04, -.3, .44), (.12, -.2, .38), (-.02, -.12, .24), (-.3, .0, .22)], 'haut')
@ding(seite=-14, hoehe=20)
def d_island():
    achsig([(1.15, -.86), (1.12, -.74), (.9, -.7)], 14, 'blau', sy=.8); achsig([(.98, -.76), (.92, -.68), (.8, -.67)], 14, 'weiss', R(9), sy=.8); achsig([(.82, -.74), (.72, -.56), (.36, -.4), (0, -.36)], 11, 'gelb', sy=.8); rohr([(.1, 0, -.5), (.2, 0, -.1), (.12, 0, .3), (-.06, 0, .66)], [.13, .11, .1, .08], 'holz', 6)
    for i, w in enumerate((10, 62, 118, 172, 232, 300)):
        a = R(w); e = Vector((math.cos(a), math.sin(a) * .8, 0)); s = Vector((-e.y, e.x, 0)).normalized(); c = Vector((-.06, 0, .68)); A = [c, c + e * .4 + Vector((0, 0, .2)), c + e * .78 + Vector((0, 0, .08)), c + e * 1.02 + Vector((0, 0, -.24))]; b = (.04, .19, .16, 0); P = [p + s * q * d + Vector((0, 0, -.09 if d else 0)) for p, q in zip(A, b) for d in (-1, 0, 1)]; netz(P, [f for j in range(3) for o in (3 * j,) for f in ((o, o + 1, o + 4, o + 3), (o + 1, o + 2, o + 5, o + 4))], ('gruen', 'gruend')[i % 2], kante=0, streu=.08)
    [ball(x, y, .6, .09, 'holzd') for x, y in ((-.14, -.1), (.04, -.12), (-.04, .1))]; platte(sternform(.13, .06), .03, 'orange', 0, .03, pos=(-.44, -.36, -.46), dreh=(-60, 0, 0))
@ding(seite=-14, hoehe=12)
def d_volley():
    ball(0, 0, 0, .87, 'tinte', 3, kante=0, streu=0); n = 0
    for ax in range(3):
        for sg in (-1, 1):
            f = ('weiss', 'blau', 'gelb')[ax]
            for j in range(3):
                u0, u1 = -.92 + j * .62, -.92 + j * .62 + .58; Q = []
                for r in (.88, 1.0):
                    for u, v in ((u0, -.93), (u1, -.93), (u1, 0), (u1, .93), (u0, .93), (u0, 0)):
                        p = [0, 0, 0]; p[ax] = sg; p[(ax + 1) % 3] = u; p[(ax + 2) % 3] = v; p[ax] *= 1; Q.append(Vector(p).normalized() * r)
                c = (Q[8] + Q[11]).normalized() * 1.02; Q.append(c); netz(Q, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [(6 + i, 6 + (i + 1) % 6, 12) for i in range(6)], f if j != 1 or ax == 0 else 'weiss' if False else f, kante=.008, seed=n, dreh=(18, 24, 0)); n += 1
@ding(seite=-14, hoehe=24)
def d_golf():
    achsig([(1.1, -.86), (1.12, -.76), (.95, -.62), (.5, -.55), (0, -.54)], 13, 'gruen', sy=.78, streu=.08); achsig([(1.12, -.98), (1.08, -.85)], 13, 'holz', sy=.78); achsig([(.17, 0), (0, .01)], 9, 'tinte', pos=(-.2, -.1, -.52), sy=.7, kante=0); rohr([(-.2, -.08, -.54), (-.2, -.08, 1.05)], .04, 'weiss', 6, versetzt=False); netz([(-.18, -.08, 1.05), (.7, -.12, .74), (-.18, -.08, .44), (.2, -.2, .78), (-.18, -.02, 1.05), (.7, -.08, .74), (-.18, -.02, .44)], [(0, 3, 1), (1, 3, 2), (0, 2, 3), (4, 5, 6)], 'rot'); ball(-.2, -.08, 1.08, .07, 'gold'); ball(.46, -.4, -.4, .19, 'weiss', 2, .01)
@ding(seite=26, hoehe=12)
def d_bird():
    huelle([(-.62, -.02, .3), (-.44, -.32, .1), (-.44, .3, .1), (-.2, -.36, .34), (-.2, .34, .34), (-.3, 0, .76), (.05, 0, .62), (-.52, 0, .62), (.3, -.38, -.1), (.3, .36, -.1), (-.1, -.36, -.4), (-.1, .34, -.4), (.4, 0, -.5), (.72, 0, .05), (-.4, 0, -.3), (.1, 0, -.62)], 'blau', streu=.08); huelle([(-.6, -.06, .16), (-.3, -.34, .06), (-.3, .3, .06), (-.42, -.1, -.24), (.02, -.34, -.38), (.02, .3, -.38), (.12, 0, -.66), (-.2, -.2, -.5)], 'weiss'); huelle([(-.56, -.1, .48), (-.56, .1, .48), (-.58, 0, .38), (-.92, 0, .4), (-.56, 0, .56)], 'gelb'); [auge(-.47, 0, .5, .09) if False else achsig([(.1, .03), (.09, -.03), (0, -.05)], 9, 'tinte', 'y', pos=(-.32, -.31, .5), kante=0)]; ball(-.35, -.36, .54, .03, '#FFFFFF')
    [huelle([(.0, -.36 - i * .03, .16 - i * .12), (.5 + i * .04, -.42 - i * .02, .02 - i * .1), (1.0 - i * .16, -.4, -.02 - i * .16), (.44, -.4, -.26 - i * .1), (.1, -.44, -.08 - i * .1)], ('blau', '#2F75AE', 'blauh')[i]) for i in range(3)]; [huelle([(.56, y, .06), (.56, y + .12, -.1), (1.2, y * 1.8, .34 - abs(y)), (1.24, y * 1.8 + .06, .14 - abs(y)), (.6, y, -.12)], '#2F75AE', seed=i) for i, y in enumerate((-.12, .06))]
    for y in (-.14, .14): rohr([(.08, y, -.56), (.08, y, -.92)], .035, 'orange', 5); [rohr([(.08, y, -.92), (.08 + math.cos(R(a)) * .2, y + math.sin(R(a)) * .14, -.96)], .03, 'orange', 4) for a in (150, 180, 210, 0)]
def flach_(p, f): platte(p, .26, f, -.04, .2)
for _n, _p, _f in (('circle', eck(12, 1), 'blau'), ('yellow', eck(12, 1), 'gelb'), ('green', eck(12, 1), 'gruen'), ('square', recht(0, 0, 1.8, 1.8), 'gruen'), ('diamondb', eck(4, 1.05, w=90, sx=.86), 'blau'), ('tri', [(-1.02, -.8), (1.02, -.8), (0, .98)], 'rot')): D[_n] = lambda p=_p, f=_f: flach_(p, f); K[_n] = dict(seite=-10, hoehe=10)
# ---- Knoepfe: gefalteter Karton, ruhige Mitte, umgeklappte Ecken, dunkle Kartonkante unten. kn_<farbe>_<b|k><0|1>
KN = dict(rosa='#F285A8', gelb='#FFCB3D', gruen='#86D09E', blau='#79BCF0', lila='#B79BEA', orange='#FFB062', rot='#F0776D', creme='#FFF0D8')
def dunkler(f, k): h = f.lstrip('#'); return '#' + ''.join('%02x' % round(int(h[i:i + 2], 16) * k) for i in (0, 2, 4))
def acht(w, h, e): return [(-w + e, -h), (w - e, -h), (w, -h + e), (w, h - e), (w - e, h), (-w + e, h), (-w, h - e), (-w, -h + e)]
def knopf(f, w, h, tief):
    e, d = .34, .05 if tief else .17; platte([(x, z - d) for x, z in acht(w, h, e)], .3, dunkler(f, .62), .1, kante=.02); g = .0 if not tief else -.05
    a, b = acht(w, h, e), acht(w - .2, h - .2, e - .1); P = [(x, .12, z + g) for x, z in a] + [(x, -.02 if tief else -.1, z + g) for x, z in b]; netz(P, [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)], f, kante=.014, winkel=8, streu=.03); platte([(x, z + g) for x, z in acht(w - .2, h - .2, e - .1)], .1, f if not tief else dunkler(f, .95), .04 if tief else -.1, kante=.012, streu=0)
    for sx in (-1, 1):
        for sz in (-1, 1): q = [(sx * (w - .03), sz * (h - e - .2)), (sx * (w - e - .2), sz * (h - .03)), (sx * (w - e - .02), sz * (h - .03)), (sx * (w - .03), sz * (h - e - .02))]; q = q if sx * sz > 0 else q[::-1]; q = [(x, z + g) for x, z in q]; m = (sx * (w - .33), sz * (h - .33) + g); platte(q[::-1] if False else q, .03, dunkler(f, 1.0 if sz > 0 else .93), -.13 if not tief else -.05, spitze=.05, mitte=m, kante=.012)
def knopfbild(name, f, art, tief):
    leer(); w, h, px, pz = (3.0, .9, 660, 220) if art == 'b' else (1.5, 1.5, 360, 384); knopf(f, w, h, tief); s = bpy.context.scene; aufnahme.__globals__['bild'], alt = (lambda n: None), aufnahme.__globals__['bild']; aufnahme(name, 0, 0); aufnahme.__globals__['bild'] = alt
    s.render.resolution_x, s.render.resolution_y = px, pz; c = s.camera; c.location = (0, -20, -.085); c.data.ortho_scale = max(px, pz) / (px / (2 * w + .1)); alt(name)
if __name__ == '__main__':
    for n, f in D.items():
        if NUR is None or n in NUR:
            try: leer(); f(); aufnahme(n, **K[n])
            except Exception as e: import traceback; print('FEHLT', n, traceback.format_exc()[-400:])
    for n, f in KN.items():
        for art in 'bk':
            for t in (0, 1):
                if NUR and ('kn' in NUR or f'kn_{n}' in NUR): knopfbild(f'kn_{n}_{art}{t}', f, art, t)
