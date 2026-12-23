"""Feste Papierboeden fuer Spiele, in denen gelaufen wird. blender -b --factory-startup -P boeden.py -- <ordner> bo_"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
def flaeche(b, h, nx, ny, farben, hoch, seed, z=0, streu=.05, glatt=.0):
    """Gefaltete Flaeche: Dreiecke mit kleinen Hoehenunterschieden."""
    r = random.Random(seed); P = []; 
    for j in range(ny + 1):
        for i in range(nx + 1):
            ra = i in (0, nx) or j in (0, ny); P.append((-b / 2 + b * i / nx + (0 if ra else r.uniform(-.28, .28) * b / nx), -h / 2 + h * j / ny + (0 if ra else r.uniform(-.28, .28) * h / ny), z + (0 if ra else r.uniform(-hoch, hoch))))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i; q = (a, a + 1, a + nx + 2, a + nx + 1); fa = farben[r.randrange(len(farben))]
            for t in (((0, 1, 2), (0, 2, 3)) if r.random() < .5 else ((0, 1, 3), (1, 2, 3))): netz('f', [P[q[k]] for k in t], [(0, 1, 2)], fa, streu=streu, seed=r.randrange(9999))
if will('bo_weg'):    # Laufbahn: Papierstreifen mit Ziehharmonika Falten, Rand aus hellen Leisten
    szene(2000, 760, 10, samples=48); DETAIL['falz'] = .012; H = 3.8; n = 10
    for i in range(n):
        y0 = -H / 2 + .2 + (H - .4) * i / n; d = (H - .4) / n; r = random.Random(i); xs = [-5] + [-5 + 10 * k / 7 + r.uniform(-.4, .4) for k in range(1, 7)] + [5]
        for k in range(7):
            f = ('#F3CDA0', '#EFC592')[(k + i) % 2]; netz('w', [(xs[k], y0, 0), (xs[k + 1], y0, 0), (xs[k + 1], y0 + d / 2, .05), (xs[k], y0 + d / 2, .05), (xs[k + 1], y0 + d, 0), (xs[k], y0 + d, 0)], [(0, 1, 2, 3), (3, 2, 4, 5)], f, streu=.03, seed=i * 9 + k)
    for s in (-1, 1):
        for k in range(12): block(-4.58 + k * .833, s * (H / 2 - .1), 0, .82, .2, .16, ('#FFF6E6', '#F4837F')[k % 2], .03, streu=.05)
    bild('bo_weg')
if will('bo_wiese'):  # Wiese um die Bahn
    szene(2000, 1000, 10, samples=48); DETAIL['falz'] = 0; flaeche(10.4, 5.4, 11, 6, ('#A8DDA6', '#9DD59D', '#B3E3AE'), .16, 5); bild('bo_wiese')
if will('bo_leiste'): # Leiste fuer Punkte und Personen: gefalteter Streifen mit Zackenrand
    szene(2400, 132, 24, samples=40); DETAIL['falz'] = .008; n = 24
    for i in range(n):
        x = -12 + i; netz('l', [(x, .7, 0), (x + .5, .7, .07), (x + 1, .7, 0), (x, -.42, 0), (x + .5, -.42, .07), (x + 1, -.42, 0), (x + .5, -.62, .05)], [(0, 3, 4, 1), (1, 4, 5, 2), (3, 6, 4), (4, 6, 5)], ('#FFF1D9', '#FBE7C6')[i % 2], streu=.02, seed=i)
        netz('k', [(x, -.34, .02), (x + .5, -.34, .09), (x + 1, -.34, .02), (x, -.4, .02), (x + .5, -.4, .09), (x + 1, -.4, .02)], [(0, 3, 4, 1), (1, 4, 5, 2)], '#F4837F', streu=.02, seed=i)
    bild('bo_leiste')
def scheibe(r, h, farben, n, z=0, innen=0, **k):  # gefaltete Scheibe oder Ring mit Graten
    for i in range(n):
        a, m, c = [2 * math.pi * (i + q) / n for q in (0, .5, 1)]; p = lambda w, rr, zz: (math.cos(w) * rr, math.sin(w) * rr, z + zz); ri = innen or r * .02
        netz('s', [p(a, ri, h), p(m, ri, h * 1.25), p(c, ri, h), p(a, r * .94, h * .8), p(m, r * .94, h), p(c, r * .94, h * .8), p(a, r, 0), p(m, r, 0), p(c, r, 0)], [(0, 3, 4, 1), (1, 4, 5, 2), (3, 6, 7, 4), (4, 7, 8, 5)], farben[i % len(farben)], streu=.03, seed=i)
for nm, ring, knauf in (('lauf', ('#8CC8F2', '#7ABBE9'), ('#5FA9E0', '#74B7E8')), ('ziel', ('#F9A59B', '#F4928A'), ('#F2685A', '#F67F70'))):
    if will(f'st_{nm}_b'):
        szene(480, 480, 4.3, samples=48); DETAIL['falz'] = .012; scheibe(2.05, .16, ring, 16, 0, 1.45); scheibe(1.5, .06, ('#FFF6E6', '#FBEBD0'), 16)
        for k in range(4):
            w = k * math.pi / 2; c, s = math.cos(w), math.sin(w); q = lambda x, y, z: (x * c - y * s, x * s + y * c, z)
            if nm == 'lauf': netz('pf', [q(1.98, 0, .24), q(1.6, .26, .22), q(1.6, -.26, .22), q(1.68, 0, .36)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], '#FFF9EE', streu=.06)
            else: netz('kz', [q(2.0, .08, .22), q(2.0, -.08, .22), q(1.02, -.08, .16), q(1.02, .08, .16), q(1.5, 0, .3)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], '#FFF9EE', streu=.05)
        bild(f'st_{nm}_b')
    if will(f'st_{nm}_k'):
        szene(260, 260, 2.3, samples=48); DETAIL['falz'] = .014; scheibe(1.05, .5, knauf, 10); scheibe(.62, .3, knauf[::-1], 10, .42)
        if nm == 'ziel': scheibe(.4, .06, ('#FFF9EE', '#FBEBD0'), 10, .82); scheibe(.17, .05, knauf, 8, .92)
        bild(f'st_{nm}_k')
# ---- Faltelemente wie am Logo, in Varianten: fuer Karten und Tafeln. Ecke liegt rechts oben im Bild.
def blatt(P, FA, farbe, seed=1, streu=.05): netz('fe', P, FA, farbe, streu=streu, seed=seed)
EL = dict(creme=('#FFF9EE', '#F3DDB6'), rosa=('#F9B3C8', '#F285A8'), gelb=('#FFE99A', '#FFD04A'), mint=('#C4F0D2', '#8FD6A8'), blau=('#BFE2F8', '#8CC8F2'), lila=('#D3C2F3', '#B79BEA'))
for nm, (h1, h2) in EL.items():
    if will(f'fe_ecke_{nm}'):          # umgeknickte Ecke: die Spitze liegt nach innen, darunter die Rueckseite
        szene(200, 200, 2, samples=48); DETAIL['falz'] = .02; blatt([(-.96, .98, .05), (.98, -.96, .05), (-.86, -.86, .34), (0, 0, .16)], [(0, 3, 2), (3, 1, 2)], h1, 3); bild(f'fe_ecke_{nm}')
    if will(f'fe_doppel_{nm}'):        # doppelt gefaltet: zwei Lagen
        szene(200, 200, 2, samples=48); DETAIL['falz'] = .02; blatt([(-.98, .98, .03), (.98, -.98, .03), (-.9, -.9, .2), (0, 0, .1)], [(0, 3, 2), (3, 1, 2)], h2, 4); blatt([(-.5, .98, .2), (.98, -.5, .2), (-.35, -.35, .46), (.24, .24, .3)], [(0, 3, 2), (3, 1, 2)], h1, 5); bild(f'fe_doppel_{nm}')
    if will(f'fe_faecher_{nm}'):       # Viertelfaecher
        szene(200, 200, 2, samples=48); DETAIL['falz'] = .014; n = 5
        for i in range(n):
            a, m, b = [math.pi + (i + q) / n * math.pi / 2 for q in (0, .5, 1)]; c = lambda w, r, z: (.98 + math.cos(w) * r, .98 + math.sin(w) * r, z)
            blatt([(.98, .98, .1), c(a, 1.85, .05), c(m, 1.94, .3), c(b, 1.85, .05)], [(0, 1, 2)], h1, i); blatt([(.98, .98, .1), c(a, 1.85, .05), c(m, 1.94, .3), c(b, 1.85, .05)], [(0, 2, 3)], h2, i + 9)
        bild(f'fe_faecher_{nm}')
