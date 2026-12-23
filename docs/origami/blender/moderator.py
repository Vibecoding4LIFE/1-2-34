"""Moderator: ein gefalteter Kranich mit roter Krone, Fliege und Mikrofon.
Aufruf: blender -b --factory-startup -P moderator.py -- <ordner> mod_   Bilder: 0-7 reden, 8-13 ruhig stehen, 14-21 jubeln."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figuren import *
S = math.sin; T2 = math.tau; W8, G8, ROT, OR = '#FFFDF8', '#5B5470', '#EE5F62', '#FFAA3C'

def fluegel(e, s):
    o = g(s * .5, -.04, .95, e)
    for i, (l, w, f) in enumerate(((.98, 0, '#8CC8F2'), (.86, 16, '#5FA6E0'), (.72, 32, '#3F7FC0'))):
        b = flach([(0, .07), (s * l * .55, .2), (s * l, .0), (s * l * .6, -.17), (0, -.12)], .05, f, o); b.rotation_euler = (0, R(s * w), 0); b.location = (0, .03 * i, 0)
    return o

def kranich():
    w = leer(); r = dict(w=w); b = g(0, 0, .55, w); r['b'] = b
    form([(-.1, .26, .24, 0), (.12, .55, .48, 0), (.5, .62, .54, 0), (.88, .42, .38, 0), (1.12, .25, .24, 0)], W8, 9, b)
    form([(.02, .3, .16, -.33), (.42, .4, .14, -.42), (.8, .26, .12, -.32)], '#EFE7FB', 7, b)
    for i in range(5): a = R(-34 + 17 * i); f = flach([(-.09, 0), (0, .78 - abs(i - 2) * .05), (.09, 0)], .04, ('#5FA6E0', '#A6DAF7')[i % 2], g(0, .42, .35, b)); f.rotation_euler = (R(-48), a, 0)
    for s in (-1, 1):
        roehre((s * .2, 0, .55), (s * .22, -.02, .08), .05, .045, OR, 6, eltern=w)
        for q in (-.13, 0, .13): roehre((s * .22, -.02, .07), (s * .22 + q, -.27, .03), .045, .03, OR, 5, eltern=w)
    k = g(0, -.02, 1.6, w); r['k'] = k; form([(-.2, .27, .25, 0), (.06, .56, .5, 0), (.44, .66, .57, 0), (.8, .5, .44, 0), (1.0, .2, .18, 0)], W8, 9, k)
    for i, (x, h) in enumerate(((-.4, .3), (-.2, .44), (0, .56), (.2, .44), (.4, .3))): p = flach([(-.17, 0), (0, h), (.17, 0), (0, -.12)], .11, ROT, g(x, -.06, 1.0 - abs(x) * .5, k)); p.rotation_euler = (R(8), R(x * 85), 0)
    for s in (-1, 1): auge(k, s * .29, -.5, .47, .15)
    for o in list(bpy.context.scene.objects):
        if o.name.startswith('braue'): o.rotation_euler = (0, R(14 if o.parent.location.x > 0 else -14), 0); o.location.z = .05; o.data.materials.clear(); o.data.materials.append(stoff('#5B5470'))
    netz('schnabel', [(-.17, -.5, .3), (.17, -.5, .3), (0, -.47, .42), (0, -1.02, .24), (0, -.56, .22)], [(0, 3, 2), (2, 3, 1), (0, 4, 3), (4, 1, 3), (0, 2, 1, 4)], OR, eltern=k)
    u = g(0, -.5, .25, k); r['u'] = u; netz('unten', [(-.12, 0, 0), (.12, 0, 0), (0, -.38, -.02), (0, -.04, -.11)], [(0, 1, 2), (0, 2, 3), (2, 1, 3)], '#E98A28', eltern=u); netz('zunge', [(-.06, -.03, .012), (.06, -.03, .012), (0, -.25, .0)], [(0, 1, 2)], '#FF8F78', eltern=u)
    f = g(0, -.4, 1.44, w); r['fl'] = f
    for s in (-1, 1): netz('fliege', [(0, -.05, .06), (0, -.05, -.06), (s * .33, -.02, -.17), (s * .33, -.02, .17), (s * .17, -.13, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], '#F285A8', eltern=f)
    kugel(0, -.08, 0, .085, '#D95F89', 1, eltern=f)
    r['l'] = fluegel(b, -1); r['r'] = fluegel(b, 1)
    m = g(.78, -.2, -.0, r['r']); roehre((0, -.02, -.22), (0, 0, .42), .06, .08, G8, 7, eltern=m); roehre((0, 0, .42), (0, 0, .48), .13, .13, '#F5C242', 8, eltern=m); kugel(0, 0, .6, .17, '#FFD95E', 1, eltern=m); r['m'] = m
    w.rotation_euler = (0, 0, R(22)); return r

def stell(r, z=0, sq=1, kx=0, ky=0, auf=0, l=30, rr=-20, mik=0):
    r['w'].location = (0, 0, z); r['w'].scale = (2 - sq, 2 - sq, sq); r['k'].rotation_euler = (R(kx), R(ky), 0); r['u'].rotation_euler = (R(auf), 0, 0)
    r['l'].rotation_euler = (0, R(-l), 0); r['r'].rotation_euler = (0, R(rr), 0); r['m'].rotation_euler = (0, R(-rr + mik), 0)

B0 = []
for i in range(8): a = i / 8 * T2; B0.append((dict(sq=1 + .012 * S(a), kx=3 * S(a), ky=5 * S(a), auf=17 - 17 * math.cos(2 * a), l=-4 + 24 * S(a), rr=-34 + 3 * S(a), mik=-14), 'normal'))
for i in range(6): a = i / 6 * T2; B0.append((dict(sq=1 + .016 * S(a), kx=1.5 * S(a), ky=2.5 * math.cos(a), l=50 + 4 * S(a), rr=-22 + 3 * S(a), mik=0), 'zu' if i == 4 else 'normal'))
for i in range(8): a = i / 8 * T2; h = max(0, S(a)); B0.append((dict(z=.3 * h, sq=1 + .05 * S(a), kx=-6 * h, ky=6 * math.cos(a), auf=26, l=-48 - 22 * S(a), rr=-52 - 18 * S(a), mik=12), 'froh'))
for i, (p, ge) in enumerate(B0):
    if will(f'mod_{i:02d}'):
        szene(374, 418, 3.5, False, samples=24); GES.clear(); DETAIL['falz'] = .012; r = kranich(); zeig(ge); kamera(374, 418, 3.5, 1.62); stell(r, **p); bild(f'mod_{i:02d}')
