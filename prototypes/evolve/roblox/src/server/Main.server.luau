--!strict
-- Takt, Netzwerk und Prüfung aller Wünsche der Spieler.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")
local Evolve = ReplicatedStorage:WaitForChild("Evolve")
local Daten = require(Evolve.Daten) :: any
local Netz = require(Evolve.Netz)
local Spiel = require(script.Parent.Spiel)

local leitung = Instance.new("Folder")
leitung.Name = "Leitung"
local function neu(klasse: string, name: string): any
	local r = Instance.new(klasse)
	r.Name = name
	r.Parent = leitung
	return r
end
local bild = neu("UnreliableRemoteEvent", "Bild") -- Server -> Spieler: Positionen, 20-mal je Sekunde
local eingabe = neu("UnreliableRemoteEvent", "Eingabe") -- Spieler -> Server: Richtung und Rennen
local wunsch = neu("RemoteEvent", "Wunsch") -- Spieler -> Server: starten, Fähigkeit, entwickeln
local nachricht = neu("RemoteEvent", "Nachricht") -- Server -> Spieler: Futter, Namen, Treffer, Rangliste
leitung.Parent = ReplicatedStorage

local artNr: { [string]: number } = {}
for w, welt in Daten.Welten do
	for r, id in welt.tiere do
		artNr[id] = (w - 1) * 4 + r
	end
end

type Platz = { tier: any?, erbe: { id: string, xp: number }?, ort: { x: number, y: number }?, bereit: boolean, marken: number, zuletzt: number }
local plaetze: { [Player]: Platz } = {}

-- Höchstens 6 Wünsche auf einmal, 4 neue je Sekunde
local function darf(p: Platz): boolean
	local jetzt = os.clock()
	p.marken = math.min(6, p.marken + (jetzt - p.zuletzt) * 4)
	p.zuletzt = jetzt
	if p.marken < 1 then
		return false
	end
	p.marken -= 1
	return true
end
local function zahl(v: unknown): number?
	if type(v) == "number" and v == v and math.abs(v) < 1e6 then
		return v
	end
	return nil
end

local function alleNamen(): { any }
	local l = {}
	for _, e in Spiel.tiere do
		table.insert(l, { e.nr, e.name })
	end
	return l
end
local function allesFutter(): { any }
	local l = {}
	for _, q in Spiel.futter do
		table.insert(l, { q.nr, q.k, math.round(q.x), math.round(q.y) })
	end
	return l
end

eingabe.OnServerEvent:Connect(function(spieler: Player, a: unknown, m: unknown, rennen: unknown)
	local p = plaetze[spieler]
	local winkel, kraft = zahl(a), zahl(m)
	if not p or not p.tier or not winkel or not kraft then
		return
	end
	local c = p.tier.ctl
	c.a, c.m, c.sprint = winkel, math.clamp(kraft, 0, 1), rennen == true
end)

wunsch.OnServerEvent:Connect(function(spieler: Player, was: unknown, id: unknown)
	local p = plaetze[spieler]
	if not p or not darf(p) then
		return
	end
	if was == "bereit" then
		if not p.bereit then
			p.bereit = true
			nachricht:FireClient(spieler, "alles", allesFutter(), alleNamen())
		end
	elseif was == "faehigkeit" then
		if p.tier then
			p.tier.ctl.act = true
		end
	elseif was == "entwickeln" then
		if p.tier and type(id) == "string" then
			Spiel.entwickle(p.tier, id)
		end
	elseif was == "menue" then
		p.ort = nil
	elseif was == "start" then
		if p.tier then
			return
		end
		local start, xp = nil, 0
		if id == "weiter" and p.erbe then
			start, xp = p.erbe.id, p.erbe.xp
		elseif type(id) == "string" and Daten.Tiere[id] and Daten.Tiere[id].stufe == 1 then
			start = id
		end
		if start then
			p.erbe, p.ort = nil, nil
			p.tier = Spiel.beitreten(spieler, start, xp)
		end
	end
end)

local function dazu(spieler: Player)
	plaetze[spieler] = plaetze[spieler] or { bereit = false, marken = 6, zuletzt = os.clock() } :: any
end
Players.PlayerAdded:Connect(dazu)
for _, s in Players:GetPlayers() do
	dazu(s)
end
Players.PlayerRemoving:Connect(function(spieler)
	plaetze[spieler] = nil
	Spiel.entferne(spieler)
end)

local function jetzt(): number
	return Workspace:GetServerTimeNow()
end
Spiel.starte(jetzt())

-- Eigenes Tier, sonst Todesort, sonst (Menü) die Mangrove
local function blick(p: Platz): (number, number)
	local o = p.tier or p.ort or Daten.Inseln[1]
	return o.x, o.y
end

