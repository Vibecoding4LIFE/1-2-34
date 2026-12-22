"""Setzt name_00.png ... zu einem Streifen name.webp zusammen (Bilder nebeneinander), Einzelbilder werden name.webp.
Aufruf: python3 -I streifen.py <png-ordner> <ziel-ordner> [qualitaet]"""
import sys, glob, os, re; from PIL import Image
q, z = sys.argv[1], sys.argv[2]; Q = int(sys.argv[3]) if len(sys.argv) > 3 else 84; gr = {}
for f in sorted(glob.glob(q + '/*.png')):
    n = os.path.basename(f)[:-4]; m = re.match(r'(.+)_(\d\d)$', n); gr.setdefault(m[1] if m else n, []).append(f)
for n, fs in gr.items():
    B = [Image.open(f).convert('RGBA') for f in fs]; w, h = B[0].size; S = Image.new('RGBA', (w * len(B), h))
    for i, b in enumerate(B): S.paste(b, (i * w, 0))
    S.save(f'{z}/{n}.webp', quality=Q, method=6, alpha_quality=90)
