--!strict
-- Anzeige und Menüs. Farben und Maße wie im Browser-Prototyp.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local Daten = require(ReplicatedStorage:WaitForChild("Evolve"):WaitForChild("Daten")) :: any
local Zeichner = require(script.Parent.Zeichner)

local Hud = {}
local TIEF, FLAECHE, RAND = Color3.fromHex("0b2129"), Color3.fromHex("12323c"), Color3.fromHex("2f6673")
local TEXT, MATT, GOLD, DUNKEL = Color3.fromHex("f1f8f5"), Color3.fromHex("a9c6c8"), Color3.fromHex("ffc94d"), Color3.fromHex("04141a")
local KANIT = "rbxasset://fonts/families/Kanit.json"
local NORMAL, FETT = Font.new(KANIT, Enum.FontWeight.Medium), Font.new(KANIT, Enum.FontWeight.Bold)
local TOUCH = UserInputService.TouchEnabled and not UserInputService.MouseEnabled
Hud.TOUCH = TOUCH

local function el(klasse: string, eltern: Instance?, werte: { [string]: any }): any
	local g = Instance.new(klasse) :: any
	if g:IsA("GuiObject") then
		g.BorderSizePixel = 0
	end
	for k, v in werte do
		-- TextSize ist in Roblox die Zeilenhöhe. Kanit hat hohe Zeilen, deshalb der Aufschlag auf die Schriftgröße
		g[k] = if k == "TextSize" then math.min(100, v * 1.4) else v
	end
	g.Parent = eltern
	return g
end
Hud.el = el
local function rund(g: Instance, r: number)
	el("UICorner", g, { CornerRadius = UDim.new(0, r) })