local puffer = buffer.create(Netz.MAX)
local function sende(spieler: Player, p: Platz, folge: number)
	local e = p.tier
	local ox, oy = blick(p)
	local weit = 1100
	if e then
		weit = Daten.Stufen[Daten.Tiere[e.id].stufe].sicht * 1.45
	end
	buffer.fill(puffer, 0, 0, Netz.KOPF)
	buffer.writeu16(puffer, 0, folge % 65536)
	if e then
		buffer.writeu16(puffer, 2, e.nr)
		buffer.writeu32(puffer, 4, math.floor(e.xp))
		buffer.writeu8(puffer, 8, math.round(e.puste))
		buffer.writeu8(puffer, 9, if e.leer then 1 else 0)
		buffer.writeu8(puffer, 10, math.round(e.luft * 255))
		buffer.writeu8(puffer, 11, math.ceil(math.clamp(e.cd, 0, 12) * 20))
		buffer.writeu16(puffer, 12, math.max(0, math.ceil(e.hp)))
		buffer.writeu16(puffer, 14, math.round(Spiel.maxLeben(e)))
		buffer.writei16(puffer, 16, math.round(math.clamp(e.vx, -1500, 1500) * 20))
		buffer.writei16(puffer, 18, math.round(math.clamp(e.vy, -1500, 1500) * 20))
	end
	local o = Netz.KOPF
	local function schreibe(q: any)
		Netz.schreibeTier(puffer, o, q, artNr[q.id], q.hp / Spiel.maxLeben(q))
		o += Netz.TIER
	end
	if e then
		schreibe(e)
	end
	for _, q in Spiel.tiere do
		if q ~= e and math.abs(q.x - ox) < weit * 1.25 and math.abs(q.y - oy) < weit and o + Netz.TIER <= Netz.MAX then
			-- Unsichtbare Tiere gar nicht erst senden, sonst könnte man sie auslesen
			if e and q.unsicht > 0 then
				continue
			end
			schreibe(q)
		end
	end
	local paket = buffer.create(o)
	buffer.copy(paket, 0, puffer, 0, o)
	bild:FireClient(spieler, paket)
end

local namenBekannt: { [number]: boolean } = {}
local rest, folge, listeIn = 0, 0, 0
RunService.Heartbeat:Connect(function(dt: number)
	rest = math.min(rest + dt, 0.2)
	if rest < Netz.TAKT then
		return
	end
	while rest >= Netz.TAKT do
		rest -= Netz.TAKT
		Spiel.takt(Netz.TAKT, jetzt())
	end
	folge += 1
	local namen, gesehen = {}, {}
	for _, e in Spiel.tiere do
		gesehen[e.nr] = true
		if not namenBekannt[e.nr] then
			table.insert(namen, { e.nr, e.name })
		end
	end
	namenBekannt = gesehen
	local neuF = {}
	for _, q in Spiel.futterNeu do
		if Spiel.futter[q.nr] == q then
			table.insert(neuF, { q.nr, q.k, math.round(q.x), math.round(q.y) })
		end
	end
	local weg, ereignisse = Spiel.futterWeg, Spiel.ereignisse
	Spiel.futterNeu, Spiel.futterWeg, Spiel.ereignisse = {}, {}, {}
	for _, g in Spiel.gestorben do
		local p = plaetze[g.spieler]
		if p then
			local t = Daten.Tiere[g.id]
			local v = math.max(1, t.stufe - 1)
			local a, b = Daten.Stufen[v].xp, Daten.Stufen[v + 1].xp
			local erbe = { id = Daten.Welten[t.welt].tiere[v], xp = math.min(g.xp * 0.5, a + (b - a) * 0.6) }
			p.ort = { x = p.tier.x, y = p.tier.y }
			p.tier, p.erbe = nil, erbe
			nachricht:FireClient(g.spieler, "tot", { von = g.von, vonId = g.vonId, id = g.id, xp = g.xp, jagd = g.jagd, zeit = g.zeit, weiter = erbe.id })
		end
	end
	Spiel.gestorben = {}
	listeIn -= Netz.TAKT
	local liste
	if listeIn <= 0 then
		listeIn = 1
		local s = table.clone(Spiel.tiere)
		table.sort(s, function(x, y)
			return x.xp > y.xp
		end)
		liste = {}
		for i, e in s do
			if i <= 5 or e.spieler then
				table.insert(liste, { i, e.name, math.floor(e.xp), e.nr })
			end
		end
	end
	for spieler, p in plaetze do
		if not p.bereit then
			continue
		end
		sende(spieler, p, folge)
		local x, y = blick(p)
		local nah = {}
		for _, q in ereignisse do
			if math.abs(q[2] - x) < 1300 and math.abs(q[3] - y) < 900 then
				table.insert(nah, q)
			end
		end
		if #neuF + #weg + #nah + #namen > 0 or liste then
			nachricht:FireClient(spieler, "takt", neuF, weg, nah, namen, liste or false)
		end
	end
end)
