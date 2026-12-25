--!strict
-- Spielregeln auf dem Server: Tiere, Futter, Bisse, Fähigkeiten, Computertiere.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Evolve = ReplicatedStorage:WaitForChild("Evolve")
local Daten = require(Evolve.Daten) :: any
local Welt = require(Evolve.Welt)
local Bewegung = require(Evolve.Bewegung)

type Tier = any
local Spiel = {}
Spiel.tiere = {} :: { Tier }
Spiel.futter = {} :: { [number]: any }
Spiel.stand = Daten.Karte.flut
Spiel.zeit = 0
-- Ereignisse dieses Takts; Main sendet und leert sie
Spiel.ereignisse = {} :: { any }
Spiel.futterNeu = {} :: { any }
Spiel.futterWeg = {} :: { number }
Spiel.gestorben = {} :: { any }
local BOTS, FUTTER = 28, 420
local warte: { { i: number, t: number } } = {}
local tierNr, futterNr, futterZahl = 0, 0, 0
local rnd = math.random
local TAU = 2 * math.pi

local art, stufe, hyp
function art(e: Tier): any
	return Daten.Tiere[e.id]
end
function stufe(e: Tier): number
	return Daten.Tiere[e.id].stufe
end
function hyp(x: number, y: number): number
	return math.sqrt(x * x + y * y)
end
local function melde(typ: string, x: number, y: number, a: any?, b: any?)
	table.insert(Spiel.ereignisse, { typ, math.round(x), math.round(y), a, b } :: { any })
end
local function sollLaenge(e: Tier): number
	return Daten.Stufen[stufe(e)].laenge * (1 + Welt.alpha(stufe(e), e.xp) * 0.035)
end
function Spiel.maxLeben(e: Tier): number
	return Daten.Stufen[stufe(e)].leben * (1 + Welt.alpha(stufe(e), e.xp) * 0.06)
end
local maxLeben = Spiel.maxLeben

