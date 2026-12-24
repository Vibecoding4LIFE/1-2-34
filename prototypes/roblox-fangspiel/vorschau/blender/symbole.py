"""Zwölf 3D-Symbole, einzeln freigestellt."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *
ziel = sys.argv[1]; os.makedirs(ziel, exist_ok=True)
nur = sys.argv[2].split(',') if len(sys.argv) > 2 else None
G = lambda h, r=.28: mat(h, r, .9)
ORANGE, CYAN, PINK, GELB, WEISS, DUNKEL, GRUEN, ROT = '#ff8a1f', '#22c8f5', '#ff5fd2', '#ffc91f', '#ffffff', '#2b3350', '#2fd65b', '#f5423c'
T = .34

def hand():
    m = G(ORANGE)
    form(rrect(1.15, 1.05, .28, 0, -.35), T, m, rund=.09)
    for i, (x, l) in enumerate(((-.43, .8), (-.145, 1.0), (.145, .95), (.43, .72))):
        form(rrect(.27, l, .13, x, .12 + l / 2 - .12), T, m, rund=.09)
    form(rrect(.29, .85, .14), T, m, (.78, 0, -.22), .09, (0, .72, 0))
    form(rrect(1.0, .3, .1, 0, -1.0), T + .1, G(WEISS), rund=.07)
def blitz():
    form([(.15, 1.1), (-.7, -.12), (-.08, -.12), (-.3, -1.1), (.7, .28), (.08, .28), (.45, 1.1)], T, G(GELB), rund=.08)
def winkel(x, m, b=.34, h=.85):
    return form([(x - .25, h), (x + b - .2, h), (x + .5 + b - .2, 0), (x + b - .2, -h), (x - .25, -h), (x + .25, 0)], T, m, rund=.07)
def slide():
    for x, f in ((-.75, '#0f7fb8'), (-.1, '#19a8dc'), (.55, '#5fe3ff')): winkel(x, G(f))
def sprung():
    form([(0, 1.1), (.85, .2), (.36, .2), (.36, -.45), (-.36, -.45), (-.36, .2), (-.85, .2)], T, G(GRUEN), rund=.08)
    form(rrect(1.3, .3, .12, 0, -.9), T, G(WEISS), rund=.07)
def krone():
    form([(-1, .6), (-.48, .02), (0, .85), (.48, .02), (1, .6), (.8, -.7), (-.8, -.7)], T, G(GELB), rund=.08)
    for x, z, f in ((-1, .7, PINK), (0, .95, CYAN), (1, .7, PINK)): form(kreis(.17, 40, x, z), T + .06, G(f), rund=.08)
    form(rrect(1.7, .26, .1, 0, -.72), T + .1, G('#ff9f0a'), rund=.06)
def muenze():
    form(kreis(1.0), T, G('#ff9f0a'), rund=.09); form(kreis(.8), .1, G(GELB), (0, -.24, 0), .05)
    form([(-.2, .5), (.15, .5), (.55, 0), (.15, -.5), (-.2, -.5), (.2, 0)], .1, G(WEISS), (-.12, -.34, 0), .05)
def uhr():
    form(kreis(.88, 64, 0, -.12), T, G(ROT), rund=.09); form(kreis(.66, 64, 0, -.12), .1, G(WEISS), (0, -.24, 0), .04)
    form(rrect(.34, .3, .08, 0, .92), T, G(DUNKEL), rund=.05); form(rrect(.3, .24, .07), T, G(DUNKEL), (.72, 0, .62), .05, (0, .8, 0))
    form(rrect(.12, .5, .05, 0, .2), .08, G(DUNKEL), (0, -.34, -.12), .03); form(rrect(.12, .38, .05, 0, .16), .08, G(DUNKEL), (0, -.34, -.12), .03, (0, 1.6, 0))
    form(kreis(.11), .1, G(ROT), (0, -.36, -.12), .04)
def flamme():
    a = [(0, 1.15), (.32, .62), (.5, .3), (.62, .52), (.82, .0), (.78, -.5), (.45, -.92), (0, -1.05), (-.45, -.92), (-.78, -.5), (-.8, 0), (-.55, .42), (-.35, .2), (-.28, .7)]
    form(a, T, G('#ff5a1f'), rund=.1); form([(x * .55, z * .55 - .38) for x, z in a], .12, G(GELB), (0, -.25, 0), .05)
def aufgaben():
    form(rrect(1.5, 2.0, .2, 0, -.05), T, G('#8a5bff'), rund=.08); form(rrect(1.2, 1.55, .1, 0, -.15), .08, G(WEISS), (0, -.23, 0), .03)
    form(rrect(.7, .32, .1, 0, .92), T + .16, G(GELB), rund=.06)
    for i, z in enumerate((.3, -.15, -.6)):
        form([(-.48, z), (-.4, z + .08), (-.32, z), (-.16, z + .18), (-.08, z + .1), (-.32, z - .14)], .06, G(GRUEN if i < 2 else '#c7cde0'), (0, -.31, 0), .02)
        form(rrect(.5, .12, .05, .24, z), .06, G('#c7cde0'), (0, -.31, 0), .02)
def hemd():
    form([(-.32, .9), (-.8, .72), (-1.15, .1), (-.75, -.12), (-.6, .1), (-.6, -.95), (.6, -.95), (.6, .1), (.75, -.12), (1.15, .1), (.8, .72), (.32, .9), (.18, .68), (0, .6), (-.18, .68)], T, G(PINK), rund=.09)
    form(rrect(1.12, .26, .03, 0, -.25), .06, G(WEISS), (0, -.27, 0), .02)
def zahnrad():
    p = []
    for i in range(8):
        for r, d in ((.78, -.2), (1.05, -.13), (1.05, .13), (.78, .2)): t = (i + d * 1.6) / 8 * math.tau; p.append((r * math.cos(t), r * math.sin(t)))
    form(p, T, G('#9aa7c7'), rund=.07, loecher=(kreis(.36),))
    form(kreis(.56), .12, G('#c9d3ea'), (0, -.24, 0), .04, loecher=(kreis(.36),))
def schloss():
    form([(.62 * math.cos(t), .1 + .75 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]] + [(-.62, -.2), (-.36, -.2)] + [(.36 * math.cos(t), .1 + .48 * math.sin(t)) for t in [math.pi - i * math.pi / 24 for i in range(25)]] + [(.36, -.2), (.62, -.2)], T * .7, G('#c9d3ea'), rund=.06)
    form(rrect(1.6, 1.15, .22, 0, -.5), T + .1, G(GELB), rund=.09)
    form(kreis(.17, 40, 0, -.4), .06, G(DUNKEL), (0, -.34, 0), .02); form(rrect(.14, .42, .05, 0, -.62), .06, G(DUNKEL), (0, -.34, 0), .02)

def griff():
    # Block-Arm wie in Roblox, tippt etwas an
    e = kasten((.56, .56, 1.6), (.3, 0, -.3), mat('#eab892', .5, .1), .06, (0, -.6, 0)); kasten((.58, .58, .8), (.57, 0, -.7), G('#22b4f5'), .06, (0, -.6, 0))
    for w in (150, 115, 80): form(rrect(.15, .34, .07), .2, G(GELB), (-.3 + .62 * math.cos(math.radians(w)), 0, .42 + .5 * math.sin(math.radians(w))), .05, (0, math.radians(90 - w), 0))
def klettern():
    kasten((1.5, .6, 1.9), (.2, .1, -.15), G('#8a6ff0'), .06); kasten((1.7, .75, .28), (.2, .1, .85), G(GELB), .06)
    for z in (-.75, -.1): form([(-.45, -.1), (0, .25), (.45, -.1), (.45, .2), (0, .55), (-.45, .2)], .12, G(WEISS), (.2, -.25, z), .04)
for name, bau in dict(griff=griff, klettern=klettern, fangen=hand, sprint=blitz, slide=slide, springen=sprung, krone=krone, muenze=muenze, uhr=uhr, serie=flamme, aufgaben=aufgaben, garderobe=hemd, einstellungen=zahnrad, schloss=schloss).items():
    if nur and name not in nur: continue
    s = leer(); import werk; werk._mat.clear()
    s.render.resolution_x = s.render.resolution_y = 512
    bau()
    himmel('#ffffff', '#8fa0c8', .55)
    flaeche((-3, -4, 4.5), (0, 0, 0), 330, 2.5); flaeche((4, -3, 1), (0, 0, 0), 90, 3, '#cfe2ff'); flaeche((0, 3, 4), (0, 0, 0), 200, 2)
    kamera((1.35, -6.2, 1.3), (0, 0, 0), 24)
    bild(f'{ziel}/{name}.png', 512, 512, 48, True)
