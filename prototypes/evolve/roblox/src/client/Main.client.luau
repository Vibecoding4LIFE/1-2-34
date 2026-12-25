--!strict
-- Client: empfängt Positionen, glättet sie, sagt das eigene Tier voraus und zeichnet.
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")
local Evolve = ReplicatedStorage:WaitForChild("Evolve")
local Daten = require(Evolve:WaitForChild("Daten")) :: any
local Welt = require(Evolve:WaitForChild("Welt"))
local Bewegung = require(Evolve:WaitForChild("Bewegung"))
local Netz = require(Evolve:WaitForChild("Netz"))
local Bilder = require(script.Parent:WaitForChild("Bilder"))
local Zeichner = require(script.Parent:WaitForChild("Zeichner"))
local Hud = require(script.Parent:WaitForChild("Hud"))
local leitung = ReplicatedStorage:WaitForChild("Leitung")
local bild = leitung:WaitForChild("Bild") :: UnreliableRemoteEvent
local eingabe = leitung:WaitForChild("Eingabe") :: UnreliableRemoteEvent
local wunsch = leitung:WaitForChild("Wunsch") :: RemoteEvent
local nachricht = leitung:WaitForChild("Nachricht") :: RemoteEvent

GuiService.TouchControlsEnabled = false
task.spawn(function()
	for _, t in { Enum.CoreGuiType.PlayerList, Enum.CoreGuiType.Health, Enum.CoreGuiType.Backpack, Enum.CoreGuiType.EmotesMenu } do
		pcall(function()
			StarterGui:SetCoreGuiEnabled(t, false)
		end)
	end
end)

local el = Hud.el
local gui = el("ScreenGui", Players.LocalPlayer:WaitForChild("PlayerGui"), { Name = "Evolve", ResetOnSpawn = false, ScreenInsets = Enum.ScreenInsets.None, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5 })
local welt = el("Frame", gui, { Name = "Welt", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("1c5a79"), ClipsDescendants = true })
local function ebene(name: string, z: number): any
	return Zeichner.flaeche(el("Frame", welt, { Name = name, BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), ZIndex = z }))
end
local fBoden, fUnten, fTiere, fBusch, fDach, fLuft = ebene("Boden", 1), ebene("Unten", 2), ebene("Tiere", 3), ebene("Busch", 4), ebene("Dach", 5), ebene("Luft", 6)
local lRinge = el("Frame", welt, { Name = "Ringe", BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), ZIndex = 7 })
local lSchilder = el("Frame", welt, { Name = "Schilder", BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), ZIndex = 8 })
Hud.baue(gui)
Hud.zeige("laden")

local ARTEN = {}
for _, w in Daten.Welten do
	for _, id in w.tiere do
		table.insert(ARTEN, id)
	end
end
local SCHWARZ, WEISS = Color3.new(0, 0, 0), Color3.new(1, 1, 1)

-- ---- Empfang
local tiere: { [number]: any } = {}
local namen: { [number]: string } = {}
local futter: { [number]: any } = {}
local effekte: { any } = {}
local ich, eigen = 0, nil :: any
local kopf: any = nil
local folge, letzteFolge, spielzeit = 0, -1, 0

bild.OnClientEvent:Connect(function(b: buffer)
	local f = buffer.readu16(b, 0)
	local diff = if letzteFolge < 0 then 1 else (f - letzteFolge) % 65536
	if diff == 0 or diff > 32768 then
		return -- altes Paket
	end
	letzteFolge = f
	folge += diff
	ich = buffer.readu16(b, 2)
	if ich > 0 then
		kopf = {
			xp = buffer.readu32(b, 4), puste = buffer.readu8(b, 8), leer = buffer.readu8(b, 9) == 1, luft = buffer.readu8(b, 10) / 255, cd = buffer.readu8(b, 11) / 20,
			hp = buffer.readu16(b, 12), max = buffer.readu16(b, 14), vx = buffer.readi16(b, 16) / 20, vy = buffer.readi16(b, 18) / 20, zeit = os.clock(),
		}
	else
		kopf = nil
	end
	for o = Netz.KOPF, buffer.len(b) - Netz.TIER, Netz.TIER do
		local q = Netz.leseTier(b, o)
		q.t = folge * Netz.TAKT
		local e = tiere[q.nr]
		if not e or #e.weg == 0 or q.t - e.weg[#e.weg].t > 0.6 then
			e = { nr = q.nr, weg = {}, phase = math.random() * 9, gang = 0, bend = 0, da = if e then e.da else 0, x = q.x, y = q.y, rot = q.rot, blitz = 0 }
			tiere[q.nr] = e
		end
		table.insert(e.weg, q)
		if #e.weg > 8 then
			table.remove(e.weg, 1)
		end
	end
end)