end
local function strich(g: Instance, farbe: Color3, dicke: number): UIStroke
	return el("UIStroke", g, { Color = farbe, Thickness = dicke, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end
local function feld(eltern: Instance, x: number, y: number, w: number, h: number, farbe: Color3, durch: number?, r: number?): any
	local f = el("Frame", eltern, { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(w, h), BackgroundColor3 = farbe, BackgroundTransparency = durch or 0 })
	if r then
		rund(f, r)
	end
	return f
end
local function text(eltern: Instance, s: string, x: number, y: number, w: number, h: number, groesse: number, fett: boolean?, farbe: Color3?, seite: Enum.TextXAlignment?): any
	return el("TextLabel", eltern, { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(w, h), BackgroundTransparency = 1, Text = s, TextSize = groesse, FontFace = if fett then FETT else NORMAL, TextColor3 = farbe or TEXT, TextXAlignment = seite or Enum.TextXAlignment.Center })
end
local function umriss(l: any, dicke: number?)
	el("UIStroke", l, { Color = DUNKEL, Thickness = dicke or 1.5 })
end
Hud.umriss = umriss
-- TextSize endet bei 100, große Titel wachsen deshalb über UIScale
local function titel(eltern: Instance, breite: number, groesse: number): any
	local l = el("TextLabel", eltern, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromOffset(breite / 2, 0), Size = UDim2.fromOffset(300, 55), BackgroundTransparency = 1, Text = "Evolve", TextSize = groesse / 2, FontFace = FETT, TextColor3 = Color3.new(1, 1, 1) })
	el("UIScale", l, { Scale = 2 })
	return l
end
Hud.FETT = FETT
local LINKS, RECHTS = Enum.TextXAlignment.Left, Enum.TextXAlignment.Right
local function punkte(n: number): string
	local s = tostring(math.floor(n))
	local a = string.gsub(string.reverse(s), "(%d%d%d)", "%1.")
	return (string.gsub(string.reverse(a), "^%.", ""))
end
local function uhr(s: number): string
	return string.format("%d:%02d", s // 60, math.floor(s % 60))
end

-- Kleine Tierbilder in Menüs, werden jeden Takt neu gezeichnet
local bilder: { { f: any, id: string, kopf: boolean } } = {}
local function tierbild(rahmen: any, id: string, kopf: boolean?): any
	local q = { f = Zeichner.flaeche(rahmen), id = id, kopf = kopf == true }
	table.insert(bilder, q)
	return q
end
local function istDa(g: Instance?): boolean
	while g and g:IsA("GuiObject") do
		if not (g :: GuiObject).Visible then
			return false
		end
		g = g.Parent
	end
	return g ~= nil
end
local BREIT = { manta = 215, krabbe = 240, loeffler = 170, taucher = 165, maus = 170 }
function Hud.tierbilder(zeit: number)
	for i = #bilder, 1, -1 do
		local q = bilder[i]
		if not q.f.rahmen.Parent then
			table.remove(bilder, i)
		elseif istDa(q.f.rahmen) then
			Zeichner.beginn(q.f)
			local t, f = Daten.Tiere[q.id], q.f
			local rot = if q.kopf then -math.pi / 2 else -math.pi / 4
			local lang = t.x1 - t.x0
			local k = if q.kopf then f.h / 150 else math.min(f.w, f.h) * 1.5 / (lang + (if q.id == "maus" then 60 else 0) + (BREIT[q.id] or 130) * 0.72)
			local mitte = if q.kopf then 44 else (t.x0 + t.x1) / 2 - (if q.id == "maus" then 24 else 0)
			Zeichner.tier(f, q.id, f.w / 2 - math.cos(rot) * mitte * k, f.h / 2 - math.sin(rot) * mitte * k, rot, k, { zeit = zeit * 4 + #q.id, spd = if q.kopf then 0.2 else 0.55, bend = 0, fly = 0, act = 0 })
			Zeichner.ende(f)
		end
	end
end

local spiel, menue, tod, laden = nil :: any, nil :: any, nil :: any, nil :: any
local meldung, wahl, tipp, luft = nil :: any, nil :: any, nil :: any, nil :: any
local teil: { [string]: any } = {}
Hud.wunsch = function(_was: string, _id: string?) end
Hud.rennen = false

local function balken(eltern: any, name: string, y: number, h: number, farbe: Color3): any
	local b = feld(eltern, 0, y, 306, h, DUNKEL, 0, 7)
	b.ClipsDescendants = true
	local v = feld(b, 0, 0, 0, 0, farbe, 0, 7)
	v.Size = UDim2.fromScale(1, 1)
	local n = text(b, name, 10, 0, 100, h, 14, true, TEXT, LINKS)
	local z = text(b, "", 100, 0, 196, h, 14, true, TEXT, RECHTS)
	umriss(n, 1.2)
	umriss(z, 1.2)
	return { v = v, z = z }
end
local function knopf(eltern: any, s: string, x: number, y: number, w: number, h: number, haupt: boolean): any
	local b = el("TextButton", eltern, { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(w, h), BackgroundColor3 = if haupt then GOLD else FLAECHE, AutoButtonColor = true, Text = s, TextSize = if haupt then 24 else 18, FontFace = FETT, TextColor3 = if haupt then Color3.fromHex("2b1a00") else TEXT })
	rund(b, 12)
	return b
end

local gewaehlt = "krabbe"
local karten: { [string]: any } = {}
local function waehle(id: string)
	gewaehlt = id
	for k, c in karten do
		local w = Daten.Welten[Daten.Tiere[k].welt]
		local an = k == id
		c.knopf.BackgroundColor3 = if an then TIEF:Lerp(Color3.fromHex(w.farbe), 0.4) else FLAECHE
		c.strich.Color = if an then Color3.fromHex(w.farbe) else FLAECHE
	end
	local t = Daten.Tiere[id]
	local w = Daten.Welten[t.welt]
	teil.info.Text = string.format("<b>%s</b>  %s\n<b>%s</b>  %s", w.name, w.info, t.f, t.txt)
end

function Hud.baue(gui: ScreenGui)
	-- Alles liegt in einem Rahmen, der mit dem Bildschirm mitwächst
	local alles = el("Frame", gui, { Name = "Hud", BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), ZIndex = 20 })
	local mass = el("UIScale", alles, { Scale = 1 })
	local function passe()
		local g = gui.AbsoluteSize
		local s = math.clamp(math.min(g.X / (if TOUCH then 860 else 1280), g.Y / (if TOUCH then 400 else 720)), 0.45, 1.6)
		mass.Scale = s
		alles.Size = UDim2.fromScale(1 / s, 1 / s)
	end
	gui:GetPropertyChangedSignal("AbsoluteSize"):Connect(passe)
	passe()
	local function ebene(name: string, z: number): any
		return el("Frame", alles, { Name = name, BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), Visible = false, ZIndex = z })
	end
	spiel, menue, tod, laden = ebene("Spiel", 1), ebene("Menue", 3), ebene("Tod", 4), ebene("Laden", 5)

	-- Gezeiten, oben Mitte
	local g = feld(spiel, 0, 12, 236, 58, TIEF, 0.12, 12)
	g.AnchorPoint, g.Position = Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0, 12)
	strich(g, RAND, 2)
	local glas = feld(g, 12, 10, 32, 38, Color3.fromHex("dcc08a"), 0, 7)
	glas.ClipsDescendants = true
	strich(glas, DUNKEL, 2)
	teil.pegel = el("Frame", glas, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("2ba5b8") })
	el("Frame", teil.pegel, { Size = UDim2.new(1, 0, 0, 3), BackgroundColor3 = Color3.fromHex("9fe8ea") })
	teil.gzName = text(g, "Flut", 56, 8, 100, 22, 17, true, TEXT, LINKS)
	teil.gzRest = text(g, "", 110, 8, 114, 22, 14, false, MATT, RECHTS)
	local gs = feld(g, 56, 37, 168, 6, DUNKEL, 0, 3)
	teil.gzStrich = feld(gs, 0, 0, 0, 0, Color3.fromHex("4cc6d4"), 0, 3)

	-- Karte und Rangliste, rechts
	local kw = if TOUCH then 112 else 172
	local kf = feld(spiel, 0, 12, kw, kw + 24, TIEF, 0.12, 12)
	kf.AnchorPoint, kf.Position = Vector2.new(1, 0), UDim2.new(1, -12, 0, 12)
	strich(kf, RAND, 2)
	local ki = feld(kf, 6, 6, kw - 12, kw - 12, DUNKEL)
	ki.ClipsDescendants = true
	teil.karte = Zeichner.flaeche(ki)
	teil.ort = text(kf, "", 0, kw - 4, kw, 24, 15, true)
	local rl = feld(spiel, 0, 0, kw, 146, TIEF, 0.12, 12)
	rl.AnchorPoint, rl.Position, rl.Visible = Vector2.new(1, 0), UDim2.new(1, -12, 0, kw + 46), not TOUCH
	strich(rl, RAND, 2)
	teil.rang = {}
	for i = 1, 6 do
		local z = feld(rl, 5, 5 + (i - 1) * 23, kw - 10, 22, GOLD, 1, 6)
		teil.rang[i] = { z = z, p = text(z, "", 6, 0, 22, 22, 14, false, MATT, LINKS), n = text(z, "", 28, 0, kw - 90, 22, 14, true, TEXT, LINKS), x = text(z, "", kw - 74, 0, 58, 22, 14, false, TEXT, RECHTS) }
		teil.rang[i].n.TextTruncate = Enum.TextTruncate.AtEnd
	end

	-- Tierfeld: PC unten Mitte, Handy oben links
	local k = feld(spiel, 0, 0, 424, 128, TIEF, 0.12, 12)
	strich(k, RAND, 2)
	if TOUCH then
		k.Position = UDim2.fromOffset(12, 58)
		el("UIScale", k, { Scale = 0.58 })
	else
		k.AnchorPoint, k.Position = Vector2.new(0.5, 1), UDim2.new(0.5, 0, 1, -14)
	end
	teil.portrait = feld(k, 10, 10, 84, 84, FLAECHE, 0, 10)
	teil.portrait.ClipsDescendants = true
	teil.pStrich = strich(teil.portrait, TEXT, 2)
	teil.pBild = tierbild(teil.portrait, "krabbe", true)
	local w = feld(k, 106, 8, 306, 88, TIEF, 1)
	teil.name = text(w, "", 0, 0, 220, 24, 20, true, TEXT, LINKS)
	teil.stufe = text(w, "", 206, 0, 100, 24, 15, false, MATT, RECHTS)
	teil.leben, teil.puste = balken(w, "Leben", 29, 28, Color3.fromHex("4cc468")), balken(w, "Puste", 63, 23, Color3.fromHex("3cb0d6"))
	local xp = feld(k, 10, 101, 402, 20, DUNKEL, 0, 7)
	xp.ClipsDescendants = true
	teil.xp = feld(xp, 0, 0, 0, 0, Color3.fromHex("f3b743"), 0, 7)
	teil.xpText = text(xp, "", 0, 0, 402, 20, 13, true)
	umriss(teil.xpText, 1.2)

	-- Fähigkeit und Rennen
	local function rundknopf(sprite: string, unten: string): (any, any)
		local b = el("ImageButton", spiel, { Size = UDim2.fromOffset(86, 86), BackgroundColor3 = TIEF, BackgroundTransparency = 0.08, AutoButtonColor = false, ImageTransparency = 1 })
		el("UICorner", b, { CornerRadius = UDim.new(0.5, 0) })
		local f = Zeichner.flaeche(el("Frame", b, { BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1) }))
		local n = text(b, unten, -40, -26, 166, 22, 16, true)
		umriss(n)
		return b, { knopf = b, f = f, sprite = sprite, name = n, strich = el("UIStroke", b, { Color = RAND, Thickness = 3, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }) }
	end
	local fk, fd = rundknopf("z_kegel", "")
	teil.faehig = fd
	fd.zeit = text(fk, "", 0, 0, 86, 86, 32, true)
	fd.zeit.ZIndex = 5
	umriss(fd.zeit, 2)
	fk.Position = if TOUCH then UDim2.new(1, -104, 1, -196) else UDim2.new(0.5, 234, 1, -104)
	if not TOUCH then
		local t = feld(fk, 6, 72, 74, 20, TEXT, 0, 5)
		text(t, "Leertaste", 0, 0, 74, 20, 14, true, TIEF)
	end
	fk.MouseButton1Down:Connect(function()
		Hud.wunsch("faehigkeit")
	end)
	local rk, rd = rundknopf("z_rennen", "Rennen")
	teil.renn = rd
	rk.Visible = TOUCH
	rk.Position = UDim2.new(1, -206, 1, -108)
	rk.InputBegan:Connect(function(i: InputObject)
		if i.UserInputType == Enum.UserInputType.Touch then
			Hud.rennen = true
		end
	end)
	rk.InputEnded:Connect(function(i: InputObject)
		if i.UserInputType == Enum.UserInputType.Touch then
			Hud.rennen = false
		end
	end)

	-- Luftwarnung, Tipp, Meldung
	luft = feld(spiel, 0, 0, 300, 52, Color3.fromHex("a32a20"), 0, 10)
	luft.AnchorPoint, luft.Position, luft.Visible = Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0, 82), false
	teil.luftText = text(luft, "", 0, 6, 300, 24, 17, true)
	teil.luftStrich = feld(feld(luft, 14, 35, 272, 8, Color3.fromHex("4a0f0a"), 0, 4), 0, 0, 0, 0, TEXT, 0, 4)
	tipp = feld(spiel, 0, 0, if TOUCH then 336 else 440, if TOUCH then 32 else 38, TEXT, 0, 10)
	tipp.AnchorPoint, tipp.Position, tipp.Visible = Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0, 84), false
	teil.tippText = text(tipp, "", 0, 0, if TOUCH then 336 else 440, if TOUCH then 32 else 38, if TOUCH then 14 else 17, true, TIEF)
	meldung = el("Frame", spiel, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0.22), Size = UDim2.fromOffset(600, 90), Visible = false })
	teil.m1, teil.m2 = text(meldung, "", 0, 0, 600, 46, 38, true), text(meldung, "", 0, 46, 600, 28, 18, false)
	umriss(teil.m1, 2)
	umriss(teil.m2, 1.5)

	-- Entwicklung: vier Karten über dem Tierfeld
	wahl = el("Frame", spiel, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, if TOUCH then -62 else 0, 1, if TOUCH then -10 else -150), Size = UDim2.fromOffset(560, 148), Visible = false })
	teil.wahl = {}
	for i = 1, 4 do
		local welt = Daten.Welten[i]
		local farbe = Color3.fromHex(welt.farbe)
		local b = el("TextButton", wahl, { Position = UDim2.fromOffset((i - 1) * 141, 0), Size = UDim2.fromOffset(134, 148), BackgroundColor3 = TIEF:Lerp(farbe, 0.32), Text = "" })
		rund(b, 12)
		strich(b, farbe, 2)
		local r = el("Frame", b, { BackgroundTransparency = 1, Position = UDim2.fromOffset(8, 4), Size = UDim2.fromOffset(118, 80), ClipsDescendants = false })
		local q = { bild = tierbild(r, welt.tiere[2]), name = text(b, "", 0, 86, 134, 20, 16, true), f = text(b, "", 0, 105, 134, 18, 14), reise = text(b, "", 0, 123, 134, 18, 13, false, Color3.fromHex("d5e8e6")) }
		if not TOUCH then
			local z = feld(b, 7, 7, 18, 18, TEXT, 0, 5)
			text(z, tostring(i), 0, 0, 18, 18, 14, true, TIEF)
		end
		teil.wahl[i] = q
		b.Activated:Connect(function()
			Hud.wunsch("entwickeln", q.bild.id)
		end)
	end

	-- Startbild
	el("Frame", menue, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("06181e"), BackgroundTransparency = 0.55 })
	local mitte = el("Frame", menue, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(660, 540) })
	if TOUCH then
		el("UIScale", mitte, { Scale = 0.7 })
	end
	umriss(titel(mitte, 660, 104), 1.5)
	local tf = feld(mitte, 0, 122, 660, 372, TIEF, 0, 16)
	strich(tf, RAND, 2)
	for i, welt in Daten.Welten do
		local id = welt.tiere[1]
		local b = el("TextButton", tf, { Position = UDim2.fromOffset(20 + (i - 1) * 157, 20), Size = UDim2.fromOffset(149, 176), BackgroundColor3 = FLAECHE, AutoButtonColor = false, Text = "" })
		rund(b, 12)
		tierbild(el("Frame", b, { BackgroundTransparency = 1, Position = UDim2.fromOffset(10, 8), Size = UDim2.fromOffset(129, 116) }), id)
		text(b, Daten.Tiere[id].name, 0, 126, 149, 22, 17, true)
		text(b, welt.name, 0, 147, 149, 20, 14, false, MATT)
		karten[id] = { knopf = b, strich = strich(b, FLAECHE, 2) }
		b.Activated:Connect(function()
			waehle(id)
		end)
	end
	teil.info = text(tf, "", 20, 208, 620, 56, 16, false, MATT, LINKS)
	teil.info.RichText, teil.info.TextWrapped = true, true
	knopf(tf, "Spielen", 20, 284, 620, 66, true).Activated:Connect(function()
		Hud.wunsch("start", gewaehlt)
	end)
	umriss(text(mitte, "Rot ist gefährlich, Gelb kannst du fressen.", 0, 504, 660, 26, 17, true), 1.5)
	waehle("krabbe")

	-- Erwischt
	el("Frame", tod, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("06181e"), BackgroundTransparency = 0.45 })
	local tp = el("Frame", tod, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(420, 470), BackgroundColor3 = TIEF })
	rund(tp, 16)
	strich(tp, RAND, 2)
	if TOUCH then
		el("UIScale", tp, { Scale = 0.78 })
	end
	teil.tBild = tierbild(el("Frame", tp, { BackgroundTransparency = 1, Position = UDim2.fromOffset(110, 12), Size = UDim2.fromOffset(200, 150) }), "krabbe")
	text(tp, "Erwischt von", 0, 168, 420, 24, 17, false, MATT)
	teil.tVon = text(tp, "", 0, 190, 420, 38, 28, true)
	teil.tWerte = {}
	for i, n in { "Punkte", "Beute", "Zeit" } do
		text(tp, n, 24 + (i - 1) * 124, 240, 124, 20, 14, false, MATT)
		teil.tWerte[i] = text(tp, "", 24 + (i - 1) * 124, 260, 124, 28, 22, true)
	end
	teil.tKnopf = knopf(tp, "", 22, 304, 376, 58, true)
	teil.tKnopf.Activated:Connect(function()
		Hud.wunsch("start", "weiter")
	end)
	teil.tHinweis = text(tp, "", 0, 366, 420, 24, 14, false, MATT)
	knopf(tp, "Zum Menü", 22, 402, 376, 46, false).Activated:Connect(function()
		Hud.wunsch("menue")
		Hud.zeige("menue")
	end)

	-- Laden
	el("Frame", laden, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = TIEF })
	local lm = el("Frame", laden, { BackgroundTransparency = 1, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(640, 260) })
	titel(lm, 640, 96)
	teil.ladenText = text(lm, "Tiere werden gezeichnet", 0, 160, 640, 90, 18, false, MATT)
	teil.ladenText.TextWrapped = true
	teil.ladenText.TextYAlignment = Enum.TextYAlignment.Top
	teil.ladenStrich = feld(feld(lm, 170, 130, 300, 8, DUNKEL, 0, 4), 0, 0, 0, 0, GOLD, 0, 4)
