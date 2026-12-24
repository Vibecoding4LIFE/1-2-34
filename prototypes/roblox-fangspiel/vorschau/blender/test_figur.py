import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roblox import *
s = leer(); s.render.resolution_x, s.render.resolution_y = 1400, 520
stein((0, -.5, 0), (60, 1, 40), '#5fa8e8', noppen='t')
F = [('stehen', '63690008'), ('rennen', '376524487'), ('greifen', '451220849'), ('sliden', '376548738'), ('klettern', '62234425'), ('jubeln', '48474313')]
for i, (p, h) in enumerate(F): r15((-12.5 + i * 5, 0, 0), 155 if p != 'klettern' else 30, '#eab892', ['#22b4f5', '#ff7a1a', '#ff5fd2'][i % 3], '#2b3350', p, h)
rbx_himmel(1.); sonne((math.radians(40), math.radians(15), math.radians(-25)), 3)
kamera((0, -19, 6), (0, 0, 2.6), 24); bild(sys.argv[1], 1400, 520, 16)
