"""Setzt mod_00..21.png zu moderator.webp zusammen, 2,2-fach. python3 -I moderator_packen.py <png-ordner> <ziel.webp> [x y]: Ecke des Ausschnitts."""
import sys
from PIL import Image
q, z = sys.argv[1:3]; W, H = 306, 387; B = [Image.open(f'{q}/mod_{i:02d}.png').convert('RGBA') for i in range(22)]
bb = [b.getbbox() for b in B]; x0, y0, x1, y1 = min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb); print('genutzt', x0, y0, x1, y1)
ox, oy = map(int, sys.argv[3:5]) if len(sys.argv) > 4 else (x0 - (W - x1 + x0) // 2, y0 - (H - y1 + y0) // 2)
S = Image.new('RGBA', (W * 22, H)); [S.paste(b.crop((ox, oy, ox + W, oy + H)), (i * W, 0)) for i, b in enumerate(B)]; S.save(z, 'WEBP', quality=82, method=6, alpha_quality=90, use_sharp_yuv=True)