local function futterDazu(q: any)
	futter[q[1]] = { k = q[2], x = q[3], y = q[4], w = 0, ph = (q[1] * 1.7) % 6.28 }
end
local function effekt(typ: string, x: number, y: number, d: number, extra: any?)
	local q = extra or {}
	q.typ, q.x, q.y, q.d, q.t = typ, x, y, d, 0
	table.insert(effekte, q)
end
local WOLKE = Color3.fromHex("fff3dc")
local ereignis: { [string]: (x: number, y: number, a: any, b: any) -> () } = {
	schaden = function(x, y, a, b)
		effekt("text", x, y, 0.9, { s = "−" .. a, farbe = Color3.fromHex(if b == ich then "ff8f80" else "ffe08a"), g = 20 })
		if tiere[b] then
			tiere[b].blitz = 0.2
		end
	end,
	punkte = function(x, y, a, b)
		if b == ich then
			effekt("text", x, y, 0.9, { s = "+" .. a, farbe = Color3.fromHex("fff4c9"), g = if a >= 30 then 26 else 17 })
		end
	end,
	tot = function(x, y, a)
		for i = 1, 9 do
			local w = i / 9 * 6.28
			effekt("wolke", x, y, 0.6, { vx = math.cos(w) * 130, vy = math.sin(w) * 130, r = a * 0.16 })
		end
	end,
	ring = function(x, y, a)
		effekt("ring", x, y, 0.5, { r = a })
	end,
	aufstieg = function(x, y)
		effekt("ring", x, y, 0.7, { r = 260, farbe = Color3.fromHex("ffe27a") })
		effekt("ring", x, y, 0.5, { r = 170 })
	end,
	kegel = function(x, y, a)
		effekt("kegel", x, y, 0.5, { a = a })
	end,
	heilen = function(x, y)
		for i = 1, 6 do
			effekt("plus", x + math.cos(i) * 30, y + math.sin(i * 2) * 26, 0.6 + i * 0.07, { vy = -45, vx = 0 })
		end
	end,
	schwanz = function(x, y, a)
		effekt("schwanz", x, y, 3, { a = a })
	end,
}
nachricht.OnClientEvent:Connect(function(was: string, a: any, b: any, c: any, d: any, e: any)
	if was == "alles" then
		for _, q in a do
			futterDazu(q)
		end
		for _, q in b do
			namen[q[1]] = q[2]
		end
	elseif was == "takt" then
		for _, nr in b do
			futter[nr] = nil
		end
		for _, q in a do
			futterDazu(q)
		end
		for _, q in c do
			local f = ereignis[q[1]]
			if f then
				f(q[2], q[3], q[4], q[5])
			end
		end
		for _, q in d do
			namen[q[1]] = q[2]
		end
		if e then
			Hud.rangliste(e, ich)
		end
	elseif was == "tot" then
		eigen, kopf = nil, nil
		task.delay(0.9, function()
			if not eigen then
				Hud.tot(a)
			end
		end)
	end
end)

