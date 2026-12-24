"""Übersichtsblätter für den Blueprint. python blaetter.py <was> <teile.json> <schrift.ttf> <zielordner>
was: figur | haltungen | charaktere | arm | bauteile | schritt1 ... schritt4 (so entsteht ein Bild)"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import werk, roblox
from roblox import *
was, pfad, schrift, ziel = sys.argv[1:5]; os.makedirs(ziel, exist_ok=True)
HAUT, BLAU, ORANGE, HOSE = '#eab892', '#22b4f5', '#ff8c1a', '#2b3350'
W3 = lambda r: Matrix(((*r[0:3], 0), (*r[3:6], 0), (*r[6:9], 0), (0, 0, 0, 1)))
def neu(b, h):
    s = leer(); werk._mat.clear(); roblox._m.clear(); s.render.resolution_x, s.render.resolution_y = b, h; random.seed(3)
def studio(grund='#dfe4f1'):
    stein((0, -.5, 0), (600, 1, 600), grund); himmel('#ffffff', '#c3cce6', .75); sonne((math.radians(42), math.radians(18), math.radians(-28)), 2.4)
def baue(t, grau=False, noppen=True):
    """Ein Bauteil aus werkzeug/arena.mjs als Blender-Objekt."""
    p, g, r = t['pos'], t['size'], W3(t['r']); f = '#b9bdc9' if grau else t['farbe']
    if t['transp'] == 1: return
    if t['name'] == 'Kante': g = [v * random.uniform(1.002, 1.02) for v in g]   # sonst flackern gleiche Flächen
    if t['name'] == 'Pfeil': g = [g[0], g[1], g[2] * random.uniform(1.0, 1.3)]
    if t.get('form'):
        bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=32); o = bpy.context.object; o.data.materials.append(mat(f, .5, .05))
        o.matrix_world = R2B @ Matrix.Translation(p) @ r @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((g[1], g[2], g[0], 1)); return fase(o, .02, 2)
    if t['material'] == 'Neon' and not grau: return stein(p, g, '', r, m=mat(f, .4, 0, 1.0, 1 - t['transp']))
    o = stein(p, g, f, r, t['noppen'] if noppen else '', t['klasse'] == 'WedgePart')
    if t.get('kopf'): fase(o, .28, 4)
    if t.get('text') and not grau: text(t['text'], g[1] * .5, mat('#ffffff', .5, 0, 1.), R2B @ Matrix.Translation(p) @ r @ Matrix.Translation((0, 0, -.45)) @ Matrix.Rotation(math.pi, 4, 'Y'), schrift)
    return o
teile = json.load(open(pfad))

if was == 'figur':
    neu(1600, 640); studio()
    for i, w in enumerate((180, 215, 270, 0)): r15((-6.6 + i * 4.4, 0, 0), w, HAUT, BLAU, HOSE, 'stehen', '63690008')
    kamera((0, -34, 3.6), (0, 0, 2.75), 13.6); bild(f'{ziel}/figur.png', 1600, 640, 32)
elif was == 'haltungen':
    neu(2100, 560); studio()
    for i, (p, w) in enumerate((('stehen', 160), ('rennen', 120), ('rennen2', 120), ('greifen', 120), ('sliden', 110), ('klettern', 35), ('jubeln', 165))): r15((-16.5 + i * 5.5, 0, 0), w, HAUT, (BLAU, ORANGE)[i % 2], HOSE, p, ('63690008', '62234425')[i % 2])
    kamera((0, -50, 7), (0, 0, 3), 11.6); bild(f'{ziel}/haltungen.png', 2100, 560, 28)
elif was == 'charaktere':
    neu(1600, 640); studio()
    for x, z, w, haut, hemd, pose, haar in ((-6.6, 0, 196, '#8a5a3c', BLAU, 'rennen2', '376524487'), (-2.2, .6, 190, HAUT, BLAU, 'greifen', '63690008'), (2.6, 0, 172, '#f5cd30', ORANGE, 'rennen', '62234425'), (6.8, .4, 166, HAUT, ORANGE, 'rennen2', '451220849')): r15((x, 0, z), w, haut, hemd, HOSE, pose, haar)
    kamera((0, -28, 2.2), (0, 0, 2.9), 16); bild(f'{ziel}/charaktere.png', 1600, 640, 32)
elif was == 'arm':
    neu(1600, 460); studio()
    kasten((1.7, .62, .62), (-2.5, 0, 1.2), mat(HAUT, .5, .05), .05); kasten((5, .62, .62), (.84, 0, 1.2), mat(BLAU, .5, .05), .0)
    kamera((-3.5, -17, 5.6), (.1, 0, 1.05), 11); bild(f'{ziel}/arm.png', 1600, 460, 32)
elif was == 'bauteile':
    # Name: (Mitte x, z, Umkreis, Bauteilnamen, Kamerarichtung in Grad, Platz der Vergleichsfigur)
    L = {'kiste': (16, 34, 9, 'Kiste Kante', 30, (8, 38)), 'mauer': (33, 38, 8, 'Mauer Pfosten', 10, (30, 42)), 'slidetor': (38, -10, 6.6, 'SlideTor SlideKante Pfosten', 24, (45.5, -7)),
         'kletterwand': (20, -52, 9, 'Kletterwand Kante Pfeil', 28, (10, -47)), 'rutsche': (-21.75, 5, 8, 'Rutsche Wange Pfeil', 62, (-13, 11)), 'tunnel': (-40, 17.5, 14, 'Block TunnelKante', 60, (-25.5, 23)),
         'fass': (44, 30, 2, 'Fass FassRing', 30, (47.5, 30)), 'balkon': (0, 66, 45, 'Balkon Rampe Schild SchildKante Pfeil', 205, (0, 56)), 'schild': (0, 0, 0, '', 0, None), 'tribuene': (0, 88, 32, 'Wand Lichtband Stufe Fan', 180, (0, 70))}
    for n, (x, z, r, namen, w, fig) in L.items():
        if len(sys.argv) > 5 and n not in sys.argv[5].split(','): continue
        neu(640, 480); studio()
        if n == 'schild': a = [t for t in teile if t.get('text') == 'FANG MICH!'][0]; A = [t for t in teile if math.dist(t['pos'], a['pos']) < 2 and 'Tafel' in t['name']]; w = -20
        else: A = [t for t in teile if t['name'] in namen.split() and math.hypot(t['pos'][0] - x, t['pos'][2] - z) < r and not (n == 'kletterwand' and t['name'] == 'Kante' and t['farbe'] != '#f5cd30') and not (n == 'balkon' and t['farbe'] == '#f5cd30')]
        O = [o for o in map(baue, A) if o]
        if fig: O += r15((fig[0], 0, fig[1]), w + 180 - 20, HAUT, BLAU, HOSE, 'stehen', '63690008')
        bpy.context.view_layer.update(); E = [o.matrix_world @ Vector(e) for o in O for e in o.bound_box]
        lo, hi = Vector([min(e[i] for e in E) for i in range(3)]), Vector([max(e[i] for e in E) for i in range(3)]); m = (lo + hi) / 2; d = (hi - lo).length * 1.75; q = math.radians(w)
        k = kamera(m + Vector((math.sin(q) * .92, -math.cos(q) * .92, .38)) * d, m, 33); print(n, len(A), lo, hi, d, m, k.location); bild(f'{ziel}/teil-{n}.png', 640, 480, 20)
else:
    n = int(was[-1]); neu(960, 540)
    for t in teile: baue(t, n == 1, n > 2)
    if n < 3: himmel('#ffffff', '#cfd6ea', .8)
    else: rbx_himmel(1.25)
    sonne((math.radians(40), math.radians(16), math.radians(22)), 3.3 if n > 2 else 1.6)
    if n > 3: r15((.6, 0, 30.5), 8, '#f5cd30', ORANGE, HOSE, 'rennen', '62234425'); r15((-7.5, 0, 25), -8, '#8a5a3c', BLAU, '#3f5f9a', 'rennen2', '376524487')
    k = kamera(R2B @ Vector((-1, 4.6, 41)), R2B @ Vector((2.8, 3.6, 22)), 102, .8, math.radians(-1.5))
    if n > 3: arme(k, (-.95, -1.0, -1.15), (.62, -.5, -1.9), HAUT, BLAU)
    bild(f'{ziel}/{was}.png', 960, 540, 16)
