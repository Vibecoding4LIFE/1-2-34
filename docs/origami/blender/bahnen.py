"""Gefaltetes Papier fuer die Uebergaenge (src/ui/folds.ts): blender -b --factory-startup -P bahnen.py -t 1 -- <ordner> <farbe>
Ein grosser, ruhiger Bogen mit den Knicken einer aufgefalteten Origami-Arbeit, flach beleuchtet. 1440 x 720."""
import sys, os, math, random, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import faltwerk as W
from faltwerk import leer, netz, aufnahme
A = sys.argv[sys.argv.index('--') + 1:]
FARBEN = dict(rosa='#F285A8', gelb='#FFD95E', mint='#A8E6BC', lila='#B79BEA', blau='#A6DAF7', pfirsich='#FFB46E')
n = A[1]; rnd = random.Random(sorted(FARBEN).index(n) + 5); leer(); X, Z = 4, 2
P, F, ix = [], [], {}
def pt(x, z, h):
    k = (round(x, 3), round(z, 3))
    if k not in ix: ix[k] = len(P); P.append((x + (0 if x in (-1, X + 1) else rnd.uniform(-.09, .09)), -h - rnd.uniform(0, .03), z + rnd.uniform(-.09, .09)))
    return ix[k]
# Knickmuster: Quadrate mit Kreuzfalten, Berge und Taeler wechseln
for i in range(-1, X + 1):
    for j in range(-1, Z + 1):
        a, b, c, d = pt(i, j, 0), pt(i + 1, j, 0), pt(i + 1, j + 1, 0), pt(i, j + 1, 0); m = pt(i + .5, j + .5, .05 if (i + j) % 2 else -.035)
        F += [(a, b, m), (b, c, m), (c, d, m), (d, a, m)]
netz(P, F, FARBEN[n], kante=.0035, winkel=2, streu=.02)
bild, W.bild = W.bild, lambda *_: None; aufnahme('x', 0, 0, samples=int(os.environ.get('PROBEN', 10))); s = bpy.context.scene
s.render.resolution_x, s.render.resolution_y = 1440, 720; s.camera.location = (X / 2, -20, Z / 2); s.camera.data.ortho_scale = X; s.render.film_transparent = False; bild('papier_' + n)
