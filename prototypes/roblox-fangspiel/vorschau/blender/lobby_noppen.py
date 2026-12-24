"""Lobby mit drei Toren (1 VS 1, 2 VS 2, 3 VS 3) im Noppen-Stil mit echten R15-Figuren.
python lobby_noppen.py <schrift.ttf> <ziel.png> <b> <h> <proben>   Alles in Roblox-Koordinaten: y oben, Kamera schaut nach -z."""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roblox import *
schrift, ziel, B, H, spp = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
s = leer(); s.render.resolution_x, s.render.resolution_y = B, H; random.seed(4)
CYAN, PINK, ORANGE, GELB, WEISS, WAND, DUNKEL, BODEN = '#04afec', '#ff66cc', '#ff8c1a', '#f5cd30', '#f2f3f3', '#8fa3dd', '#4d5a96', '#8c9cd0'
DU, MIKA, JONAS, LENA = ('#eab892', '63690008'), ('#8a5a3c', '376524487'), ('#f5cd30', '62234425'), ('#eab892', '451220849')
neon = lambda f, st=1.1, a=1.: mat(f, .4, 0, st, a)
class Ort:
    """Bezugspunkt mit Drehung um y"""
    def __init__(o, x, y, z, w=0): o.w, o.r, o.m = w, dreh(0, w), Matrix.Translation((x, y, z)) @ dreh(0, w)
    def block(o, p, g, f='', n='', m=None, r=None): return stein(o.m @ Vector(p), g, f, o.r @ (r or Matrix.Identity(4)), n, m=m)
    def figur(o, p, w, wer, hemd, pose): r15(tuple(o.m @ Vector(p)), 180 + o.w + w, wer[0], hemd, '#2b3350', pose, wer[1])
    def pfeil(o, p, g, m, flach=False, um=1):
        for q in (-1, 1): o.block((p[0] + (q * .72 * g if flach else 0), p[1] + (0 if flach else q * .72 * g), p[2]), (2.1 * g, .12, .75 * g) if flach else (.75 * g, 2.1 * g, .12), m=m, r=dreh(0, -q * 40, 0) if flach else dreh(0, 0, q * 40 * um))
stein((0, -.5, 0), (140, 1, 110), BODEN, noppen='t')
for i in range(-6, 7):   # Rückwand im Bogen
    a = i * 14; q = math.radians(a); o = Ort(40 * math.sin(q), 0, 4 - 40 * math.cos(q), -a)
    o.block((0, 6.5, 0), (10, 13, 2), WAND, 's'); o.block((0, 13.4, 0), (10.2, .7, 2.4), m=neon([ORANGE, PINK, CYAN][i % 3], 1)); o.block((5, 7.3, .4), (1.4, 14.6, 3), DUNKEL)
def tor(x, z, w, farbe, inhalt, plaetze, leute):
    o = Ort(x, 0, z, w)
    for q in (-1, 1): o.block((q * 5.7, 5, 0), (2, 10, 2.4), WEISS, 's'); o.block((q * 4.55, 5, .1), (.3, 10, 2.2), m=neon(farbe))
    o.block((0, 11, 0), (13.4, 2, 2.4), WEISS, 'st'); o.block((0, 9.85, .1), (9.4, .3, 2.2), m=neon(farbe)); o.block((0, 4.9, -.4), (9, 9.8, .3), m=neon(farbe, .55))
    for i in (-1, 0, 1):
        for q in (-1, 1): o.pfeil((q * 2.9 + i * 1.1, 6.6, -.15), .8, neon('#ffffff', .9), um=-q)
    o.block((0, 13.7, .2), (12, 3.4, 1.6), farbe); o.block((0, 13.7, 0), (12.6, 4, 1.4), WEISS)
    text(inhalt, 2.9, mat('#ffffff', .4, 0, 1.1), R2B @ o.m @ Matrix.Translation((0, 13.6, 1.06)), schrift, .08)
    o.block((0, .3, 5), (12, .6, 8), WEISS, 't')
    sp = max(2, plaetze // 2); ort = lambda i: ((i % sp - (sp - 1) / 2) * 3.5, .66, 5 if plaetze == 2 else 3.3 + 3.4 * (i // sp))
    for i in range(plaetze): p = ort(i); o.block((p[0], .62, p[2]), (2.8, .08, 2.8), m=mat((CYAN, ORANGE)[i % sp >= sp / 2], .4, 0, .6))
    for i, w2, wer, hemd, pose in leute: o.figur(ort(i), w2, wer, hemd, pose)
BL, OR = '#22b4f5', ORANGE
tor(-17, -13, 26, CYAN, '1 VS 1', 2, [(0, 12, DU, BL, 'stehen')])
tor(0, -19, 0, PINK, '2 VS 2', 4, [(2, 8, MIKA, BL, 'jubeln'), (3, -10, LENA, OR, 'stehen')])
tor(17, -13, -26, ORANGE, '3 VS 3', 6, [(4, 4, JONAS, OR, 'jubeln')])
def kiste(x, z, g, f, w, y=0):
    o = Ort(x, y + g / 2, z, w); o.block((0, 0, 0), (g,) * 3, f, 'ts'); d, k = g / 2, g * .09
    for a in (-d, d):
        for c in (-d, d): o.block((a, 0, c), (k, g + k, k), WEISS); o.block((0, a, c), (g - k, k * .99, k * .99), WEISS); o.block((a, c, 0), (k * .98, k * .98, g - k), WEISS)
kiste(-9.3, -19.5, 4, PINK, 12); kiste(-9.1, -19.6, 2.6, CYAN, 40, 4.2); kiste(9.4, -19.5, 4, CYAN, -14); kiste(9.3, -19.6, 2.6, ORANGE, -40, 4.2)
for tx, tz, f in ((-13, -6, CYAN), (0, -11, PINK), (13, -6, ORANGE)):   # Pfeilspuren zu den Toren
    w = math.degrees(math.atan2(-tx, 9 - tz))
    for i in range(5): t = .16 + i * .17; Ort(tx * t, .06, 9 + (tz - 9) * t, w).pfeil((0, 0, 0), 1., neon(f, 1.1), True)
r15((-20.5, 0, -1), 205, LENA[0], OR, '#2b3350', 'rennen', LENA[1]); r15((8, 0, -5.5), 20, MIKA[0], BL, '#3f5f9a', 'rennen2', MIKA[1])
for i, x in enumerate((-46, -27, -11, 10, 29, 47)):
    h, z = 21 + i % 2 * 4, abs(x) * .3 - 46; stein((x, h / 2, z), (1.4, h, 1.4), '#a0683c')
    for b in range(7):
        o = Ort(x, h, z, b * 51.4 + i * 13); o.block((0, .3, 2.6), (1.9, .4, 5.5), '#4bb84a', r=dreh(12)); o.block((0, -1.8, 6.3), (1.5, .35, 4), '#4bb84a', r=dreh(50))
for i in range(11):
    x, h = -100 + i * 20, 34 + i * 17 % 26; stein((x, h / 2, -95), (13, h, 10), (CYAN, WAND, PINK, GELB)[i % 4])
    for e in range(1, 9): stein((x, h * e / 9, -95), (13.3, 1, 10.3), WEISS)
rbx_himmel(1.15); sonne((math.radians(40), math.radians(-18), math.radians(-20)), 3)
kamera(R2B @ Vector((0, 7, 18)), R2B @ Vector((0, 6.4, -16)), 50); bild(ziel, B, H, spp)
