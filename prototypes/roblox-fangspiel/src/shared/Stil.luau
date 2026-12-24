--!strict
-- Alle Stilwerte aus design/DESIGN.md zum Benutzen im Code. Ändert sich hier etwas, auch DESIGN.md anpassen.
local hex = Color3.fromHex
return table.freeze({
	Farbe = table.freeze({
		-- Bedeutung: diese Farben sagen dem Spieler, was er tun kann
		Slide = hex("#04AFEC"), Klettern = hex("#F5CD30"), Kletterwand = hex("#8A6FF0"), Gefahr = hex("#E8372B"),
		-- Teams
		Faenger = hex("#22B4F5"), Laeufer = hex("#FF8C1A"),
		-- Umgebung
		Boden = hex("#8C9CD0"), Insel = hex("#C3CEF0"), Wand = hex("#8FA3DD"), Dunkelblock = hex("#4D5A96"),
		Kiste = hex("#FF66CC"), KisteHell = hex("#E4E9FB"), Rahmen = hex("#F2F3F3"), Rand = hex("#171B33"), Dach = hex("#33406E"), Gras = hex("#4BB84A"),
		-- Oberfläche
		Tafel = hex("#121215"), Text = hex("#FFFFFF"), TextLeise = hex("#C9CCD6"), Funken = hex("#FFD34D"), Knopf = hex("#2EC466"), Aus = hex("#55585F"),
	}),
	Tafel = table.freeze({ Durchsichtig = 0.18, Radius = 12, RadiusTaste = 8, RadiusKnopf = 14, Rand = 4 }),
	Zeit = table.freeze({ Druck = 0.08, Schnell = 0.12, Normal = 0.2, Gross = 0.35, Meldung = 1.4 }),
	Noppen = table.freeze({ StudsProKachel = 2 }),
})
