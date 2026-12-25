--!strict
-- Ein Bewegungsschritt. Der Server rechnet damit verbindlich, der Client sagt damit das eigene Tier voraus.
local Daten = require(script.Parent.Daten)
local Welt = require(script.Parent.Welt)

local Bewegung = {}
local fest = {}
for _, d in Daten.Deko do
	if d.col > 0 then
		table.insert(fest, d)
	end
end
Bewegung.fest = fest

function Bewegung.schritt(e: any, dt: number, stand: number)
	local t = Daten.Tiere[e.id]
	local c = e.ctl
	local d = Welt.tiefe(stand, e.x, e.y)
	local nass = d > 0.015
	e.nass, e.d = nass, d
	local fliegt = t.geh == "F" and (nass or (c.sprint and c.m > 0.3 and e.puste > 0))
	e.fly += ((if fliegt then 1 else 0) - e.fly) * math.min(1, dt * 5)
	local f = 1
	if t.geh == "L" and nass then
		f = 0.72 - 0.22 * math.clamp(d * 6, 0, 1)
	elseif t.geh == "W" and not nass then
		f = 0.42
	end
	if e.fly > 0.5 then
		f = 1.1
	end
	local rennt = c.sprint and c.m > 0.2 and e.puste > 0 and not e.leer
	if rennt then
		e.puste -= dt * 27
		if e.puste <= 0 then
			e.puste, e.leer = 0, true
		end
	else
		e.puste = math.min(100, e.puste + dt * (if c.m < 0.15 then 26 else 15))
		if e.puste > 22 then
			e.leer = false
		end
	end
	e.rennt = rennt
	local ziel = c.a + (if e.wirr > 0 then math.pi else 0)
	local wd = Welt.wdiff(ziel, e.rot)
	local dreh = (7.6 - t.stufe * 0.85) * (if e.dash then 0.25 else 1) * dt
	if c.m > 0.08 and e.gehalten <= 0 then
		e.rot += math.clamp(wd, -dreh, dreh)
	end
	e.bend += ((if c.m > 0.08 then math.clamp(wd * 0.55, -0.62, 0.62) else 0) - e.bend) * math.min(1, dt * 7)
	local v = if e.gehalten > 0 then 0 else Daten.Stufen[t.stufe].tempo * f * c.m * (if rennt then 1.75 else 1)
	local g = math.min(1, dt * (if e.stumm > 0 then 3 else 8.5))
	e.vx += (math.cos(e.rot) * v - e.vx) * g
	e.vy += (math.sin(e.rot) * v - e.vy) * g
	if e.dash then
		e.dash.t -= dt
		local k = math.clamp(e.dash.t / e.dash.d, 0, 1) * 0.75 + 0.25
		e.vx, e.vy = e.dash.vx * k, e.dash.vy * k
		if e.dash.t <= 0 then
			e.dash = nil
		end
	end
	e.x = math.clamp(e.x + e.vx * dt, -2330, 2330)
	e.y = math.clamp(e.y + e.vy * dt, -2330, 2330)
	if e.z < 0.3 and e.fly < 0.6 then
		for _, o in fest do
			local r = o.col + e.len * 0.22
			local x, y = e.x - o.x, e.y - o.y
			if x < r and x > -r and y < r and y > -r then
				local q = math.sqrt(x * x + y * y)
				if q < r and q > 0.01 then
					e.x, e.y = o.x + x / q * r, o.y + y / q * r
				end
			end
		end
	end
end

return Bewegung
