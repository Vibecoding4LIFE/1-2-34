"""Setzt die sechs Himmelsbilder von Roblox zu einem Rundbild zusammen (Kanten werden automatisch zugeordnet)."""
import sys, numpy as np
from PIL import Image
R = sys.argv[1]; F = {s: np.asarray(Image.open(f'{R}/content-textures3/sky/sky512_{s}.tex').convert('RGB')).astype('f4') for s in ('ft', 'bk', 'lf', 'rt', 'up')}
kette = ['ft']
while len(kette) < 4:
    a = F[kette[-1]][:, -1]; kette.append(min((s for s in ('bk', 'lf', 'rt') if s not in kette), key=lambda s: np.abs(F[s][:, 0] - a).mean()))
print(kette, [round(float(np.abs(F[kette[i]][:, -1] - F[kette[(i + 1) % 4]][:, 0]).mean()), 1) for i in range(4)])
kante = F[kette[0]][0]; W, H = 4096, 2048
lon = (np.arange(W) + .5) / W * 2 * np.pi; lat = np.pi / 2 - (np.arange(H) + .5) / H * np.pi; lo, la = np.meshgrid(lon, lat)
q = np.floor(lo / (np.pi / 2)).astype(int); u = np.tan(lo - q * np.pi / 2 - np.pi / 4); v = np.tan(la) * np.sqrt(1 + u * u)
aus = np.zeros((H, W, 3), 'f4')
def hol(b, x, y): return b[np.clip((y * 511).astype(int), 0, 511), np.clip((x * 511).astype(int), 0, 511)]
for i in range(4):
    k = q == i; aus[k] = hol(F[kette[i]], (u[k] + 1) / 2, (1 - np.clip(v[k], -1, 1)) / 2)
# Oben: weich in die mittlere Deckelfarbe übergehen, ein paar Wolken bleiben
glatt = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))[..., None]
c = F['up'].mean((0, 1)); t = glatt(.45, 1., v); aus = aus * (1 - t) + c * t
dx, dy, dz = np.cos(la) * np.sin(lo), np.maximum(np.sin(la), .01), np.cos(la) * np.cos(lo); w = glatt(1.05, 1.7, v)
o = hol(F['up'], np.clip(dx / dy + 1, 0, 2) / 2, np.clip(dz / dy + 1, 0, 2) / 2); aus = aus * (1 - w) + o * w
Image.fromarray(aus.clip(0, 255).astype('u1')).save(f'{R}/himmel.png')
Image.open(f'{R}/content-textures3/studs.dds').convert('RGB').crop((0, 0, 128, 128)).save(f'{R}/noppe.png')
