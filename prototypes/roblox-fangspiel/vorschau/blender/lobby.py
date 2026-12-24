"""Lobby-Halle mit drei begehbaren Toren: 1 VS 1, 2 VS 2, 3 VS 3."""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werk import *
schrift, ziel, w, h, spp = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
s = leer(); s.render.resolution_x, s.render.resolution_y = w, h
random.seed(4)
ORANGE, CYAN, PINK, GRUEN, GELB = '#ff8a1f', '#22c8f5', '#ff5fd2', '#2fd65b', '#ffc91f'
boden, hell, wand, dunkel = mat('#4a63b8', .4, .2), mat('#5b78d6', .4, .2), mat('#93a6e6', .7), mat('#2b3350', .6)

for x in range(-8, 9):
    for y in range(-4, 8):
        kasten((5.9, 5.9, .4), (x * 6, y * 6, -.2), hell if (x + y) % 2 else boden, .06)
# Rückwand im Bogen, darüber offener Himmel
for i in range(-6, 7):
    a = math.radians(i * 14); r = 40
    p = (r * math.sin(a), r * math.cos(a) - 4)
    kasten((10, 2, 13), (*p, 6.5), wand, .15, (0, 0, -a))
    kasten((10.2, 2.4, .7), (*p, 13.2), mat([ORANGE, PINK, CYAN][i % 3], .4, 0, 1.3), .1, (0, 0, -a))
    kasten((1.4, 3, 15), (r * math.sin(a + .122), r * math.cos(a + .122) - 4, 7.5), dunkel, .15, (0, 0, -a))

