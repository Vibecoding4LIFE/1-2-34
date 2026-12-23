"""python3 -I szenen_packen.py <roh> <ziel> [teil von]: sz_*.png -> webp, 2560 breit."""
import sys, os, glob
from PIL import Image
k, n = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 1)
for f in sorted(glob.glob(sys.argv[1] + '/sz_*.png'))[k::n]:
    im = Image.open(f).convert('RGB'); w = min(2560, im.width); im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{sys.argv[2]}/{os.path.basename(f)[3:-4]}.webp', 'WEBP', quality=84, method=6, use_sharp_yuv=True)