-- ---- Eingabe
local tasten: { [Enum.KeyCode]: boolean } = {}
local mausRennt = false
local stick: { finger: InputObject, x: number, y: number, a: number, m: number }? = nil
local griff = el("Frame", gui, { Name = "Stick", Size = UDim2.fromOffset(116, 116), AnchorPoint = Vector2.new(0.5, 0.5), BackgroundColor3 = Color3.fromHex("0b2129"), BackgroundTransparency = 0.6, Visible = false, ZIndex = 30 })
el("UICorner", griff, { CornerRadius = UDim.new(0.5, 0) })
el("UIStroke", griff, { Color = WEISS, Transparency = 0.4, Thickness = 3 })
local knauf = el("Frame", griff, { Size = UDim2.fromOffset(52, 52), AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), BackgroundColor3 = WEISS })
el("UICorner", knauf, { CornerRadius = UDim.new(0.5, 0) })

Hud.wunsch = function(was: string, id: string?)
	wunsch:FireServer(was, id)
end
UserInputService.InputBegan:Connect(function(i: InputObject, belegt: boolean)
	if belegt then
		return
	end
	if i.UserInputType == Enum.UserInputType.MouseButton1 then
		mausRennt = true
	elseif i.UserInputType == Enum.UserInputType.MouseButton2 then
		Hud.wunsch("faehigkeit")
	elseif i.UserInputType == Enum.UserInputType.Touch then
		if not stick and i.Position.X < gui.AbsoluteSize.X * 0.6 and eigen then
			stick = { finger = i, x = i.Position.X, y = i.Position.Y, a = 0, m = 0 }
			griff.Position = UDim2.fromOffset(i.Position.X - gui.AbsolutePosition.X, i.Position.Y - gui.AbsolutePosition.Y)
			griff.Visible = true
		end
	elseif i.UserInputType == Enum.UserInputType.Keyboard then
		tasten[i.KeyCode] = true
		if i.KeyCode == Enum.KeyCode.Space then
			Hud.wunsch("faehigkeit")
		end
		local nr = table.find({ Enum.KeyCode.One, Enum.KeyCode.Two, Enum.KeyCode.Three, Enum.KeyCode.Four }, i.KeyCode)
		local id = nr and Hud.waehlbar(nr)
		if id then
			Hud.wunsch("entwickeln", id)
		end
	end
end)
UserInputService.InputChanged:Connect(function(i: InputObject)
	if stick and i == stick.finger then
		local x, y = i.Position.X - stick.x, i.Position.Y - stick.y
		local d = math.max(1, math.sqrt(x * x + y * y))
		stick.a, stick.m = math.atan2(y, x), math.min(1, d / 46)
		knauf.Position = UDim2.new(0.5, x / d * stick.m * 46, 0.5, y / d * stick.m * 46)
	end
end)
UserInputService.InputEnded:Connect(function(i: InputObject)
	if i.UserInputType == Enum.UserInputType.MouseButton1 then
		mausRennt = false
	elseif i.UserInputType == Enum.UserInputType.Keyboard then
		tasten[i.KeyCode] = nil
	elseif stick and i == stick.finger then
		stick = nil
		griff.Visible = false
		knauf.Position = UDim2.fromScale(0.5, 0.5)
	end
end)
UserInputService.WindowFocusReleased:Connect(function()
	table.clear(tasten)
	mausRennt = false
end)

local K = Enum.KeyCode
local cam = { x = Daten.Inseln[1].x, y = Daten.Inseln[1].y, sicht = 760, k = 1 }
local function lese(c: any)
	local function an(a: Enum.KeyCode, b: Enum.KeyCode): number
		return if tasten[a] or tasten[b] then 1 else 0
	end
	local x, y = an(K.D, K.Right) - an(K.A, K.Left), an(K.S, K.Down) - an(K.W, K.Up)
	if x ~= 0 or y ~= 0 then
		c.a, c.m = math.atan2(y, x), 1
	elseif stick then
		c.a, c.m = stick.a, stick.m
	elseif Hud.TOUCH then
		c.m = 0
	else
		local m = UserInputService:GetMouseLocation()
		local dx = m.X - fTiere.w / 2 - (eigen.x - cam.x) * cam.k
		local dy = m.Y - fTiere.h / 2 - (eigen.y - cam.y) * cam.k
		c.a = math.atan2(dy, dx)
		c.m = math.clamp((math.sqrt(dx * dx + dy * dy) - eigen.len * cam.k * 0.3) / 70, 0, 1)
	end
	c.sprint = mausRennt or Hud.rennen or tasten[K.LeftShift] == true