local function freierName(): string
	for _ = 1, 30 do
		local n = Daten.Namen[rnd(#Daten.Namen)]
		local frei = true
		for _, e in Spiel.tiere do
			if e.name == n then
				frei = false
				break
			end
		end
		if frei then
			return n
		end
	end
	return Daten.Namen[rnd(#Daten.Namen)]
end

function Spiel.neuesTier(id: string, x: number, y: number, name: string?, spieler: Player?): Tier
	tierNr = tierNr % 65000 + 1
	local r = Daten.Stufen[Daten.Tiere[id].stufe]
	local e = {
		nr = tierNr, id = id, x = x, y = y, vx = 0, vy = 0, rot = rnd() * TAU, bend = 0, hp = r.leben, puste = 100, leer = false,
		xp = r.xp, len = r.laenge * 0.6, z = 0, fly = 0, d = 0, nass = false, rennt = false, luft = 1, seit = 9,
		cd = 0, biss = 0, unver = if spieler then 4 else 0, gehalten = 0, wirr = 0, schild = 0, unsicht = 0, freund = 0, seih = 0, wucht = 0, stumm = 0, dreh = 0, act = 0,
		ctl = { a = 0, m = 0, sprint = false, act = false },
		ki = { t = rnd() * 0.3, a = rnd() * TAU, satt = 0, hetz = 0 },
		name = name or freierName(), spieler = spieler, jagd = 0, start = Spiel.zeit,
	}
	table.insert(Spiel.tiere, e)
	return e
end

-- Freier Platz in der Welt des Tiers, mit Abstand zu anderen
function Spiel.ort(welt: number, id: string, fuerSpieler: boolean): (number, number)
	local q = Daten.Inseln[welt]
	for versuch = 1, 90 do
		local a = rnd() * TAU
		local r = if q.riff then 260 + rnd() * 560 else math.sqrt(rnd()) * q.r * 0.8
		local x, y = q.x + math.cos(a) * r, q.y + math.sin(a) * r
		if Welt.passt(id, Spiel.stand, x, y) < 0.3 then
			continue
		end
		local frei = true
		for _, d in Bewegung.fest do
			if hyp(d.x - x, d.y - y) < d.col + 45 then
				frei = false
				break
			end
		end
		local abstand = if fuerSpieler then 420 - versuch * 3 else 850 - versuch * 8
		for _, e in Spiel.tiere do
			if (fuerSpieler or e.spieler) and hyp(e.x - x, e.y - y) < abstand then
				frei = false
				break
			end
		end
		if frei then
			return x, y
		end
	end
	return q.x + (if q.riff then 430 else 0), q.y
end

-- Pro Welt höchstens 2 Computertiere der Stufe 4 und 3 der Stufe 3
local function voll(welt: number, r: number): boolean
	if r < 3 then
		return false
	end
	local n = 0
	for _, e in Spiel.tiere do
		if not e.spieler and not e.tot and art(e).welt == welt and stufe(e) == r then
			n += 1
		end
	end
	return n >= (if r == 3 then 3 else 2)
end

local function botNeu(i: number)
	local w, z = i % 4 + 1, rnd()
	local r = if z < 0.4 then 1 elseif z < 0.72 then 2 elseif z < 0.9 then 3 else 4
	while voll(w, r) do
		r -= 1
	end
	local id = Daten.Welten[w].tiere[r]
	local x, y = Spiel.ort(w, id, false)
	local e = Spiel.neuesTier(id, x, y)
	e.heim = i
	e.xp += rnd() * 90 * r
	e.len = sollLaenge(e)
end

local function futterDazu(k: string, x: number, y: number, ende: number?)
	futterNr = futterNr % 65000 + 1
	while Spiel.futter[futterNr] do
		futterNr = futterNr % 65000 + 1
	end
	local q = { nr = futterNr, k = k, x = x, y = y, ende = ende }
	Spiel.futter[futterNr] = q
	futterZahl += 1
	table.insert(Spiel.futterNeu, q)
end
local function futterFort(nr: number)
	Spiel.futter[nr] = nil
	futterZahl -= 1
	table.insert(Spiel.futterWeg, nr)
end
local function futterWachsen()
	for _ = 1, 12 do
		local w = rnd(5)
		local x, y, k
		if w < 5 then
			local q = Daten.Inseln[w]
			local a, z = rnd() * TAU, rnd()
			local r = if q.riff then 180 + rnd() * 760 else math.sqrt(rnd()) * q.r
			x, y = q.x + math.cos(a) * r, q.y + math.sin(a) * r
			k = Daten.FutterJeWelt[w][if z < 0.42 then 1 elseif z < 0.78 then 2 elseif z < 0.94 then 3 else 4]
		else
			x, y = (rnd() * 2 - 1) * 2150, (rnd() * 2 - 1) * 2150
			k = if hyp(x, y) < 330 then (if rnd() < 0.3 then "perle" else "frucht") else ({ "wurm", "muschel", "plankton" })[rnd(3)]
		end
		local h = Welt.hoehe(x, y)
		if (w == 3 and h > -0.31) or (w < 5 and w ~= 3 and h < 0.1) then
			continue
		end
		local frei = true
		for _, d in Bewegung.fest do
			if hyp(d.x - x, d.y - y) < d.col + 16 then
				frei = false
				break
			end
		end
		if frei then
			futterDazu(k, x, y)
			return
		end
	end
end

-- ---- Kampf
local function kreis(e: Tier, x: number, r: number, y: number): (number, number, number)
	local k, c, s = e.len / 200, math.cos(e.rot), math.sin(e.rot)
	return e.x + (x * c - y * s) * k, e.y + (x * s + y * c) * k, r * k
end
local function beruehrt(px: number, py: number, pr: number, e: Tier): boolean
	local h = art(e).treffer
	local x, y, r = kreis(e, h.kopf[1], h.kopf[2], 0)
	if hyp(x - px, y - py) < r + pr then
		return true
	end
	for _, q in h.koerper do
		x, y, r = kreis(e, q[1], q[2], q[3])
		if hyp(x - px, y - py) < r + pr then
			return true
		end
	end
	x, y, r = kreis(e, h.schwanz[1], h.schwanz[2], 0)
	return hyp(x - px, y - py) < r + pr
end
local function sichtbar(e: Tier): boolean
	return not (e.unsicht > 0) and not (e.versteckt and e.seit > 1.2)
end
local function gewinn(e: Tier, n: number)
	e.xp += n
	e.hp = math.min(maxLeben(e), e.hp + n * 0.12)
end
local function stirb(e: Tier, von: Tier?, grund: string?)
	if e.tot then
		return
	end
	e.tot = true
	local r = stufe(e)
	melde("tot", e.x, e.y, math.round(e.len))
	for _ = 1, 2 + r * 2 do
		futterDazu("fleisch", e.x + (rnd() - 0.5) * e.len * 0.8, e.y + (rnd() - 0.5) * e.len * 0.8, 25)
	end
	if von and not von.tot then
		local n = 30 * r * r
		gewinn(von, n)
		von.puste = math.min(100, von.puste + 30)
		von.jagd += 1
		melde("punkte", von.x, von.y - von.len * 0.5, n, von.nr)
	end
	if e.spieler then
		table.insert(Spiel.gestorben, { spieler = e.spieler, id = e.id, xp = math.round(e.xp), von = if von then von.name else grund, vonId = von and von.id, jagd = e.jagd, zeit = Spiel.zeit - e.start })
	end
end
local function schaden(e: Tier, m: number, von: Tier?): boolean
	if e.unver > 0 or e.tot then
		return false
	end
	if e.schild > 0 then
		m *= 0.2
		if von and e.id == "oryx" then
			von.hp -= 20
			melde("schaden", von.x, von.y - von.len * 0.3, 20, von.nr)
			if von.hp <= 0 then
				stirb(von, e)
			end
		end
	end
	e.hp -= m
	e.seit = 0
	melde("schaden", e.x, e.y - e.len * 0.3, math.round(m), e.nr)
	if e.hp <= 0 then
		stirb(e, von)
	end
	return true
end
local function stossWeg(e: Tier, x: number, y: number, v: number)
	local a = math.atan2(e.y - y, e.x - x)
	e.vx += math.cos(a) * v
	e.vy += math.sin(a) * v
	e.stumm = 0.25
end
local function umkreis(e: Tier, r: number, f: (Tier) -> ())
	for _, o in Spiel.tiere do
		if o ~= e and not o.tot and hyp(o.x - e.x, o.y - e.y) < r + o.len * 0.3 then
			f(o)
		end
	end
end

local faehigkeiten: { [string]: (e: Tier, t: any, dash: (number, number) -> ()) -> () } = {
	kegel = function(e)
		melde("kegel", e.x, e.y, e.rot)
		umkreis(e, 210, function(o)
			if math.abs(Welt.wdiff(math.atan2(o.y - e.y, o.x - e.x), e.rot)) < 0.75 then
				o.wirr = 2.2
			end
		end)
	end,
	sprung = function(e, t, dash)
		dash(560, 0.55)
		e.sprung = { t = 0, wucht = t.wucht }
	end,
	rolle = function(e, _, dash)
		dash(620, 0.38)
		e.unver = math.max(e.unver, 0.42)
		e.dreh = 0.38
	end,
	griff = function(e, _, dash)
		dash(700, 0.3)
		e.dash.griff = true
	end,
	stoss = function(e, t, dash)
		dash(if t.stoss then 640 else 760, 0.32)
		e.dash.stoss = true
		e.dash.kick = t.stoss
	end,
	haken = function(e, _, dash)
		e.rot = e.ctl.a
		dash(720, 0.24)
	end,
	heilen = function(e)
		e.hp = math.min(maxLeben(e), e.hp + maxLeben(e) * 0.45)
		e.freund = 4
		melde("heilen", e.x, e.y)
	end,
	schild = function(e)
		e.schild = 2.5
	end,
	ring = function(e)
		e.dreh = 0.5
		melde("ring", e.x, e.y, 230)
		umkreis(e, 200, function(o)
			stossWeg(o, e.x, e.y, 720)
			if stufe(o) <= stufe(e) then
				schaden(o, 22, e)
			end
		end)
	end,
	sammeln = function(e)
		e.seih = 1.4
	end,
	koeder = function(e)
		e.unsicht = 2.6
		melde("schwanz", e.x - math.cos(e.rot) * e.len * 0.5, e.y - math.sin(e.rot) * e.len * 0.5, e.rot)
	end,
	lauern = function(e)
		e.unsicht = 4
		e.wucht = 4.6
	end,
}
local function faehigkeit(e: Tier)
	local t = art(e)
	if e.cd > 0 or e.gehalten > 0 then
		return
	end
	e.cd = t.cd
	e.act = 1
	e.seit = 0
	faehigkeiten[t.art](e, t, function(v, d)
		e.dash = { vx = math.cos(e.rot) * v, vy = math.sin(e.rot) * v, d = d, t = d }
	end)
end

local function beissen(e: Tier)
	if e.biss > 0 or e.z > 0.15 or e.gehalten > 0 or e.tot then
		return
	end
	local h = art(e).treffer.kopf
	local px, py, pr = kreis(e, h[1], h[2], 0)
	if e.dash and e.dash.stoss then
		pr *= 1.5
	end
	local r = stufe(e)
	for _, o in Spiel.tiere do
		if o == e or o.tot or o.unver > 0 or o.z > 0.3 then
			continue
		end
		local weit = (e.len + o.len) * 0.62
		if math.abs(o.x - e.x) > weit or math.abs(o.y - e.y) > weit then
			continue
		end
		local ro, m, hinten = stufe(o), 0, false
		if ro <= r then
			if beruehrt(px, py, pr, o) then
				m = Daten.Stufen[r].biss * (if ro == r then 0.55 else 1) * (if e.wucht > 0 then 2 else 1) * (if e.dash and e.dash.stoss then 1.35 else 1)
			end
		else
			local s = art(o).treffer.schwanz
			local x, y, q = kreis(o, s[1], s[2], 0)
			if hyp(x - px, y - py) < q + pr then
				m, hinten = maxLeben(o) * 0.12, true
			end
		end
		if m <= 0 then
			continue
		end
		e.biss = if ro == r then 0.7 else 0.6
		e.act = 1
		e.seit = 0
		if schaden(o, m, e) and not o.tot then
			stossWeg(o, e.x, e.y, if e.dash and e.dash.kick then 900 else 260)
			if e.dash and e.dash.griff then
				o.gehalten = 1.1
				e.dash.t = 0
			end
			if hinten then
				e.puste = math.min(100, e.puste + 45)
				gewinn(e, 12 * r)
			end
		end
		if e.wucht > 0 then
			e.wucht, e.unsicht = 0, 0
		end
		return
	end
end

-- ---- Computertiere: fliehen, jagen, fressen, passendes Element suchen
local function denke(e: Tier)
	local k, t, stand = e.ki, art(e), Spiel.stand
	k.t = 0.18 + rnd() * 0.16
	k.satt -= k.t
	local sicht = 250 + t.stufe * 55
	local droh: Tier?, dd = nil, math.huge
	local ziel: Tier?, best = nil, 0
	for _, o in Spiel.tiere do
		if o == e or o.tot or not sichtbar(o) then
			continue
		end
		local d = hyp(o.x - e.x, o.y - e.y) - (o.len + e.len) * 0.3
		if d > sicht then
			continue
		end
		local ro = stufe(o)
		if ro > t.stufe then
			if d < dd and not (e.freund > 0) then
				dd, droh = d, o
			end
		elseif ro < t.stufe and not (o.unver > 0) and not (o.freund > 0) and k.satt <= 0 and Welt.passt(e.id, stand, o.x, o.y) > 0 then
			local w = (sicht - d) / sicht * (if o.spieler then (if t.stufe - ro > 2 then 0.2 else 0.7) else 0.8) * (e.hp / maxLeben(e))
			if w > best then
				best, ziel = w, o
			end
		end
	end
	local c, a = e.ctl, k.a
	c.sprint, c.m, c.act = false, 0.62, false
	if droh then
		a = math.atan2(e.y - droh.y, e.x - droh.x)
		c.m = 1
		c.sprint = dd < 170 and e.puste > 12
		c.act = dd < 90 and rnd() < 0.35 and t.art ~= "sammeln"
	elseif ziel and best > 0.2 then
		local d = hyp(ziel.x - e.x, ziel.y - e.y)
		a = math.atan2(ziel.y + ziel.vy * 0.25 - e.y, ziel.x + ziel.vx * 0.25 - e.x)
		c.m = 1
		c.sprint = d < 260 and e.puste > 30
		c.act = d < 190 and rnd() < 0.3 and math.abs(Welt.wdiff(a, e.rot)) < 0.4
		k.hetz += k.t
		if k.hetz > 6 then
			k.satt, k.hetz = 5, 0
		end
	else
		k.hetz = 0
		local m, f = 380, nil
		for _, q in Spiel.futter do
			local dx, dy = q.x - e.x, q.y - e.y
			if dx < m and dx > -m and dy < m and dy > -m and Daten.Futter[q.k].stufe <= t.stufe then
				local d = hyp(dx, dy)
				if d < m and Welt.passt(e.id, stand, q.x, q.y) > 0 then
					m, f = d, q
				end
			end
		end
		if f then
			a = math.atan2(f.y - e.y, f.x - e.x)
			c.act = t.art == "sammeln" and m < 160 and rnd() < 0.2
		elseif rnd() < 0.12 then
			a += (rnd() - 0.5) * 2
		end
		if t.art == "heilen" and e.hp < maxLeben(e) * 0.6 then
			c.act = true
		end
	end
	local ba, bw = a, -math.huge
	if Welt.passt(e.id, stand, e.x, e.y) < 0.1 then
		if t.geh == "W" then
			for i = 0, 15 do
				local q = i / 16 * TAU
				for _, r in { 160, 340, 640 } do
					local w = Welt.passt(e.id, stand, e.x + math.cos(q) * r, e.y + math.sin(q) * r) - r / 2200
					if w > bw then
						bw, ba = w, q
					end
				end
			end
		else
			local w = Daten.Inseln[t.welt]
			ba = math.atan2(w.y - e.y, w.x - e.x)
		end
		c.m, c.sprint = 1, e.puste > 25
	else
		local l = 70 + e.len * 0.5
		for i = 0, 11 do
			local q = a + (if i % 2 == 1 then 1 else -1) * math.ceil(i / 2) * 0.5
			local co, si = math.cos(q), math.sin(q)
			local w = math.cos(q - a) * 1.2 + math.min(0, Welt.passt(e.id, stand, e.x + co * l, e.y + si * l)) * 3 + math.min(0, Welt.passt(e.id, stand, e.x + co * l * 2.2, e.y + si * l * 2.2)) * 1.3
			for _, d in Bewegung.fest do
				local x, y = d.x - e.x, d.y - e.y
				if x > -230 and x < 230 and y > -230 and y < 230 then
					local v = x * co + y * si
					if v > 0 and v < l * 1.6 and math.abs(-x * si + y * co) < d.col + e.len * 0.25 then
						w -= 1.4
					end
				end
			end
			if w > bw then
				bw, ba = w, q
			end
		end
	end
	k.a, c.a = ba, ba
end

local ZEITEN = { "cd", "biss", "unver", "gehalten", "wirr", "schild", "unsicht", "freund", "seih", "wucht", "stumm", "dreh" }
local buesche = {}
for _, d in Daten.Deko do
	if d.typ == "busch" then
		table.insert(buesche, d)
	end
end

local function lebe(e: Tier, dt: number)
	for _, k in ZEITEN do
		if e[k] > 0 then
			e[k] = math.max(0, e[k] - dt)
		end
	end
	e.act = math.max(0, e.act - dt * 3.2)
	e.seit += dt
	e.len += (sollLaenge(e) - e.len) * math.min(1, dt * 3)
	Bewegung.schritt(e, dt, Spiel.stand)
	local t = art(e)
	-- Falsches Element: erst Luft, dann Leben
	local falsch = (t.geh == "L" and e.d > 0.1) or (t.geh == "W" and not e.nass)
	e.luft = math.clamp(e.luft + (if falsch then -dt / 9 else dt / 2.5), 0, 1)
	if e.luft <= 0 then
		e.hp -= maxLeben(e) * 0.07 * dt
		if e.hp <= 0 then
			return stirb(e, nil, if t.geh == "W" then "Ebbe" else "Flut")
		end
	end
	if e.seit > 6 then
		e.hp += maxLeben(e) * 0.025 * dt
	end
	e.hp = math.min(e.hp, maxLeben(e))
	if e.sprung then
		e.sprung.t += dt
		local q = e.sprung.t / 0.55
		e.z = math.sin(math.min(q, 1) * math.pi)
		if q >= 1 then
			local wucht = e.sprung.wucht
			e.z, e.sprung = 0, nil
			melde("ring", e.x, e.y, math.round(e.len * 0.9))
			if wucht then
				umkreis(e, e.len * 0.6, function(o)
					if stufe(o) <= stufe(e) then
						schaden(o, Daten.Stufen[stufe(e)].biss * 0.8, e)
					end
				end)
			end
		end
	end
	e.versteckt = false
	if e.fly < 0.4 and e.len < 135 then
		for _, o in buesche do
			if math.abs(o.x - e.x) < o.r and hyp(o.x - e.x, o.y - e.y) < o.r * 0.62 then
				e.versteckt = true
				break
			end
		end
	end
	if e.z < 0.3 then
		local h = t.treffer.kopf
		local kx, ky, kr = kreis(e, h[1], h[2], 0)
		kr += 13
		for nr, q in Spiel.futter do
			local dx, dy = kx - q.x, ky - q.y
			if dx > 230 or dx < -230 or dy > 230 or dy < -230 then
				continue
			end
			local F = Daten.Futter[q.k]
			if F.stufe > t.stufe then
				continue
			end
			local w = hyp(dx, dy)
			if w < kr or (e.seih > 0 and w < 230) then
				futterFort(nr)
				gewinn(e, F.xp)
				e.puste = math.min(100, e.puste + 7)
				e.act = math.max(e.act, 0.4)
				if e.spieler then
					melde("punkte", q.x, q.y - 14, F.xp, e.nr)
				end
			end
		end
	end
	beissen(e)
	if e.ctl.act then
		e.ctl.act = false
		if not e.tot then
			faehigkeit(e)
		end
	end
end

function Spiel.takt(dt: number, zeit: number)
	Spiel.zeit = zeit
	Spiel.stand = Welt.gezeiten(zeit)
	for _, e in Spiel.tiere do
		if not e.tot then
			if not e.spieler then
				e.ki.t -= dt
				if e.ki.t <= 0 then
					denke(e)
				end
			end
			lebe(e, dt)
		end
	end
	local n = #Spiel.tiere
	for i = 1, n do
		local a = Spiel.tiere[i]
		for j = i + 1, n do
			local b = Spiel.tiere[j]
			local x, y, r = b.x - a.x, b.y - a.y, (a.len + b.len) * 0.24
			if x > r or x < -r or y > r or y < -r or a.z > 0.3 or b.z > 0.3 then
				continue
			end
			local d = math.max(hyp(x, y), 0.1)
			if d < r then
				local q, m = (r - d) * 0.5, b.len / (a.len + b.len)
				a.x -= x / d * q * m
				a.y -= y / d * q * m
				b.x += x / d * q * (1 - m)
				b.y += y / d * q * (1 - m)
			end
		end
	end
	for i = n, 1, -1 do
		local e = Spiel.tiere[i]
		if e.tot then
			table.remove(Spiel.tiere, i)
			if e.heim then
				table.insert(warte, { i = e.heim, t = 4 + rnd() * 5 })
			end
		elseif not e.spieler and stufe(e) < 4 and e.xp >= Daten.Stufen[stufe(e) + 1].xp then
			local r = stufe(e) + 1
			if voll(art(e).welt, r) then
				e.xp = Daten.Stufen[r].xp - 1
			else
				e.id = Daten.Welten[art(e).welt].tiere[r]
				e.hp = maxLeben(e)
				melde("ring", e.x, e.y, 120)
			end
		end
	end
	for i = #warte, 1, -1 do
		local q = warte[i]
		q.t -= dt
		if q.t <= 0 then
			table.remove(warte, i)
			botNeu(q.i)
		end
	end
	for nr, q in Spiel.futter do
		if q.ende then
			q.ende -= dt
			if q.ende <= 0 then
				futterFort(nr)
			end
		end
	end
	if futterZahl < FUTTER then
		futterWachsen()
	end
end

function Spiel.starte(zeit: number)
	Spiel.zeit = zeit
	Spiel.stand = Welt.gezeiten(zeit)
	for _ = 1, FUTTER do
		futterWachsen()
	end
	for i = 0, BOTS - 1 do
		botNeu(i)
	end
end

function Spiel.beitreten(spieler: Player, id: string, xp: number): Tier
	local x, y = Spiel.ort(art({ id = id }).welt, id, true)
	local e = Spiel.neuesTier(id, x, y, spieler.DisplayName, spieler)
	e.xp = math.max(e.xp, xp)
	return e
end

function Spiel.entwickle(e: Tier, id: string): boolean
	local t = Daten.Tiere[id]
	if not t or e.tot or t.stufe ~= stufe(e) + 1 or e.xp < Daten.Stufen[t.stufe].xp then
		return false
	end
	local reise = t.welt ~= art(e).welt or Welt.passt(id, Spiel.stand, e.x, e.y) < 0.2
	if reise then
		e.x, e.y = Spiel.ort(t.welt, id, true)
		e.vx, e.vy = 0, 0
	end
	e.id = id
	e.hp = maxLeben(e)
	e.puste, e.leer, e.luft, e.cd, e.unver, e.z = 100, false, 1, 0, 3.5, 0
	e.dash, e.sprung = nil, nil
	melde("aufstieg", e.x, e.y)
	return true
end

function Spiel.entferne(spieler: Player)
	for i = #Spiel.tiere, 1, -1 do
		if Spiel.tiere[i].spieler == spieler then
			table.remove(Spiel.tiere, i)
		end
	end
end

return Spiel
