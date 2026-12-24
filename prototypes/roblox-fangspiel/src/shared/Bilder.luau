--!strict
-- Liefert die eigenen Bilder (Schrift, Icons) für ImageLabels.
-- 1. Steht unten eine ID, wird das hochgeladene Bild benutzt. Das ist der Weg für das veröffentlichte Spiel.
-- 2. Ohne ID wird das Bild aus den Daten in "Bilddaten" gebaut (EditableImage). Das geht in Studio sofort.
--    Im veröffentlichten Spiel braucht das ein bestätigtes Konto und den Schalter "Allow Mesh / Image APIs".
-- 3. Klappt beides nicht, meldet gibtEs() false und es wird normale Roblox-Schrift benutzt.
local AssetService = game:GetService("AssetService")

local ID: { [string]: string } = {
	SchriftNoppen = "", -- design/schrift/atlas-noppen.png
	SchriftGlatt = "", -- design/schrift/atlas-glatt.png
	SchriftFlach = "", -- design/schrift/atlas-flach.png
	Icons = "", -- design/icons.png
}

local KACHEL = 96
local ICONS = { "griff", "sprint", "slide", "springen", "klettern", "muenze", "garderobe", "aufgaben", "einstellungen", "krone", "uhr", "schloss" }

local fertig: { [string]: any } = {}

local WERT = table.create(256, 0)
for i = 1, 64 do
	WERT[string.byte("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", i)] = i - 1
end

-- Base64 → Bytes
local function entpacke(text: string): (buffer, number)
	local laenge = #text // 4 * 3
	if string.sub(text, -2) == "==" then
		laenge -= 2
	elseif string.sub(text, -1) == "=" then
		laenge -= 1
	end
	local aus = buffer.create(laenge + 3)
	local n = 0
	for i = 1, #text, 4 do
		local a, b, c, d = string.byte(text, i, i + 3)
		local zahl = WERT[a] * 262144 + WERT[b] * 4096 + WERT[c] * 64 + WERT[d]
		buffer.writeu8(aus, n, zahl // 65536)
		buffer.writeu8(aus, n + 1, zahl // 256 % 256)
		buffer.writeu8(aus, n + 2, zahl % 256)
		n += 3
	end
	return aus, laenge
end

-- Bytes → RGBA-Pixel. Kanaele 2 = Grau und Deckkraft, 4 = Rot, Grün, Blau, Deckkraft (je 4 Bit)
local function pixel(name: string): (buffer, number, number)
	local ordner = script.Parent:WaitForChild("Bilddaten")
	local erstes = require(ordner:WaitForChild(name .. "1")) :: any
	local stuecke = { erstes.Daten }
	for i = 2, erstes.Stuecke do
		table.insert(stuecke, (require(ordner:WaitForChild(name .. i)) :: any).Daten)
	end
	local roh, laenge = entpacke(table.concat(stuecke))
	local breite, hoehe, farbig = erstes.Breite, erstes.Hoehe, erstes.Kanaele == 4
	local aus = buffer.create(breite * hoehe * 4)
	local i, p = 0, 0
	while i < laenge do
		local a = buffer.readu8(roh, i)
		local r, g, b, deck
		if farbig then
			local c = buffer.readu8(roh, i + 1)
			r, g, b, deck = a // 16, a % 16, c // 16, c % 16
			i += 1
		else
			r, g, b, deck = a // 16, a // 16, a // 16, a % 16
		end
		local wert = (r + g * 256 + b * 65536 + deck * 16777216) * 17
		for _ = 1, buffer.readu8(roh, i + 1) do
			buffer.writeu32(aus, p, wert)
			p += 4
		end
		i += 2
	end
	return aus, breite, hoehe
end

local Bilder = {}

function Bilder.gibtEs(name: string): boolean
	if ID[name] ~= "" then
		return true
	end
	if fertig[name] == nil then
		local ok, bild = pcall(function()
			local daten, breite, hoehe = pixel(name)
			local groesse = Vector2.new(breite, hoehe)
			local neu = AssetService:CreateEditableImage({ Size = groesse })
			neu:WritePixelsBuffer(Vector2.zero, groesse, daten)
			return neu
		end)
		if not ok then
			warn("[Bilder]", name, "geht nicht, nehme Ersatz:", bild)
		end
		fertig[name] = if ok and bild then bild else false
	end
	return fertig[name] ~= false
end

function Bilder.setze(label: ImageLabel | ImageButton, name: string)
	if ID[name] ~= "" then
		label.Image = ID[name]
	elseif Bilder.gibtEs(name) then
		(label :: any).ImageContent = Content.fromObject(fertig[name])
	end
end

function Bilder.icon(label: ImageLabel | ImageButton, name: string)
	local n = (table.find(ICONS, name) or 1) - 1
	Bilder.setze(label, "Icons")
	label.ImageRectOffset = Vector2.new(n % 6 * KACHEL, n // 6 * KACHEL)
	label.ImageRectSize = Vector2.new(KACHEL, KACHEL)
end

return Bilder
