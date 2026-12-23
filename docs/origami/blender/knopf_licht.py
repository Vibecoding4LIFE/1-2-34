"""Macht aus dem gerenderten Knopf reines Licht und Schatten (auf.webp, ab.webp), das ueber jeder Farbe liegt.
python3 -I knopf_licht.py <kn_creme_k0.png> <kn_creme_k1.png> <zielordner>"""
import sys
from PIL import Image
for q, z in ((sys.argv[1], 'auf'), (sys.argv[2], 'ab')):
    im = Image.open(q).convert('RGBA'); w, h = im.size; g = im.convert('RGB').convert('L'); mitte = sorted(g.crop((w // 3, h // 3, w * 2 // 3, h * 2 // 3)).getdata()); m = mitte[len(mitte) // 2]; o = Image.new('RGBA', (w, h)); p, a, G = o.load(), im.getchannel('A').load(), g.load()
    for y in range(h):
        for x in range(w):
            if not a[x, y]: continue
            r = G[x, y] / m; p[x, y] = (255, 255, 255, round(min(.75, (r - 1) * 5.5) * a[x, y])) if r > 1 else (74, 34, 44, round(min(.8, (1 - r) * 1.15) * a[x, y]))
    o.save(f'{sys.argv[3]}/licht_{z}.webp', 'WEBP', quality=88, method=6, alpha_quality=95); print(z, m)
