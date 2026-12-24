--!strict
-- Zeigt Text in der Schrift „Tag or Run Block“. Roblox erlaubt keine eigenen Schriftdateien,
-- deshalb wird jeder Buchstabe aus einem Bild ausgeschnitten und eingefärbt.
-- src/shared/BlockSchrift.luau wird von design/schrift/atlas_bauen.py aus der Vorlage erzeugt. Nur die Vorlage bearbeiten.
local Bilder = require(script.Parent:WaitForChild("Bilder")) :: any

--[[MASSE]]

-- Zeichen: x, y, Breite im Bild, Versatz links, Vorschub
local ZEICHEN: { [number]: { number } } = {
--[[ZEICHEN]]
}

-- Art: "Noppen" (große Meldungen), "Glatt" (Knöpfe), "Flach" (Uhr, kleine Texte)
export type Aussehen = { Hoehe: number, Farbe: Color3, Art: string? }

local BILD = { Noppen = "SchriftNoppen", Glatt = "SchriftGlatt", Flach = "SchriftFlach" }
local GRAU = { Noppen = 0.84, Glatt = 0.95, Flach = 1 } -- so hell ist die Vorderseite im Bild

local BlockSchrift = {}

-- Breite des Textes in Pixeln
function BlockSchrift.breite(text: string, hoehe: number): number
	local summe = 0
	for _, code in utf8.codes(text) do
		local z = ZEICHEN[code]
		summe += if z then z[5] else LEER
	end
	return summe * hoehe / SCHRIFT
end

-- Falls Bilder nicht erlaubt sind: Roblox-Schrift, damit der Text trotzdem lesbar ist
local function ersatz(text: string, aussehen: Aussehen, rahmen: Frame)
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Size = UDim2.fromScale(1, 1)
	label.FontFace = Font.fromEnum(Enum.Font.BuilderSansExtraBold)
	label.Text = string.upper(text)
	label.TextSize = math.min(100, aussehen.Hoehe * 0.9)
	label.TextColor3 = aussehen.Farbe
	if aussehen.Art ~= "Flach" then
		local rand = Instance.new("UIStroke")
		rand.Color = Color3.fromHex("#171B33")
		rand.Thickness = math.max(2, aussehen.Hoehe * 0.05)
		rand.Parent = label
	end
	label.Parent = rahmen
end

-- Legt einen durchsichtigen Frame mit dem Text an. Hoehe = Schriftgröße in Pixeln (Großbuchstaben sind 0,7-mal so hoch).
function BlockSchrift.neu(text: string, aussehen: Aussehen): Frame
	local art = aussehen.Art or "Noppen"
	local s = aussehen.Hoehe / SCHRIFT
	local grau = GRAU[art]
	local farbe = Color3.new(
		math.min(1, aussehen.Farbe.R / grau),
		math.min(1, aussehen.Farbe.G / grau),
		math.min(1, aussehen.Farbe.B / grau)
	)
	local rahmen = Instance.new("Frame")
	rahmen.Name = "BlockSchrift"
	rahmen.BackgroundTransparency = 1
	rahmen.Size = UDim2.fromOffset(BlockSchrift.breite(text, aussehen.Hoehe), aussehen.Hoehe)
	rahmen:SetAttribute("Text", text)
	if not Bilder.gibtEs(BILD[art]) then
		ersatz(text, aussehen, rahmen)
		return rahmen
	end
	local x = 0
	for _, code in utf8.codes(text) do
		local z = ZEICHEN[code]
		if z then
			local teil = Instance.new("ImageLabel")
			teil.BackgroundTransparency = 1
			teil.ImageColor3 = farbe
			teil.ImageRectOffset = Vector2.new(z[1], z[2])
			teil.ImageRectSize = Vector2.new(z[3], HOEHE)
			teil.Position = UDim2.fromOffset(x + z[4] * s, -POLSTER * s)
			teil.Size = UDim2.fromOffset(z[3] * s, HOEHE * s)
			Bilder.setze(teil, BILD[art])
			teil.Parent = rahmen
		end
		x += (if z then z[5] else LEER) * s
	end
	return rahmen
end

return BlockSchrift