end

function Hud.zeige(was: string)
	Hud.modus = was
	laden.Visible, menue.Visible, spiel.Visible, tod.Visible = was == "laden", was == "menue", was == "spiel", was == "tot"
end
function Hud.laden(anteil: number, fehler: string?)
	teil.ladenStrich.Size = UDim2.fromScale(anteil, 1)
	if fehler then
		teil.ladenText.Text = "Die Bilder konnten nicht erzeugt werden. Schalte in Studio unter Experience Settings, Security die Option Allow Mesh / Image APIs ein und starte neu.\n(" .. fehler .. ")"
	end
end

local meldungBis, tippNr, tippZeit = 0, 1, 0
function Hud.melde(a: string, b: string, gold: boolean?)
	teil.m1.Text, teil.m2.Text = a, b
	teil.m1.TextColor3 = if gold then GOLD else TEXT
	meldung.Visible = true
	meldungBis = os.clock() + 4
end
local TIPPS = if TOUCH
	then { "Zieh links, um zu laufen.", "Friss alles, was klein herumliegt.", "Halte Rennen zum Sprinten. Das kostet Puste.", "Gelb ist Beute. Rot ist gefährlich." }
	else { "Dein Tier läuft zur Maus.", "Friss alles, was klein herumliegt.", "Linke Maustaste: rennen. Leertaste: Fähigkeit.", "Gelb ist Beute. Rot ist gefährlich." }

