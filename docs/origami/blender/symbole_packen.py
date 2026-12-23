"""Packt sy_*.png und kn_*.png als webp. python3 -I symbole_packen.py <rohordner,...> <zielordner sym> <zielordner knopf>"""
import sys, os
from PIL import Image
R, S, K = sys.argv[1].split(','), sys.argv[2], sys.argv[3]; os.makedirs(S, exist_ok=True); os.makedirs(K, exist_ok=True); n = tot = 0
for r in R:
    for f in sorted(os.listdir(r)):
        if not f.endswith('.png'): continue
        im = Image.open(f'{r}/{f}').convert('RGBA')
        if not f.startswith('kn_'):
            b = im.getbbox(); s = max(b[2] - b[0], b[3] - b[1]) + 4; q = Image.new('RGBA', (s, s)); q.paste(im.crop(b), ((s - b[2] + b[0]) // 2, (s - b[3] + b[1]) // 2)); z = f'{S}/{f[:-4].removeprefix('sy_')}.webp'; q.resize((160, 160), Image.LANCZOS).save(z, 'WEBP', quality=82, method=6, alpha_quality=90)
        elif f.startswith('kn_'): z = f'{K}/{f[:-4]}.webp'; im.save(z, 'WEBP', quality=84, method=6, alpha_quality=92)
        n += 1; tot += os.path.getsize(z)
print(n, 'Bilder', tot // 1024, 'KB')
