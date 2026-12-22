"""Papier-Baukasten fuer Blender: gefaltete Low-Poly-Teile in der Pastell-Palette, als flache 2D-Bilder gerendert.
Aufruf: blender -b --factory-startup -P <datei>.py -- <zielordner> [name,name,...]"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix

PAL = dict(rosa='#F285A8', pfirsich='#FFB46E', mint='#A8E6BC', lavendel='#B79BEA', blau='#8CC8F2', himmel='#A6DAF7', gelb='#FFD95E',
           creme='#FFF6E6', papier='#FBE2BE', kante='#EBC993', karton='#D9B27C', koralle='#F58E84', gruen='#7FCF97', gold='#F7C23E',
           tinte='#4A3F48', holz='#D79A6A', holzhell='#F3CDA0', grau='#C9C6D6', stein='#8F8CA6', glas='#CFEBFA', weiss='#FFFFFF', nacht='#6A5E9E')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/out']
OUT, NUR = argv[0], (argv[1].split(',') if len(argv) > 1 and argv[1] else None)
os.makedirs(OUT, exist_ok=True)

def lin(h):
    h = PAL.get(h, h).lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c)

def szene(w, h, breite, oben=True, winkel=0, samples=40):
    """Leere Szene. breite = sichtbare Breite in Einheiten. oben: Blick von oben (z zur Kamera), sonst von vorn (-y)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render
    r.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4
    r.resolution_x, r.resolution_y, r.film_transparent = w, h, True
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = breite * (max(w, h) / w); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    if oben: co.location = (0, 0, 20); co.rotation_euler = (math.radians(winkel), 0, 0); co.location = (0, -20 * math.sin(math.radians(winkel)), 20 * math.cos(math.radians(winkel)))
    else: co.location = (0, -20, 0); co.rotation_euler = (math.radians(90), 0, 0)
    # Licht immer von links oben im Bild, weich, dazu helles Umgebungslicht (Pastell braucht helle Schatten)
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.3; sun.angle = .5; so = bpy.data.objects.new('s', sun); s.collection.objects.link(so)
    d = Vector((.75, -.95, -1.15)) if oben else Vector((.75, 1.0, -.95)); so.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; bg = wo.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, .97, .98, 1); bg.inputs[1].default_value = .55
    return s