function Hud.tot(d: any)
	local t = Daten.Tiere[d.weiter]
	teil.tVon.Text = d.von or "Unbekannt"
	teil.tBild.id = d.vonId or d.id
	teil.tWerte[1].Text, teil.tWerte[2].Text, teil.tWerte[3].Text = punkte(d.xp), tostring(d.jagd), uhr(d.zeit)
	teil.tKnopf.Text = "Weiter als " .. t.name
	teil.tHinweis.Text = if Daten.Tiere[d.id].stufe > 1 then "Du startest eine Stufe tiefer." else "Du behältst einen Teil deiner Punkte."
	Hud.zeige("tot")
end

function Hud.rangliste(liste: { any }, ich: number)
	local zeilen, eigen = {}, nil
	for _, q in liste do
		if q[1] <= 5 then
			table.insert(zeilen, q)
		elseif q[4] == ich then
			eigen = q
		end
	end
	if eigen then
		table.insert(zeilen, eigen)
	end
	for i, z in teil.rang do
		local q = zeilen[i]
		z.z.Visible = q ~= nil
		if q then
			local ist = q[4] == ich
			z.z.BackgroundTransparency = if ist then 0 else 1
			local f = if ist then Color3.fromHex("2b1a00") else TEXT
			z.p.Text, z.n.Text, z.x.Text = tostring(q[1]), q[2], punkte(q[3])
			z.p.TextColor3, z.n.TextColor3, z.x.TextColor3 = f, f, f
		end
	end
