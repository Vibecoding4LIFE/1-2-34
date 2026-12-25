--!strict
-- Höhenkarte, Gezeiten und Trefferkreise. Läuft gleich auf Server und Client.
local EncodingService = game:GetService("EncodingService")
local Daten = require(script.Parent.Daten)
local Hoehe = require(script.Parent.Hoehe)

local Welt = {}
local karte = EncodingService:Base64Decode(buffer.fromstring(Hoehe))
local N, HALB = Daten.Karte.raster, Daten.Karte.halb
local EBBE, FLUT = Daten.Karte.ebbe, Daten.Karte.flut

Welt.PHASEN = {
	{ id = "flut", name = "Flut", dauer = 90 },
	{ id = "ebbt", name = "Wasser sinkt", dauer = 14 },
	{ id = "ebbe", name = "Ebbe", dauer = 90 },
	{ id = "flutet", name = "Wasser steigt", dauer = 14 },
}
local RUNDE = 208

function Welt.hoehe(x: number, y: number): number
	local u = math.clamp((x / HALB + 1) / 2 * (N - 1), 0, N - 1.001)
	local v = math.clamp((y / HALB + 1) / 2 * (N - 1), 0, N - 1.001)
	local i, j = math.floor(u), math.floor(v)
	local a, b, k = u - i, v - j, j * N + i
	local o = buffer.readu8(karte, k) * (1 - a) + buffer.readu8(karte, k + 1) * a
	local w = buffer.readu8(karte, k + N) * (1 - a) + buffer.readu8(karte, k + N + 1) * a
	return (o * (1 - b) + w * b) / 200 - 0.75
end

-- Wasserstand hängt nur von der gemeinsamen Serverzeit ab, muss also nie gesendet werden.
function Welt.gezeiten(zeit: number): (number, any, number)
	local t = zeit % RUNDE
	for _, p in Welt.PHASEN do
		if t < p.dauer then
			local k = t / p.dauer
			k = k * k * (3 - 2 * k)
			local stand = if p.id == "flut" then FLUT elseif p.id == "ebbe" then EBBE elseif p.id == "ebbt" then FLUT + (EBBE - FLUT) * k else EBBE + (FLUT - EBBE) * k
			return stand, p, p.dauer - t
		end
		t -= p.dauer
	end
	return FLUT, Welt.PHASEN[1], 0
end

function Welt.tiefe(stand: number, x: number, y: number): number
	return stand - Welt.hoehe(x, y)
end

-- 1 = Tier fühlt sich hier wohl, unter 0 = falsches Element
function Welt.passt(id: string, stand: number, x: number, y: number): number
	if math.abs(x) > 2300 or math.abs(y) > 2300 then
		return -1
	end
	local g, d = Daten.Tiere[id].geh, Welt.tiefe(stand, x, y)
	if g == "F" then
		return if d < 0.02 then 1 else 0.5
	elseif g == "B" then
		return if math.abs(d) < 0.25 then 1 else 0.4
	elseif g == "W" then
		return math.clamp((d - 0.03) * 12, -1, 1)
	end
	return math.clamp((0.01 - d) * 12, -1, 1)
end

function Welt.naechste(x: number, y: number): (number, number)
	local best, weit = 1, math.huge
	for i, q in Daten.Inseln do
		local d = math.sqrt((x - q.x) ^ 2 + (y - q.y) ^ 2)
		if d < weit then
			best, weit = i, d
		end
	end
	return best, weit
end

function Welt.wdiff(a: number, b: number): number
	local d = (a - b) % (2 * math.pi)
	return if d > math.pi then d - 2 * math.pi else d
end

function Welt.alpha(stufe: number, xp: number): number
	return if stufe == 4 then math.clamp(math.floor((xp - Daten.Stufen[4].xp) / 700), 0, 8) else 0
end

return Welt
