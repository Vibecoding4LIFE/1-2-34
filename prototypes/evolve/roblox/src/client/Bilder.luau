--!strict
-- Macht aus den eingebauten Bilddaten echte Bilder. Hochgeladene Bilder (Daten.Bilder[...].asset) haben Vorrang.
local AssetService = game:GetService("AssetService")
local EncodingService = game:GetService("EncodingService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Evolve = ReplicatedStorage:WaitForChild("Evolve")
local Daten = require(Evolve:WaitForChild("Daten")) :: any
local GROESSE = Vector2.new(1024, 1024)

local Bilder = {}
Bilder.inhalt = {} :: { [string]: Content }

local function erzeuge(name: string, teile: number): Content?
	local ordner = Evolve:WaitForChild("Bilddaten")
	local text = {}
	for i = 1, teile do
		text[i] = (require :: any)(ordner:WaitForChild(name .. "_" .. i))
	end
	local gepackt = EncodingService:Base64Decode(buffer.fromstring(table.concat(text)))
	local punkte = EncodingService:DecompressBuffer(gepackt, Enum.CompressionAlgorithm.Zstd)
	local bild = AssetService:CreateEditableImage({ Size = GROESSE })
	if not bild then
		return nil
	end
	bild:WritePixelsBuffer(Vector2.zero, GROESSE, punkte)
	local inhalt = Content.fromObject(bild)
	-- Feste Bilder brauchen deutlich weniger Speicher als bearbeitbare
	local ok, ergebnis, fest = pcall(function()
		return AssetService:CreateDataModelContentAsync(inhalt)
	end)
	if ok and ergebnis == Enum.CreateContentResult.Success and fest then
		bild:Destroy()
		return fest :: Content
	end
	return inhalt
end

-- Gibt nil zurück, wenn alles geladen ist, sonst die Fehlermeldung
function Bilder.lade(fortschritt: (number) -> ()): string?
	local namen = {}
	for name in Daten.Bilder do
		table.insert(namen, name)
	end
	table.sort(namen)
	for i, name in namen do
		local q = Daten.Bilder[name]
		if q.asset ~= "" then
			Bilder.inhalt[name] = Content.fromUri(q.asset)
		else
			local ok, inhalt = pcall(erzeuge, name, q.teile)
			if not ok or not inhalt then
				return tostring(if ok then "Zu wenig Bildspeicher" else inhalt)
			end
			Bilder.inhalt[name] = inhalt
		end
		fortschritt(i / #namen)
		task.wait()
	end
	return nil
end

return Bilder
