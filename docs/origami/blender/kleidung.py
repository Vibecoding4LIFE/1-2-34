"""Kleidung aus Papier, auf jedes Tier einzeln angepasst (Huete zwischen den Ohren, Brille auf den Augen, Schal am Hals).
Aufruf wie figuren.py, Namen: kl_<tier>_<nummer des Outfits>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figuren import *
# Augen: x, y, z, Radius der Glaeser, Drehung | Hut: y, z, Groesse, Neigung nach vorn
AUGE = dict(hase=(.33, -.6, .56), fuchs=(.32, -.59, .62), baer=(.32, -.6, .58), panda=(.32, -.65, .58), koala=(.32, -.6, .58), loewe=(.32, -.6, .58), katze=(.33, -.6, .58), pinguin=(.27, -.6, .6), dino=(.36, -.52, .66), elefant=(.33, -.58, .66), einhorn=(.37, -.47, .64), frosch=(.4, -.49, .97))
HUT = dict(hase=(-.24, 1.0, .66, 16), fuchs=(-.02, 1.1, .82, 5), baer=(-.02, 1.1, .92, 5), panda=(-.02, 1.1, .92, 5), koala=(0, 1.1, 1.1, 4), loewe=(-.16, 1.06, .84, 10), katze=(-.02, 1.1, .84, 5), pinguin=(0, 1.1, 1.05, 4), dino=(-.0, 1.05, .95, 4), elefant=(0, 1.1, 1.1, 4), einhorn=(.1, 1.1, .74, -8), frosch=(.12, .9, .78, -4))

def zylinder(e): form([(-.04, .56, .52, 0), (.04, .56, .52, 0)], '#5B4E8C', 12, e, streu=.05); form([(.02, .33, .31, 0), (.3, .32, .3, 0), (.68, .38, .36, 0)], '#6F61A8', 10, e, streu=.1); form([(.03, .355, .335, 0), (.17, .35, .33, 0)], '#FFD95E', 10, e, streu=.04)
def kappe(e):
    form([(-.05, .47, .46, 0), (.14, .46, .45, 0), (.33, .3, .29, 0), (.42, .06, .06, 0)], '#EE7168', 10, e, streu=.12); kugel(0, 0, .44, .07, '#FFF3DF', 1, eltern=e)
    netz('schirm', [(-.4, -.24, -.02), (.4, -.24, -.02), (.36, -.68, -.1), (0, -.82, -.12), (-.36, -.68, -.1), (0, -.5, .05)], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5), (4, 0, 5), (0, 4, 3, 2, 1)], '#FFF3DF', eltern=e, streu=.05)
def krone(e):
    n = 10; P = []; F = []
    for i in range(n): a = (i + .5) * math.tau / n; s = .62 if i % 2 else .3; P += [(math.cos(a) * .4, math.sin(a) * .38, -.05), (math.cos(a) * .43, math.sin(a) * .41, .16), (math.cos(a) * (.5 if i % 2 else .44), math.sin(a) * (.48 if i % 2 else .42), s)]
    for i in range(n): j = (i + 1) % n; F += [(i * 3, j * 3, j * 3 + 1, i * 3 + 1), (i * 3 + 1, j * 3 + 1, j * 3 + 2, i * 3 + 2)]
    netz('krone', P, F, '#FFC93E', eltern=e, streu=.12); form([(-.08, .42, .4, 0), (.06, .43, .41, 0)], '#F2A93B', 10, e, streu=.06)
    for i in range(1, n, 2): a = (i + .5) * math.tau / n; kugel(math.cos(a) * .5, math.sin(a) * .48, .66, .06, '#EE7168', 1, eltern=e)
def partyhut(e):
    form([(-.05, .42, .4, 0), (.3, .27, .26, 0), (.62, .14, .13, 0), (.86, .02, .02, 0)], '#7DBDF0', 9, e, streu=.12); form([(.2, .325, .31, 0), (.34, .265, .255, 0)], '#FFF3DF', 9, e, streu=.04); form([(.5, .2, .19, 0), (.6, .16, .15, 0)], '#FFD95E', 9, e, streu=.04)
    for i in range(6): a = i * math.tau / 6; o = g(0, 0, .86, e); o.rotation_euler = (R(35) * math.sin(a), R(35) * math.cos(a), a); flach([(-.05, 0), (.05, 0), (0, .24)], .03, ('#F285A8', '#FFD95E')[i % 2], o)

def ring(e, r, dick, farbe, n=8, sx=1):
    for i in range(n): a, b = (i + .5) * math.tau / n, (i + 1.5) * math.tau / n; roehre((math.cos(a) * r * sx, 0, math.sin(a) * r), (math.cos(b) * r * sx, 0, math.sin(b) * r), dick, dick, farbe, 6, eltern=e, streu=.05)
def brille(k, t, farbe='#EE7168'):
    x, y, z = AUGE[t]; fr = t == 'frosch'; r = .25 if fr else .215; dr = 8 if fr else 22; tief = .1 if t != 'panda' else .1
    for s in (-1, 1):
        a = g(s * (x + .01), y - tief, z, k); a.rotation_euler = (0, 0, R(dr) * s); ring(a, r, .038, farbe)
        sx = {'dino': .62, 'einhorn': .56, 'elefant': .72}.get(t, .74); roehre((s * (x + r * .93), y - tief + (.08 if not fr else .02), z + .03), (s * (sx if not fr else .62), -.12 if not fr else -.1, z + .06), .03, .025, farbe, 6, eltern=k, streu=.03)
    d = x - r * .9; roehre((-d, y - tief - r * .3, z + .05), (d, y - tief - r * .3, z + .05), .034, .034, farbe, 6, eltern=k, streu=.03)

def schal(rumpf):
    for i, (z, q) in enumerate(((.76, .52), (.86, .56), (.95, .52))): form([(z - .02, q - .05, q - .08, 0), (z + .05, q, q - .03, 0), (z + .12, q - .06, q - .09, 0)], ('#EE7168', '#FFF3DF', '#EE7168')[i], 10, rumpf, streu=.08)
    e = g(.3, -.5, .84, rumpf); e.rotation_euler = (R(-6), R(-8), R(14))
    for i in range(4): flach([(-.13, -.16 * i), (.13, -.16 * i), (.13, -.16 * i - .17), (-.13, -.16 * i - .17)], .05, ('#EE7168', '#FFF3DF')[i % 2], e)
    for x in (-.09, 0, .09): flach([(x - .04, -.65), (x + .04, -.65), (x, -.78)], .02, '#EE7168', e)
def fliege(rumpf):
    e = g(0, -.5, .84, rumpf)
    for s in (-1, 1): flach([(0, .05), (s * .32, .19), (s * .36, 0), (s * .32, -.19), (0, -.05)], .09, '#5CC5B8', e)
    kugel(0, -.04, 0, .095, '#3FA79B', 1, eltern=e)
def umhang(rumpf):
    n = 8; P, F = [], []
    for zi, (z, w, y) in enumerate(((.98, .42, .16), (.55, .74, .48), (.05, .98, .66), (-.42, 1.14, .78))):
        for i in range(n + 1): u = i / n * 2 - 1; P.append((u * w, y - abs(u) ** 2 * (.34 if zi else .3) + (.05 if i % 2 else -.05) * (zi > 0), z - (.09 if zi == 3 and i % 2 else 0)))
    for a in range(3):
        for i in range(n): q = a * (n + 1) + i; F += [(q, q + 1, q + n + 2, q + n + 1)]
    o = netz('umhang', P, F, '#7B97EE', eltern=rumpf, streu=.12); m = o.modifiers.new('d', 'SOLIDIFY'); m.thickness = .035
    form([(.84, .46, .4, .02), (.93, .5, .44, .02), (1.02, .38, .34, .02)], '#6480DC', 10, rumpf, streu=.08); stern_ = g(0, -.44, .88, rumpf); flach([(math.cos(R(90) + i * math.pi / 5) * (.15 if i % 2 == 0 else .07), math.sin(R(90) + i * math.pi / 5) * (.15 if i % 2 == 0 else .07)) for i in range(10)], .07, '#FFD95E', stern_)

HUETE = dict(krone=krone, zylinder=zylinder, kappe=kappe, partyhut=partyhut); HALS = dict(schal=schal, fliege=fliege, umhang=umhang)
def anziehen(r, t, *teile):
    k = r['kopf']
    if t in ('panda', 'pinguin') and any(n in HALS for n in teile): # das eigene Halstuch macht Platz
        for o in list(bpy.context.scene.objects):
            if o.type == 'MESH' and ((o.name.startswith('form') and o.parent == r['rumpf'] and min(v.co.z for v in o.data.vertices) > .7) or (o.name.startswith('flach') and o.parent and o.parent.parent == r['rumpf'])): o.hide_render = True
    for n in teile:
        if n in HUETE:
            y, z, q, kipp = HUT[t]; h = g(0, y, z, k); h.scale = (q, q, q); h.rotation_euler = (R(kipp), R(5), 0); HUETE[n](h)
            for o in list(bpy.context.scene.objects):
                if o.name.startswith('stirn') and t != 'pinguin': o.hide_render = True
            for o in list(bpy.context.scene.objects): # Kamm und Zacken oben auf dem Kopf weichen dem Hut
                if t in ('dino', 'einhorn', 'pinguin') and o.name.startswith('flach') and o.parent and o.parent.parent == k and o.parent.location.z > 1.0 and abs(o.parent.location.x) < .05 and -.25 < o.parent.location.y < .3 and o.parent != h: o.hide_render = True
        elif n == 'brille': brille(k, t)
        else: HALS[n](r['rumpf'])
OUTFITS = [('krone', 'umhang'), ('kappe', 'brille'), ('zylinder', 'fliege'), ('partyhut', 'schal')]
if __name__ == '__main__':
    for nr, t in enumerate(TIERE):
        for i, o in enumerate(OUTFITS):
            if not will(f'kl_{nr}_{i}'): continue
            szene(420, 500, 3.5, False, samples=36); DETAIL['falz'] = .013; r = baue(t); zeig('normal'); kamera(420, 500, 3.5, 1.86); anziehen(r, t, *o)
            for q in bpy.context.scene.objects: # seitlich gesehen staenden Braue und Wange sonst neben dem Kopf
                if t in ('einhorn', 'dino') and q.name.startswith(('braue', 'wange')) and q.parent.location.x > 0: q.hide_render = True
            pose(r, blick=20, als=16, ars=118 if i != 1 else 20, ar=-14, kopfs=4, kopf=-3, ohr=6, schwanz=14); bild(f'kl_{nr}_{i}')
