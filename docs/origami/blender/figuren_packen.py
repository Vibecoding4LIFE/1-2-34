"""Packt die Figuren (figuren.py). FIGUREN_RAND=<ordner>: dort liegen angeschnittene Bilder noch einmal mit RAND px Rand (figuren.py RAND=60 EINZELN=...).
Jedes Bewegungsbild wird eng beschnitten; b<tier>.json / p<tier>.json: je Bild [x,y,w,h,dx,dy] (dx,dy ab Ecke der Figurenzelle). python3 -I figuren_packen.py <roh> <ziel>. b = alle Bewegungen, p = gross (stehen, jubeln), k/s = Koepfe, g = ganze Figur."""
import sys, os
from PIL import Image
L, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True); GROSSE = list(range(12, 18)) + list(range(21, 29))
def sp(im, p, q): im.save(p, 'WEBP', quality=q, method=6, alpha_quality=90, use_sharp_yuv=True)
def bogen(F, spalten): w, h = F[0].size; S = Image.new('RGBA', (w * spalten, h * -(-len(F) // spalten))); [S.paste(f, (i % spalten * w, i // spalten * h)) for i, f in enumerate(F)]; return S
def eng(im, b): s = max(b[2] - b[0], b[3] - b[1]); Q = Image.new('RGBA', (s, s)); Q.paste(im.crop(b), ((s - b[2] + b[0]) // 2, (s - b[3] + b[1]) // 2)); return Q.resize((224, 224), Image.LANCZOS)
auf = lambda n: Image.open(f'{L}/{n}.png').convert('RGBA')
WAS = os.environ.get('WAS', 'bpk')
MIT = os.environ.get('FIGUREN_RAND', '')
def eng2(n):
    r = 0; f = f'{MIT}/{n}.png'
    if MIT and os.path.exists(f): im = Image.open(f).convert('RGBA'); r = (im.width - auf(n).width) // 2
    else: im = auf(n)
    b = im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox(); return im.crop(b), b[0] - r, b[1] - r
def dicht(T, pfad, q):
    """T: Liste (Bild, dx, dy); Zeilen fuellen, nach Hoehe sortiert."""
    W = max(int((sum((i.width + 2) * (i.height + 2) for i, _, _ in T) * 1.06) ** .5), max(i.width for i, _, _ in T) + 2); x = y = h = 0; pos = {}
    for k in sorted(range(len(T)), key=lambda k: -T[k][0].height):
        i = T[k][0]
        if x + i.width + 1 > W: x = 0; y += h + 2; h = 0
        pos[k] = (x, y); x += i.width + 2; h = max(h, i.height)
    S = Image.new('RGBA', (W, y + h)); [S.paste(T[k][0], p) for k, p in pos.items()]; sp(S, pfad, q)
    return [[*pos[k], T[k][0].width, T[k][0].height, T[k][1], T[k][2]] for k in range(len(T))]
for t in range(12) if len(sys.argv) < 4 else [int(sys.argv[3])]:
    if 'b' in WAS: import json; json.dump(dicht([eng2(f'f{t}_{i:02d}') for i in range(68)], f'{O}/b{t}.webp', 78), open(f'{O}/b{t}.json', 'w'), separators=(',', ':'))
    if 'p' in WAS: import json; json.dump(dicht([eng2(f'p{t}_{i:02d}') for i in GROSSE], f'{O}/p{t}.webp', 82), open(f'{O}/p{t}.json', 'w'), separators=(',', ':'))
    if 'k' not in WAS: continue
    V = [auf(f'h{t}_v_{n}') for n in ('normal', 'zu', 'froh', 'au')]; b = V[0].getbbox(); sp(bogen([eng(im, b) for im in V], 4), f'{O}/k{t}.webp', 84); im = auf(f'h{t}_s_normal'); sp(eng(im, im.getbbox()), f'{O}/s{t}.webp', 84); sp(auf(f'g{t}_0'), f'{O}/g{t}.webp', 82)
