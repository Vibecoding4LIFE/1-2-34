"""Echte Roblox-Teile in Blender: R15-Figur, Frisuren, Gesicht, Noppen, Himmel.
Die Dateien kommen aus der Roblox-Studio-Installation (Ordner RBX) und liegen nicht im Repository."""
import struct, json, re, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *
import numpy as np
from mathutils import Euler, Quaternion
RBX = os.environ['RBX']
D = json.load(open(f'{RBX}/r15.json'))

def lies_mesh(pfad):
    b = open(pfad, 'rb').read()
    if b.startswith(b'version 1.0'):
        z = b.decode('latin1').split('\n', 2); s = .5 if z[0].strip().endswith('1.00') else 1
        w = np.array([float(x) for x in re.findall(r'-?\d+\.?\d*(?:[eE][-+]?\d+)?', z[2])]).reshape(-1, 9)
        w[:, 7] = w[:, 7]
        return w[:, :3] * s, np.arange(len(w)).reshape(-1, 3), w[:, 6:8]
    o = b.index(b'\n') + 1
    hs, vs, fs, nv, nf = struct.unpack_from('<HBBII', b, o); o += hs
    v = np.frombuffer(b, np.uint8, nv * vs, o).reshape(nv, vs)
    p = v[:, :32].copy().view('<f4').reshape(nv, 8)
    f = np.frombuffer(b, '<u4', nf * 3, o + nv * vs).reshape(nf, 3)
    return p[:, :3], f, np.stack([p[:, 6], 1 - p[:, 7]], 1)

_m = {}
def netz(pfad, skala=(1, 1, 1), groesse=None):
    k = (pfad, tuple(skala), tuple(groesse or ()))
    if k not in _m:
        p, f, uv = lies_mesh(pfad); p = p * np.array(skala)
        if groesse: p = p * (np.array(groesse) / (p.max(0) - p.min(0)))
        me = bpy.data.meshes.new('rbx'); me.from_pydata(p.tolist(), [], f.tolist())
        u = me.uv_layers.new(); u.data.foreach_set('uv', uv[f.reshape(-1)].astype('f4').reshape(-1))
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(me); bm.free()
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); _m[k] = me
    return _m[k]

