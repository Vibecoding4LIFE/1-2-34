"""Gemeinsame Bausteine für die Blender-Vorschauen von Tag or Run (bpy, Cycles auf der CPU)."""
import bpy, math
from mathutils import Matrix, Vector

def leer():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.view_settings.view_transform = 'Standard'
    return s

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

_mat = {}
def mat(farbe, rau=.45, glanz=0., leucht=0., alpha=1., metall=0.):
    k = (farbe, rau, glanz, leucht, alpha, metall)
    if k in _mat:
        return _mat[k]
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    f = (*lin(farbe), 1)
    b.inputs['Base Color'].default_value = f
    b.inputs['Roughness'].default_value = rau
    b.inputs['Metallic'].default_value = metall
    b.inputs['Coat Weight'].default_value = glanz
    b.inputs['Coat Roughness'].default_value = .08
    b.inputs['Alpha'].default_value = alpha
    if leucht:
        b.inputs['Emission Color'].default_value = f
        b.inputs['Emission Strength'].default_value = leucht
    _mat[k] = m
    return m

def _neu(name, me, m, matrix=None, eltern=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    if matrix is not None:
        o.matrix_world = matrix
    if eltern:
        o.parent = eltern
    return o

def fase(o, w, seg=4):
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method = w, seg, 'ANGLE'
    for p in o.data.polygons:
        p.use_smooth = True
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    n.keep_sharp = True
    return o

def kasten(gr, pos=(0, 0, 0), m=None, rund=0., rot=(0, 0, 0), eltern=None):
    x, y, z = (g / 2 for g in gr)
    v = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new('k'); me.from_pydata(v, [], f)
    from mathutils import Euler
    o = _neu('k', me, m, Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4(), eltern)
    return fase(o, rund) if rund else o

def form(punkte, tiefe, m, pos=(0, 0, 0), rund=.05, rot=(0, 0, 0), loecher=(), eltern=None):
    """2D-Umriss in der XZ-Ebene, nach vorn (-Y) ausgeformt, mit runder Kante."""
    cu = bpy.data.curves.new('f', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for ring in (punkte, *loecher):
        s = cu.splines.new('POLY'); s.points.add(len(ring) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, ring):
            p.co = (q[0], q[1], 0, 1)
    cu.extrude, cu.bevel_depth, cu.bevel_resolution, cu.offset = tiefe / 2, rund, 4, -rund
    from mathutils import Euler
    return _neu('f', cu, m, Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, 'X'), eltern)

def kreis(r, n=64, cx=0, cy=0):
    return [(cx + r * math.cos(i / n * math.tau), cy + r * math.sin(i / n * math.tau)) for i in range(n)]

def rrect(w, h, r, cx=0, cy=0, n=8):
    p = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            t = math.radians(a + 90 * i / n)
            p.append((cx + sx * (w / 2 - r) + r * math.cos(t), cy + sy * (h / 2 - r) + r * math.sin(t)))
    return p

def flaeche(pos, ziel, staerke, groesse, farbe='#ffffff'):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = staerke, groesse, lin(farbe)
    o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o)
    o.location = pos; o.rotation_euler = (Vector(ziel) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o

def sonne(rot, staerke, farbe='#fff4e0', winkel=.03):
    l = bpy.data.lights.new('s', 'SUN'); l.energy, l.color, l.angle = staerke, lin(farbe), winkel
    o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = rot
    return o

def himmel(oben, unten, staerke):
    """Umgebungslicht mit Verlauf vom Horizont nach oben."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    tc, sep, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
    l.new(tc.outputs['Generated'], sep.inputs[0]); l.new(sep.outputs['Z'], ramp.inputs[0])
    ramp.color_ramp.elements[0].color = (*lin(unten), 1); ramp.color_ramp.elements[1].color = (*lin(oben), 1)
    ramp.color_ramp.elements[1].position = .6
    l.new(ramp.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = staerke

def kamera(pos, ziel, hoch_fov, dehnung=1., roll=0.):
    """Gleiche Rechnung wie im Spiel: senkrechtes Sichtfeld plus in die Breite gezogenes Bild."""
    s = bpy.context.scene
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    c.sensor_fit = 'HORIZONTAL'; c.clip_end = 3000; c.clip_start = .02
    seiten = s.render.resolution_x / s.render.resolution_y
    c.angle_x = 2 * math.atan(math.tan(math.radians(hoch_fov) / 2) * seiten)
    if dehnung != 1:
        s.render.pixel_aspect_x, s.render.pixel_aspect_y = 1, 1 / dehnung
    o.matrix_world = Matrix.Translation(pos) @ (Vector(ziel) - Vector(pos)).to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, 'Z')
    return o

def bild(pfad, w, h, proben, durchsichtig=False):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.cycles.samples = proben; s.render.film_transparent = durchsichtig
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if durchsichtig else 'RGB'
    s.render.filepath = pfad
    bpy.ops.render.render(write_still=True)

# ---- Roblox-Koordinaten (y hoch) nach Blender (z hoch): (x, y, z) -> (x, -z, y)
R2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

def figur(pos, blick, haut, hemd, hose, pose='stehen', haare=None, gesicht='froh'):
    """Block-Figur nach der Vorlage: runder Zylinderkopf, kantige Glieder, Hand und Fuß als flache Platte.
    5 Studs hoch, pos = Fußpunkt, blick = Drehung um z (0 schaut nach -y)."""
    s = bpy.context.scene
    def halter(eltern, ort=(0, 0, 0), rot=(0, 0, 0)):
        e = bpy.data.objects.new('g', None); s.collection.objects.link(e)
        e.parent = eltern; e.location = ort; e.rotation_euler = rot
        return e
    def block(gr, ort, m, el):
        o = kasten(gr, ort, m, eltern=el); f = o.modifiers.new('b', 'BEVEL'); f.width, f.segments = .07, 1
        return o
    h, st, b, weiss, schwarz = mat(haut, .5, .1), mat(hemd, .55, .1), mat(hose, .6), mat('#f4f6fa', .5), mat('#1a1a22', .3)
    w = halter(None)
    k = halter(w, (0, 0, 1.95), ({'rennen': .28}.get(pose, 0), 0, 0))
    block((1.98, 1, 1.57), (0, 0, 1.2), st, k)      # UpperTorso
    block((1.98, 1, .36), (0, 0, .2), b, k)         # LowerTorso
    form(kreis(.6, 64), .62, h, (0, 0, 2.56), .28, (math.pi / 2, 0, 0), eltern=k)
    for x in (-.2, .2):
        form(rrect(.12, .24, .055, x, .1), .1, schwarz, (0, -.555, 2.56), .01, eltern=k)
    if gesicht == 'froh':
        bogen = [(.24 * math.cos(t), -.12 + .17 * math.sin(t)) for t in [math.pi + i * math.pi / 14 for i in range(15)]]
        form(bogen, .1, schwarz, (0, -.545, 2.56), .01, eltern=k)
    if haare:
        form(kreis(.66, 48), .2, mat(haare, .7), (0, .04, 3.08), .13, (math.pi / 2, 0, 0), eltern=k)
        kasten((1.2, .55, .8), (0, .36, 2.78), mat(haare, .7), .22, eltern=k)
    def glied(x, z, winkel, oben, unten, platte, seite=0):
        g = halter(k, (x, 0, z), (winkel, seite, 0))
        block((.97, .97, .8), (0, 0, -.4), oben, g); block((.97, .97, .8), (0, 0, -1.2), unten, g)
        block((.97, .97, .27), (0, 0, -1.76), platte, g)
    a, c = {'rennen': (1.25, .95)}.get(pose, (0, 0)); hoch = 2.75 if pose == 'jubeln' else 0
    glied(-1.49, 1.94, -a, st, h, h, hoch); glied(1.49, 1.94, a, st, h, h, -hoch)
    glied(-.495, 0, c, b, b, weiss); glied(.495, 0, -c, b, b, weiss)
    w.location = pos; w.rotation_euler = (0, 0, blick)
    return w

def text(inhalt, groesse, m, matrix, schrift, tiefe=.05, eltern=None):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = inhalt; cu.size = groesse
    cu.font = bpy.data.fonts.load(schrift, check_existing=True)
    cu.align_x, cu.align_y, cu.extrude = 'CENTER', 'CENTER', tiefe
    return _neu('t', cu, m, matrix, eltern)
