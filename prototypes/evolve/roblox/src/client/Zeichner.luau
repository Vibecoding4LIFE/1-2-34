--!strict
-- Zeichnet mit wiederverwendeten ImageLabels. Alle Orte laufen über Scale, weil Offset nur ganze Pixel kann und sonst ruckelt.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Daten = require(ReplicatedStorage:WaitForChild("Evolve"):WaitForChild("Daten")) :: any
local Bilder = require(script.Parent.Bilder)

local Zeichner = {}
local WEISS = Color3.new(1, 1, 1)
Zeichner.FEIND = Color3.fromHex("ff3b30")
Zeichner.BEUTE = Color3.fromHex("ffc21a")

export type Flaeche = { rahmen: GuiObject, labels: { any }, n: number, w: number, h: number }

function Zeichner.flaeche(rahmen: GuiObject): Flaeche
	return { rahmen = rahmen, labels = {}, n = 0, w = 1, h = 1 }
end
function Zeichner.beginn(f: Flaeche)
	local g = f.rahmen.AbsoluteSize
	f.n, f.w, f.h = 0, math.max(1, g.X), math.max(1, g.Y)
end
function Zeichner.ende(f: Flaeche)
	for i = f.n + 1, #f.labels do
		local l = f.labels[i]
		if not l.sichtbar then
			break
		end
		l.sichtbar = false
		l.gui.Visible = false
	end
end

-- x, y: Mitte in Pixeln; w, h: Größe in Pixeln; rot: Bogenmaß
function Zeichner.bild(f: Flaeche, inhalt: string, rx: number, ry: number, rw: number, rh: number, x: number, y: number, w: number, h: number, rot: number, durch: number, farbe: Color3?)
	f.n += 1
	local l = f.labels[f.n]
	if not l then
		local g = Instance.new("ImageLabel")
		g.BackgroundTransparency = 1
		g.BorderSizePixel = 0
		g.AnchorPoint = Vector2.new(0.5, 0.5)
		g.ZIndex = f.n
		g.Parent = f.rahmen
		l = { gui = g, sichtbar = true, inhalt = "", rx = -1, ry = -1, rw = -1, rh = -1, durch = 0, farbe = WEISS }
		f.labels[f.n] = l
	end
	local g = l.gui
	if l.inhalt ~= inhalt then
		l.inhalt = inhalt
		g.ImageContent = Bilder.inhalt[inhalt]
	end
	if l.rx ~= rx or l.ry ~= ry or l.rw ~= rw or l.rh ~= rh then
		l.rx, l.ry, l.rw, l.rh = rx, ry, rw, rh
		g.ImageRectOffset = Vector2.new(rx, ry)
		g.ImageRectSize = Vector2.new(rw, rh)
	end
	local c = farbe or WEISS
	if l.farbe ~= c then
		l.farbe = c
		g.ImageColor3 = c
	end
	if math.abs(l.durch - durch) > 0.004 then
		l.durch = durch
		g.ImageTransparency = durch
	end
	g.Position = UDim2.fromScale(x / f.w, y / f.h)
	g.Size = UDim2.fromScale(w / f.w, h / f.h)
	g.Rotation = math.deg(rot)
	if not l.sichtbar then
		l.sichtbar = true
		g.Visible = true
	end
end

-- Einzelbild aus einem Bogen, k = Pixel je Einheit
function Zeichner.sprite(f: Flaeche, name: string, x: number, y: number, rot: number, k: number, durch: number, farbe: Color3?, kx: number?, ky: number?)
	local s = Daten.Sprites[name]
	local a, b = kx or 1, ky or 1
	local mx, my = (s[6] + s[4] / s[8] / 2) * a * k, (s[7] + s[5] / s[8] / 2) * b * k
	local c, i = math.cos(rot), math.sin(rot)
	Zeichner.bild(f, "bogen" .. s[1], s[2], s[3], s[4], s[5], x + mx * c - my * i, y + mx * i + my * c, s[4] / s[8] * a * k, s[5] / s[8] * b * k, rot, durch, farbe)
end

local DREHPUNKT = 20
local px, py, ph = {}, {}, {}
-- Mittellinie des Körpers als laufende Welle
local function wirbel(t: any, zeit: number, spd: number, bend: number): (number, number)
	local n = if t.welle > 10 then 9 else 5
	local st = (t.x1 - t.x0) / n
	local amp, k = t.welle * (0.35 + 0.65 * math.min(1, spd)), t.k / 100
	local function th(s: number): number
		local d = DREHPUNKT - s
		local e = math.clamp(d / 160, -0.12, 1.15)
		return amp * k * 1.15 * math.cos(zeit - k * 3 * d) * (if d > 0 then 0.15 + e else e * 1.4) + bend * t.biegung * (if d > 0 then -e else -e * 1.6)
	end
	local i0 = math.clamp(math.round((DREHPUNKT - t.x0) / st), 0, n)
	px[i0], py[i0], ph[i0] = t.x0 + i0 * st, 0, th(DREHPUNKT)
	for i = i0 + 1, n do
		local h = th(t.x0 + (i - 0.5) * st)
		px[i], py[i], ph[i] = px[i - 1] + math.cos(h) * st, py[i - 1] + math.sin(h) * st, h
	end
	for i = i0 - 1, 0, -1 do
		local h = th(t.x0 + (i + 0.5) * st)
		px[i], py[i], ph[i] = px[i + 1] - math.cos(h) * st, py[i + 1] - math.sin(h) * st, h
	end
	return n, st
end

local function misch(a: number, b: number, t: number): number
	return a + (b - a) * t
end

