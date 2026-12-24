"""Vorschaubilder der umgebauten Map: python szene.py <bild> <teile.json> <schrift> <ziel.png> <b> <h> <proben>
bild: start | map | laufen | sliden | festhalten | klettern | unten | spiel (danach die Schnappschuss-Datei)"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roblox import *
was, pfad, schrift, ziel, B, H, spp = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], *map(int, sys.argv[5:8])
s = leer(); s.render.resolution_x, s.render.resolution_y = B, H; random.seed(3)
PINK, CYAN, GELB, ORANGE, GRUEN, BLAU, WEISS, DUNKEL = '#ff66cc', '#04afec', '#f5cd30', '#ff8c1a', '#4bd15a', '#0d69ac', '#f2f3f3', '#4d5a96'
HAUT, HEMD = '#eab892', '#22b4f5'

# ---------- Die echte Map aus werkzeug/arena.mjs (Datei: node teile_export.mjs teile.json) ----------
W3 = lambda r: Matrix(((*r[0:3], 0), (*r[3:6], 0), (*r[6:9], 0), (0, 0, 0, 1)))
teile = json.load(open(pfad)); vorlagen = {}
# Auf dem Startbild steht links das Logo: dort kein Schild
weg = [t['pos'] for t in teile if was == 'start' and t.get('text') == '3 VS 3']
for t in teile:
    p, g, r = t['pos'], t['size'], W3(t['r'])
    if t['transp'] == 1 or any(math.dist(p, q) < 3 for q in weg): continue
    if t['name'] == 'Kante': g = [v * random.uniform(1.002, 1.03) for v in g]   # sonst liegen Kanten genau aufeinander
    if t.get('form'):
        bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=32); o = bpy.context.object; o.data.materials.append(mat(t['farbe'], .5, .05))
        o.matrix_world = R2B @ Matrix.Translation(p) @ r @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((g[1], g[2], g[0], 1)); fase(o, .02, 2)
    elif t['material'] == 'Neon': stein(p, g, '', r, m=mat(t['farbe'], .4, 0, 1.0, 1 - t['transp']))
    elif t.get('tag') == 'Rutsche': stein(p, g, '', r, '', True, mat(t['farbe'], .14, .7))
    else:
        o = stein(p, g, t['farbe'], r, t['noppen'], t['klasse'] == 'WedgePart')
        if t.get('kopf'): fase(o, .28, 4)
        if t.get('text'): text(t['text'], g[1] * .5, mat('#ffffff', .5, 0, 1.), R2B @ Matrix.Translation(p) @ r @ Matrix.Translation((0, 0, -.45)) @ Matrix.Rotation(math.pi, 4, 'Y'), schrift)

rbx_himmel(1.25); sonne((math.radians(40), math.radians(16), math.radians(22)), 3.3)

# ---------- Kameras und Figuren ----------
def sicht(auge, ziel_, fov, roll=0): return kamera(R2B @ Vector(auge), R2B @ Vector(ziel_), fov, .8, math.radians(roll))
def imbild(k, p): bpy.context.view_layer.update(); return k.matrix_world.inverted() @ (R2B @ Vector(p))
def laeufer(ort, blick, pose='rennen'): r15(ort, blick, '#f5cd30', ORANGE, '#2b3350', pose, '62234425')
def funken(p, farbe, n, weit, hoch):
    for i in range(n):
        g = random.uniform(.03, .085); stein((p[0] + random.uniform(-.3, 1) * weit[0], p[1] + random.random() ** 2 * hoch, p[2] + random.uniform(-.3, 1) * weit[1]), (g, g, g), '', dreh(*[random.uniform(0, 90) for _ in range(3)]), m=mat(farbe, .4, 0, 1.5))
if was == 'start':
    r15((-3.7, 0, 36.6), 196, HAUT, HEMD, '#2b3350', 'greifen', '63690008'); laeufer((3.6, 0, 40.5), 172)
    r15((-10.5, 0, 31), 200, '#8a5a3c', HEMD, '#3f5f9a', 'rennen2', '376524487')
    kamera(R2B @ Vector((.4, 2.4, 52.5)), R2B @ Vector((-1.2, 5.0, 30)), 46)
elif was == 'map':
    laeufer((1, 0, 26), 40); r15((7, 0, 33), 60, HAUT, HEMD, '#2b3350', 'greifen', '63690008')
    kamera(R2B @ Vector((6, 62, 92)), R2B @ Vector((-1, 0, 2)), 47)
elif was == 'laufen':
    laeufer((.6, 0, 30.5), 8); r15((-7.5, 0, 25), -8, '#8a5a3c', HEMD, '#3f5f9a', 'rennen2', '376524487')
    arme(sicht((-1, 4.6, 41), (2.8, 3.6, 22), 102, -1.5), (-.95, -1.0, -1.15), (.62, -.5, -1.9), HAUT, HEMD)
elif was == 'sliden':
    laeufer((15.6, 0, -4), -14, 'rennen2'); k = sicht((13.3, 2.0, 11.6), (13.9, 2.7, 0), 108, 7)
    hand = (11.7, .3, 9.0); arme(k, imbild(k, hand), (.9, -.55, -1.7), HAUT, HEMD)
    funken((11.5, .1, 9.2), '#ffd34d', 34, (.35, 2.6), .55); stein((11.75, .04, 11.6), (.45, .05, 3.6), '', m=mat('#d8f3ff', .4, 0, 1.0, .6))
elif was == 'festhalten':
    laeufer((-1.5, 0, 27), 60); k = sicht((-8, 4.6, 36.6), (-2.2, 4.4, 25), 102, -3)
    arme(k, imbild(k, (-8.95, 4.3, 33.6)), (1.0, -1.15, -1.3), HAUT, HEMD)
elif was == 'klettern':
    laeufer((20.6, 14.8, -53), 170, 'jubeln'); k = sicht((17.8, 8.2, -46.6), (18.3, 12.6, -51.6), 96, 2)
    arme(k, imbild(k, (15.9, 9.2, -50.9)), imbild(k, (18.9, 11.6, -50.9)), HAUT, HEMD)
elif was == 'unten':
    k = sicht((-4, 4.6, 45), (-3.4, 0, 42.2), 86, 0); arme(k, (-.85, -.75, -1.5), (.85, -.55, -1.75), HAUT, HEMD)
elif was == 'spiel':   # Schnappschuss aus dem echten Spielcode (werkzeug/schnappschuss.luau)
    d = json.load(open(sys.argv[8])); k = d['kamera']; P, X, Y, Z = (Vector(k[n]) for n in 'pxyz')
    c = kamera(R2B @ P, R2B @ (P - Z), k['fov'], .8); q = Matrix((X, Y.normalized(), Z)).transposed().to_4x4(); c.matrix_world = R2B @ Matrix.Translation(P) @ q
    for f in d['figuren']: r15(f['ort'], f['dreh'], '#8a5a3c' if f['blau'] else '#f5cd30', HEMD if f['blau'] else ORANGE, '#2b3350', 'rennen', '62234425')
    for t in d['teile']:
        M = R2B @ Matrix.Translation(t['p']) @ Matrix((t['x'], t['y'], t['z'])).transposed().to_4x4(); g = t['g']; m = mat(t['farbe'], .5, .05)
        if t['form'] == 'Block': bpy.ops.mesh.primitive_cube_add(size=1); D = Matrix.Diagonal((*g, 1))
        elif t['form'] == 'Ball': bpy.ops.mesh.primitive_uv_sphere_add(radius=.5); D = Matrix.Diagonal((*g, 1))
        else: bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1); D = Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((g[1], g[2], g[0], 1))
        o = bpy.context.object; o.matrix_world = M @ D; o.data.materials.append(m)
        if t['form'] != 'Block': bpy.ops.object.shade_smooth()
bild(ziel, B, H, spp)
