"""Packt die Figuren (figuren.py). python3 -I figuren_packen.py <roh> <ziel>. b = alle Bewegungen, p = gross (stehen, jubeln), k/s = Koepfe, g = ganze Figur."""
import sys, os
from PIL import Image
L, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True); GROSSE = list(range(12, 18)) + list(range(21, 29))
def sp(im, p, q): im.save(p, 'WEBP', quality=q, method=6, alpha_quality=90, use_sharp_yuv=True)
def bogen(F, spalten): w, h = F[0].size; S = Image.new('RGBA', (w * spalten, h * -(-len(F) // spalten))); [S.paste(f, (i % spalten * w, i // spalten * h)) for i, f in enumerate(F)]; return S
def eng(im, b): s = max(b[2] - b[0], b[3] - b[1]); Q = Image.new('RGBA', (s, s)); Q.paste(im.crop(b), ((s - b[2] + b[0]) // 2, (s - b[3] + b[1]) // 2)); return Q.resize((224, 224), Image.LANCZOS)
auf = lambda n: Image.open(f'{L}/{n}.png').convert('RGBA')
WAS = os.environ.get('WAS', 'bpk')
for t in range(12) if len(sys.argv) < 4 else [int(sys.argv[3])]:
    if 'b' in WAS: sp(bogen([auf(f'f{t}_{i:02d}') for i in range(68)], 8), f'{O}/b{t}.webp', 76)
    if 'p' in WAS: sp(bogen([auf(f'p{t}_{i:02d}') for i in GROSSE], 7), f'{O}/p{t}.webp', 82)
    if 'k' not in WAS: continue
    V = [auf(f'h{t}_v_{n}') for n in ('normal', 'zu', 'froh', 'au')]; b = V[0].getbbox(); sp(bogen([eng(im, b) for im in V], 4), f'{O}/k{t}.webp', 84); im = auf(f'h{t}_s_normal'); sp(eng(im, im.getbbox()), f'{O}/s{t}.webp', 84); sp(auf(f'g{t}_0'), f'{O}/g{t}.webp', 82)
