"""Schrift mit Ebenen als Bild: dunkler Rand, etwas Tiefe nach unten, flache Vorderseite, helle Noppen. Bewusst dezent.
Einzeln benutzen: python relief.py "GEFANGEN!" <ziel.png> [Farbe] [Höhe] [ohne]   ("ohne" = ohne Noppen)"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as abstand
HIER = os.path.dirname(os.path.abspath(__file__)); X = 3        # X = Überabtastung
RAND, TIEFE, LICHT = .05, .045, .022                          # alles als Anteil der Schriftgröße
def maske(text, px, stil, polster):
    f = ImageFont.truetype(f'{HIER}/TagOrRun-{stil}.ttf', px); b = int(f.getlength(text) + 2 * polster + px * .1); im = Image.new('L', (b, round(px * 1.04) + 2 * polster), 0)
    ImageDraw.Draw(im).text((polster, polster), text, font=f, fill=255); return np.asarray(im) / 255.
def ebenen(text, px, polster):
    """Liefert RGBA-Ebenen in Zielgröße: rand, tiefe, block (alle weiß zum Einfärben), relief und noppen (fertig in Schwarz/Weiß)."""
    p, q = px * X, polster * X; m, n = maske(text, p, 'Block', q), maske(text, p, 'Noppen', q); t = round(TIEFE * p); tief = m.copy()
    for i in range(1, t + 1): tief[i:] = np.maximum(tief[i:], m[:-i])
    rand = np.clip(RAND * p + .5 - abstand(tief < .5), 0, 1)
    # Schmale helle Linie an der Oberkante, sonst bleibt die Fläche flach
    v = round(LICHT * p); hell = m * (1 - np.pad(m, ((v, 0), (0, 0)))[:-v]) * .38; dunkel = hell * 0
    # Noppen: hellerer Ton und ein kleiner Schatten darunter
    v = round(.013 * p); nh, nd = n * .36, np.pad(n, ((v, 0), (0, 0)))[:-v] * (1 - n) * m * .2
    def klein(a): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).resize((a.shape[1] // X, a.shape[0] // X), Image.LANCZOS)) / 255.
    def voll(a): return np.dstack([np.ones(klein(a).shape + (3,)), klein(a)])
    def misch(h, d): h, d = klein(h), klein(d); s = np.clip(h + d * (1 - h), 0, 1); return np.dstack([np.repeat((h / np.maximum(s, 1e-4))[..., None], 3, -1), s])
    return dict(rand=voll(rand), tiefe=voll(tief), block=voll(m), relief=misch(hell, dunkel), noppen=misch(nh, nd))
def zusammen(e, farbe, noppen=True, rand='#171b33'):
    f = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); aus = np.zeros(e['block'].shape)
    for name, ton in (('rand', f(rand)), ('tiefe', f(farbe) * .62), ('block', f(farbe)), ('relief', 1), ('noppen', 1)):
        if name == 'noppen' and not noppen: continue
        a, c = e[name][..., 3:], e[name][..., :3] * ton; al = a + aus[..., 3:] * (1 - a); aus[..., :3] = (c * a + aus[..., :3] * aus[..., 3:] * (1 - a)) / np.maximum(al, 1e-4); aus[..., 3:] = al
    return Image.fromarray((aus * 255).round().astype('u1'))
def bild(text, farbe='#22b4f5', px=200, noppen=True): return zusammen(ebenen(text, px, round(px * .1)), farbe, noppen)
if __name__ == '__main__':
    a = sys.argv; b = bild(a[1], a[3] if len(a) > 3 else '#22b4f5', int(a[4]) if len(a) > 4 else 200, 'ohne' not in a[5:]); b.crop(b.getbbox()).save(a[2])
