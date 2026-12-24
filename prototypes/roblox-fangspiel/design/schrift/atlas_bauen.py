"""Macht aus Schrift und Icons Bilder und Daten für Roblox. Aufruf: python atlas_bauen.py   (braucht pillow, numpy, scipy, fonttools)
Bilder zum Hochladen: design/schrift/atlas-noppen.png, atlas-glatt.png, atlas-flach.png und design/icons.png
Dieselben Bilder gepackt im Code: src/shared/Bilddaten/*.luau. Damit läuft alles in Studio auch ohne Hochladen."""
import os, base64, numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
import relief
WURZEL = os.path.dirname(os.path.dirname(relief.HIER)); PX, G = 88, 1024; POLSTER = round(PX * .1)
DATEN = f'{WURZEL}/src/shared/Bilddaten'; os.makedirs(DATEN, exist_ok=True)
tt = TTFont(f'{relief.HIER}/TagOrRun-Block.ttf'); karte, hmtx = tt.getBestCmap(), tt['hmtx']
HELL = {'noppen': .84, 'glatt': .95}     # Grauwert der Vorderseite: darüber bleibt Platz für Licht und Noppen
def art(e, name):
    """Ein graues Bild, das im Spiel eingefärbt wird. So reicht ein ImageLabel je Buchstabe."""
    if name == 'flach': return np.dstack([np.ones(e['block'].shape[:2]), e['block'][..., 3]])
    g = a = np.zeros(e['block'].shape[:2])
    for lage, ton in (('rand', .1), ('tiefe', HELL[name] * .62), ('block', HELL[name]), ('relief', None), ('noppen', None)):
        if lage == 'noppen' and name == 'glatt': continue
        al = e[lage][..., 3]; t = e[lage][..., 0] if ton is None else ton; n = al + a * (1 - al); g = (t * al + g * a * (1 - al)) / np.maximum(n, 1e-4); a = n
    return np.dstack([g, a])
bilder = {n: np.zeros((G, G, 2)) for n in ('noppen', 'glatt', 'flach')}; x = y = 0; ort, zeilen = {}, []
for code, name in sorted(karte.items()):
    if name == 'space': continue
    if name not in ort:
        e = relief.ebenen(chr(code), PX, POLSTER); s = np.flatnonzero(e['rand'][..., 3].max(0) > .01); a, b = int(s[0]), int(s[-1]) + 1; HOEHE = e['rand'].shape[0]
        if x + b - a > G: x, y = 0, y + HOEHE + 2
        assert y + HOEHE <= G, 'Atlas ist voll'
        for n in bilder: bilder[n][y:y + HOEHE, x:x + b - a] = art(e, n)[:, a:b]
        ort[name] = (x, y, b - a, a - POLSTER, round(hmtx[name][0] * PX / 1000, 1)); x += b - a + 2
    zeilen.append(f'\t[{code}] = {{ {", ".join(map(str, ort[name]))} }}, -- {chr(code)}')
def packe(werte, name, w, h, kanaele):
    """4 Bit je Kanal, gleiche Nachbarn zusammengefasst, dann Base64."""
    v = werte.reshape(-1); wechsel = np.flatnonzero(np.diff(v)) + 1; anfang = np.r_[0, wechsel]; lang = np.diff(np.r_[anfang, len(v)]); aus = bytearray()
    for a, n in zip(anfang, lang):
        while n > 0:
            m = min(n, 255); aus += bytes([int(v[a]) & 255] + ([int(v[a]) >> 8] if kanaele == 4 else []) + [int(m)]); n -= m
    t = base64.b64encode(bytes(aus)).decode(); stueck = [t[i:i + 150000] for i in range(0, len(t), 150000)]
    for alt in os.listdir(DATEN):
        if alt.startswith(name): os.remove(f'{DATEN}/{alt}')
    for i, q in enumerate(stueck): open(f'{DATEN}/{name}{i + 1}.luau', 'w').write(f'-- Erzeugt von design/schrift/atlas_bauen.py\nreturn {{ Breite = {w}, Hoehe = {h}, Kanaele = {kanaele}, Stuecke = {len(stueck)}, Daten = "{q}" }}\n')
    print(name, len(t) // 1000, 'KB in', len(stueck), 'Modulen')
q4 = lambda a: np.round(np.clip(a, 0, 1) * 15).astype(int)
unten = min(G, y + HOEHE)
for n, b in bilder.items():
    b = b[:unten]; g, a = b[..., 0], b[..., 1]
    Image.fromarray((np.dstack([g, g, g, a]) * 255).round().astype('u1')).save(f'{relief.HIER}/atlas-{n}.png', optimize=True); packe(q4(np.where(a > .03, g, 0)) * 16 + q4(a), 'Schrift' + n.capitalize(), G, unten, 2)
# Icons: alle in einer Reihe von Kacheln
ICONS, K = ['griff', 'sprint', 'slide', 'springen', 'klettern', 'muenze', 'garderobe', 'aufgaben', 'einstellungen', 'krone', 'uhr', 'schloss'], 96
im = Image.new('RGBA', (K * 6, K * 2))
for i, n in enumerate(ICONS): im.paste(Image.open(f'{WURZEL}/vorschau/symbole/{n}.png').convert('RGBA').resize((K, K), Image.LANCZOS), (i % 6 * K, i // 6 * K))
im.save(f'{WURZEL}/design/icons.png', optimize=True); a = np.asarray(im) / 255.; r, g, b, al = (q4(a[..., i]) for i in range(4)); r, g, b = (np.where(al > 0, c, 0) for c in (r, g, b))
packe((r * 16 + g) + (b * 16 + al) * 256, 'Icons', *im.size, 4)
v = open(f'{relief.HIER}/BlockSchrift.vorlage.luau').read()
v = v.replace('--[[MASSE]]', f'local HOEHE, SCHRIFT, LEER, POLSTER = {HOEHE}, {PX}, {round(hmtx["space"][0] * PX / 1000, 1)}, {POLSTER}').replace('--[[ZEICHEN]]', '\n'.join(zeilen))
open(f'{WURZEL}/src/shared/BlockSchrift.luau', 'w').write(v)