def tor(x, y, dreh, farbe, inhalt, spieler, plaetze):
    e = bpy.data.objects.new('tor', None); s.collection.objects.link(e); e.location = (x, y, 0); e.rotation_euler = (0, 0, dreh)
    form(rrect(12.5, 12.5, 2.2, 0, 6.2), 1.8, mat('#e9eefc', .45, .3), rund=.25, loecher=(rrect(9.3, 9.2, 1.4, 0, 4.9),), eltern=e)
    form(rrect(9.9, 9.8, 1.6, 0, 4.9), 2.1, mat(farbe, .4, 0, 1.6), rund=.1, loecher=(rrect(9.3, 9.2, 1.4, 0, 4.9),), eltern=e)
    form(rrect(9.3, 9.2, 1.4, 0, 4.9), .1, mat(farbe, .4, 0, .75, .72), (0, .5, 0), .02, eltern=e)
    for i in range(3):   # Pfeile wie an der Absperrung der Arena
        for sx in (-1, 1): form([(-.9, 0), (-.3, 0), (.5, 1.1), (-.3, 2.2), (-.9, 2.2), (-.1, 1.1)] if sx > 0 else [(.9, 0), (.3, 0), (-.5, 1.1), (.3, 2.2), (.9, 2.2), (.1, 1.1)], .1, mat('#ffffff', .4, 0, 1.2, .8), (sx * (-3.3 + i * 1.3), .3, 3.6), .02, eltern=e)
    kasten((11, 1.6, 3.2), (0, -.4, 13.2), dunkel, .4, eltern=e)
    text(inhalt, 2.7, mat('#ffffff', .4, 0, 1.4), Matrix.Translation((0, -1.35, 13.15)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), schrift, .1, e)
    # Plattform mit Stellplätzen
    form(rrect(11, 7, 1.2), .5, mat('#e9eefc', .4, .3), (0, -5, .1), .12, (-math.pi / 2, 0, 0), eltern=e)
    spalten = max(2, plaetze // 2)
    reihen = 1 if plaetze == 2 else 2
    ort = lambda i: ((i % spalten - (spalten - 1) / 2) * 3.4, -5 if reihen == 1 else -3.4 - 3.1 * (i // spalten))
    for i in range(plaetze):
        px, py = ort(i)
        form(kreis(1.45), .1, mat(farbe, .4, 0, 1.3), (px, py, .45), .03, (-math.pi / 2, 0, 0), eltern=e)
        form(kreis(1.15), .1, mat('#ffffff', .4), (px, py, .5), .03, (-math.pi / 2, 0, 0), eltern=e)
    for i, (hemd, haar, haut, pose) in enumerate(spieler):
        f = figur((*ort(i), .6), 0, haut, hemd, random.choice(['#2b3350', '#3b4a7a', '#4a3a6a']), pose, haar); f.parent = e
tor(-17, 15, math.radians(26), CYAN, '1 VS 1', [('#ffc91f', '#5a2d14', '#f0b48a', 'stehen')], 2)
tor(0, 21, 0, PINK, '2 VS 2', [('#22b4f5', '#e8c14a', '#f3c3a0', 'jubeln'), ('#ff7a1a', '#2a2330', '#b97a52', 'stehen')], 4)
tor(17, 15, math.radians(-26), ORANGE, '3 VS 3', [('#2fd65b', '#7a2f1a', '#8a5a3c', 'jubeln')], 6)

def kiste(x, y, g, farbe, dreh, z=0):
    e = bpy.data.objects.new('kiste', None); s.collection.objects.link(e); e.location = (x, y, z + g / 2); e.rotation_euler = (0, 0, dreh)
    kasten((g * .94,) * 3, (0, 0, 0), mat(farbe, .4, 0, .9), eltern=e); r = mat('#dfe5f5', .4, .3); d, b = g / 2, g * .11
    for a in (-d, d):
        for c in (-d, d):
            kasten((g + b, b, b), (0, a, c), r, .06, eltern=e); kasten((b, g + b, b), (a, 0, c), r, .06, eltern=e); kasten((b, b, g + b), (a, c, 0), r, .06, eltern=e)
    for q in range(4):
        t = q * math.pi / 2; kasten((g * 1.34, b * .5, b), (d * math.sin(t), -d * math.cos(t), 0), r, .04, (0, math.pi / 4, t), eltern=e)
kiste(-9.2, 21, 3.6, PINK, .3); kiste(-9, 21.2, 2.4, CYAN, .7, 3.6); kiste(9.4, 21, 3.6, CYAN, -.3); kiste(9.2, 21, 2.4, ORANGE, -.8, 3.6)
# Leuchtende Pfeilspuren zu den Toren
for tx, ty, f in ((-15, 9.5, CYAN), (0, 14, PINK), (15, 9.5, ORANGE)):
    a = math.atan2(-tx, ty + 9)
    for i in range(5):
        t = .2 + i * .15
        form([(-1.2, -.7), (0, .5), (1.2, -.7), (1.2, .1), (0, 1.3), (-1.2, .1)], .04, mat(f, .4, 0, 1.4), (tx * t, -9 + (ty + 9) * t, .04), .02, (-math.pi / 2, 0, a))
figur((-21.5, 3, 0), math.radians(40), '#f0b48a', '#ff5fd2', '#2b3350', 'stehen', '#2a2330')
figur((7.4, 9.5, 0), math.radians(160), '#8a5a3c', '#22b4f5', '#3b4a7a', 'rennen', '#e8c14a')
# Palmen und Hochhäuser hinter der Wand
for i, x in enumerate((-46, -27, -11, 10, 29, 47)):
    hoch, y = 21 + (i % 2) * 4, 46 - abs(x) * .3
    kasten((1.3, 1.3, hoch), (x, y, hoch / 2), mat('#a5764a', .8), .1)
    for b in range(8):
        t = b * math.tau / 8 + i
        for d, z, n, l in ((2.6, .3, .2, 5.5), (6.3, -1.6, .85, 4.2)):
            kasten((1.9, l, .35), (x + d * math.sin(t), y + d * math.cos(t), hoch + z), mat('#34c759', .7), .08, (-n, 0, -t))
for i in range(11):
    x = -100 + i * 20; hoch = 34 + (i * 17) % 26
    kasten((13, 10, hoch), (x, 95, hoch / 2), mat('#8fc6f5' if i % 2 else '#6fb1ea', .6), .2)
    for e in range(1, 9): kasten((13.3, 10.3, 1), (x, 95, hoch * e / 9), mat('#e6f4ff', .5))
himmel('#1f8ff5', '#aee2ff', .85)
sonne((math.radians(38), math.radians(-22), math.radians(-20)), 3.0)
flaeche((0, -12, 22), (0, 14, 3), 5200, 14)
kamera((0, -18.5, 7.4), (0, 16, 6.9), 52)
bild(ziel, w, h, spp)
