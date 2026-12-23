"""Alle Spielteile aus Papier. Animationen: name_00, name_01 ... werden danach zu Streifen zusammengesetzt (streifen.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from papier import *
FARBEN = ['rosa', 'blau', 'pfirsich', 'mint', 'lavendel']; FONT = os.environ.get('SCHRIFT', '')
R = math.radians

def stamm(L=4.6, w=1.55):
    n = 7; P = []
    for x in (-L / 2 + .16, -L / 6, L / 6, L / 2 - .16):
        for i in range(n): a = i * math.tau / n + (.2 if abs(x) < 1 else 0); q = w / 2 * (1 if abs(x) > 1 else .95 + .05 * (i % 2)); P.append((x, math.cos(a) * q, math.sin(a) * q * .8))
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(3) for i in range(n)]; F += [tuple(range(n - 1, -1, -1)), tuple(range(3 * n, 4 * n))]
    netz('stamm', P, F, 'holz', .12, seed=3)
    for s in (-1, 1): roehre((s * (L / 2 - .2), 0, 0), (s * L / 2, 0, 0), w / 2 * .96, w / 2 * .8, 'holzhell', 9)
    for x, y in ((-1.1, .2), (.5, -.28), (1.3, .3)): block(x, y, .55, .7, .1, .1, 'karton', .03, False)
def strasse():
    if will('pa_stamm'): szene(280, 104, 4.7); stamm(); bild('pa_stamm')

# ---- Inseln: Sechsecke, leicht von vorn, damit man die Dicke sieht
def inseln():
    for i, f in enumerate(('rosa', 'pfirsich', 'mint', 'lavendel', 'blau', 'gelb', 'creme')):
        if not will(f'pa_insel_{i}'): continue
        szene(232, 280, 2.3, True, 24); bpy.context.scene.camera.location.y += .1; q = 1 / math.cos(R(24)); prisma(vieleck(6, 1.14, R(30), 1, q), -.02, .2, 'creme', .05); prisma(vieleck(6, 1.06, R(30), 1, q), .1, .52, f, .12, .1); bild(f'pa_insel_{i}')

# ---- Drehende Sammelteile (8 Bilder fuer eine halbe Drehung: Vorder- und Rueckseite sind gleich)
def muenze():
    for k in range(8):
        szene(112, 112, 2.24); e = leer(); a = prisma(vieleck(10, 1.05, R(18)), -.14, .28, 'gold', .12, eltern=e)
        for s in (1, -1): x = prisma(vieleck(10, .74, R(18)), .12, .06, 'gelb', .04, eltern=e); y = stern(.2, .52, .23, 'pfirsich', .12, eltern=e); x.scale.z = y.scale.z = s
        e.rotation_euler = (0, R(k * 22.5), 0); bild(f'pa_muenze_{k:02d}')
def sternchen():
    for k in range(8): szene(128, 128, 2.3); e = leer(); stern(0, 1.1, .52, 'gelb', .36, eltern=e); e.rotation_euler = (0, R(k * 22.5), 0); bild(f'pa_stern_{k:02d}')
def krone():
    szene(150, 120, 2.5, False); n = 10; P, F = [], []
    for i in range(n): a = i * math.tau / n; P += [(math.cos(a) * .95, math.sin(a) * .95, -.7), (math.cos(a) * 1.05, math.sin(a) * 1.05, -.1), (math.cos(a) * (1.18 if i % 2 else 1.05), math.sin(a) * (1.18 if i % 2 else 1.05), .75 if i % 2 else 0)]
    for i in range(n): j = (i + 1) % n; F += [(i * 3, j * 3, j * 3 + 1, i * 3 + 1), (i * 3 + 1, j * 3 + 1, j * 3 + 2, i * 3 + 2)]
    netz('krone', P, F, 'gold', .12); [kugel(math.cos(i * math.tau / n) * 1.18, math.sin(i * math.tau / n) * 1.18, .8, .14, 'koralle', 1) for i in range(1, n, 2)]; roehre((0, 0, -.72), (0, 0, -.5), 1.02, 1.04, 'gelb', 10); bild('pa_krone')

# ---- Papier-Knall: Zacken fliegen auseinander
def knall():
    for k in range(8):
        t = (k + .6) / 8; szene(200, 200, 4.4); rnd = random.Random(5); g = 1 - (1 - t) ** 3; sch = max(0, 1 - max(0, t - .45) / .55)
        if t < .75: s = (.5 + 1.25 * g) * min(1, (.8 - t) * 4); stern(0, s, s * .55, 'pfirsich', .3, 9, .2 + t); stern(.35, s * .66, s * .36, 'gelb', .25, 8, .5 - t); stern(.65, s * .32, s * .2, 'creme', .15, 7)
        for i in range(16):
            a = i * math.tau / 16 + rnd.random() * .3; d = (.5 + rnd.random() * .5) * 2.0 * g; z = (.2 + rnd.random() * .16) * sch
            if z < .03: continue
            o = netz('fetzen', [(-z, -z * .7, 0), (z, -z * .8, .05), (z * .2, z, 0), (0, 0, z * .5)], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (2, 1, 0)], ('rosa', 'mint', 'himmel', 'gelb', 'lavendel', 'koralle')[i % 6]); o.location = (math.cos(a) * d, math.sin(a) * d, 1); o.rotation_euler = (rnd.random() * 6 + t * 7, rnd.random() * 6, a + t * 5)
        bild(f'pa_knall_{k:02d}')

# ---- Minigolf
def golf():
    if will('pa_puffer'): szene(150, 150, 2.3); prisma(vieleck(12, 1.05), 0, .35, 'rosa', .14); prisma(vieleck(12, .74), .3, .3, 'creme', .12); stern(.68, .52, .25, 'gelb', .14); bild('pa_puffer')
    if will('pa_fluegel'): szene(220, 64, 3.0); prisma([(-1.45, -.08), (1.4, -.34), (1.4, .34), (-1.45, .08)], 0, .2, 'creme', .06, .06); prisma([(.55, -.28), (1.1, -.33), (1.1, .33), (.55, .28)], .16, .1, 'koralle', .03); bild('pa_fluegel')
    for i, f in enumerate(('lavendel', 'rosa')):
        if will(f'pa_rohr_{i}'): szene(150, 150, 2.3); prisma(vieleck(10, 1.05), 0, .5, f, .2); prisma(vieleck(10, .7), .42, .12, 'nacht', .03); bild(f'pa_rohr_{i}')

# ---- Tuer: Blick von oben auf ein Tuerblatt (Hochformat), Farbe wie im Spiel
def tueren():
    for i, f in enumerate(('rosa', 'blau', 'gelb', 'mint', 'lavendel')):
        if will(f'pa_tuer_{i}'): szene(76, 200, 1.0); block(0, 0, 0, .9, 2.55, .5, f, .14); block(0, .62, .5, .5, .8, .1, 'creme', .05); block(0, -.28, .5, .5, .62, .1, 'creme', .05); kugel(.12, -.92, .62, .13, 'gold', 1); bild(f'pa_tuer_{i}')
    if will('pa_wand'): szene(76, 128, 1.0); block(0, 0, 0, .96, 1.64, .7, 'karton', .16); bild('pa_wand')

# ---- Keks, Karte, Pokal
def rest():
    if will('pa_teller'): szene(420, 420, 2.3); prisma(vieleck(20, 1.1), 0, .16, 'himmel', .07); prisma(vieleck(20, .98), .13, .03, 'creme', .02, seed=5); bild('pa_teller')
    if will('pa_keks'):
        szene(400, 400, 2.06); p = [(math.cos(i * math.tau / 30) * (.97 + .03 * (i % 2)), math.sin(i * math.tau / 30) * (.97 + .03 * (i % 2))) for i in range(30)]; prisma(p, 0, .24, '#E0A765', .1); prisma(vieleck(30, .84), .23, .02, '#EDBE82', .012, spitze=.05, seed=9, streu=.02); bild('pa_keks')
    if will('pa_nadel'): szene(150, 150, 3.0); roehre((-1.25, -1.25, 0), (.35, .35, 0), .02, .1, 'grau', 6); roehre((.3, .3, 0), (1.2, 1.2, 0), .2, .27, 'rosa', 7); roehre((.22, .22, 0), (.38, .38, 0), .25, .25, 'gelb', 7); bild('pa_nadel')
    if will('pa_karte') and FONT:
        szene(260, 300, 2.6); block(0, 0, 0, 2.5, 2.9, .2, 'lavendel', .16, False); prisma([(0, -1.2), (1.0, 0), (0, 1.2), (-1.0, 0)], .2, .1, '#CDB9F2', .05, .12)
        for x, y in ((-1, 1.2), (1, 1.2), (-1, -1.2), (1, -1.2)): o = stern(0, .15, .07, 'creme', .06); o.location = (x, y, .24)
        text('?', 1.5, .08, 'tinte', FONT, streu=.02).location.z = .5; bild('pa_karte')
    for k in range(8):
        if not will('pa_pokal'): break
        szene(374, 440, 2.7, False, samples=30); s = bpy.context.scene; s.camera.location.z = .15; e = leer(); prof = [(.62, -1.3), (.62, -1.05), (.2, -.9), (.16, -.45), (.62, -.1), (.86, .55), (.95, 1.2), (.78, 1.2), (.6, .4)]; n = 8; P, F = [], []
        for r, z in prof: P += [(math.cos(i * math.tau / n) * r, math.sin(i * math.tau / n) * r, z) for i in range(n)]
        F = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(prof) - 1) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range((len(prof) - 1) * n, len(prof) * n))]; netz('pokal', P, F, 'gold', .1, e, 2)
        for s in (-1, 1): roehre((s * .8, 0, .95), (s * 1.28, 0, .75), .09, .09, 'gelb', 6, eltern=e); roehre((s * 1.28, 0, .78), (s * 1.12, 0, .22), .09, .09, 'gelb', 6, eltern=e); roehre((s * 1.12, 0, .24), (s * .7, 0, .05), .09, .08, 'gelb', 6, eltern=e)
        e.rotation_euler = (0, 0, R(math.sin(k * math.tau / 8) * 32)); q = stern(0, .34, .16, 'creme', .1, eltern=e); q.rotation_euler = (R(90), 0, 0); q.location = (0, -.86, .6); bild(f'pa_pokal_{k:02d}')

# ---- Logo-Ziffern: Kachel faltet sich auf, dann steht die Ziffer. Letztes Bild gross als Standbild.
def ziffern():
    if not FONT: return
    N = 9
    for z, f in (('1', 'rosa'), ('2', 'gelb'), ('3', 'mint'), ('4', 'lavendel')):
        for k in range(N + 1):
            fertig = k == N; nm = f'pa_ziffer_{z}' if fertig else f'pa_falt{z}_{k:02d}'
            if not will(nm): continue
            t = min(1, k / (N - 1)); w = 1 - (1 - t) ** 2; B, H = 1.3, 1.62; szene(320 if fertig else 180, 384 if fertig else 216, 3.0, samples=64 if fertig else 28)
            block(0, 0, 0, 2 * B * .98, 2 * H * .5, .16, f, .1, False)                      # Mitte
            for s in (-1, 1):                                                              # obere/untere Klappe dreht um die Faltkante
                e = leer(); e.location = (0, s * H * .5, .12); q = netz('klappe', [(-B * .98, 0, -.08), (B * .98, 0, -.08), (B * .98, s * H * .36, -.08), (B * .74, s * H * .5, -.08), (-B * .74, s * H * .5, -.08), (-B * .98, s * H * .36, -.08), (-B * .98, 0, .06), (B * .98, 0, .06), (B * .95, s * H * .34, .06), (B * .72, s * H * .46, .06), (-B * .72, s * H * .46, .06), (-B * .95, s * H * .34, .06)], [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], f, .08, e, 4 + s); e.rotation_euler = (R(s * 172 * max(0, 1 - w * 1.25)), 0, 0)
            if w > .8:                                                                     # umgeknickte Ecke wie bei echtem Papier
                netz('ecke', [(B * .5, H * .97, .3), (B * .96, H * .62, .3), (B * .52, H * .64, .42)], [(0, 1, 2), (2, 1, 0)], 'creme', .02)
            p = max(0, min(1, (t - .45) / .55))
            if p > 0: o = text(z, 2.75, .13, 'tinte', FONT, seed=8, streu=.02); o.location.z = .35 + .1; q = p * (1.0 + .35 * math.sin(p * math.pi)); o.scale = (q, q, q); o.rotation_euler = (0, 0, R((1 - p) * -40))
            bild(nm)
for f in (strasse, inseln, golf, tueren, rest, ziffern): f()
if will('pa_muenze'): muenze()
if will('pa_stern'): sternchen()
if will('pa_krone'): krone()
if will('pa_knall'): knall()
