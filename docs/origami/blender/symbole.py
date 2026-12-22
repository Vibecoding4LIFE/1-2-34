"""Alle Symbole als gefaltete Papierteile, ein Stil: dickes Papier, helle Knicke, keine schwarzen Raender. Namen: sy_<name>. Dazu Knoepfe kn_<farbe>_<0|1>."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
R = math.radians; FONT = os.environ.get('SCHRIFT', '')
ROT, GRUEN, BLAU, GELB, LILA, CREME, INK, ROSA, TUERKIS, ORANGE = '#EE7168', '#7FCF97', '#7DBDF0', '#FFD04A', '#B79BEA', '#FFF6E6', '#4A3F48', '#F285A8', '#5CC5B8', '#FFB46E'
S = {}
def sy(f): S[f.__name__[2:]] = f; return f
def rund(p, r=.12, n=2):
    """Ecken eines Vielecks abschraegen."""
    q = []
    for i in range(len(p)):
        a, b, c = Vector(p[i - 1]), Vector(p[i]), Vector(p[(i + 1) % len(p)]); u, v = (a - b), (c - b); q += [tuple(b + u.normalized() * min(r, u.length * .45)), tuple(b + v.normalized() * min(r, v.length * .45))]
    return q
def rk(x, y, w, h, r=.12): return rund([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], r)
def dreh(p, grad, x=0, y=0): c, s = math.cos(R(grad)), math.sin(R(grad)); return [(a * c - b * s + x, a * s + b * c + y) for a, b in p]
def P(p, z, h, f, fase=.07, sp=0, **k): return prisma(p, z, h, f, fase, sp, **k)
def strich(pts, b, z, h, f):
    for nr, (u, v) in enumerate(zip(pts, pts[1:])): # jedes Stueck liegt etwas hoeher, sonst flimmern gleiche Flaechen schwarz
        z += .013 * (nr > 0); d = math.hypot(v[0] - u[0], v[1] - u[1]); w = math.degrees(math.atan2(v[1] - u[1], v[0] - u[0])); P(dreh(rk(0, 0, d + b * .8, b, b * .3), w, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2), z, h, f, .04)
def scheibe(r, f, z=0, h=.28, n=10, sp=.1): P(vieleck(n, r, R(18)), z, h, f, .1, sp)
def T(z, gr, f, x=0, y=0, hoehe=.3, dick=.09): o = text(z, gr, dick, f, FONT); o.location = (x, y, hoehe); return o

@sy
def s_ticket():
    p = [(-1, -.52), (1, -.52), (1, -.16), (.86, 0), (1, .16), (1, .52), (-1, .52), (-1, .16), (-.86, 0), (-1, -.16)]; P(dreh(p, 18), 0, .22, GELB); P(dreh(rk(0, 0, 1.3, .7, .08), 18), .2, .1, CREME, .04); o = stern(.36, .3, .14, ORANGE, .1); o.location = (0, 0, 0)
@sy
def s_stats():
    for i, (h, f) in enumerate(((.7, BLAU), (1.15, GELB), (1.7, ROT))): block(-.62 + i * .62, -.85 + h / 2, 0, .52, h, .5, f, .12)
    P(rk(0, -.98, 2, .2, .06), 0, .3, CREME, .05)
@sy
def s_tv():
    strich([(-.4, 1.0), (0, .55), (.4, 1.0)], .1, 0, .2, INK); P(rk(0, -.12, 1.9, 1.35, .22), 0, .4, LILA); P(rk(-.2, -.12, 1.2, .98, .16), .38, .08, '#CFEBFA', .04, .06); kugel(.66, .12, .42, .12, GELB); kugel(.66, -.24, .42, .12, ROSA); [P(rk(x, -.9, .3, .2, .06), 0, .3, INK, .05) for x in (-.5, .5)]
@sy
def s_robot():
    strich([(0, .7), (0, 1.0)], .1, 0, .2, INK); kugel(0, 1.02, .15, .15, ROT); P(rk(0, -.05, 1.7, 1.45, .3), 0, .4, TUERKIS, .1); P(rk(0, .05, 1.3, .72, .2), .38, .1, CREME, .05); [kugel(x, .08, .5, .17, INK, 2) for x in (-.33, .33)]; [kugel(x - .05, .14, .66, .05, '#FFFFFF') for x in (-.33, .33)]; P(rk(0, -.52, .6, .16, .05), .38, .1, INK, .03); [P(rk(x, 0, .2, .5, .07), 0, .3, ORANGE, .06) for x in (-.96, .96)]
@sy
def s_player():
    P(rund([(-.85, -1), (.85, -1), (.72, -.32), (.3, -.05), (-.3, -.05), (-.72, -.32)], .14), 0, .32, BLAU, .1, .12); kugel(0, .42, .3, .52, ORANGE, 2)
@sy
def s_players():
    for x, y, q, f in ((-.55, .12, .72, ROSA), (.55, .12, .72, GRUEN), (0, -.08, .92, BLAU)):
        z = .3 if x == 0 else 0; P([(a * q + x, b * q + y) for a, b in rund([(-.8, -1), (.8, -1), (.66, -.32), (.3, -.05), (-.3, -.05), (-.66, -.32)], .14)], z, .3, f, .08, .1); kugel(x, y + .42 * q, z + .25, .46 * q, CREME, 2)
@sy
def s_scroll(): P(rk(.22, .18, 1.25, 1.5, .14), 0, .2, BLAU); P(rk(-.18, -.16, 1.25, 1.5, .14), .2, .2, CREME); [P(rk(-.18, y, .8, .13, .04), .4, .06, BLAU, .02) for y in (.2, -.12, -.44)]
@sy
def s_link():
    for x, y, f in ((-.4, -.4, BLAU), (.4, .4, ROSA)):
        q = [(-.5, .22), (.5, .22), (.68, 0), (.5, -.22), (-.5, -.22), (-.68, 0), (-.5, .22)]; strich(dreh(q, 45, x, y), .2, 0 if f == BLAU else .12, .24, f)
@sy
def s_lock():
    strich([(-.45, .1), (-.45, .6), (-.25, .9), (.25, .9), (.45, .6), (.45, .1)], .22, 0, .24, '#B9B6CC'); P(rk(0, -.4, 1.6, 1.2, .2), .05, .42, GELB, .1, .08); kugel(0, -.3, .5, .17, INK); P(rk(0, -.55, .15, .4, .04), .48, .1, INK, .03)
@sy
def s_gift(): block(0, -.25, 0, 1.6, 1.35, .5, ROSA, .12); block(0, .5, .1, 1.85, .42, .55, '#F9A8C1', .1); P(rk(0, -.15, .3, 1.6, .05), .5, .2, GELB, .04); [P(rund([(0, .7), (s * .55, 1.1), (s * .75, .82), (s * .5, .62)], .06), .4, .25, GELB, .06, .06) for s in ((1,))]; P(rund([(0, .7), (-.5, .62), (-.75, .82), (-.55, 1.1)], .06), .4, .25, GELB, .06, .06); kugel(0, .72, .6, .15, ORANGE)
@sy
def s_book():
    P(rk(0, -.02, 2.0, 1.45, .1), 0, .14, ROT)
    for s in (-1, 1): netz('seite', [(0, -.62, .2), (0, .66, .2), (s * .5, .7, .42), (s * .92, .62, .26), (s * .92, -.6, .26), (s * .5, -.66, .42)], [(0, 1, 2, 5), (5, 2, 3, 4)] if s > 0 else [(1, 0, 5, 2), (2, 5, 4, 3)], CREME, .05); [P(rk(s * .48, y, .5, .08, .02), .42, .05, '#D9B27C', .01) for y in (.32, .05, -.22)]
@sy
def s_frost():
    for i in range(3): P(dreh(rk(0, 0, 2.0, .22, .07), 60 * i + 90), i * .025, .24, '#CDEBFB', .06)
    for i in range(6):
        for s in (-1, 1): P(dreh(dreh(rk(.2, 0, .44, .16, .05), 48 * s, .52, 0), 60 * i + 90), .013 + i * .006 + (s > 0) * .003, .2, '#A6DAF7', .05)
    P(vieleck(6, .34), .1, .3, '#FFFFFF', .08, .1)
@sy
def s_bolt(): P([(.18, 1.05), (-.68, -.12), (-.1, -.12), (-.3, -1.05), (.68, .2), (.1, .2), (.5, 1.05)], 0, .34, GELB, .1, .12)
@sy
def s_ghost():
    P(rund([(-.75, -.95), (-.38, -.68), (0, -.98), (.38, -.68), (.75, -.95), (.78, .3), (.45, .85), (0, 1.02), (-.45, .85), (-.78, .3)], .08), 0, .36, '#E9E2FA', .12, .14); [kugel(x, .25, .46, .14, INK, 2, 1.0) for x in (-.27, .27)]; P(vieleck(7, .13, 0, 1, 1.2, 0, -.14), .46, .06, INK, .02); [P(vieleck(5, .1, 0, 1.2, .8, x, .0), .42, .06, ROSA, .02) for x in (-.5, .5)]
@sy
def s_ice(): netz('eis', [(-.85, .45, .1), (0, .9, .1), (.85, .45, .1), (.85, -.5, .1), (0, -.98, .1), (-.85, -.5, .1), (0, -.02, .8)], [(0, 6, 1), (1, 6, 2), (2, 6, 3), (3, 6, 4), (4, 6, 5), (5, 6, 0), (0, 1, 2, 3, 4, 5)], '#BFE6FA', .1); P(dreh(rk(0, 0, .5, .1, .03), 28, -.42, .36), .5, .06, '#FFFFFF', .02)
@sy
def s_ruler():
    P(dreh(rk(0, 0, 2.2, .66, .08), 35), 0, .22, ORANGE); [P(dreh(rk(-.85 + i * .34, .17 if i % 2 else .12, .07, .24 if i % 2 else .34, .02), 35), .2, .08, INK, .02) for i in range(6)]
@sy
def s_search(): strich([(.35, -.35), (.92, -.92)], .3, 0, .3, ORANGE); P(vieleck(12, .72, 0, 1, 1, -.2, .22), .05, .32, LILA, .1); P(vieleck(12, .5, 0, 1, 1, -.2, .22), .36, .06, '#DDF2FC', .03, .08); P(dreh(rk(0, 0, .34, .1, .03), 40, -.36, .42), .44, .05, '#FFFFFF', .02)
@sy
def s_trade():
    for s, f in ((1, GRUEN), (-1, BLAU)): P([(x * s, y * s) for x, y in ((-.9, .22), (.2, .22), (.2, -.02), (.95, .5), (.2, 1.0), (.2, .74), (-.9, .74))], 0, .28, f, .08, .08)
def pfeil(g): P(dreh([(-.95, -.28), (.05, -.28), (.05, -.8), (1.0, 0), (.05, .8), (.05, .28), (-.95, .28)], g), 0, .34, LILA, .1, .12)
for n, g_ in (('arrow', 0), ('arrowU', 90), ('arrowL', 180), ('arrowD', 270)): S[n] = lambda g_=g_: pfeil(g_)
@sy
def s_check(): P([(-.95, -.02), (-.6, .32), (-.22, -.1), (.62, .82), (.98, .48), (-.22, -.86)], 0, .32, GRUEN, .1)
@sy
def s_x():
    for w in (45, -45): P(dreh(rk(0, 0, 2.2, .52, .12), w), 0, .3 if w > 0 else .32, ROT, .1)
@sy
def s_eyes():
    for x in (-.5, .5): P(vieleck(10, .5, 0, .9, 1.4, x, 0), 0, .26, '#FFFFFF', .08, .06); kugel(x + .12, -.12, .3, .23, INK, 2); kugel(x + .04, .02, .52, .07, '#FFFFFF')
@sy
def s_party():
    netz('tuete', [(-.95, -.95, .1), (-.42, .35, .1), (.35, -.42, .1), (-.35, -.35, .5)], [(0, 3, 1), (1, 3, 2), (2, 3, 0), (0, 1, 2)], LILA, .12); P(dreh(rk(0, 0, 1.1, .22, .06), -45, -.03, -.03), .1, .34, GELB, .06); r = random.Random(3)
    for i in range(13): a, d = R(45 + r.uniform(-52, 52)), r.uniform(.5, 1.25); o = P(vieleck(4 if i % 2 else 3, .13, r.random() * 6), .2, .12, (ROSA, BLAU, GRUEN, ROT, ORANGE)[i % 5], .03); o.location = (math.cos(a) * d - .1, math.sin(a) * d - .1, .1)
@sy
def s_clapper():
    P(rk(0, -.25, 1.9, 1.2, .12), 0, .3, '#6A5E9E'); P(dreh(rk(0, 0, 1.95, .36, .06), 12, 0, .66), .05, .3, CREME, .06); [P(dreh([(-.8 + i * .52, -.17), (-.56 + i * .52, -.17), (-.42 + i * .52, .17), (-.66 + i * .52, .17)], 12, 0, .66), .33, .05, INK, .01) for i in range(4)]; P([(-.22, -.6), (.36, -.25), (-.22, .1)], .3, .14, GELB, .05)
@sy
def s_clap():
    for s, f in ((-1, '#FFC98F'), (1, '#FFDBB0')):
        z = .0 if s < 0 else .3; P(dreh(rk(0, -.2, .85, .95, .24), -18 * s - 14, .16 * s, -.12), z, .28, f, .1, .06); [P(dreh(rk(-.3 + i * .2, .48, .17, .7 - abs(i - 1.4) * .1, .07), -18 * s - 14, .16 * s, -.12), z + .02, .26, f, .06) for i in range(4)]
    for a in (60, 85, 110): P(dreh(rk(1.12, 0, .26, .09, .03), a, .1, -.1), 0, .15, GELB, .03)
def gesicht(f, augen, mund_, sp=.12): scheibe(1.02, f, 0, .3, 12, sp); augen(); mund_()
def A_offen(): [kugel(x, .2, .44, .15, INK, 2) for x in (-.36, .36)]; [kugel(x - .04, .27, .58, .05, '#FFFFFF') for x in (-.36, .36)]
def A_lach(): [strich([(x - .2, .12), (x, .34), (x + .2, .12)], .1, .36, .14, INK) for x in (-.4, .4)]
def M_lach(): P([(-.52, -.12), (.52, -.12), (.4, -.5), (0, -.7), (-.4, -.5)], .34, .14, '#8E3B3B', .04); P([(-.44, -.14), (.44, -.14), (.4, -.27), (-.4, -.27)], .46, .05, '#FFFFFF', .02); P([(-.26, -.5), (.26, -.5), (0, -.66)], .46, .05, ROT, .02)
def M_bogen(k=1): strich([(-.4, -.32 + .1 * k), (-.18, -.44 - .02 * k), (.18, -.44 - .02 * k), (.4, -.32 + .1 * k)], .1, .36, .12, INK)
S['laugh'] = lambda: (gesicht(GELB, A_lach, M_lach), [P(rund([(x, .22), (x + s * .24, -.12), (x, -.32), (x - s * .1, -.12)], .05), .36, .2, '#8CCBF5', .06, .06) for x, s in ((-.78, -1), (.78, 1))])
S['smile'] = lambda: gesicht(GELB, A_offen, M_bogen)
S['shock'] = lambda: (gesicht('#BBD6F7', lambda: [(P(vieleck(9, .24, 0, 1, 1.15, x, .22), .34, .1, '#FFFFFF', .03), kugel(x, .2, .46, .1, INK, 2)) for x in (-.36, .36)], lambda: P(vieleck(9, .22, 0, 1, 1.4, 0, -.42), .36, .12, '#8E3B3B', .03)))
S['cool'] = lambda: (gesicht(GELB, lambda: [P(rund([(x - .34, .38), (x + .34, .38), (x + .24, .02), (x - .24, .02)], .07), .36, .16, INK, .04, .04) for x in (-.4, .4)] + [P(rk(0, .33, .4, .1, .02), .36, .12, INK, .02)], M_bogen))
S['sad'] = lambda: gesicht('#BBD6F7', A_offen, lambda: M_bogen(-1.6))
S['mad'] = lambda: (gesicht(ROT, A_offen, lambda: M_bogen(-1.4)), [P(dreh(rk(0, 0, .46, .12, .03), 24 * s, s * .38, .46), .46, .1, INK, .03) for s in (-1, 1)])
@sy
def s_poop():
    for r, y, z in ((.92, -.62, 0), (.7, -.12, .12), (.45, .32, .24)): P(rund([(-r, y - .28), (r, y - .28), (r * .92, y + .16), (r * .5, y + .32), (-r * .5, y + .32), (-r * .92, y + .16)], .14), z, .32, '#B98360', .1, .1)
    P([(-.24, .55), (.24, .55), (.12, .98), (-.02, 1.1)], .3, .28, '#B98360', .08); [kugel(x, -.02, .62, .13, '#FFFFFF', 2) for x in (-.26, .26)]; [kugel(x, -.03, .74, .07, INK, 2) for x in (-.26, .26)]; strich([(-.26, -.42), (0, -.54), (.26, -.42)], .1, .5, .12, CREME)
@sy
def s_grad(): P([(0, .85), (1.1, .3), (0, -.25), (-1.1, .3)], .2, .16, '#6A5E9E', .05, .05); P(rund([(-.6, .05), (0, -.25), (.6, .05), (.6, -.5), (0, -.8), (-.6, -.5)], .08), 0, .24, LILA, .06); strich([(0, .3), (.86, .1), (.86, -.5)], .07, .4, .1, GELB); kugel(.86, -.6, .4, .14, GELB)
@sy
def s_x2():
    P([(x * .92 - .28, y * .92 + .06) for x, y in ((.18, 1.05), (-.68, -.12), (-.1, -.12), (-.3, -1.05), (.68, .2), (.1, .2), (.5, 1.05))], 0, .3, GELB, .1, .1); scheibe(.62, ROT, .3, .2, 10, 0)
    for o in [bpy.context.scene.objects[-1]]: o.location = (.42, -.42, 0)
    for w in (52, -52): P(dreh(rk(0, 0, .46, .13, .03), w, .16, -.44), .52 + (w > 0) * .013, .1, '#FFFFFF', .03)
    strich([(.46, -.2), (.56, -.1), (.72, -.1), (.8, -.24), (.46, -.62), (.84, -.62)], .13, .52, .1, '#FFFFFF')

def oct_(w, h, e): return [(-w + e, -h), (w - e, -h), (w, -h + e), (w, h - e), (w - e, h), (-w + e, h), (-w, h - e), (-w, -h + e)]
KN = dict(rosa='#F285A8', gelb='#FFCF4A', gruen='#7FCF97', blau='#7DBDF0', lila='#B79BEA', orange='#FFB46E', rot='#F58E84', creme='#FFF1DA')
def knopf(f, w, h, tief):
    """Facettenknopf: Karton unten, gefaltete Kante, ruhige Mitte fuer die Schrift."""
    hoch = .12 if tief else .4; P(oct_(w, h, .34), -.1, .2, '#D9B27C', .05); P(oct_(w, h, .34), .08, hoch, f, .04); e = .3; z = .08 + hoch; a, b = oct_(w - .02, h - .02, .33), oct_(w - e, h - e, .2); q = [(*p, z) for p in a] + [(*p, z + .17) for p in b]
    netz('rand', q, [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)] + [tuple(range(8, 16))], f, .035)
if __name__ == '__main__':
    for n, f in S.items():
        if NUR is not None and 'sy_' + n not in NUR and 'sy' not in NUR: continue
        szene(256, 256, 2.62, samples=36); DETAIL['falz'] = .012; c = bpy.context.scene.camera; c.rotation_euler = (R(14), 0, 0); c.location = (0, -math.tan(R(14)) * c.location.z + .08, c.location.z); f(); bild('sy_' + n)
    for n, f in KN.items():
        for art, w, h, bx, by in (('b', 3.0, .82, 660, 220), ('k', 1.5, 1.5, 360, 384)):
            if NUR is not None and f'kn_{n}' not in NUR: continue
            for t in (0, 1): szene(bx, by, w * 2 + .2, samples=36); DETAIL['falz'] = .014; c = bpy.context.scene.camera; c.rotation_euler = (R(14), 0, 0); c.location = (0, -math.tan(R(14)) * c.location.z + .06, c.location.z); knopf(f, w, h, t); bild(f'kn_{n}_{art}{t}')
