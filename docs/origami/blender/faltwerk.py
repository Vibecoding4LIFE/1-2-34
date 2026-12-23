"""Faltwerk: echte 3D-Papierkoerper im Stil der ersten Spielobjekte (Rakete, Pokal, Bombe, Kanone).
Grosse scharfe Faltflaechen, kraeftiges Licht von links oben, helle Schnittkanten, Papierfaser. x rechts, y nach hinten, z oben."""
import bpy, bmesh, math, random, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix, Euler
from papier import lin, OUT, NUR, bild
R = math.radians; tau = math.tau
# Farben wie Logo und Figuren: helle, klare Papierfarben
F = dict(rot='#F2645C', rotd='#CF4744', gelb='#FFD45A', gold='#FFC53A', orange='#FF9D50', navy='#5D6196', navyd='#474A78', creme='#FFF0D6', weiss='#FFFAF0', holz='#D39463', holzh='#EFBE8F', holzd='#A86D45', blau='#62B2EC', blauh='#A9DBF8', eis='#C6E9FA',
         gruen='#6CC78C', gruend='#439F69', lila='#A98AE2', lilad='#8465C6', rosa='#F487AA', rosah='#FFBBCD', grau='#C3C6D6', graud='#9093AC', haut='#FFD2A4', hautd='#EDB27F', tinte='#3F3447', stein='#A9ABBC')
