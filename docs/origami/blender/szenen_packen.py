"""python3 -I szenen_packen.py <roh> <ziel> [teil von]: sz_*.png -> webp, 2560 breit."""
import sys, os, glob
import numpy as np
from PIL import Image
def fugen(im, d=8, lang=40, dunkel=95, ab=0):
    """Haarfeine schwarze Fugen zwischen Wand und Boden schliessen: duenn, fast waagerecht, mindestens `lang` px breit; gefuellt aus den Farben darueber und darunter."""
    A = np.asarray(im).astype(np.float32); l = A.mean(2); m = np.zeros(l.shape, bool)
    m[d:-d] = (l[d:-d] < dunkel) & (l[:-2 * d] - l[d:-d] > 35) & (l[2 * d:] - l[d:-d] > 35)
    m[:ab] = False; b = m.copy()
    for k in (1, 2): b[k:] |= m[:-k]; b[:-k] |= m[k:]                      # leicht schraege Linien zaehlen als eine
    c = np.cumsum(np.pad(b, ((0, 0), (lang, lang))), 1, dtype=np.int32); voll = (c[:, lang:] - c[:, :-lang]) >= lang - 2   # voll[x]: `lang` px links von x dunkel
    q = np.cumsum(np.pad(voll, ((0, 0), (0, lang))), 1, dtype=np.int32); auf = np.zeros_like(m); w = l.shape[1]
    for x in range(w): auf[:, x] = q[:, min(x + lang, q.shape[1] - 1)] - q[:, x] > 0
    m &= auf; z = m.copy()
    for k in range(1, 5 if d < 20 else 8): z[k:] |= m[:-k]; z[:-k] |= m[k:]
    ys, xs = np.nonzero(z)
    if not len(ys): return im, 0
    o = ys.copy(); u = ys.copy(); H = l.shape[0]
    for _ in range(3 * d): o = np.where(z[o, xs] & (o > 0), o - 1, o); u = np.where(z[u, xs] & (u < H - 1), u + 1, u)
    t = ((ys - o) / np.maximum(1, u - o))[:, None]; B = A.copy(); B[ys, xs] = A[o, xs] * (1 - t) + A[u, xs] * t
    return Image.fromarray(B.clip(0, 255).astype(np.uint8)), len(ys)
EIGEN = {'kart-sprint': (26, 60), 'ampel-reflex': (8, 40, 175, 1230)}   # dickere Fuge
FLICKEN = {'ampel-reflex': [(92, 1236, 48, 24), (2412, 1236, 48, 24)]}   # Laternenfuss schaut unter dem Bordstein hervor: (x, y, b, h) mit dem Stueck daneben ueberdecken
k, n = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 1)
for f in sorted(glob.glob(sys.argv[1] + '/sz_*.png'))[k::n]:
    im, fug = fugen(Image.open(f).convert('RGB'), *EIGEN.get(os.path.basename(f)[3:-4], ()))
    for x, y, b, h in FLICKEN.get(os.path.basename(f)[3:-4], ()): im.paste(im.crop((x + (b if x < 1280 else -b), y, x + (b if x < 1280 else -b) + b, y + h)), (x, y))
    w = min(2560, im.width); im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{sys.argv[2]}/{os.path.basename(f)[3:-4]}.webp', 'WEBP', quality=84, method=6, use_sharp_yuv=True)
