"""Sicht im Spiel: Arena aus arena.mjs, gleiche Kamera wie in Roblox (Sprint), nur Arme und Hände."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *
teile, schrift, ziel, w, h, spp = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3], *map(int, sys.argv[4:7])
s = leer(); s.render.resolution_x, s.render.resolution_y = w, h

W = [(-.5, -.5, -.5), (.5, -.5, -.5), (-.5, -.5, .5), (.5, -.5, .5), (-.5, .5, .5), (.5, .5, .5)]
me_keil = bpy.data.meshes.new('keil'); me_keil.from_pydata(W, [], [(0, 1, 3, 2), (2, 3, 5, 4), (0, 4, 5, 1), (0, 2, 4), (1, 5, 3)])
V = [(a, b, c) for a in (-.5, .5) for b in (-.5, .5) for c in (-.5, .5)]
me_wuerfel = bpy.data.meshes.new('w'); me_wuerfel.from_pydata(V, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
n = 24; ring = kreis(.5, n)
me_zyl = bpy.data.meshes.new('z'); me_zyl.from_pydata([(x, a, b) for x in (-.5, .5) for a, b in ring], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
cache = {}
for t in teile:
    if t['transp'] == 1: continue
    neon = t['material'] == 'Neon'
    m = mat(t['farbe'], .35 if t['material'] in ('Metal', 'DiamondPlate') else .75, 0, (1.1 if t['transp'] < .3 else .9) if neon else 0, 1 - t['transp'])
    basis = me_zyl if t.get('form') else me_keil if t['klasse'] == 'WedgePart' else me_wuerfel
    k = (basis.name, m.name)
    if k not in cache:
        cache[k] = basis.copy(); cache[k].materials.append(m)
    r, p, g = t['r'], t['pos'], t['size']
    M = Matrix(((*r[0:3], p[0]), (*r[3:6], p[1]), (*r[6:9], p[2]), (0, 0, 0, 1)))
    o = _o = bpy.data.objects.new('t', cache[k]); s.collection.objects.link(o)
    o.matrix_world = R2B @ M @ Matrix.Diagonal((*g, 1))
    if t.get('text'):
        text(t['text'], t['size'][1] * .5, mat('#ffffff', .5, 0, 1.), R2B @ M @ Matrix.Translation((0, 0, -.4)) @ Matrix.Rotation(math.pi, 4, 'Y'), schrift)

# Läufer (orange, mit Umriss) und Mitspieler (blau)
if 'leer' not in sys.argv: figur((3.4, -31.2, 0), math.radians(168), '#ffb27a', '#ff7a1a', '#2b3350', 'rennen', '#5a2d14')
if 'leer' not in sys.argv: figur((-8.5, -27.5, 0), math.radians(188), '#f0b48a', '#22b4f5', '#2b3350', 'rennen', '#e8c14a')

auge, blick = Vector((-1, -41, 4.6)), Vector((3.4, -22, 3.4))
k = kamera(auge, blick, 102, .8, math.radians(-1.5))
# Arme hängen an der Kamera. Gleiche Maße wie Haende.client.luau
import haende
def arm(sx, pos, rot):
    g = bpy.data.objects.new('arm', None); s.collection.objects.link(g); g.parent = k
    g.location = pos; g.rotation_euler = rot
    haende.arm(g, mat('#e8a77c', .5, .1))
arm(1, (1.05, -.95, -1.75), (.32, .22, .1))
arm(-1, (-1.35, -1.5, -1.45), (.6, -.25, -.1))

himmel('#2a98f7', '#bfe9ff', 1.05)
sonne((math.radians(42), math.radians(18), math.radians(25)), 4.2)
bild(ziel, w, h, spp)
