"""Packt die Kleidungsschichten (ks_*.png aus kleidung.py). python3 -I kleidung_packen.py <roh> <koepfe> <ziel> <tier>
Je Tier und Teil ein Bogen (b = Bewegung, p = gross), je Tier ein Bogen fuer die Koepfe, dazu k<tier>.json: teil -> je Bild [x,y,w,h,dx,dy] (dx,dy ab Ecke der Figurenzelle)."""
import sys, os, json
from PIL import Image
L, HK, O, t = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]); os.makedirs(O, exist_ok=True)
HUT = 'krone zylinder kappe partyhut doktorhut sonnenhut helm brille'.split(); HALS = 'schal fliege umhang'.split(); GROSSE = list(range(12, 18)) + list(range(21, 29)); M = {}
def bogen(T, name, q):
    """T: Liste (Bild, dx, dy); Zeilen fuellen, nach Hoehe sortiert."""
    W = max(256, int((sum((i.width + 2) * (i.height + 2) for i, _, _ in T) * 1.15) ** .5)); W = max(W, max(i.width for i, _, _ in T) + 2); x = y = h = 0; pos = {}
    for k in sorted(range(len(T)), key=lambda k: -T[k][0].height):
        i = T[k][0]
        if x + i.width + 1 > W: x = 0; y += h + 2; h = 0
        pos[k] = (x, y); x += i.width + 2; h = max(h, i.height)
    S = Image.new('RGBA', (W, y + h)); [S.paste(T[k][0], p) for k, p in pos.items()]; S.save(f'{O}/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=88)
    return [[*pos[k], T[k][0].width, T[k][0].height, round(T[k][1], 1), round(T[k][2], 1)] for k in range(len(T))]
def eng(f, ox, oy, s=1):
    im = Image.open(f).convert('RGBA'); b = im.getchannel('A').point(lambda a: 255 if a > 14 else 0).getbbox()
    if not b: return Image.new('RGBA', (1, 1)), 0, 0
    c = im.crop(b)
    if s != 1: c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    return c, (b[0] - ox) * s, (b[1] - oy) * s
for n in HUT + HALS:
    M['b_' + n] = bogen([eng(f'{L}/ks_{t}_b_{n}_{i:02d}.png', 54.5, 67) for i in range(68)], f'b{t}_{n}', 78)
    M['p_' + n] = bogen([eng(f'{L}/ks_{t}_p_{n}_{i:02d}.png', 65.5, 80.5) for i in GROSSE], f'p{t}_{n}', 82)
K = []
for n in HUT:
    for j, art in enumerate(('v', 's')):
        b = Image.open(f'{HK}/h{t}_{art}_normal.png').convert('RGBA').getbbox(); s = max(b[2] - b[0], b[3] - b[1]); ex, ey = b[0] - (s - b[2] + b[0]) // 2, b[1] - (s - b[3] + b[1]) // 2; K.append(eng(f'{L}/ks_{t}_h_{n}_{j:02d}.png', 120 + ex, 120 + ey, 224 / s))
r = bogen(K, f'h{t}', 84)
for i, n in enumerate(HUT): M['h_' + n] = r[2 * i:2 * i + 2]
json.dump(M, open(f'{O}/k{t}.json', 'w'), separators=(',', ':'))
