--!strict
-- Zeigt Text in der Schrift „Tag or Run Block“. Roblox erlaubt keine eigenen Schriftdateien,
-- deshalb wird jeder Buchstabe aus einem Bild ausgeschnitten und eingefärbt.
-- src/shared/BlockSchrift.luau wird von design/schrift/atlas_bauen.py aus der Vorlage erzeugt. Nur die Vorlage bearbeiten.
local Bilder = require(script.Parent:WaitForChild("Bilder")) :: any

local HOEHE, SCHRIFT, LEER, POLSTER = 109, 88, 19.4, 9

-- Zeichen: x, y, Breite im Bild, Versatz links, Vorschub
local ZEICHEN: { [number]: { number } } = {
	[33] = { 0, 0, 36, -3, 21.3 }, -- !
	[34] = { 38, 0, 45, 2, 35.5 }, -- "
	[35] = { 85, 0, 67, -1, 57.0 }, -- #
	[37] = { 154, 0, 62, 3, 59.7 }, -- %
	[38] = { 218, 0, 68, -2, 63.1 }, -- &
	[39] = { 288, 0, 28, 2, 17.9 }, -- '
	[40] = { 318, 0, 42, -2, 27.8 }, -- (
	[41] = { 362, 0, 42, -4, 27.8 }, -- )
	[42] = { 406, 0, 35, 1, 27.0 }, -- *
	[43] = { 443, 0, 55, 0, 46.5 }, -- +
	[44] = { 500, 0, 29, -4, 20.1 }, -- ,
	[45] = { 531, 0, 41, 0, 32.4 }, -- -
	[46] = { 574, 0, 28, -3, 20.1 }, -- .
	[47] = { 604, 0, 56, -4, 39.3 }, -- /
	[48] = { 662, 0, 63, -1, 52.3 }, -- 0
	[49] = { 727, 0, 48, 0, 42.8 }, -- 1
	[50] = { 777, 0, 64, -1, 52.6 }, -- 2
	[51] = { 843, 0, 66, -3, 53.5 }, -- 3
	[52] = { 911, 0, 61, -2, 52.7 }, -- 4
	[53] = { 0, 111, 65, -3, 53.5 }, -- 5
	[54] = { 67, 111, 63, -2, 53.5 }, -- 6
	[55] = { 132, 111, 57, 3, 48.5 }, -- 7
	[56] = { 191, 111, 66, -2, 54.4 }, -- 8
	[57] = { 259, 111, 63, 1, 53.5 }, -- 9
	[58] = { 324, 111, 32, -3, 20.1 }, -- :
	[59] = { 358, 111, 33, -4, 20.1 }, -- ;
	[60] = { 393, 111, 48, 1, 37.9 }, -- <
	[61] = { 443, 111, 53, -1, 42.9 }, -- =
	[62] = { 498, 111, 48, -3, 37.9 }, -- >
	[63] = { 548, 111, 59, 3, 51.7 }, -- ?
	[65] = { 609, 111, 68, -3, 55.3 }, -- A
	[66] = { 679, 111, 67, -3, 55.3 }, -- B
	[67] = { 748, 111, 68, -2, 55.3 }, -- C
	[68] = { 818, 111, 68, -3, 56.1 }, -- D
	[69] = { 888, 111, 63, -3, 49.1 }, -- E
	[70] = { 953, 111, 63, -3, 48.7 }, -- F
	[71] = { 0, 222, 68, -2, 55.3 }, -- G
	[72] = { 70, 222, 70, -3, 55.3 }, -- H
	[73] = { 142, 222, 35, -3, 20.9 }, -- I
	[74] = { 179, 222, 66, -3, 51.7 }, -- J
	[75] = { 247, 222, 69, -3, 55.9 }, -- K
	[76] = { 318, 222, 56, -3, 47.3 }, -- L
	[77] = { 376, 222, 84, -3, 69.3 }, -- M
	[78] = { 462, 222, 70, -3, 56.1 }, -- N
	[79] = { 534, 222, 67, -1, 55.8 }, -- O
	[80] = { 603, 222, 69, -3, 55.3 }, -- P
	[81] = { 674, 222, 66, -1, 59.0 }, -- Q
	[82] = { 742, 222, 68, -3, 54.7 }, -- R
	[83] = { 812, 222, 66, -3, 54.7 }, -- S
	[84] = { 880, 222, 63, 3, 54.4 }, -- T
	[85] = { 945, 222, 68, -1, 55.3 }, -- U
	[86] = { 0, 333, 65, 5, 58.6 }, -- V
	[87] = { 67, 333, 85, 4, 77.3 }, -- W
	[88] = { 154, 333, 69, -3, 54.7 }, -- X
	[89] = { 225, 333, 62, 5, 55.8 }, -- Y
	[90] = { 289, 333, 64, -3, 50.0 }, -- Z
	[91] = { 355, 333, 46, -4, 29.7 }, -- [
	[92] = { 403, 333, 38, 5, 39.3 }, -- \
	[93] = { 443, 333, 46, -4, 29.7 }, -- ]
	[95] = { 491, 333, 56, -5, 48.2 }, -- _
	[97] = { 609, 111, 68, -3, 55.3 }, -- a
	[98] = { 679, 111, 67, -3, 55.3 }, -- b
	[99] = { 748, 111, 68, -2, 55.3 }, -- c
	[100] = { 818, 111, 68, -3, 56.1 }, -- d
	[101] = { 888, 111, 63, -3, 49.1 }, -- e
	[102] = { 953, 111, 63, -3, 48.7 }, -- f
	[103] = { 0, 222, 68, -2, 55.3 }, -- g
	[104] = { 70, 222, 70, -3, 55.3 }, -- h
	[105] = { 142, 222, 35, -3, 20.9 }, -- i
	[106] = { 179, 222, 66, -3, 51.7 }, -- j
	[107] = { 247, 222, 69, -3, 55.9 }, -- k
	[108] = { 318, 222, 56, -3, 47.3 }, -- l
	[109] = { 376, 222, 84, -3, 69.3 }, -- m
	[110] = { 462, 222, 70, -3, 56.1 }, -- n
	[111] = { 534, 222, 67, -1, 55.8 }, -- o
	[112] = { 603, 222, 69, -3, 55.3 }, -- p
	[113] = { 674, 222, 66, -1, 59.0 }, -- q
	[114] = { 742, 222, 68, -3, 54.7 }, -- r
	[115] = { 812, 222, 66, -3, 54.7 }, -- s
	[116] = { 880, 222, 63, 3, 54.4 }, -- t
	[117] = { 945, 222, 68, -1, 55.3 }, -- u
	[118] = { 0, 333, 65, 5, 58.6 }, -- v
	[119] = { 67, 333, 85, 4, 77.3 }, -- w
	[120] = { 154, 333, 69, -3, 54.7 }, -- x
	[121] = { 225, 333, 62, 5, 55.8 }, -- y
	[122] = { 289, 333, 64, -3, 50.0 }, -- z
	[171] = { 549, 333, 73, 1, 63.0 }, -- «
	[187] = { 624, 333, 73, -3, 63.0 }, -- »
	[196] = { 699, 333, 67, -3, 55.3 }, -- Ä
	[214] = { 768, 333, 66, -2, 55.8 }, -- Ö
	[215] = { 836, 333, 51, -1, 41.1 }, -- ×
	[220] = { 889, 333, 68, -2, 55.3 }, -- Ü
	[223] = { 0, 444, 66, -3, 55.3 }, -- ß
	[228] = { 699, 333, 67, -3, 55.3 }, -- ä
	[246] = { 768, 333, 66, -2, 55.8 }, -- ö
	[252] = { 889, 333, 68, -2, 55.3 }, -- ü
	[7838] = { 0, 444, 66, -3, 55.3 }, -- ẞ
	[8211] = { 68, 444, 55, 0, 46.5 }, -- –
	[8217] = { 125, 444, 28, 2, 17.9 }, -- ’
	[8220] = { 155, 444, 45, 2, 35.5 }, -- “
	[8221] = { 202, 444, 45, 2, 35.5 }, -- ”
	[8222] = { 249, 444, 45, -5, 35.5 }, -- „
	[8226] = { 296, 444, 30, 0, 21.8 }, -- •
	[8364] = { 328, 444, 73, -1, 61.4 }, -- €
	[8592] = { 403, 444, 71, 1, 63.4 }, -- ←
	[8593] = { 476, 444, 55, 1, 47.9 }, -- ↑
	[8594] = { 533, 444, 71, 0, 63.4 }, -- →
	[8595] = { 606, 444, 55, 0, 47.9 }, -- ↓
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