end

-- ---- Eigenes Tier: sofort selbst bewegen, dann weich an den Server angleichen
local sendeIn = 0
local function sageVoraus(dt: number, stand: number)
	local e = tiere[ich]
	if not kopf or not e then
		eigen = nil
		return
	end
	local q = e.weg[#e.weg]
	local id = ARTEN[q.art]
	if not eigen or eigen.nr ~= ich then
		eigen = { nr = ich, id = id, x = q.x, y = q.y, vx = 0, vy = 0, rot = q.rot, bend = 0, puste = kopf.puste, leer = false, fly = 0, z = 0, d = 0, nass = false, rennt = false, len = q.len, wirr = 0, gehalten = 0, stumm = 0, ctl = { a = q.rot, m = 0, sprint = false } }
		cam.x, cam.y = q.x, q.y
		Hud.zeige("spiel")
	end
	if eigen.id ~= id then
		eigen.id = id
		Hud.melde(Daten.Tiere[id].name, Daten.Tiere[id].f .. ": " .. Daten.Tiere[id].txt, true)
	end
	lese(eigen.ctl)
	eigen.len, eigen.z, eigen.leer = q.len, q.z, kopf.leer
	eigen.puste += (kopf.puste - eigen.puste) * math.min(1, dt * 6)
	eigen.wirr = if Netz.hat(q.flags, "wirr") then 1 else 0
	local fremd = Netz.hat(q.flags, "dash")
	if not fremd then
		Bewegung.schritt(eigen, dt, stand)
	else
		eigen.rot += Welt.wdiff(q.rot, eigen.rot) * math.min(1, dt * 12)
	end
	local vor = math.min(0.15, os.clock() - kopf.zeit + 0.05)
	local fx, fy = q.x + kopf.vx * vor - eigen.x, q.y + kopf.vy * vor - eigen.y
	local weit = math.sqrt(fx * fx + fy * fy)
	if weit > 260 then
		eigen.x, eigen.y = q.x, q.y
		if weit > 700 then
			cam.x, cam.y = q.x, q.y
		end
	else
		local g = if fremd then 16 elseif weit > 14 then 3 else 0
		eigen.x += fx * math.min(1, dt * g)
		eigen.y += fy * math.min(1, dt * g)
	end
	sendeIn -= dt
	if sendeIn <= 0 then
		sendeIn = Netz.TAKT
		eingabe:FireServer(eigen.ctl.a, eigen.ctl.m, eigen.ctl.sprint)
	end
end

-- ---- Wiederverwendete Schilder, Texte und Ringe
local schilder, ringe, texte = {}, {}, {}
local function schild(i: number): any
	local s = schilder[i]
	if not s then
		local r = el("Frame", lSchilder, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), Size = UDim2.fromOffset(120, 32) })
		local n = el("TextLabel", r, { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, 18), TextSize = 16, FontFace = Hud.FETT, TextColor3 = WEISS })
		Hud.umriss(n, 1.6)
		local b = el("Frame", r, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 21), Size = UDim2.fromOffset(56, 8), BackgroundColor3 = Color3.fromHex("04141a") })
		el("UICorner", b, { CornerRadius = UDim.new(0, 4) })
		local v = el("Frame", b, { Position = UDim2.fromOffset(2, 2), Size = UDim2.new(1, -4, 1, -4) })
		el("UICorner", v, { CornerRadius = UDim.new(0, 2) })
		s = { r = r, n = n, b = b, v = v }
		schilder[i] = s
	end
	return s
end

local uhr = 0
local wellen = {}
for i = 1, 16 do
	wellen[i] = { x = 0, y = 0, t = 9, d = 0 }
end