-- o: zeit, spd, bend, rand (Farbe), fly, act, durch
function Zeichner.tier(f: Flaeche, id: string, x: number, y: number, rot: number, k: number, o: any)
	local t = Daten.Tiere[id]
	local n, st = wirbel(t, o.zeit, o.spd, o.bend)
	local cr, sr = math.cos(rot), math.sin(rot)
	local durch = o.durch or 0

	local function koerper(name: string, farbe: Color3?)
		local s = Daten.Sprites[name]
		local my = s[7] + s[5] / s[8] / 2
		for i = 0, n - 1 do
			local h = math.atan2(py[i + 1] - py[i], px[i + 1] - px[i])
			local von = if i == 0 then 0 else math.clamp(math.floor((t.x0 + i * st - s[6]) * s[8]) - 1, 0, s[4])
			local bis = if i == n - 1 then s[4] else math.clamp(math.ceil((t.x0 + (i + 1) * st - s[6]) * s[8]) + 3, 0, s[4])
			local mx = (von + bis) / 2 / s[8] + s[6] - (t.x0 + i * st)
			local c, si = math.cos(h), math.sin(h)
			local lx, ly = px[i] + mx * c - my * si, py[i] + mx * si + my * c
			Zeichner.bild(f, "bogen" .. s[1], s[2] + von, s[3], bis - von, s[5], x + (lx * cr - ly * sr) * k, y + (lx * sr + ly * cr) * k, (bis - von) / s[8] * k, s[5] / s[8] * k, rot + h, durch, farbe)
		end
	end
	local function teile(oben: boolean, rand: Color3?)
		local m = math.min(1, o.spd)
		for _, q in t.teile do
			if q.oben ~= oben or (rand and q.ohneRand) then
				continue
			end
			local u = math.clamp((q.x - t.x0) / st, 0, n - 0.001)
			local i = math.floor(u)
			local a = u - i
			local h = misch(ph[i], ph[i + 1], a)
			local jx, jy = misch(px[i], px[i + 1], a), misch(py[i], py[i + 1], a)
			local ox, oy, w, ky = 0, 0, 0, 1
			local z = o.zeit
			local sw = math.sin(z + q.ph)
			if q.art == "leg" then
				ox, oy = sw * 12 * m, -2 - math.max(0, math.cos(z + q.ph)) * 2 * m
				w = -sw * 0.3 * m + (if q.x < 0 then 0.25 else -0.2)
			elseif q.art == "fin" then
				w, ky = 0.45 + math.sin(z * 0.6) * 0.22 + m * 0.25, 0.86 + 0.14 * math.sin(z * 0.6 + 1)
			elseif q.art == "claw" then
				w = q.a + math.sin(z * 0.35 + q.ph) * 0.1 - o.act * (if q.ph ~= 0 then 0 else 0.9)
			elseif q.art == "manta" then
				local s = math.sin(z * 0.42)
				w, ky = 0.06 * s, 0.84 + 0.16 * s + o.act * 0.1
			elseif q.art == "wing" then
				local s = math.sin(z * 1.15)
				w, ky = misch(0.95, 0.04 - s * 0.1, o.fly), misch(0.8, 0.84 + 0.2 * s, o.fly)
			elseif q.art == "glied" then
				local s = math.sin(z * 1.3 + q.ph) * (if q.leer then math.max(0.4, m) else m)
				w, ky = q.a - s * 0.26, 1 - math.abs(s) * 0.08
			elseif q.art == "antenne" then
				w = math.sin(z * 0.4 + q.ph) * 0.12
			elseif q.art == "schwanz" then
				w = math.sin(z * 0.5) * 0.22 - o.bend * 0.6
			elseif q.art == "fuss" then
				if o.fly > 0.5 then
					continue
				end
				ox = sw * 13 * m
			end
			-- Gelenk im Körper, dann Bewegung; linke Teile sind gespiegelt
			local gx, gy = ox, q.y + oy * q.s
			local c, si = math.cos(h), math.sin(h)
			local lx, ly = jx + gx * c - gy * si, jy + gx * si + gy * c
			Zeichner.sprite(f, if rand then q.b .. "_r" else q.b, x + (lx * cr - ly * sr) * k, y + (lx * sr + ly * cr) * k, rot + h + w * q.s, k, durch, rand, 1, ky)
		end
	end
	if o.rand then
		teile(false, o.rand)
		koerper(id .. "_r", o.rand)
		teile(true, o.rand)
	end
	teile(false)
	koerper(id)
	teile(true)
end

-- Karte: nächstniedrigerer Wasserstand deckend, der nächste blendet darüber
local HALB = Daten.Karte.halb
function Zeichner.karte(f: Flaeche, stand: number, mx: number, my: number, k: number)
	local u = math.clamp((stand - Daten.Karte.ebbe) / (Daten.Karte.flut - Daten.Karte.ebbe), 0, 1) * 4
	local i = math.floor(u + 0.001)
	local rest = u - i
	local function stufe(s: number, durch: number)
		if s == 0 or s == 4 then
			for q = 0, 3 do
				local x, y = (q % 2 - 0.5) * HALB, (math.floor(q / 2) - 0.5) * HALB
				Zeichner.bild(f, (if s == 0 then "karte_ebbe" else "karte_flut") .. (q + 1), 0, 0, 0, 0, f.w / 2 + (x - mx) * k, f.h / 2 + (y - my) * k, HALB * k + 1, HALB * k + 1, 0, durch)
			end
		else
			Zeichner.bild(f, "karte_mitte" .. s, 0, 0, 0, 0, f.w / 2 - mx * k, f.h / 2 - my * k, HALB * 2 * k, HALB * 2 * k, 0, durch)
		end
	end
	stufe(math.min(i, 4), 0)
	if rest > 0.004 and i < 4 then
		stufe(i + 1, 1 - rest)
	end
end

return Zeichner
