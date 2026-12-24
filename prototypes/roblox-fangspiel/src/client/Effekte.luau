-- Kleine Würfel statt runder Partikel: Slide-Funken, Fangen, Landen.
local RunService = game:GetService("RunService")

local MENGE = 90
local teile = {}
local ordner = Instance.new("Folder")
ordner.Name = "Effekte"
ordner.Parent = workspace
local naechstes = 0

for i = 1, MENGE do
	local teil = Instance.new("Part")
	teil.Material = Enum.Material.Neon
	teil.Anchored = true
	teil.CanCollide = false
	teil.CanQuery = false
	teil.CanTouch = false
	teil.CastShadow = false
	teil.Transparency = 1
	teil.Size = Vector3.new(0.1, 0.1, 0.1)
	teil.Parent = ordner
	teile[i] = { teil = teil, ort = Vector3.zero, tempo = Vector3.zero, rest = 0 }
end

RunService.Heartbeat:Connect(function(dt)
	for _, w in teile do
		if w.rest > 0 then
			w.rest -= dt
			w.tempo -= Vector3.new(0, 50 * dt, 0)
			w.ort += w.tempo * dt
			w.teil.CFrame = CFrame.new(w.ort) * CFrame.Angles(w.rest * 9, w.rest * 7, 0)
			if w.rest <= 0 then
				w.teil.Transparency = 1
			end
		end
	end
end)

local Effekte = {}

function Effekte.wuerfel(ort: Vector3, farbe: Color3, anzahl: number, tempo: number, groesse: number)
	for _ = 1, anzahl do
		naechstes = naechstes % MENGE + 1
		local w = teile[naechstes]
		local g = groesse * (0.6 + math.random() * 0.8)
		w.teil.Size = Vector3.new(g, g, g)
		w.teil.Color = farbe
		w.teil.Transparency = 0
		w.ort = ort
		w.tempo = Vector3.new(math.random() - 0.5, math.random() * 0.7 + 0.1, math.random() - 0.5) * 2 * tempo
		w.rest = 0.25 + math.random() * 0.25
	end
end

return Effekte