local function dekoBild(f: any, d: any, sx: number, sy: number, k: number, durch: number)
	local wackel = if d.typ == "busch" or d.typ == "dach" then math.sin(uhr * 1.3 + d.a * 3) * 0.02 else 0
	local o = (if d.typ == "dach" then 18 else 8) * k
	if d.typ ~= "flach" then
		Zeichner.sprite(f, d.b, sx + o, sy + o * 1.2, d.a + wackel, k * d.s, 0.74 + durch * 0.26, SCHWARZ)
	end
	Zeichner.sprite(f, d.b, sx, sy, d.a + wackel, k * d.s, durch)
end

local function zeichne(dt: number, stand: number)
	local ziel = if eigen then Daten.Stufen[Daten.Tiere[eigen.id].stufe].sicht else 780
	cam.sicht += (ziel - cam.sicht) * (1 - math.exp(-dt * 2))
	if eigen then
		local g = 1 - math.exp(-dt * 8)
		cam.x += (eigen.x + eigen.vx * 0.12 - cam.x) * g
		cam.y += (eigen.y + eigen.vy * 0.12 - cam.y) * g
	elseif Hud.modus == "menue" then
		cam.x, cam.y = Daten.Inseln[1].x + math.cos(uhr * 0.05) * 330, Daten.Inseln[1].y + math.sin(uhr * 0.05) * 260
	end
	local alle = { fBoden, fUnten, fTiere, fBusch, fDach, fLuft }
	for _, f in alle do
		Zeichner.beginn(f)
	end
	local W, H = fTiere.w, fTiere.h
	local k = math.sqrt(W * H / (cam.sicht * cam.sicht * 1.62))
	cam.k = k
	local function sx(x: number): number
		return W / 2 + (x - cam.x) * k
	end
	local function sy(y: number): number
		return H / 2 + (y - cam.y) * k
	end
	local bw, bh = W / k / 2, H / k / 2
	local function da(x: number, y: number, r: number): boolean
		return math.abs(x - cam.x) < bw + r and math.abs(y - cam.y) < bh + r
	end
	Zeichner.karte(fBoden, stand, cam.x, cam.y, k)
	-- kleine Wellen auf dem Wasser
	for _, w in wellen do
		w.t += dt
		if w.t > w.d then
			w.x, w.y = cam.x + (math.random() * 2 - 1) * bw, cam.y + (math.random() * 2 - 1) * bh
			w.t, w.d = 0, 2 + math.random() * 2
			w.ok = Welt.tiefe(stand, w.x, w.y) > 0.07
		end
		if w.ok then
			Zeichner.sprite(fBoden, "welle", sx(w.x + w.t * 7), sy(w.y), 0, k * 0.8, 1 - math.sin(w.t / w.d * math.pi) * 0.4)
		end
	end
	for _, d in Daten.Deko do
		if not da(d.x, d.y, d.r * 1.4) then
			continue
		end
		if d.typ == "fest" or d.typ == "flach" then
			dekoBild(fUnten, d, sx(d.x), sy(d.y), k, 0)
		else
			local nah = eigen and math.sqrt((eigen.x - d.x) ^ 2 + (eigen.y - d.y) ^ 2) < d.r + eigen.len * 0.4
			local zielD = if nah then (if d.typ == "dach" then 0.72 else 0.45) else 0
			d.durch = (d.durch or 0) + (zielD - (d.durch or 0)) * math.min(1, dt * 7)
			if d.typ == "dach" then
				Zeichner.sprite(fUnten, "kreis", sx(d.x), sy(d.y), 0, d.r / 60 * k, 0.72, SCHWARZ)
				Zeichner.sprite(fUnten, "kreis", sx(d.x), sy(d.y), 0, d.col / 45 * k, 0, Color3.fromHex("3f2a1a"))
				Zeichner.sprite(fUnten, "kreis", sx(d.x), sy(d.y), 0, d.col / 56 * k, 0, Color3.fromHex("8a6544"))
			end
			dekoBild(if d.typ == "dach" then fDach else fBusch, d, sx(d.x), sy(d.y), k, d.durch)
		end
	end
	local meine = if eigen then Daten.Tiere[eigen.id].stufe else 9
	for _, q in futter do
		if da(q.x, q.y, 30) then
			q.w = math.min(1, q.w + dt * 3)
			local F = Daten.Futter[q.k]
			local s = 0.9 * (1 + math.sin(uhr * 2.4 + q.ph) * 0.05) * q.w * (1 + (F.stufe - 1) * 0.12) * k
			Zeichner.sprite(fUnten, "kreis", sx(q.x + 3), sy(q.y + 6), 0, s * 0.24, 0.75, SCHWARZ)
			Zeichner.sprite(fUnten, "f_" .. q.k, sx(q.x), sy(q.y), math.sin(q.ph) * 0.5, s, if F.stufe > meine then 0.45 else 0)
		end
	end

	-- Tiere: Zeitpunkt leicht in der Vergangenheit, damit immer zwei Pakete zum Glätten da sind
	local neueste = folge * Netz.TAKT
	spielzeit += dt
	spielzeit += (neueste - 0.1 - spielzeit) * math.min(1, dt * 3)
	if math.abs(neueste - 0.1 - spielzeit) > 0.5 then
		spielzeit = neueste - 0.1
	end
	local reihe = {}
	for nr, e in tiere do
		local w = e.weg
		local a, b = w[#w], w[#w]
		for i = #w - 1, 1, -1 do
			if w[i].t <= spielzeit then
				a, b = w[i], w[i + 1]
				break
			end
			a, b = w[i], w[i]
		end
		if spielzeit >= w[#w].t then
			a, b = w[#w], w[#w]
		end
		local u = if b.t > a.t then math.clamp((spielzeit - a.t) / (b.t - a.t), 0, 1) else 0
		local x, y, rot = a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.rot + Welt.wdiff(b.rot, a.rot) * u
		e.fly, e.z, e.act = a.fly + (b.fly - a.fly) * u, a.z + (b.z - a.z) * u, a.act + (b.act - a.act) * u
		e.q = b
		local lebt = neueste - w[#w].t < 0.3
		if eigen and nr == eigen.nr then
			x, y, rot, e.fly = eigen.x, eigen.y, eigen.rot, eigen.fly
		end
		local v = math.sqrt((x - e.x) ^ 2 + (y - e.y) ^ 2) / math.max(dt, 0.001)
		if v < 2500 then
			e.gang += (v / 170 - e.gang) * math.min(1, dt * 9)
		end
		local kurve = Welt.wdiff(rot, e.rot) / math.max(dt, 0.001)
		e.bend += (math.clamp(kurve * 0.16, -0.62, 0.62) - e.bend) * math.min(1, dt * 7)
		e.x, e.y, e.rot = x, y, rot
		e.blitz = math.max(0, e.blitz - dt)
		e.da = math.clamp(e.da + (if lebt then dt * 5 else -dt * 5), 0, 1)
		e.phase += dt * (2.2 + e.gang * 170 * 0.055 * (120 / (b.len + 40)))
		if e.da <= 0 and not lebt then
			tiere[nr] = nil
		elseif da(x, y, b.len) then
			table.insert(reihe, e)
		end
	end
	table.sort(reihe, function(a, b)
		local x, y = a.z + a.fly, b.z + b.fly
		return if x == y then (if a.q.len == b.q.len then a.nr < b.nr else a.q.len < b.q.len) else x < y
	end)
	local ns = 0
	for _, e in reihe do
		local q = e.q
		local id = ARTEN[q.art]
		local t = Daten.Tiere[id]
		local mein = eigen ~= nil and e.nr == eigen.nr
		local hoch = e.z + e.fly * 0.45
		local f = if hoch > 0.35 then fLuft else fTiere
		local sicht = e.da
		if Netz.hat(q.flags, "unsicht") then
			sicht *= 0.45
		elseif Netz.hat(q.flags, "versteckt") then
			sicht *= if mein then 0.75 else 0.2
		end
		if Netz.hat(q.flags, "unver") and not Netz.hat(q.flags, "dreh") then
			sicht *= 0.7 + 0.3 * math.sin(uhr * 14)
		end
		local g = q.len / 200 * k * (1 + e.z * 0.3 + e.fly * 0.07)
		local x, y = sx(e.x), sy(e.y)
		local nass = Welt.tiefe(stand, e.x, e.y) > 0.015
		local breit = if t.art == "ring" or id == "krabbe" then 1.6 else 1.15
		Zeichner.sprite(fUnten, "kreis", x + (7 + hoch * 34) * k, y + (10 + hoch * 44) * k, e.rot, g, 1 - 0.3 * sicht, SCHWARZ, 1.75, breit)
		if nass and hoch < 0.15 and e.gang > 0.25 then
			local p = (uhr * 1.1 + e.nr * 0.37) % 1
			Zeichner.sprite(fUnten, "welle", x - math.cos(e.rot) * q.len * (0.5 + p * 0.4) * k, y - math.sin(e.rot) * q.len * (0.5 + p * 0.4) * k, e.rot - math.pi / 2, g * (0.8 + p), 0.35 + p * 0.65)
		end
		local stufe = t.stufe
		local rand = nil
		if eigen and not mein and sicht > 0.3 then
			rand = if stufe > meine then Zeichner.FEIND elseif stufe < meine then Zeichner.BEUTE else nil
		end
		if e.blitz > 0 then
			rand = WEISS
		end
		local dreh = if Netz.hat(q.flags, "dreh") then uhr * 13 else 0
		Zeichner.tier(f, id, x, y - hoch * 8 * k, e.rot + dreh, g, { zeit = e.phase, spd = e.gang + e.fly * 0.4, bend = e.bend, rand = rand, fly = e.fly, act = e.act, durch = 1 - sicht })
		if Netz.hat(q.flags, "schild") then
			effekt("schildring", e.x, e.y, 0, { r = q.len * 0.72 })
		end
		if Netz.hat(q.flags, "seih") then
			effekt("schildring", e.x, e.y, 0, { r = 210 * (1 - uhr * 1.6 % 1) })
		end
		if eigen and not mein and sicht > 0.3 then
			ns += 1
			local s = schild(ns)
			s.r.Visible = true
			s.r.Position = UDim2.fromScale(x / W, (y - q.len * (if id == "manta" then 0.62 else 0.46) * k) / H)
			s.n.Text = (if rand == Zeichner.FEIND then "▲ " elseif rand == Zeichner.BEUTE then "● " else "") .. (namen[e.nr] or "")
			s.n.TextColor3 = if rand and rand ~= WEISS then rand:Lerp(WEISS, 0.35) else WEISS
			s.b.Visible = q.hp < 0.99
			s.v.Size = UDim2.new(q.hp, -4 * q.hp, 1, -4)
			s.v.BackgroundColor3 = Color3.fromHex(if q.hp > 0.5 then "6fdc7a" elseif q.hp > 0.25 then "ffc24a" else "ff5e4e")
		end
	end
	for i = ns + 1, #schilder do
		schilder[i].r.Visible = false
	end

	-- Effekte
	local nr, nt = 0, 0
	for i = #effekte, 1, -1 do
		local q = effekte[i]
		q.t += dt
		local u = if q.d > 0 then math.min(1, q.t / q.d) else 0
		if q.d == 0 or u >= 1 then
			table.remove(effekte, i)
		end
		if q.vx then
			q.x += q.vx * dt * (1 - u)
			q.y += q.vy * dt * (1 - u)
		end
		local x, y = sx(q.x), sy(q.y)
		if q.typ == "wolke" then
			Zeichner.sprite(fLuft, "kreis", x, y, 0, q.r / 48 * (1 + u) * k, 0.25 + u * 0.75, WOLKE)
		elseif q.typ == "plus" then
			Zeichner.sprite(fLuft, "z_heilen", x - 9 * k, y - 9 * k, 0, 0.3 * k, u, Color3.fromHex("9dffb8"))
		elseif q.typ == "kegel" then
			Zeichner.sprite(fLuft, "kegel", x, y, q.a, k * (0.7 + 1.4 * u), u, Color3.fromHex("ffd27a"))
		elseif q.typ == "schwanz" then
			Zeichner.sprite(fUnten, "kreis", x, y, q.a + math.sin(q.t * 20) * 0.4 * (1 - u), k * 0.2, math.max(0, u * 3 - 2), Color3.fromHex("62ab47"), 2.6, 0.7)
		elseif q.typ == "ring" or q.typ == "schildring" then
			nr += 1
			local r = ringe[nr]
			if not r then
				local g = el("Frame", lRinge, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5) })
				el("UICorner", g, { CornerRadius = UDim.new(0.5, 0) })
				r = { g = g, s = el("UIStroke", g, { Thickness = 5 }) }
				ringe[nr] = r
			end
			local g = q.r * 2 * k * (if q.typ == "ring" then 0.25 + 0.75 * (1 - (1 - u) ^ 3) else 1)
			r.g.Visible = true
			r.g.Position, r.g.Size = UDim2.fromScale(x / W, y / H), UDim2.fromOffset(g, g)
			r.s.Color, r.s.Transparency = q.farbe or Color3.fromHex("dff6ff"), if q.typ == "ring" then u else 0.25
		elseif q.typ == "text" then
			nt += 1
			local l = texte[nt]
			if not l then
				l = el("TextLabel", lSchilder, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(160, 30), FontFace = Hud.FETT, ZIndex = 5 })
				Hud.umriss(l, 2)
				texte[nt] = l
			end
			l.Visible = true
			l.Text, l.TextColor3, l.TextSize = q.s, q.farbe, q.g * 1.4
			l.Position = UDim2.fromScale(x / W, (y - 38 * (1 - (1 - u) ^ 3)) / H)
			l.TextTransparency = math.max(0, u * 3 - 2)
			l.UIStroke.Transparency = l.TextTransparency
		end
	end
	for i = nr + 1, #ringe do
		ringe[i].g.Visible = false
	end
	for i = nt + 1, #texte do
		texte[i].Visible = false
	end
	for _, f in alle do
		Zeichner.ende(f)
	end
end

local function ortsname(x: number, y: number, stand: number): string
	if math.sqrt(x * x + y * y) < 330 then
		return "Quelle"
	end
	local i, weit = Welt.naechste(x, y)
	if weit > 900 and Welt.hoehe(x, y) < 0.02 then
		return if stand > 0 then "Offenes Wasser" else "Watt"
	end
	return Daten.Welten[i].name
end

local fehler = Bilder.lade(Hud.laden)
if fehler then
	Hud.laden(1, fehler)
	warn("Evolve: " .. fehler)
	return
end
wunsch:FireServer("bereit")
Hud.zeige("menue")

local phaseVorher = ""
RunService.RenderStepped:Connect(function(dt: number)
	dt = math.min(dt, 0.1)
	uhr += dt
	local stand, phase, rest = Welt.gezeiten(Workspace:GetServerTimeNow())
	sageVoraus(dt, stand)
	zeichne(dt, stand)
	Hud.tierbilder(uhr)
	if eigen and kopf then
		if phaseVorher ~= "" and phaseVorher ~= phase.id then
			if phase.id == "ebbt" then
				Hud.melde("Das Wasser geht zurück", "Der Meeresboden wird frei. Fische brauchen jetzt die Lagune.")
			elseif phase.id == "flutet" then
				Hud.melde("Die Flut kommt", "Landtiere: zurück auf die Inseln.")
			end
		end
		phaseVorher = phase.id
		local t = Daten.Tiere[eigen.id]
		Hud.takt(dt, { id = eigen.id, x = eigen.x, y = eigen.y, hp = kopf.hp, max = kopf.max, puste = eigen.puste, leer = kopf.leer, luft = kopf.luft, cd = kopf.cd, xp = kopf.xp }, stand, phase, rest, ortsname(eigen.x, eigen.y, stand), Welt.alpha(t.stufe, kopf.xp))
	end
end)
