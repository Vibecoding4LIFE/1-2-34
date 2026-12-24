"""Nur die Arme: aus denselben Einzelteilen wie Haende.client.luau zusammengesetzt."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *
from mathutils import Euler
def arm(eltern, m, X=.62, Y=.62, Z=2., r=.08):
    o0 = (0, 0, Z / 2 - .42); d = 2 * r; i = (X - d, Y - d, Z - d); h = [v / 2 for v in i]
    def setz(o, ort, rot=(0, 0, 0)):
        o.parent = eltern; o.location = [a + b for a, b in zip(ort, o0)]; o.rotation_euler = rot
    for g in ((X, i[1], i[2]), (i[0], Y, i[2]), (i[0], i[1], Z)): setz(kasten(g, m=m), (0, 0, 0))
    def rund(art, **k):
        art(**k); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
    zyl = lambda l: rund(bpy.ops.mesh.primitive_cylinder_add, radius=r, depth=l, vertices=48, end_fill_type='NOTHING')
    q = math.pi / 2
    for a in (-1, 1):
        for b in (-1, 1):
            setz(zyl(i[0]), (0, a * h[1], b * h[2]), (0, q, 0)); setz(zyl(i[1]), (a * h[0], 0, b * h[2]), (q, 0, 0)); setz(zyl(i[2]), (a * h[0], b * h[1], 0))
            for c in (-1, 1): setz(rund(bpy.ops.mesh.primitive_uv_sphere_add, radius=r, segments=32, ring_count=16), (a * h[0], b * h[1], c * h[2]))
if __name__ == '__main__':
    s = leer(); m = mat('#e8a77c', .5, .1)
    e = bpy.data.objects.new('a', None); s.collection.objects.link(e); arm(e, m); e.rotation_euler = (0, math.radians(-90), math.radians(-28)); e.location = (.5, 0, 0)
    himmel('#ffffff', '#c8d2ea', .7); flaeche((-3, -4, 5), (0, 0, 0), 260, 2.5)
    s.render.resolution_x, s.render.resolution_y = 960, 540
    kamera((-1.6, -4.2, 1.9), (.05, 0, 0), 28); bild(sys.argv[1], 960, 540, 32, False)