def stoff(farbe, streu=.07, leucht=0):
    """Papier: matt, jede Faltflaeche leicht anders hell (Farbattribut 'f'), feine Faserstruktur."""
    m = bpy.data.materials.new('p'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .15
    a = n.new('ShaderNodeAttribute'); a.attribute_name = 'f'; mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
    mix.inputs[6].default_value = (*lin(farbe), 1); tx = n.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 26; tx.inputs['Detail'].default_value = 6; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], tx.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .93; mr.inputs[4].default_value = 1.05; l.new(tx.outputs['Fac'], mr.inputs[0]); vm = n.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; l.new(a.outputs['Color'], vm.inputs[0]); l.new(mr.outputs[0], vm.inputs['Scale']); l.new(vm.outputs[0], mix.inputs[7]); l.new(mix.outputs[2], b.inputs['Base Color'])
    if leucht: l.new(mix.outputs[2], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = leucht
    m['streu'] = streu; return m

_st = {}
def netz(name, pts, faces, farbe, streu=.07, eltern=None, seed=None, leucht=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in pts], [], faces); me.validate(); me.update()
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    rnd = random.Random(seed if seed is not None else len(pts) * 7 + len(faces)); at = me.color_attributes.new('f', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        v = 1 - rnd.random() * streu * 2
        for li in p.loop_indices: at.data[li].color = (v, v, v, 1)
    me.materials.append(stoff(farbe, streu, leucht)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if eltern: o.parent = eltern
    if DETAIL['falz'] and streu > .03: falz(o)
    return o

DETAIL = dict(falz=0)
def falz(o, hell=1.2):
    """Helle Knickkanten: jede Faltkante wird schmal gebrochen, so wie Papier am Knick heller wird."""
    import bmesh
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); la = bm.loops.layers.float_color['f']; r = bmesh.ops.bevel(bm, geom=bm.edges[:], offset=DETAIL['falz'], segments=1, affect='EDGES', clamp_overlap=True)
    for f in r['faces']:
        for l in f.loops: v = hell; l[la] = (v, v, v, 1)
    bm.to_mesh(me); bm.free()

def leer(eltern=None):
    o = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(o)
    if eltern: o.parent = eltern
    return o

def block(x, y, z, b, t, h, farbe, fase=.12, falte=True, **k):
    """Gefalteter Kasten: Mitte (x,y), Unterkante z, Groesse b*t*h, oben abgeschraegt, Deckel mit Faltkante."""
    f = min(fase, b * .45, t * .45, h * .9); X, Y = b / 2, t / 2; p = []
    for (zz, e) in ((z, 0), (z + h - f, 0), (z + h, f)):
        c = f * .6 if e == 0 else 0
        p += [(x - X + e + c, y - Y + e, zz), (x + X - e - c, y - Y + e, zz), (x + X - e, y - Y + e + c, zz), (x + X - e, y + Y - e - c, zz), (x + X - e - c, y + Y - e, zz), (x - X + e + c, y + Y - e, zz), (x - X + e, y + Y - e - c, zz), (x - X + e, y - Y + e + c, zz)]
    F = [tuple(range(7, -1, -1))]
    for r in (0, 8):
        for i in range(8): j = (i + 1) % 8; F.append((r + i, r + j, r + 8 + j, r + 8 + i))
    if falte:
        p.append((x - X * .12, y + Y * .1, z + h + min(b, t) * .07)); F += [(16 + i, 16 + (i + 1) % 8, 24) for i in range(8)]
    else: F.append(tuple(range(16, 24)))
    return netz('block', p, F, farbe, **k)

def prisma(pts, z, h, farbe, fase=.08, spitze=0, **k):
    """Vieleck (Liste x,y gegen den Uhrzeigersinn) mit Dicke h, Fase und optional erhobener Mitte (Faltspitze)."""
    n = len(pts); cx = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n; P = [(x, y, z) for x, y in pts] + [(x, y, z + h - fase) for x, y in pts]
    def innen(x, y): d = math.hypot(x - cx, y - cy) or 1; q = max(0, 1 - fase * 1.3 / d); return cx + (x - cx) * q, cy + (y - cy) * q
    P += [(*innen(x, y), z + h) for x, y in pts]; F = [tuple(range(n - 1, -1, -1))]
    for r in (0, n):
        for i in range(n): j = (i + 1) % n; F.append((r + i, r + j, r + n + j, r + n + i))
    if spitze: P.append((cx, cy, z + h + spitze)); F += [(2 * n + i, 2 * n + (i + 1) % n, 3 * n) for i in range(n)]
    else: F.append(tuple(range(2 * n, 3 * n)))
    return netz('prisma', P, F, farbe, **k)

def vieleck(n, r, dreh=0, sx=1, sy=1, x=0, y=0): return [(x + math.cos(dreh + i * math.tau / n) * r * sx, y + math.sin(dreh + i * math.tau / n) * r * sy) for i in range(n)]

def stern(z, r, ri, farbe, dick=.3, n=5, dreh=math.pi / 2, **k):
    """Stern mit Faltgraten auf beiden Seiten."""
    p = [(math.cos(dreh + i * math.pi / n) * (r if i % 2 == 0 else ri), math.sin(dreh + i * math.pi / n) * (r if i % 2 == 0 else ri), z) for i in range(2 * n)] + [(0, 0, z + dick), (0, 0, z - dick)]
    return netz('stern', p, [(i, (i + 1) % (2 * n), 2 * n) for i in range(2 * n)] + [((i + 1) % (2 * n), i, 2 * n + 1) for i in range(2 * n)], farbe, **k)

def kugel(x, y, z, r, farbe, teile=1, sz=1, **k):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=teile, radius=r); bm.verts.ensure_lookup_table()
    P = [(v.co.x + x, v.co.y + y, v.co.z * sz + z) for v in bm.verts]; F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return netz('kugel', P, F, farbe, **k)

def roehre(a, b, r1, r2, farbe, n=8, spitz=(0, 0), **k):
    a, b = Vector(a), Vector(b); q = (b - a).to_track_quat('Z', 'Y'); L = (b - a).length
    P = [a + q @ Vector((math.cos(i * math.tau / n) * r1, math.sin(i * math.tau / n) * r1, 0)) for i in range(n)] + [a + q @ Vector((math.cos((i + .5) * math.tau / n) * (r1 + r2) / 2, math.sin((i + .5) * math.tau / n) * (r1 + r2) / 2, L / 2)) for i in range(n)] + [a + q @ Vector((math.cos(i * math.tau / n) * r2, math.sin(i * math.tau / n) * r2, L)) for i in range(n)]
    F = []
    for i in range(n): j = (i + 1) % n; F += [(i, j, n + i), (j, n + j, n + i), (n + i, n + j, 2 * n + j), (n + i, 2 * n + j, 2 * n + i)]
    F += [tuple(range(n - 1, -1, -1)), tuple(range(2 * n, 3 * n))]; return netz('roehre', P, F, farbe, **k)

def text(zeichen, groesse, dick, farbe, font, **k):
    """Ziffer aus Papier: dicke Buchstabenform mit abgeflachter Kante, in Dreiecke gefaltet."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = zeichen; cu.font = bpy.data.fonts.load(font); cu.size = groesse; cu.extrude = dick; cu.bevel_depth = dick * .55; cu.bevel_resolution = 0; cu.resolution_u = 2; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    P = [tuple(v.co) for v in me.vertices]; x0, x1 = min(p[0] for p in P), max(p[0] for p in P); y0, y1 = min(p[1] for p in P), max(p[1] for p in P); P = [(p[0] - (x0 + x1) / 2, p[1] - (y0 + y1) / 2, p[2]) for p in P]
    return netz('text', P, [tuple(p.vertices) for p in me.polygons], farbe, **k)

def bild(name):
    s = bpy.context.scene; s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)

def will(name): return NUR is None or any(name.startswith(n) for n in NUR)
