"""Eigene Noppen-Textur (2 × 2 Studs, kachelbar) für MaterialVariant. Aufruf: python noppen_bauen.py <Zielordner>
Farbkarte ist fast weiß, damit die Part-Farbe durchkommt."""
import sys, numpy as np
from PIL import Image
G, N, HALB, WEICH = 512, 2, .25, .045     # Pixel, Noppen je Seite, halbe Noppenbreite in Studs, Flankenbreite
y, x = np.mgrid[0:G, 0:G] / G * N; u, v = abs(x % 1 - .5), abs(y % 1 - .5); r = .06
abst = np.hypot(np.maximum(u - HALB + r, 0), np.maximum(v - HALB + r, 0)) + np.minimum(np.maximum(u, v) - HALB + r, 0) - r
h = np.clip(.5 - abst / WEICH, 0, 1); h = h * h * (3 - 2 * h)
dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 9, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 9
n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
schatten = np.clip(1 - np.clip(abst, 0, .09) / .09, 0, 1) * (1 - h)
farbe = 226 + 24 * h - 46 * schatten
sp = lambda a, name: Image.fromarray(a.clip(0, 255).astype('u1')).save(f'{sys.argv[1]}/{name}.png', optimize=True)
sp(np.repeat(farbe[..., None], 3, -1), 'noppen-farbe'); sp(n * 127.5 + 127.5, 'noppen-normal'); sp(110 - 20 * h, 'noppen-rauheit')