FALZ = float(os.environ.get('FALZ', .011))      # Breite der hellen Knicke auf allen Flaechen
_m = {}
def papier(farbe, streu=.1):
    k = (farbe, streu)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('papier'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = .92; b.inputs['Specular IOR Level'].default_value = .12
    a = n.new('ShaderNodeAttribute'); a.attribute_name = 'f'; tc = n.new('ShaderNodeTexCoord')
    def rausch(s, d, lo, hi, streck=(1, 1, 1)):
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = streck; l.new(tc.outputs['Object'], mp.inputs[0]); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = s; t.inputs['Detail'].default_value = d; l.new(mp.outputs[0], t.inputs['Vector'])
        r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .32, .68, lo, hi; l.new(t.outputs[0], r.inputs[0]); return r.outputs[0]
    v = n.new('ShaderNodeMath'); v.operation = 'MULTIPLY'; l.new(rausch(9, 3, .95, 1.05), v.inputs[0]); l.new(rausch(70, 5, .9, 1.08, (1, 1, .35)), v.inputs[1])
    x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = lin(F.get(farbe, farbe)); l.new(v.outputs[0], x.inputs['Scale']); y = n.new('ShaderNodeVectorMath'); y.operation = 'MULTIPLY'; l.new(x.outputs[0], y.inputs[0]); l.new(a.outputs['Color'], y.inputs[1]); l.new(y.outputs[0], b.inputs['Base Color'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .16; bu.inputs['Distance'].default_value = .02; l.new(rausch(95, 6, 0, 1), bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    _m[k] = m; return m

def leer():
    global KN; _m.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)
class T:
    """Ein Teil: Mesh plus Lage. pos/dreh wirken auf das fertige Teil."""
def netz(P, FA, farbe, kante=.012, falten=0, streu=.1, pos=(0, 0, 0), dreh=(0, 0, 0), mass=1, seed=1, rand='creme', winkel=38):
    """falten: grosse Flaechen bekommen eine leicht versetzte Mitte und zerfallen in Dreiecke. kante: helle Schnittkante an scharfen Ecken."""
    rnd = random.Random(seed * 31 + len(P)); bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]
    for f in FA:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if falten:
        for f in [f for f in bm.faces if f.calc_area() > .06 and len(f.verts) > 3]:
            c, no = f.calc_center_median(), f.normal.copy(); g = math.sqrt(f.calc_area()); r = bmesh.ops.poke(bm, faces=[f]); v = r['verts'][0]; t = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * g * .16; t -= no * t.dot(no); v.co = c + t + no * g * falten * rnd.uniform(.75, 1.25)
    la = bm.loops.layers.float_color.new('f')
    for f in bm.faces:
        w = 1 + rnd.uniform(-streu, streu)
        for l in f.loops: l[la] = (w, w, w, 1)
        f.material_index = 0
    if kante:   # scharfe Kanten und (bei grossen Teilen) jeder Knick im Papier werden in EINEM Schritt schmal gebrochen und hell
        gross = FALZ and max(max(abs(c) for c in v.co) for v in bm.verts) * (mass if isinstance(mass, (int, float)) else max(mass)) > .2
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and (e.calc_face_angle(0) > R(winkel) or (gross and e.calc_face_angle(0) > R(3) and e.calc_length() > .1))]
        if ed:
            r = bmesh.ops.bevel(bm, geom=ed, offset=min(kante, FALZ) if gross else kante, segments=1, affect='EDGES', clamp_overlap=True)
            for f in r['faces']:
                f.material_index = 1
                for l in f.loops: l[la] = (1, 1, 1, 1)
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(papier(farbe, streu)); me.materials.append(papier(heller(farbe) if rand == 'creme' else rand)); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    o.location = pos; o.rotation_euler = Euler([R(a) for a in dreh]); o.scale = (mass,) * 3 if isinstance(mass, (int, float)) else mass; return o
def heller(f):
    """Schnittkante: die eigene Farbe, weit in Richtung Papierweiss."""
    h = F.get(f, f).lstrip('#'); a = [int(h[i:i + 2], 16) for i in (0, 2, 4)]; b = (253, 240, 218); g = .4 if sum(a) < 330 else .58; return '#' + ''.join('%02x' % round(x * (1 - g) + y * g) for x, y in zip(a, b))
def huelle(P, farbe, **k):
    bm = bmesh.new(); [bm.verts.new(p) for p in P]; r = bmesh.ops.convex_hull(bm, input=bm.verts[:]); bmesh.ops.delete(bm, geom=[e for e in r['geom_interior'] if isinstance(e, bmesh.types.BMVert)], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=R(1), verts=bm.verts[:], edges=bm.edges[:]); bm.verts.index_update(); Q, Z = [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return netz(Q, Z, farbe, **k)
def kasten(x, y, z, b, t, h, farbe, fase=.08, **k):
    """Kasten um (x,y,z) mit abgeschraegten Ecken."""
    X, Y, Z = b / 2, t / 2, h / 2; f = min(fase, X * .8, Y * .8, Z * .8); P = [(sx * (X - (a != 0) * f), sy * (Y - (a != 1) * f), sz * (Z - (a != 2) * f)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1) for a in range(3)]
    k.setdefault('falten', .028); return huelle(P, farbe, pos=(x, y, z), **k)
def achsig(profil, n, farbe, achse='z', dreh0=0, versetzt=True, sx=1, sy=1, **k):
    """Drehkoerper mit n Seiten. versetzt: jeder zweite Ring halb gedreht, so entstehen Dreiecksfalten."""
    P, G = [], []; ringe = []
    for i, (r, z) in enumerate(profil):
        w = dreh0 + (.5 if versetzt and i % 2 else 0) * tau / n
        if r < 1e-4: ringe.append([len(P)] * n); P.append((0, 0, z)); continue
        ringe.append(list(range(len(P), len(P) + n))); P += [(math.cos(w + j * tau / n) * r * sx, math.sin(w + j * tau / n) * r * sy, z) for j in range(n)]
    for i, (a, b) in enumerate(zip(ringe, ringe[1:])):
        for j in range(n):
            q = (j + 1) % n
            if a[0] == a[1]: G.append((a[0], b[q], b[j]))
            elif b[0] == b[1]: G.append((a[j], a[q], b[0]))
            elif not versetzt: G.append((a[j], a[q], b[q], b[j]))
            elif i % 2 == 0: G += [(a[j], a[q], b[j]), (a[q], b[q], b[j])]
            else: G += [(a[j], b[q], b[j]), (a[j], a[q], b[q])]
    if ringe[0][0] != ringe[0][1]: G.append(tuple(reversed(ringe[0])))
    if ringe[-1][0] != ringe[-1][1]: G.append(tuple(ringe[-1]))
    if achse == 'y': P = [(x, z, y) for x, y, z in P]     # Profilhoehe zeigt nach hinten
    if achse == 'x': P = [(z, x, y) for x, y, z in P]
    k.setdefault('kante', .009); return netz(P, G, farbe, **k)
def platte(pts, d, farbe, y=0, spitze=0, mitte=None, hinten=False, **k):
    """Vieleck (x,z) mit Dicke d; die Vorderseite liegt bei y. spitze: erhobene Mitte (Faltgrat)."""
    n = len(pts); P = [(a, y, b) for a, b in pts] + [(a, y + d, b) for a, b in pts]; G = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    c = mitte or (sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n)
    if spitze: P.append((c[0], y - spitze, c[1])); G += [(i, (i + 1) % n, 2 * n) for i in range(n)]
    else: G.append(tuple(range(n)))
    G.append(tuple(range(2 * n - 1, n - 1, -1))); return netz(P, G, farbe, **k)
def rohr(weg, r, farbe, n=6, zu=False, r2=None, dreh0=0, versetzt=True, **k):
    """Gefaltetes Rohr entlang eines Weges; r darf je Punkt anders sein."""
    W = [Vector(p) for p in weg]; m = len(W); rr = r if isinstance(r, (list, tuple)) else [r + ((r2 if r2 is not None else r) - r) * i / max(1, m - 1) for i in range(m)]; P, G = [], []; up = None
    for i, p in enumerate(W):
        a = W[(i - 1) % m] if zu or i else p; b = W[(i + 1) % m] if zu or i < m - 1 else p; t = (b - a).normalized()
        if up is None: up = Vector((0, -1, 0)) if abs(t.y) < .9 else Vector((0, 0, 1))
        s = t.cross(up).normalized(); up = s.cross(t).normalized(); w0 = dreh0 + (.5 * tau / n if versetzt and i % 2 else 0); P += [p + (s * math.cos(w0 + j * tau / n) + up * math.sin(w0 + j * tau / n)) * rr[i] for j in range(n)]
    for i in range(m if zu else m - 1):
        a, b = i * n, ((i + 1) % m) * n
        for j in range(n):
            q = (j + 1) % n
            if not versetzt or (zu and m % 2 and i == m - 1): G.append((a + j, a + q, b + q, b + j))
            elif i % 2 == 0: G += [(a + j, a + q, b + j), (a + q, b + q, b + j)]
            else: G += [(a + j, b + q, b + j), (a + j, a + q, b + q)]
    if not zu: G += [tuple(range(n - 1, -1, -1)), tuple(range((m - 1) * n, m * n))]
    k.setdefault('kante', .008); k.setdefault('winkel', 55); return netz(P, G, farbe, **k)
def ball(x, y, z, r, farbe, teile=1, zittern=.0, mass=(1, 1, 1), seed=1, **k):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=teile, radius=r); bm.verts.ensure_lookup_table(); q = random.Random(seed); P = [tuple(v.co[i] * mass[i] * (1 + q.uniform(-zittern, zittern)) for i in range(3)) for v in bm.verts]; G = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); k.setdefault('kante', .006 if teile < 3 else 0); k.setdefault('winkel', 20); return netz(P, G, farbe, pos=(x, y, z), seed=seed, **k)
def eck(n, r, x=0, z=0, w=0, sx=1, sz=1): return [(x + math.cos(R(w) + i * tau / n) * r * sx, z + math.sin(R(w) + i * tau / n) * r * sz) for i in range(n)]
def rund(pts, r=.1):
    q = []
    for i in range(len(pts)):
        a, b, c = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % len(pts)]); u, v = a - b, c - b; q += [tuple(b + u.normalized() * min(r, u.length * .45)), tuple(b + v.normalized() * min(r, v.length * .45))]
    return q
