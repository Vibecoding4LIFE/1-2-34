"""Vorschaubilder der umgebauten Map: python szene.py <bild> <teile.json> <schrift> <ziel.png> <b> <h> <proben>
bild: start | map | laufen | sliden | festhalten | klettern | unten"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roblox import *
was, pfad, schrift, ziel, B, H, spp = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], *map(int, sys.argv[5:8])
s = leer(); s.render.resolution_x, s.render.resolution_y = B, H; random.seed(3)
PINK, CYAN, GELB, ORANGE, GRUEN, BLAU, WEISS, DUNKEL = '#ff66cc', '#04afec', '#f5cd30', '#ff8c1a', '#4bd15a', '#0d69ac', '#f2f3f3', '#4d5a96'
HAUT, HEMD = '#eab892', '#22b4f5'

# ---------- Map: gleiche Anordnung wie die erste Map, aus Roblox-Blöcken mit Noppen ----------
WEG = {'Gitter', 'Strebe', 'Fan', 'Eckpfeiler', 'Fuge', 'TunnelKante', 'SlideKante', 'Strahl', 'Scheinwerfer', 'Hochhaus', 'Fensterband', 'VIP', 'VIPDach', 'Sockel', 'Rand', 'Umland'}
STIL = {'Boden': ('#8c9cd0', 't'), 'Insel': ('#c3cef0', 't'), 'Wand': ('#8fa3dd', 's'), 'Block': (DUNKEL, 'ts'), 'Stufe': ('#7488c9', ''), 'Balkon': ('#8fa3dd', 'ts'), 'Bau': ('#8fa3dd', 'ts'),
        'BauTurm': (DUNKEL, 's'), 'Rampe': ('#aab8dc', ''), 'Mauer': (WEISS, 's'), 'Pfosten': ('#c7cfe6', ''), 'Dach': ('#33406e', ''), 'Stuetze': (WEISS, ''), 'Gitterplattform': ('#c7cfe6', 't'),
        'Bruestung': (WEISS, 's'), 'SlideTor': (CYAN, 's'), 'Fass': ('#e8372b', ''), 'Kante': (WEISS, ''), 'Stamm': ('#a0683c', ''), 'Blatt': ('#4bb84a', ''), 'Traverse': (WEISS, '')}
def innen(p): return abs(p[0]) < 76 and abs(p[2]) < 76
W3 = lambda r: Matrix(((*r[0:3], 0), (*r[3:6], 0), (*r[6:9], 0), (0, 0, 0, 1)))
zyl = {}
teile = json.load(open(pfad))
# Auf dem Startbild steht links das Logo: dort kein Schild
weg = [t['pos'] for t in teile if was == 'start' and t.get('text') == '3 VS 3']
for t in teile:
    if any(math.dist(t['pos'], q) < 3 for q in weg): continue
    n, p, g, r = t['name'], t['pos'], t['size'], W3(t['r'])
    if t['transp'] == 1 or n in WEG: continue
    if n == 'Mauer' and p[0] in (-14, 28): continue           # werden zu Kletterwänden
    if n == 'Pfosten' and (abs(p[0] + 14) < 1 and abs(p[2] + 16) < 6 or abs(p[0] - 28) < 1 and abs(p[2] - 14) < 7): continue
    if n == 'Stufe' and abs(p[0] + 26) < 1: continue
    if n in ('Fass', 'FassRing') and abs(p[0] - 11) < 1 and p[2] < 3: continue
    if n == 'Kante': g = [v * random.uniform(1.002, 1.03) for v in g]   # sonst liegen Kanten genau aufeinander
    if n == 'Kiste':
        f = {'#ff6fe6': PINK, '#54d4ff': CYAN}.get(t['farbe'], '#e4e9fb'); stein(p, g, f, r, 'ts')
    elif t.get('form'):
        f = STIL.get(n, (t['farbe'],))[0]
        bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=32); o = bpy.context.object; o.data.materials.append(mat(f, .5, .05))
        o.matrix_world = R2B @ Matrix.Translation(p) @ r @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((g[1], g[2], g[0], 1)); fase(o, .02, 2)
    elif t['material'] == 'Neon':
        stein(p, g, '', r, m=mat(t['farbe'], .4, 0, 1.0, 1 - t['transp']))
    else:
        f, nop = STIL.get(n, (t['farbe'], '')); o = stein(p, g, f, r, nop, t['klasse'] == 'WedgePart')
        if t.get('text'): text(t['text'], g[1] * .5, mat('#ffffff', .5, 0, 1.), R2B @ Matrix.Translation(p) @ r @ Matrix.Translation((0, 0, -.45)) @ Matrix.Rotation(math.pi, 4, 'Y'), schrift)

def pfeil(p, r, farbe, g=1., leucht=.9):
    """Pfeil flach auf einer Fläche, zeigt in lokaler +y-Richtung."""
    q = [(-1.1, -.5), (0, .4), (1.1, -.5), (1.1, .3), (0, 1.2), (-1.1, .3)]
    cu = form([(a * g, b * g) for a, b in q], .05, mat(farbe, .4, 0, leucht), rund=.01); cu.matrix_world = R2B @ Matrix.Translation(p) @ r
def rutsche(x, z, yaw, breite, lang, hoch):
    """Zum Runtersliden: glatte blaue Rampe mit Pfeilen. (x,z) = unten, yaw = Richtung nach oben."""
    r = dreh(0, yaw); mitte = r @ Vector((0, hoch / 2, lang / 2)); stein((x + mitte.x, hoch / 2, z + mitte.z), (breite, hoch, lang), CYAN, r, '', True, mat('#25c5ff', .12, .8))
    nei = math.degrees(math.atan2(hoch, lang))
    for sx in (-1, 1):
        o = r @ Matrix.Translation((sx * (breite / 2 + .3), hoch / 2 + .25, lang / 2)); stein((x + o.translation.x, o.translation.y, z + o.translation.z), (.6, hoch + .5, lang), WEISS, r, '', True)
    for i in range(3):
        v = r @ Vector((0, hoch * (.25 + i * .25) + .06, lang * (.25 + i * .25))); pfeil((x + v.x, v.y, z + v.z), r @ dreh(90 - nei, 0, 0) @ dreh(0, 0, 0), WEISS, 1.1)
def kletterwand(x, z, breite, yaw=0, hoch=14, tief=3):
    """Zu hoch zum Springen: mit zweimal Leertaste hochlaufen. Gelbe Kante zum Festhalten, Pfeile nach oben."""
    r = dreh(0, yaw); stein((x, hoch / 2, z), (breite, hoch, tief), '#8a6ff0', r, 's'); stein((x, hoch + .35, z), (breite + .5, .9, tief + .5), GELB, r, 't')
    for sz in (-1, 1):
        for i in range(3):
            v = r @ Vector((0, 3.2 + i * 3.3, sz * (tief / 2 + .06))); pfeil((x + v.x, v.y, z + v.z), r @ dreh(0, 180 if sz < 0 else 0, 0), GELB, 1.25)
rutsche(-14.5, 5, -90, 7, 14.5, 8.5)
kletterwand(-14, -17, 10, 90); kletterwand(28, 14, 12, 90); kletterwand(-20, 44, 13, 60); kletterwand(19, -53, 14, 0)
# Hoher Turm hinter der Kletterwand rechts, mit Rutsche zurück
stein((38, 11.2, -24), (11, 5, 9), PINK, None, 'ts')
# Slide-Kanten: blau = hier durchrutschen
for p, g in (((38, 3.65, -10), (9, .35, 1.8)), ((-28.8, 3.75, 17.5), (.4, .5, 7)), ((-51.2, 3.75, 17.5), (.4, .5, 7))): stein(p, g, '', m=mat(CYAN, .4, 0, 1.3))
# Flacher Balken in der Mitte: drunter durchsliden
stein((13.4, 6.6, 6), (9.4, 6, 4), WEISS, None, 'ts'); stein((13.4, 3.55, 6), (9.5, .3, 4.1), '', m=mat(CYAN, .4, 0, 1.3)); stein((18.6, 4.8, 6), (1.2, 9.6, 4.4), '#7f8ec4', None, 's')

# Zuschauer: echte R15-Figuren
def vorlage(farbe, haut, pose):
    os_ = r15((0, 0, 0), 0, haut, farbe, random.choice(['#2b3350', '#5a4a3a', '#3f5f9a']), pose, boden=False)
    for o in bpy.data.objects: o.select_set(False)
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]; bpy.context.view_layer.update(); bpy.ops.object.join(); o = bpy.context.object
    o.data.transform(R2B.inverted() @ o.matrix_world); o.hide_render = True; return o.data
fans = [vorlage(f, h, p) for f, h, p in (('#e8372b', HAUT, 'jubeln'), (GELB, '#8a5a3c', 'jubeln'), (GRUEN, HAUT, 'stehen'), (CYAN, '#f5cd30', 'jubeln'), ('#8a6ff0', '#b97a52', 'jubeln'), (PINK, HAUT, 'stehen'), (ORANGE, '#f5cd30', 'jubeln'))]
SEITE = 2 * 78 * math.tan(math.radians(22.5))
for k in range(8):
    r = dreh(0, k * 45)
    for st in range(3):
        n = 8 + st
        for i in range(n):
            if random.random() < .15: continue
            v = r @ Vector(((i - (n - 1) / 2) * ((SEITE + 2 + st * 5) / (n + 1)), 17 + st * 4, 86 + st * 7))
            o = bpy.data.objects.new('fan', random.choice(fans)); s.collection.objects.link(o); o.matrix_world = R2B @ Matrix.Translation(v) @ r
# Klassische Blockhäuser hinter dem Stadion
for i in range(14):
    w = i * 25.7; v = dreh(0, w) @ Vector((0, 0, 215 + (i % 3) * 25)); h = 90 + (i * 37) % 60; stein((v.x, h / 2, v.z), (38, h, 30), [CYAN, '#8fa3dd', PINK, GELB][i % 4], dreh(0, w))
    for e in range(1, 8): stein((v.x, h * e / 8, v.z), (38.6, 2.6, 30.6), WEISS, dreh(0, w))
stein((0, -3, 0), (900, 1, 900), '#4bb84a')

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
    stein((-10.8, 5, 29), (3, 10, 20), PINK, None, 'ts'); stein((-10.8, 10.3, 29), (3.5, .7, 20.5), WEISS)
    arme(k, imbild(k, (-8.95, 4.3, 33.6)), (1.0, -1.15, -1.3), HAUT, HEMD)
elif was == 'klettern':
    laeufer((20.6, 14.8, -53), 170, 'jubeln'); k = sicht((17.8, 8.2, -46.6), (18.3, 12.6, -51.6), 96, 2)
    arme(k, imbild(k, (15.9, 9.2, -50.9)), imbild(k, (18.9, 11.6, -50.9)), HAUT, HEMD)
elif was == 'unten':
    k = sicht((-4, 4.6, 45), (-3.4, 0, 42.2), 86, 0); arme(k, (-.85, -.75, -1.5), (.85, -.55, -1.75), HAUT, HEMD)
bild(ziel, B, H, spp)
