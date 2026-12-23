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
    # Schmuck nach Rang: Platz 3 schlicht, Platz 2 etwas, Platz 1 am meisten
    def rosette(x, z, r, n, fa, y=-.6, auf=.1):   # Faecher aus Falten
        P = [(x, y - auf, z)]; 
        for i in range(2 * n): w = i * math.pi / n; rr = r * (1 if i % 2 == 0 else .93); P.append((x + math.cos(w) * rr, y - (auf if i % 2 == 0 else .0), min(z + math.sin(w) * rr, -.33)))
        for i in range(2 * n): netz('fa', [P[0], P[1 + i], P[1 + (i + 1) % (2 * n)]], [(0, 1, 2)], fa[i % 2], streu=.02)
    def stern(x, z, r, fa, y=-.72, hoch=.09):
        P = [(x, y - hoch, z)] + [(x + math.cos(math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45), y, z + math.sin(math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45)) for i in range(10)]
        netz('stern', P, [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)], fa, streu=.1)
    def wimpel(z, n, durchhang, fa, gr):
        for i in range(n):
            u = (i + .5) / n; x = -1.24 + 2.48 * u; zz = z - durchhang * math.sin(math.pi * u); g = 1.24 / n * .92
            netz('wi', [(x - g, -.74, zz), (x, -.82, zz), (x + g, -.74, zz), (x, -.78, zz - gr)], [(0, 1, 3), (1, 2, 3)], fa[i % len(fa)], streu=.05)
    if nr <= 2:
        rosette(0, -1.0, 1.1 if nr == 1 else 1.0, 20 if nr == 1 else 16, ('#F4837F', '#D95F62') if nr == 1 else ('#8CC8F2', '#6FB0E0'), y=-.7, auf=.06)
        for s in (-1, 1):                            # Baender unter der Rosette
            x0, x1 = s * .22, s * .64; f = ('#D95F62', '#F08A86') if nr == 1 else ('#6FB0E0', '#9CD0F4'); mx = (x0 + x1) / 2
            netz('band', [(x0, -.7, -1.6), (mx, -.78, -1.6), (x0 + s * .14, -.7, -2.62), (mx + s * .16, -.78, -2.42)], [(0, 1, 3, 2)], f[0], streu=.04)
            netz('band', [(mx, -.78, -1.6), (x1, -.7, -1.6), (mx + s * .16, -.78, -2.42), (x1 + s * .2, -.7, -2.62)], [(0, 1, 3, 2)], f[1], streu=.04)
    if nr == 2:
        for s in (-1, 1): stern(s * 1.02, -.52, .17, '#FFF9EE')
    if nr == 1:
        for s in (-1, 1):
            stern(s * 1.04, -2.0, .2, '#FFF9EE'); stern(s * .98, -2.62, .15, '#FFE99A')
            for k in range(4):                       # Lorbeer aus gefalteten Blaettern
                w = math.radians(-66 + k * 30); cx, cz = s * math.cos(w) * 1.2, -1.0 + math.sin(w) * 1.12; dx, dz = -s * math.sin(w), math.cos(w); L = .2; nx, nz = s * math.cos(w), math.sin(w)
                for q in (-1, 1): bx, bz = dx * L + nx * q * .15, dz * L + nz * q * .15; mx, mz = cx + bx * .55, cz + bz * .55; netz('bl', [(cx, -.8, cz), (mx - dz * .07, -.8, mz + dx * .07), (cx + bx, -.82, cz + bz), (mx + dz * .07, -.8, mz - dx * .07), (mx, -.88, mz)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], ('#7FCF97', '#63B87D')[k % 2], streu=.08)
        wimpel(-.3, 9, .0, ('#FFF9EE', '#F4837F', '#8CC8F2'), .2)
        for s in (-1, 1): block(s * 1.32, -.66, -.3, .2, .2, .3, '#F4837F', .06, streu=.05)
        netz('kr', [(-.3, -.8, -.4), (.3, -.8, -.4), (.36, -.8, -.12), (.15, -.8, -.26), (0, -.8, -.04), (-.15, -.8, -.26), (-.36, -.8, -.12), (0, -.88, -.32)], [(0, 1, 7), (1, 2, 7), (2, 3, 7), (3, 4, 7), (4, 5, 7), (5, 6, 7), (6, 0, 7)], '#FFE99A', streu=.1)
    bild(f'po_{nr}')
if will('po_boden'):
    szene(2400, 220, 12, False, samples=30); DETAIL['falz'] = .02; c = bpy.context.scene.camera; t = math.radians(20); c.location = (0, -20 * math.cos(t), -.42 + 20 * math.sin(t)); c.rotation_euler = (math.pi / 2 - t, 0, 0)
    for i in range(12): block(-5.5 + i, 0, -.2, .99, .9, .2, ('#E9BE8C', '#DDAE7B')[i % 2], .05, streu=.05); block(-5.5 + i, .05, -1.3, 1.0, .8, 1.12, ('#C98F5E', '#BD8352')[i % 2], .03, falte=False, streu=.04)
    bild('po_boden')
