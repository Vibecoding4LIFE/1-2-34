"""Siegertreppe: drei Papierpodeste mit eingebauter Ziffer und ein Buehnenboden. Aufruf: blender -b --factory-startup -P treppe.py -- <ordner> po_"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
FONT = os.environ['SCHRIFT']
def misch(a, b, t): return '#' + ''.join('%02X' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))
def vorn(pts, y, tief, farbe, **k):            # Platte in der Vorderseite: (x, z) nach vorn gezogen
    o = prisma([(x, z) for x, z in pts], 0, tief, farbe, **{'fase': .05, **k}); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0); return o
for nr, (hell, mittel, dunkel, zi) in enumerate((('#FFDD6E', '#F5C242', '#DDA42C', '#FFF9EE'), ('#DCE7F6', '#B9CBE6', '#93A9CC', '#FFF9EE'), ('#FFBE8E', '#F09A66', '#D27A49', '#FFF9EE')), 1):
    if not will(f'po_{nr}'): continue
    szene(630, 1008, 3.0, False, samples=40); DETAIL['falz'] = .014; c = bpy.context.scene.camera; t = math.radians(15); c.data.ortho_scale = 3.0 * 480 / 300; c.location = (0, -20 * math.cos(t), -2.05 + 20 * math.sin(t)); c.rotation_euler = (math.pi / 2 - t, 0, 0)
    block(0, 0, -.24, 2.82, 1.5, .24, hell, .08, streu=.05); block(0, .0, -.34, 2.6, 1.34, .1, dunkel, .03, streu=.04)
    # Schaft: gefaltete Seiten, jede Bahn hat eine helle und eine dunkle Haelfte
    n = 6; b = 2.42 / n
    for i in range(n):
        x = -1.21 + i * b; netz('bahn', [(x, -.6, -.3), (x + b / 2, -.68, -.3), (x + b, -.6, -.3), (x, -.6, -6), (x + b / 2, -.68, -6), (x + b, -.6, -6)], [(0, 3, 4, 1), (1, 4, 5, 2)], mittel if i % 2 else misch(mittel, hell, .4), streu=.03)
    q = [(-.66, -.36), (.66, -.36), (.88, -.56), (.88, -1.34), (0, -1.62), (-.88, -1.34), (-.88, -.56)]
    vorn(q, -.62, .16, hell); vorn([(x * .84, (z + .97) * .84 - .97) for x, z in q], -.7, .14, dunkel, streu=.03)
    o = text(str(nr), 1.12, .1, zi, FONT, streu=.02); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, -.98, -.9)
    for s in (-1, 1): k = vorn([(s * .96, -.42), (s * 1.14, -.42), (s * 1.14, -.62)][::s], -.62, .1, hell)
    bild(f'po_{nr}')
if will('po_boden'):
    szene(2400, 220, 12, False, samples=30); DETAIL['falz'] = .02; c = bpy.context.scene.camera; t = math.radians(20); c.location = (0, -20 * math.cos(t), -.42 + 20 * math.sin(t)); c.rotation_euler = (math.pi / 2 - t, 0, 0)
    for i in range(12): block(-5.5 + i, 0, -.2, .99, .9, .2, ('#E9BE8C', '#DDAE7B')[i % 2], .05, streu=.05); block(-5.5 + i, .05, -1.3, 1.0, .8, 1.12, ('#C98F5E', '#BD8352')[i % 2], .03, falte=False, streu=.04)
    bild('po_boden')