def bildmat(pfad, alpha=False):
    k = ('bild', pfad)
    if k not in _m:
        m = bpy.data.materials.new('b'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(pfad); p = n['Principled BSDF']
        l.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6; _m[k] = m
    return _m[k]

def kopfmat(farbe):
    """Hautfarbe, vorn das klassische Roblox-Gesicht."""
    k = ('kopf', farbe)
    if k not in _m:
        m = mat(farbe, .5, .05).copy(); n, l = m.node_tree.nodes, m.node_tree.links
        co, sep, kom = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeCombineXYZ')
        l.new(co.outputs['Object'], sep.inputs[0])
        def rechne(op, a, b, c=None):
            q = n.new('ShaderNodeMath'); q.operation = op
            for i, x in enumerate((a, b, c)):
                if x is None: continue
                if isinstance(x, (int, float)): q.inputs[i].default_value = x
                else: l.new(x, q.inputs[i])
            return q.outputs[0]
        l.new(rechne('MULTIPLY_ADD', sep.outputs[0], -1 / 1.25, .5), kom.inputs[0]); l.new(rechne('MULTIPLY_ADD', sep.outputs[1], 1 / 1.25, .5), kom.inputs[1])
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{RBX}/content-textures2/face.png'); t.extension = 'CLIP'; l.new(kom.outputs[0], t.inputs[0])
        maske = rechne('MULTIPLY', t.outputs[1], rechne('LESS_THAN', sep.outputs[2], 0.))
        mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; l.new(maske, mix.inputs[0]); mix.inputs[6].default_value = (*lin(farbe), 1); mix.inputs[7].default_value = (.01, .01, .012, 1)
        l.new(mix.outputs[2], n['Principled BSDF'].inputs['Base Color']); _m[k] = m
    return _m[k]

def CF(c): return Matrix(((*c[3:6], c[0]), (*c[6:9], c[1]), (*c[9:12], c[2]), (0, 0, 0, 1)))
def dreh(x=0, y=0, z=0): return Euler([math.radians(v) for v in (x, y, z)]).to_matrix().to_4x4()

# Haltungen: Drehung je Gelenk in Grad (x = vor/zurück)
HALTUNG = {
    'stehen': {'LeftShoulder': (4, 0, -4), 'RightShoulder': (4, 0, 4)},
    'jubeln': {'LeftShoulder': (170, 0, -22), 'RightShoulder': (165, 0, 24), 'LeftElbow': (15, 0, 0), 'RightElbow': (20, 0, 0)},
    'rennen': {'Root': (-14, 0, 0), 'LeftShoulder': (72, 0, -6), 'LeftElbow': (70, 0, 0), 'RightShoulder': (-62, 0, 6), 'RightElbow': (75, 0, 0),
               'LeftHip': (-32, 0, 0), 'LeftKnee': (-62, 0, 0), 'RightHip': (68, 0, 0), 'RightKnee': (-58, 0, 0), 'Neck': (10, 0, 0)},
    'rennen2': {'Root': (-14, 0, 0), 'RightShoulder': (72, 0, 6), 'RightElbow': (70, 0, 0), 'LeftShoulder': (-62, 0, -6), 'LeftElbow': (75, 0, 0),
                'RightHip': (-32, 0, 0), 'RightKnee': (-62, 0, 0), 'LeftHip': (68, 0, 0), 'LeftKnee': (-58, 0, 0), 'Neck': (8, 28, 0)},
    'greifen': {'Root': (-20, 0, 0), 'RightShoulder': (98, 0, 0), 'RightElbow': (6, 0, 0), 'LeftShoulder': (-58, 0, -8), 'LeftElbow': (70, 0, 0),
                'RightHip': (-36, 0, 0), 'RightKnee': (-50, 0, 0), 'LeftHip': (72, 0, 0), 'LeftKnee': (-52, 0, 0), 'Neck': (16, 0, 0)},
    'sliden': {'Root': (52, 0, 0), 'LeftHip': (42, 0, 0), 'RightHip': (18, 0, 0), 'LeftKnee': (-78, 0, 0), 'Waist': (-14, 0, 0), 'LeftShoulder': (-48, 0, -24), 'RightShoulder': (62, 0, 18), 'RightElbow': (20, 0, 0), 'Neck': (-22, 0, 0)},
    'klettern': {'RightShoulder': (172, 0, 4), 'LeftShoulder': (128, 0, -6), 'LeftElbow': (30, 0, 0), 'LeftHip': (74, 0, 0), 'LeftKnee': (-82, 0, 0), 'RightHip': (12, 0, 0), 'RightKnee': (-26, 0, 0), 'Neck': (22, 0, 0)},
}
def r15(ort, blick, haut, hemd, hose, pose='stehen', haar=None, schuh='#f2f3f3', roll=0, boden=True):
    """ort = Fußpunkt in Roblox-Koordinaten, blick = Drehung um y (0 schaut nach -z)."""
    H, T = HALTUNG[pose], D['teile']; lage = {'HumanoidRootPart': Matrix.Identity(4)}; offen = list(D['gelenke'])
    while offen:
        for g in offen[:]:
            if g['a'] in lage:
                lage[g['b']] = lage[g['a']] @ CF(g['C0']) @ dreh(*H.get(g['name'], (0, 0, 0))) @ CF(g['C1']).inverted(); offen.remove(g)
    welt = Matrix.Translation(ort) @ dreh(0, blick, roll) @ Matrix.Translation((0, 2.95, 0))
    objekte = []
    for n, d in T.items():
        if n == 'HumanoidRootPart': continue
        farbe = haut if 'Hand' in n or 'LowerArm' in n else hemd if 'UpperTorso' in n or 'UpperArm' in n else schuh if 'Foot' in n else hose
        if n == 'Head': me, m, s = netz(f'{RBX}/content-avatar/heads/head.mesh', (1.25,) * 3 if False else (1, 1, 1), (1.2, 1.2, 1.2)), kopfmat(haut), 1
        else: me, m = netz(f'{RBX}/mesh/{d["mesh"]}.mesh', groesse=[v * (1.012 if 'Lower' in n and 'Torso' not in n and pose != 'stehen' else 1) for v in d['size']]), mat(farbe, .5, .05)
        o = bpy.data.objects.new(n, me.copy()); o.data.materials.append(m); bpy.context.scene.collection.objects.link(o); o.matrix_world = R2B @ welt @ lage[n]; objekte.append(o)
    if haar:
        a = D['acc'][haar]; att = CF(T['Head']['att'][a['att'][0]])
        o = bpy.data.objects.new('haar', netz(f'{RBX}/mesh/{a["mesh"]}', a['scale']).copy()); o.data.materials.append(bildmat(f'{RBX}/mesh/{a["tex"]}')); bpy.context.scene.collection.objects.link(o)
        o.matrix_world = R2B @ welt @ lage['Head'] @ att @ CF(a['att'][1]).inverted() @ Matrix.Translation(a['off']); objekte.append(o)
    if boden:   # auf den Untergrund stellen
        bpy.context.view_layer.update()
        tief = min((o.matrix_world @ Vector(e)).z for o in objekte for e in o.bound_box) - ort[1]
        for o in objekte: o.matrix_world = Matrix.Translation((0, 0, -tief)) @ o.matrix_world
    return objekte

def noppenmat(farbe, staerke=1.):
    k = ('noppen', farbe, staerke)
    if k not in _m:
        m = mat(farbe, .42, .08).copy(); n, l = m.node_tree.nodes, m.node_tree.links
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{RBX}/noppe.png', check_existing=True); t.image.colorspace_settings.name = 'Non-Color'
        r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .15, .78, 1 - .72 * staerke, 1 + .42 * staerke
        r.clamp = False; mix = n.new('ShaderNodeVectorMath'); mix.operation = 'SCALE'; mix.inputs[0].default_value = lin(farbe)
        l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], mix.inputs['Scale']); l.new(mix.outputs[0], n['Principled BSDF'].inputs['Base Color']); _m[k] = m
    return _m[k]