def recht(x, z, b, h, r=0): p = [(x - b / 2, z - h / 2), (x + b / 2, z - h / 2), (x + b / 2, z + h / 2), (x - b / 2, z + h / 2)]; return rund(p, r) if r else p
def dre(p, w, x=0, z=0): c, s = math.cos(R(w)), math.sin(R(w)); return [(a * c - b * s + x, a * s + b * c + z) for a, b in p]
def sternform(r, ri, n=5, x=0, z=0, w=90): return [(x + math.cos(R(w) + i * math.pi / n) * (r if i % 2 == 0 else ri), z + math.sin(R(w) + i * math.pi / n) * (r if i % 2 == 0 else ri)) for i in range(2 * n)]
def grat(pts, d, farbe, y=0, hoch=.1, **k):
    """Stern oder Blatt mit Faltgraten zur Mitte."""
    return platte(pts, d, farbe, y, spitze=hoch, **k)
def schrift(t, gr, farbe, x, y, z, dick=.05, **k):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(os.environ['SCHRIFT']); cu.size = gr; cu.extrude = dick; cu.bevel_depth = .012; cu.bevel_resolution = 0; cu.resolution_u = 2; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = k.pop('weit', 1.08)
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(papier(farbe)); o.location = (x, y, z); o.rotation_euler = (R(90), 0, 0); bpy.context.view_layer.update(); b = [o.matrix_world @ Vector(c) for c in o.bound_box]; o.location.x += x - (b[0].x + b[6].x) / 2; o.location.z += z - (b[0].z + b[6].z) / 2
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); a = me.color_attributes.new('f', 'FLOAT_COLOR', 'CORNER'); [setattr(q, 'color', (1, 1, 1, 1)) for q in a.data]; w = o.matrix_world.copy(); loc = o.location.copy(); bpy.data.objects.remove(o); q = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(q); q.location = loc; q.rotation_euler = (R(90), 0, 0); return q

def aufnahme(name, seite=-24, hoehe=16, px=int(os.environ.get("PX", 320)), samples=int(os.environ.get("PROBEN", 40)), voll=.95):
    """Kamera schraeg von vorn, das Teil fuellt das Bild. seite < 0: man sieht die rechte Seite."""
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; r.resolution_x = r.resolution_y = px; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; M = Euler((R(90 - hoehe), 0, R(-seite))).to_matrix(); bpy.context.view_layer.update()
    Q = [M.transposed() @ (o.matrix_world @ v.co) for o in s.collection.objects if o.type == 'MESH' for v in o.data.vertices]; x0, x1, y0, y1 = min(q.x for q in Q), max(q.x for q in Q), min(q.y for q in Q), max(q.y for q in Q)
    cam.ortho_scale = max(x1 - x0, y1 - y0) / voll; co.rotation_euler = M.to_euler(); co.location = M @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 20))
    def sonne(kraft, winkel, d): l = bpy.data.lights.new('s', 'SUN'); l.energy = kraft; l.angle = winkel; o = bpy.data.objects.new('s', l); s.collection.objects.link(o); o.rotation_euler = (M @ Vector(d)).to_track_quat('-Z', 'Y').to_euler()
    sonne(2.8, .2, (.62, -.7, -.62)); sonne(.4, .8, (-.5, .1, -1))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, .95, .93, 1); b.inputs[1].default_value = .56; bild(name)