end

local gezeigt, wahlStufe = "", 0
-- e: eigenes Tier (id, x, y, rot, hp, max, puste, leer, luft, cd, xp), g: Gezeiten
function Hud.takt(dt: number, e: any, stand: number, phase: any, rest: number, ort: string, alpha: number)
	local voll = math.clamp((stand - Daten.Karte.ebbe) / (Daten.Karte.flut - Daten.Karte.ebbe), 0, 1)
	teil.pegel.Size = UDim2.fromScale(1, 0.12 + voll * 0.8)
	teil.gzName.Text = phase.name
	local ruhe = phase.id == "flut" or phase.id == "ebbe"
	teil.gzRest.Text = if ruhe then (if phase.id == "flut" then "Ebbe in " else "Flut in ") .. uhr(rest) else "noch " .. uhr(rest)
	teil.gzRest.TextColor3 = if ruhe and rest < 12 then GOLD else MATT
	teil.gzName.Size = UDim2.fromOffset(if ruhe then 60 else 120, 22)
	teil.gzStrich.Size = UDim2.fromScale(math.clamp(rest / phase.dauer, 0, 1), 1)
	teil.ort.Text = ort

	local t = Daten.Tiere[e.id]
	local farbe = Color3.fromHex(Daten.Welten[t.welt].farbe)
	if gezeigt ~= e.id then
		gezeigt = e.id
		teil.name.Text = t.name
		teil.pBild.id = e.id
		teil.portrait.BackgroundColor3 = farbe:Lerp(Color3.new(1, 1, 1), 0.12)
		teil.pStrich.Color = farbe:Lerp(Color3.new(1, 1, 1), 0.35)
		teil.faehig.name.Text = t.f
		teil.faehig.sprite = "z_" .. t.art
	end
	teil.stufe.Text = if alpha > 0 then "Alpha " .. alpha else "Stufe " .. t.stufe
	local h = math.clamp(e.hp / math.max(1, e.max), 0, 1)
	teil.leben.v.Size = UDim2.fromScale(h, 1)
	teil.leben.v.BackgroundColor3 = Color3.fromHex(if h < 0.3 then "e2493b" else "4cc468")
	teil.leben.z.Text = e.hp .. " / " .. e.max
	teil.puste.v.Size = UDim2.fromScale(e.puste / 100, 1)
	teil.puste.v.BackgroundColor3 = Color3.fromHex(if e.leer then "8a9aa0" else "3cb0d6")
	teil.puste.z.Text = if e.leer then "Außer Puste" else tostring(math.round(e.puste))
	local S = Daten.Stufen
	local von = S[t.stufe].xp + alpha * 700
	local bis = if t.stufe < 4 then S[t.stufe + 1].xp else von + 700
	teil.xp.Size = UDim2.fromScale(math.clamp((e.xp - von) / (bis - von), 0, 1), 1)
	local reif = t.stufe < 4 and e.xp >= bis
	teil.xpText.Text = if t.stufe == 4 then punkte(e.xp) .. " Punkte" elseif reif then "Bereit zum Entwickeln" else punkte(e.xp) .. " / " .. punkte(bis) .. " Punkte"

	for _, b in { teil.faehig, teil.renn } do
		if b.knopf.Visible then
			Zeichner.beginn(b.f)
			Zeichner.sprite(b.f, b.sprite, b.f.w / 2 - 30 * b.f.w / 120, b.f.h / 2 - 30 * b.f.h / 120, 0, b.f.w / 120, if b == teil.faehig and e.cd > 0 then 0.65 else 0)
			Zeichner.ende(b.f)
		end
	end
	teil.faehig.zeit.Text = if e.cd > 0 then tostring(math.ceil(e.cd)) else ""
	teil.faehig.strich.Color = if e.cd > 0 then RAND else GOLD
	teil.renn.strich.Color = if Hud.rennen then GOLD else RAND

	luft.Visible = e.luft < 0.985
	if luft.Visible then
		teil.luftStrich.Size = UDim2.fromScale(e.luft, 1)
		teil.luftText.Text = if t.geh == "W" then "Zu trocken. Zurück ins Wasser!" else "Zu tief. Zurück ans Ufer!"
	end
	if reif and wahlStufe ~= t.stufe then
		wahlStufe = t.stufe
		for i, q in teil.wahl do
			local id = Daten.Welten[i].tiere[t.stufe + 1]
			q.bild.id = id
			q.name.Text, q.f.Text = Daten.Tiere[id].name, Daten.Tiere[id].f
			q.reise.Text = if i == t.welt then "Du bleibst hier" else "Reise: " .. Daten.Welten[i].name
		end
	elseif not reif then
		wahlStufe = 0
	end
	wahl.Visible = reif
	if meldung.Visible and os.clock() > meldungBis then
		meldung.Visible = false
	end
	tippZeit += dt
	if tippZeit > 7 then
		tippZeit = 0
		tippNr += 1
	end
	tipp.Visible = tippNr <= #TIPPS and not luft.Visible and not meldung.Visible
	if tipp.Visible then
		teil.tippText.Text = TIPPS[tippNr]
	end

	local f = teil.karte
	Zeichner.beginn(f)
	local k = f.w / (Daten.Karte.halb * 2)
	Zeichner.karte(f, stand, 0, 0, k)
	Zeichner.sprite(f, "kreis", f.w / 2 + e.x * k, f.h / 2 + e.y * k, 0, 0.11, 0, TIEF)
	Zeichner.sprite(f, "kreis", f.w / 2 + e.x * k, f.h / 2 + e.y * k, 0, 0.075, 0, Color3.new(1, 1, 1))
	Zeichner.ende(f)
end
function Hud.waehlbar(i: number): string?
	return if wahl.Visible then teil.wahl[i].bild.id else nil
end

return Hud