def stein(pos, gr, farbe, r=None, noppen='', keil=False, m=None):
    """Roblox-Block in Studs. noppen: Seiten mit Noppen, 't' = oben, 's' = Seiten."""
    x, y, z = (g / 2 for g in gr)
    if keil:
        v = [(-x, -y, -z), (x, -y, -z), (-x, -y, z), (x, -y, z), (-x, y, z), (x, y, z)]; f = [(0, 1, 3, 2), (2, 3, 5, 4), (0, 4, 5, 1), (0, 2, 4), (1, 5, 3)]; oben = {2}
    else:
        v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]; f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; oben = {3}
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f)
    me.materials.append(m or mat(farbe, .5, .06))
    if noppen:
        me.materials.append(noppenmat(farbe, .85)); u = me.uv_layers.new()
        for i, p in enumerate(me.polygons):
            if (i in oben and 't' in noppen) or (i not in oben and 's' in noppen and abs(p.normal.y) < .5): p.material_index = 1
            a = max(range(3), key=lambda q: abs(p.normal[q])); w = [(1, 2), (0, 2), (0, 1)][a]
            if a == 0: w = (2, 1)
            for li in p.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = ((c[w[0]] + x) / 2, (c[w[1]] + y) / 2)
    o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o)
    o.matrix_world = R2B @ Matrix.Translation(pos) @ (r or Matrix.Identity(4)); return o

def rbx_himmel(staerke=1.):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    t = n.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{RBX}/himmel.png'); l.new(t.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = staerke

def arme(kam, links, rechts, haut, hemd):
    """Lange, glatte Arme: von der Schulter hinter der Kamera bis zur Hand. links/rechts = Handpunkt im Kamerabild."""
    m = mat(haut, .5, .05).copy(); n, l = m.node_tree.nodes, m.node_tree.links
    co, sep, st, mix = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeMix')
    st.operation = 'GREATER_THAN'; st.inputs[1].default_value = 1.7; mix.data_type = 'RGBA'; mix.inputs[6].default_value = (*lin(haut), 1); mix.inputs[7].default_value = (*lin(hemd), 1)
    l.new(co.outputs['Object'], sep.inputs[0]); l.new(sep.outputs[2], st.inputs[0]); l.new(st.outputs[0], mix.inputs[0]); l.new(mix.outputs[2], n['Principled BSDF'].inputs['Base Color'])
    for sx, hand in ((-1, links), (1, rechts)):
        hand = Vector(hand); schulter = Vector((sx * 1.15, -1.25, .9)); weg = schulter - hand; lang = max(weg.length, 2.2) + .6
        me = kasten((.62, .62, lang), m=m, rund=.05); me.data.transform(Matrix.Translation((0, 0, lang / 2)))
        me.parent = kam; me.location = hand; me.rotation_mode = 'QUATERNION'; me.rotation_quaternion = weg.to_track_quat('Z', 'Y')
