"""Logo aus Noppen-Buchstaben und Porträts der Figuren, freigestellt."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import werk, roblox
from roblox import *
schrift, ziel = sys.argv[1:3]; os.makedirs(ziel, exist_ok=True)
def neu(w, h):
    s = leer(); werk._mat.clear(); roblox._m.clear(); s.render.resolution_x, s.render.resolution_y = w, h
def noppen_text(t, g, x, z, farbe, hell):
    M = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); block, noppen = schrift + '/TagOrRun-Block.ttf', schrift + '/TagOrRun-Noppen.ttf'
    o = text(t, g, mat(farbe, .45, .1), M, block, .28); o.data.bevel_depth = .025; o.data.bevel_resolution = 2
    n = text(t, g, mat(hell, .4, .1), Matrix.Translation((0, -.2, 0)) @ M, noppen, .16); n.data.bevel_depth = .012
    r = text(t, g, mat('#1b2140', .5), Matrix.Translation((0, .22, 0)) @ M, block, .3); r.data.offset = .1; r.data.bevel_depth = .02
    # Alle drei Teile müssen am selben Punkt anfangen, sonst sitzen die Noppen daneben
    for q in (o, n, r): q.data.align_x = 'LEFT'; q.data.align_y = 'BOTTOM_BASELINE'
    bpy.context.view_layer.update(); return x + o.dimensions.x, z
neu(1400, 640)
rechts, _ = noppen_text('TAG', 4, 0, 0, '#22b4f5', '#6fd4fd'); noppen_text('OR', 2, rechts + .3, .75, '#f5cd30', '#ffe680'); noppen_text('RUN', 4, .75, -2.75, '#ff8c1a', '#ffb869')
himmel('#ffffff', '#9fb0dd', .8); flaeche((-4, -7, 7), (0, 0, 0), 700, 4)
ecken = [o.matrix_world @ Vector(e) for o in bpy.data.objects if o.type == 'FONT' for e in o.bound_box]
mx, mz = (sum(f(q[i] for q in ecken) for f in (min, max)) / 2 for i in (0, 2)); print('LOGO', mx, mz, max(q[0] for q in ecken) - mx, max(q[2] for q in ecken) - mz)
kamera((mx - .9, -16, mz + .6), (mx, 0, mz), 22); bild(f'{ziel}/logo.png', 1400, 640, 40, True)
for n, haut, hemd, haar in () if 'nur-logo' in sys.argv else (('du', '#eab892', '#22b4f5', '63690008'), ('mika', '#8a5a3c', '#22b4f5', '376524487'), ('jonas', '#f5cd30', '#ff8c1a', '62234425'), ('lena', '#eab892', '#ff8c1a', '451220849')):
    neu(256, 256); r15((0, 0, 0), 162, haut, hemd, '#2b3350', 'stehen', haar)
    himmel('#ffffff', '#b8c4e6', .9); flaeche((-4, -6, 9), (0, 0, 4), 450, 3); kamera((0, -7, 4.9), (0, 0, 4.45), 19); bild(f'{ziel}/{n}.png', 256, 256, 24, True)
