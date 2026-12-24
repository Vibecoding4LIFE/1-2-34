"""Macht aus der Schrift fünf Bilder (rand, tiefe, block, relief, noppen) für Roblox und das Luau-Modul dazu.
Aufruf: python atlas_bauen.py <Zielordner>   (braucht pillow, numpy, scipy, fonttools)"""
import sys, numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
import relief
ziel, PX, G = sys.argv[1], 88, 1024; POLSTER = round(PX * .1)
tt = TTFont(f'{relief.HIER}/TagOrRun-Block.ttf'); karte, hmtx = tt.getBestCmap(), tt['hmtx']
NAMEN = ('rand', 'tiefe', 'block', 'relief', 'noppen'); bilder = {n: Image.new('RGBA', (G, G), (255, 255, 255, 0)) for n in NAMEN}
x = y = 0; ort, zeilen = {}, []
for code, name in sorted(karte.items()):
    if name == 'space': continue
    if name not in ort:
        e = relief.ebenen(chr(code), PX, POLSTER); s = np.flatnonzero(e['rand'][..., 3].max(0) > .01); a, b = s[0], s[-1] + 1; HOEHE = e['rand'].shape[0]
        if x + b - a > G: x, y = 0, y + HOEHE + 2
        assert y + HOEHE <= G, 'Atlas ist voll'
        for n in NAMEN: bilder[n].paste(Image.fromarray((e[n][:, a:b] * 255).round().astype('u1')), (x, y))
        ort[name] = (x, y, int(b - a), int(a - POLSTER), round(hmtx[name][0] * PX / 1000, 1)); x += int(b - a) + 2
    zeilen.append(f'\t[{code}] = {{ {", ".join(map(str, ort[name]))} }}, -- {chr(code)}')
for n, b in bilder.items(): b.save(f'{ziel}/atlas-{n}.png', optimize=True)
open(f'{ziel}/BlockSchrift.luau', 'w').write('''--!strict
-- Zeigt Text in der Schrift „Tag or Run Block“ mit dunklem Rand, etwas Tiefe und Noppen.
-- Roblox erlaubt keine eigenen Schriftdateien, deshalb wird jeder Buchstabe aus Bildern zusammengesetzt.
-- Erzeugt von design/schrift/atlas_bauen.py. Von Hand nur BILD ausfüllen: die fünf PNG-Dateien hochladen und IDs eintragen.
local BILD = { Rand = "", Tiefe = "", Block = "", Relief = "", Noppen = "" }
local HOEHE, SCHRIFT, LEER = %d, %d, %s

-- Zeichen: x, y, Breite im Bild, Versatz links, Vorschub
local ZEICHEN: { [number]: { number } } = {
%s
}

export type Aussehen = { Hoehe: number, Farbe: Color3, Noppen: boolean?, Flach: boolean?, Rand: Color3?, Abstand: number? }

local BlockSchrift = {}

-- Breite des Textes in Pixeln, zum Zentrieren oder Verkleinern
function BlockSchrift.breite(text: string, hoehe: number, abstand: number?): number
	local s, summe = hoehe / SCHRIFT, 0
	for _, code in utf8.codes(text) do
		local z = ZEICHEN[code]
		summe += (if z then z[5] else LEER) * s + (abstand or 0)
	end
	return summe
end

-- Legt einen durchsichtigen Frame mit dem Text an. Noppen = false lässt die Noppen weg, Flach = true auch Rand und Tiefe.
-- Hoehe = Schriftgröße in Pixeln (Großbuchstaben sind 0,7-mal so hoch).
function BlockSchrift.neu(text: string, aussehen: Aussehen): Frame
	local s = aussehen.Hoehe / SCHRIFT
	local rahmen = Instance.new("Frame")
	rahmen.Name = "BlockSchrift"
	rahmen.BackgroundTransparency = 1
	rahmen.Size = UDim2.fromOffset(BlockSchrift.breite(text, aussehen.Hoehe, aussehen.Abstand), aussehen.Hoehe)
	rahmen:SetAttribute("Text", text)
	local x = 0
	for _, code in utf8.codes(text) do
		local z = ZEICHEN[code]
		if z then
			local function lege(bild: string, farbe: Color3, ebene: number)
				if bild == "" then
					return
				end
				local teil = Instance.new("ImageLabel")
				teil.BackgroundTransparency = 1
				teil.Image = bild
				teil.ImageColor3 = farbe
				teil.ImageRectOffset = Vector2.new(z[1], z[2])
				teil.ImageRectSize = Vector2.new(z[3], HOEHE)
				teil.Position = UDim2.fromOffset(x + z[4] * s, %d * s)
				teil.Size = UDim2.fromOffset(z[3] * s, HOEHE * s)
				teil.ZIndex = ebene
				teil.Parent = rahmen
			end
			-- Ebenen von hinten nach vorn: so überdeckt kein Rand den Nachbarbuchstaben
			if not aussehen.Flach then
				lege(BILD.Rand, aussehen.Rand or Color3.fromHex("#171B33"), 1)
				lege(BILD.Tiefe, aussehen.Farbe:Lerp(Color3.new(), 0.38), 2)
				lege(BILD.Relief, Color3.new(1, 1, 1), 4)
				if aussehen.Noppen ~= false then
					lege(BILD.Noppen, Color3.new(1, 1, 1), 5)
				end
			end
			lege(BILD.Block, aussehen.Farbe, 3)
		end
		x += (if z then z[5] else LEER) * s + (aussehen.Abstand or 0)
	end
	return rahmen
end

return BlockSchrift
''' % (HOEHE, PX, round(hmtx['space'][0] * PX / 1000, 1), '\n'.join(zeilen), -POLSTER))
