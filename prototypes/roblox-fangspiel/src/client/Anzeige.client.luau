-- Startbildschirm, HUD, Meldungen und Schilder.
local CollectionService = game:GetService("CollectionService")
local ContextActionService = game:GetService("ContextActionService")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Stil = require(ReplicatedStorage:WaitForChild("Stil"))
local BlockSchrift = require(ReplicatedStorage:WaitForChild("BlockSchrift"))
local Geteilt = require(script.Parent:WaitForChild("Geteilt"))
local Effekte = require(script.Parent:WaitForChild("Effekte"))
local U = require(script.Parent:WaitForChild("Oberflaeche"))

local player = Players.LocalPlayer
local startEvent = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("Start") :: RemoteEvent
local F = Stil.Farbe
local WEISS = F.Text

local function wert(name: string): any
	return ReplicatedStorage:GetAttribute(name)
end

-- Bestenliste und Rucksack von Roblox ausblenden, wir zeigen eigene Tafeln
for _, art in { Enum.CoreGuiType.PlayerList, Enum.CoreGuiType.Backpack, Enum.CoreGuiType.Health } do
	pcall(function()
		StarterGui:SetCoreGuiEnabled(art, false)
	end)
end

local function ton(id: string, lautstaerke: number): Sound
	local klang = Instance.new("Sound")
	klang.SoundId = id
	klang.Volume = lautstaerke
	klang.Parent = SoundService
	return klang
end
local KLICK = ton("rbxasset://sounds/volume_slider.ogg", 0.5)
local FANG = ton("rbxasset://sounds/ouch.ogg", 0.5)
local LANDUNG = ton("rbxasset://sounds/action_jump_land.mp3", 0.6)

local gui = Instance.new("ScreenGui")
gui.Name = "TagOrRun"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling

-- Alles ist für 1600 × 900 gezeichnet und wächst oder schrumpft mit dem Bildschirm
local flaeche = U.feld(gui, UDim2.new(), UDim2.fromScale(1, 1))
local gesamt = Instance.new("UIScale")
gesamt.Parent = flaeche
local function passeAn()
	local kamera = workspace.CurrentCamera
	if kamera and kamera.ViewportSize.Y > 1 then
		local s = math.clamp(math.min(kamera.ViewportSize.X / 1600, kamera.ViewportSize.Y / 900), 0.45, 2)
		if gesamt.Scale ~= s then
			gesamt.Scale = s
			flaeche.Size = UDim2.fromScale(1 / s, 1 / s)
		end
	end
end
passeAn()

-- Startbildschirm ------------------------------------------------------------------------
local start = U.feld(flaeche, UDim2.new(), UDim2.fromScale(1, 1))

-- Logo aus der eigenen Schrift
local logo = U.feld(start, UDim2.fromOffset(40, 70), UDim2.fromOffset(460, 280))
for _, wort in {
	{ "TAG", 170, F.Faenger, 0, 0 },
	{ "OR", 84, Color3.fromHex("#F5CD30"), 312, 26 },
	{ "RUN", 170, F.Laeufer, 36, 128 },
} :: { { any } } do
	local bild = BlockSchrift.neu(wort[1], { Hoehe = wort[2], Farbe = wort[3], Art = "Noppen" })
	bild.Position = UDim2.fromOffset(wort[4], wort[5])
	bild.Parent = logo
end

-- Bestenliste
local liste = U.tafel(start, UDim2.new(1, -16, 0, 12), UDim2.fromOffset(250, 200), Vector2.new(1, 0))
U.text(liste, "Spieler", 16, F.TextLeise, UDim2.fromOffset(16, 10), UDim2.fromOffset(120, 20), true)
U.text(liste, "Siege", 16, F.TextLeise, UDim2.new(1, -76, 0, 10), UDim2.fromOffset(60, 20))
local listenInhalt = U.feld(liste, UDim2.fromOffset(0, 36), UDim2.new(1, 0, 1, -36))

local function siegeVon(wer: Player): number
	local stats = wer:FindFirstChild("leaderstats")
	local siege = stats and stats:FindFirstChild("Siege")
	return if siege and siege:IsA("IntValue") then siege.Value else 0
end
local function baueListe()
	listenInhalt:ClearAllChildren()
	local alle = Players:GetPlayers()
	table.sort(alle, function(a, b)
		return siegeVon(a) > siegeVon(b)
	end)
	for i = 1, math.min(6, #alle) do
		local wer = alle[i]
		local zeile = U.feld(listenInhalt, UDim2.fromOffset(16, (i - 1) * 42), UDim2.new(1, -32, 0, 36))
		local kopf = U.portraet(zeile, wer, 34, F.Aus)
		kopf.Position = UDim2.fromOffset(0, 1)
		local farbe = if wer == player then F.Klettern else WEISS
		local name = U.text(zeile, wer.DisplayName, 20, farbe, UDim2.fromOffset(44, 0), UDim2.new(1, -90, 1, 0), true)
		name.TextTruncate = Enum.TextTruncate.AtEnd
		U.text(zeile, tostring(siegeVon(wer)), 20, farbe, UDim2.new(1, -44, 0, 0), UDim2.new(0, 44, 1, 0))
	end
	liste.Size = UDim2.fromOffset(250, 44 + 42 * math.min(6, #alle))
end

-- Modus wählen
local modus = 1
local karten = {}
local kartenReihe = U.feld(start, UDim2.new(0.5, 0, 1, -142), UDim2.fromOffset(860, 128), Vector2.new(0.5, 1))
U.reihe(kartenReihe, 14, true)
local function waehle(n: number)
	modus = n
	for i, karte in karten do
		karte.rand.Transparency = if i == n then 0 else 1
	end
end
for n = 1, 3 do
	local knopf = U.knopf(kartenReihe, UDim2.new(), UDim2.fromOffset(270, 128), Vector2.zero, F.Tafel, function()
		KLICK:Play()
		waehle(n)
	end)
	knopf.LayoutOrder = n
	knopf.BackgroundTransparency = Stil.Tafel.Durchsichtig
	local rand = U.rand(knopf, WEISS, Stil.Tafel.Rand)
	local wort = U.feld(knopf, UDim2.fromOffset(0, 10), UDim2.new(1, 0, 0, 56))
	U.schrift(wort, `{n} VS {n}`, 58, WEISS, "Glatt")
	-- kleine Punkte: Blau fängt, Orange läuft
	local punkte = U.feld(knopf, UDim2.fromOffset(0, 78), UDim2.new(1, 0, 0, 30))
	U.reihe(punkte, 5, true)
	for i = 1, n * 2 + 1 do
		if i == n + 1 then
			local vs = U.text(punkte, "gegen", 16, F.TextLeise, UDim2.new(), UDim2.fromOffset(50, 26))
			vs.LayoutOrder = i
		else
			local punkt = U.feld(punkte, UDim2.new(), UDim2.fromOffset(26, 26))
			punkt.BackgroundTransparency = 0
			punkt.BackgroundColor3 = if i <= n then F.Faenger else F.Laeufer
			punkt.LayoutOrder = i
			U.rund(punkt, 7)
		end
	end
	karten[n] = { knopf = knopf, rand = rand }
end
waehle(1)

-- Münzen
local muenzen = U.tafel(start, UDim2.new(1, -24, 1, -32), UDim2.fromOffset(180, 70), Vector2.new(1, 1))
U.icon(muenzen, "muenze", UDim2.new(0, 10, 0.5, 0), 54, Vector2.new(0, 0.5))
local muenzText = U.text(muenzen, "0", 30, WEISS, UDim2.fromOffset(72, 0), UDim2.new(1, -84, 1, 0), true)

-- Fenster: es ist immer höchstens eines offen
local fenster = U.tafel(start, UDim2.fromScale(0.5, 0.46), UDim2.fromOffset(560, 420), Vector2.new(0.5, 0.5))
fenster.BackgroundTransparency = 0.06
fenster.Visible = false
fenster.ZIndex = 5
local titel = U.feld(fenster, UDim2.fromOffset(0, 14), UDim2.new(1, 0, 0, 56))
local inhalt = U.feld(fenster, UDim2.fromOffset(28, 84), UDim2.new(1, -56, 1, -112))
local offen = ""

local function zeigeAufgaben()
	for i, aufgabe in Config.Aufgaben do
		local stand = math.min(player:GetAttribute(aufgabe.Id) or 0, aufgabe.Ziel)
		local fertig = stand >= aufgabe.Ziel
		local zeile = U.tafel(inhalt, UDim2.fromOffset(0, (i - 1) * 96), UDim2.new(1, 0, 0, 84))
		U.text(zeile, aufgabe.Text, 22, WEISS, UDim2.fromOffset(18, 8), UDim2.fromOffset(300, 32), true)
		local bahn = U.feld(zeile, UDim2.fromOffset(18, 50), UDim2.fromOffset(300, 16))
		bahn.BackgroundTransparency = 0
		bahn.BackgroundColor3 = F.Aus
		U.rund(bahn, 8)
		local voll = U.feld(bahn, UDim2.new(), UDim2.fromScale(stand / aufgabe.Ziel, 1))
		voll.BackgroundTransparency = if stand > 0 then 0 else 1
		voll.BackgroundColor3 = F.Knopf
		U.rund(voll, 8)
		U.text(zeile, if fertig then "Fertig!" else `{stand}/{aufgabe.Ziel}`, 20, if fertig then F.Knopf else F.TextLeise, UDim2.new(1, -170, 0, 0), UDim2.new(0, 70, 1, 0))
		U.icon(zeile, "muenze", UDim2.new(1, -92, 0.5, 0), 36, Vector2.new(0, 0.5))
		U.text(zeile, tostring(aufgabe.Lohn), 22, WEISS, UDim2.new(1, -54, 0, 0), UDim2.new(0, 48, 1, 0))
	end
end

local function zeigeOptionen()
	for i, option in {
		{ "Dehnung", "Gedehnte Sicht", "Breites Bild. Aus, wenn dir schlecht wird (Taste V)" },
		{ "Wackeln", "Kamera neigt sich", "Beim Sliden, Festhalten und Landen" },
	} do
		local zeile = U.tafel(inhalt, UDim2.fromOffset(0, (i - 1) * 96), UDim2.new(1, 0, 0, 84))
		U.text(zeile, option[2], 22, WEISS, UDim2.fromOffset(18, 10), UDim2.fromOffset(340, 32), true)
		U.text(zeile, option[3], 16, F.TextLeise, UDim2.fromOffset(18, 44), UDim2.fromOffset(370, 24), true)
		local text: TextLabel
		local knopf: TextButton
		local function stelle()
			local an = Geteilt.optionen[option[1]]
			knopf.BackgroundColor3 = if an then F.Knopf else F.Aus
			text.Text = if an then "An" else "Aus"
		end
		knopf = U.knopf(zeile, UDim2.new(1, -16, 0.5, 0), UDim2.fromOffset(90, 48), Vector2.new(1, 0.5), F.Aus, function()
			KLICK:Play()
			Geteilt.optionen[option[1]] = not Geteilt.optionen[option[1]]
			stelle()
		end)
		text = U.text(knopf, "", 22, WEISS, UDim2.new(), UDim2.fromScale(1, 1))
		stelle()
	end
end

local AERMEL = { "#22B4F5", "#FF66CC", "#F5CD30", "#2EC466", "#8A6FF0", "#E8372B", "#F2F3F3" }
local function zeigeAvatar()
	U.text(inhalt, "Farbe deiner Ärmel in der Ego-Sicht", 22, WEISS, UDim2.new(), UDim2.new(1, 0, 0, 30), true)
	U.text(inhalt, "Hautfarbe und Körper kommen von deinem Roblox-Charakter.", 16, F.TextLeise, UDim2.fromOffset(0, 32), UDim2.new(1, 0, 0, 24), true)
	local reihe = U.feld(inhalt, UDim2.fromOffset(0, 80), UDim2.new(1, 0, 0, 60))
	U.reihe(reihe, 12, true).HorizontalAlignment = Enum.HorizontalAlignment.Left
	local raender = {}
	local function markiere()
		for farbe, rand in raender do
			rand.Transparency = if Geteilt.aermel and Geteilt.aermel:ToHex() == string.lower(string.sub(farbe, 2)) then 0 else 1
		end
	end
	for i, farbe in AERMEL do
		local knopf = U.knopf(reihe, UDim2.new(), UDim2.fromOffset(56, 56), Vector2.zero, Color3.fromHex(farbe), function()
			KLICK:Play()
			Geteilt.aermel = Color3.fromHex(farbe)
			markiere()
		end)
		knopf.LayoutOrder = i
		raender[farbe] = U.rand(knopf, WEISS, 4)
	end
	markiere()
	local wie = U.knopf(inhalt, UDim2.fromOffset(0, 170), UDim2.fromOffset(240, 56), Vector2.zero, F.Aus, function()
		KLICK:Play()
		Geteilt.aermel = nil
		markiere()
	end)
	U.text(wie, "Wie mein Charakter", 20, WEISS, UDim2.new(), UDim2.fromScale(1, 1))
end

local function oeffne(name: string, bau: () -> ())
	KLICK:Play()
	if offen == name then
		offen = ""
		fenster.Visible = false
		return
	end
	offen = name
	inhalt:ClearAllChildren()
	U.schrift(titel, name, 56, WEISS, "Glatt")
	bau()
	fenster.Visible = true
	U.plopp(fenster)
end
local zu = U.knopf(fenster, UDim2.new(1, -14, 0, 14), UDim2.fromOffset(48, 48), Vector2.new(1, 0), F.Gefahr, function()
	KLICK:Play()
	offen = ""
	fenster.Visible = false
end)
U.text(zu, "X", 26, WEISS, UDim2.new(), UDim2.fromScale(1, 1))

for i, eintrag in { { "garderobe", "Avatar", zeigeAvatar }, { "aufgaben", "Aufgaben", zeigeAufgaben }, { "einstellungen", "Optionen", zeigeOptionen } } :: { { any } } do
	local knopf = U.knopf(start, UDim2.new(0, 24 + (i - 1) * 120, 1, -32), UDim2.fromOffset(108, 112), Vector2.new(0, 1), F.Tafel, function()
		oeffne(eintrag[2], eintrag[3])
	end)
	knopf.BackgroundTransparency = Stil.Tafel.Durchsichtig
	U.icon(knopf, eintrag[1], UDim2.new(0.5, 0, 0, 8), 68, Vector2.new(0.5, 0))
	U.text(knopf, eintrag[2], 18, WEISS, UDim2.new(0, 0, 1, -34), UDim2.new(1, 0, 0, 28))
end

local beenden: () -> ()
local spielen = U.knopf(start, UDim2.new(0.5, 0, 1, -32), UDim2.fromOffset(420, 92), Vector2.new(0.5, 1), F.Knopf, function()
	beenden()
end)
U.rand(spielen, F.Tafel, Stil.Tafel.Rand)
spielen.Modal = true -- gibt die Maus in der Ego-Sicht frei
local streifen = U.feld(spielen, UDim2.new(0, 0, 1, -10), UDim2.new(1, 0, 0, 10))
streifen.BackgroundTransparency = 0.82
streifen.BackgroundColor3 = Color3.new()
U.rund(streifen, 5)
U.schrift(U.feld(spielen, UDim2.fromOffset(0, -3), UDim2.fromScale(1, 1)), "SPIELEN", 82, WEISS, "Glatt")

-- HUD ---------------------------------------------------------------------------------------
local hud = U.feld(flaeche, UDim2.new(), UDim2.fromScale(1, 1))
hud.Visible = false

local oben = U.feld(hud, UDim2.new(0.5, 0, 0, 12), UDim2.fromOffset(900, 68), Vector2.new(0.5, 0))
U.reihe(oben, 8, true)
local blauFeld = U.feld(oben, UDim2.new(), UDim2.fromOffset(0, 68))
blauFeld.LayoutOrder = 1
local uhr = U.tafel(oben, UDim2.new(), UDim2.fromOffset(150, 68))
uhr.LayoutOrder = 2
local orangeFeld = U.feld(oben, UDim2.new(), UDim2.fromOffset(0, 68))
orangeFeld.LayoutOrder = 3
local zeit = U.feld(uhr, UDim2.fromOffset(0, 4), UDim2.new(1, 0, 0, 44))
local rundenReihe = U.feld(uhr, UDim2.fromOffset(0, 50), UDim2.new(1, 0, 0, 10))
U.reihe(rundenReihe, 5, true)
local rundenPunkte = {}
for i = 1, Config.RundenZumSieg * 2 - 1 do
	local punkt = U.feld(rundenReihe, UDim2.new(), UDim2.fromOffset(18, 8))
	punkt.BackgroundTransparency = 0
	punkt.LayoutOrder = i
	U.rund(punkt, 4)
	rundenPunkte[i] = punkt
end

local rolle = U.tafel(hud, UDim2.new(1, -16, 0, 12), UDim2.fromOffset(232, 62), Vector2.new(1, 0))
U.icon(rolle, "griff", UDim2.new(0, 8, 0.5, 0), 50, Vector2.new(0, 0.5))
U.text(rolle, "Du fängst", 24, F.Faenger, UDim2.fromOffset(68, 6), UDim2.fromOffset(150, 28), true)
local freiText = U.text(rolle, "", 16, WEISS, UDim2.fromOffset(68, 34), UDim2.fromOffset(156, 20), true)

local punktMitte = U.feld(hud, UDim2.fromScale(0.5, 0.5), UDim2.fromOffset(6, 6), Vector2.new(0.5, 0.5))
punktMitte.BackgroundTransparency = 0
punktMitte.BackgroundColor3 = WEISS
U.rund(punktMitte, 3)
U.rand(punktMitte, F.Tafel, 2)

local gross = U.feld(hud, UDim2.fromScale(0.5, 0.32), UDim2.fromOffset(1200, 160), Vector2.new(0.5, 0.5))
local unterzeile = U.text(hud, "", 26, WEISS, UDim2.new(0.5, -400, 0.32, 80), UDim2.fromOffset(800, 36))
unterzeile.TextStrokeTransparency = 0.3

-- Tasten unten
local tastenReihe = U.feld(hud, UDim2.new(0.5, 0, 1, -22), UDim2.fromOffset(900, 64), Vector2.new(0.5, 1))
U.reihe(tastenReihe, 10, true)
local tasten = {}
for i, eintrag in { { "sprint", "Sprint", "SHIFT", 124 }, { "slide", "Slide", "C", 116 }, { "springen", "Sprung", "SPACE", 132 }, { "klettern", "Hochlaufen", "SPACE ×2", 170 } } :: { { any } } do
	local feld = U.tafel(tastenReihe, UDim2.new(), UDim2.fromOffset(eintrag[4], 64))
	feld.LayoutOrder = i
	U.icon(feld, eintrag[1], UDim2.new(0, 6, 0.5, 0), 48, Vector2.new(0, 0.5))
	local a = U.text(feld, eintrag[2], 18, WEISS, UDim2.fromOffset(60, 11), UDim2.new(1, -62, 0, 22), true)
	local b = U.text(feld, eintrag[3], 16, WEISS, UDim2.fromOffset(60, 33), UDim2.new(1, -62, 0, 20), true)
	tasten[eintrag[1]] = { feld = feld, a = a, b = b, an = false }
end
local function leuchte(name: string, an: boolean)
	local t = tasten[name]
	if t.an ~= an then
		t.an = an
		t.feld.BackgroundColor3 = if an then WEISS else F.Tafel
		t.feld.BackgroundTransparency = if an then 0 else Stil.Tafel.Durchsichtig
		t.a.TextColor3 = if an then F.Tafel else WEISS
		t.b.TextColor3 = if an then F.Tafel else WEISS
	end
end

-- Hinweis vor Kletterwand und Slide-Stellen
local hinweis = U.tafel(hud, UDim2.new(0.5, 160, 0.5, 60), UDim2.fromOffset(290, 66))
hinweis.Visible = false
local taste = U.feld(hinweis, UDim2.new(0, 12, 0.5, 0), UDim2.fromOffset(100, 42), Vector2.new(0, 0.5))
taste.BackgroundTransparency = 0
taste.BackgroundColor3 = WEISS
U.rund(taste, Stil.Tafel.RadiusTaste)
local tastenText = U.text(taste, "", 20, F.Tafel, UDim2.new(), UDim2.fromScale(1, 1))
local hinweisA = U.text(hinweis, "", 22, WEISS, UDim2.fromOffset(124, 8), UDim2.fromOffset(160, 28), true)
local hinweisB = U.text(hinweis, "", 16, F.TextLeise, UDim2.fromOffset(124, 36), UDim2.fromOffset(160, 20), true)
local geschafft = { SPACE = 0, C = 0 } -- nach drei Erfolgen kommt der Hinweis nicht mehr

gui.Parent = player:WaitForChild("PlayerGui")

-- Schilder in der Map mit der eigenen Schrift -----------------------------------------------------
local function beschrifte(tafel: Instance)
	local seite = tafel:FindFirstChildOfClass("SurfaceGui")
	local text = seite and seite:FindFirstChildOfClass("TextLabel")
	if not seite or not text or not tafel:IsA("BasePart") then
		return
	end
	local breite, hoehe = tafel.Size.X * seite.PixelsPerStud, tafel.Size.Y * seite.PixelsPerStud
	local gr = math.min(hoehe * 0.75, breite * 0.86 / BlockSchrift.breite(text.Text, 1))
	local feld = U.feld(seite, UDim2.new(), UDim2.fromScale(1, 1))
	U.schrift(feld, text.Text, gr, WEISS, "Glatt")
	text.Visible = false
end
for _, tafel in CollectionService:GetTagged("Schild") do
	beschrifte(tafel)
end

-- Figuren im Startbild -------------------------------------------------------------------------------
local buehne = Instance.new("Folder")
buehne.Name = "Startbild"
local function stelleAuf(vorlage: Model, ort: Vector3, dreh: number)
	local figur = vorlage:Clone()
	local root = figur:FindFirstChild("HumanoidRootPart")
	local humanoid = figur:FindFirstChildOfClass("Humanoid")
	if not root or not root:IsA("BasePart") or not humanoid then
		figur:Destroy()
		return
	end
	root.Anchored = true
	figur:PivotTo(CFrame.new(ort + Vector3.new(0, humanoid.HipHeight + root.Size.Y / 2, 0)) * CFrame.Angles(0, math.rad(dreh), 0))
	figur.Parent = buehne
	local animator = humanoid:FindFirstChildOfClass("Animator")
	if animator then
		local animation = Instance.new("Animation")
		animation.AnimationId = "rbxassetid://913376220"
		local ok, spur = pcall(animator.LoadAnimation, animator, animation)
		if ok and spur then
			spur.Looped = true
			spur:Play(0, 1, 1.15)
		end
	end
end
task.spawn(function()
	local vorlagen = ReplicatedStorage:WaitForChild("Buehne", 30)
	if not vorlagen then
		return
	end
	local mitte = vorlagen:WaitForChild("Nele", 10) :: Model?
	-- vorn läufst du selbst, wenn dein Charakter schon da ist
	local ich = player.Character or player.CharacterAdded:Wait()
	if ich:WaitForChild("Head", 10) then
		ich.Archivable = true
		local kopie = ich:Clone()
		for _, ding in kopie:GetDescendants() do
			if ding:IsA("LuaSourceContainer") then
				ding:Destroy()
			end
		end
		mitte = kopie
	end
	local mika, jonas = vorlagen:WaitForChild("Mika", 10) :: Model?, vorlagen:WaitForChild("Jonas", 10) :: Model?
	for _, platz in { { mitte, Vector3.new(-3.7, 0, 36.6), 196 }, { mika, Vector3.new(-10.5, 0, 31), 200 }, { jonas, Vector3.new(3.6, 0, 40.5), 172 } } :: { { any } } do
		if platz[1] then
			stelleAuf(platz[1], platz[2], platz[3])
		end
	end
end)

-- Zustand wechseln -----------------------------------------------------------------------------------------
local imStart = true

local function zeigeStart()
	imStart = true
	start.Visible = true
	hud.Visible = false
	spielen.Modal = true
	buehne.Parent = workspace
	baueListe()
	ContextActionService:BindAction("StartSpielen", function(_, zustand)
		if zustand == Enum.UserInputState.Begin then
			beenden()
		end
		return Enum.ContextActionResult.Sink
	end, false, Enum.KeyCode.Return, Enum.KeyCode.KeypadEnter)
	if UserInputService.GamepadEnabled then
		GuiService.SelectedObject = spielen
	end
end

beenden = function()
	if not imStart then
		return
	end
	imStart = false
	KLICK:Play()
	ContextActionService:UnbindAction("StartSpielen")
	GuiService.SelectedObject = nil
	offen = ""
	fenster.Visible = false
	spielen.Modal = false
	start.Visible = false
	hud.Visible = true
	buehne.Parent = nil
	workspace.CurrentCamera.CameraType = Enum.CameraType.Custom
	startEvent:FireServer(modus)
end
zeigeStart()

player:GetAttributeChangedSignal("Dabei"):Connect(function()
	-- nach dem Match schickt der Server alle zurück
	if player:GetAttribute("Dabei") == false and not imStart then
		zeigeStart()
	end
end)
Players.PlayerAdded:Connect(baueListe)
Players.PlayerRemoving:Connect(function()
	task.defer(baueListe)
end)
task.spawn(function()
	local stats = player:WaitForChild("leaderstats", 30)
	local geld = stats and stats:WaitForChild("Münzen", 10)
	local siege = stats and stats:WaitForChild("Siege", 10)
	if geld and geld:IsA("IntValue") then
		local function zeige()
			muenzText.Text = tostring(geld.Value)
		end
		geld.Changed:Connect(zeige)
		zeige()
	end
	if siege and siege:IsA("IntValue") then
		siege.Changed:Connect(baueListe)
	end
	baueListe()
end)

-- Köpfe oben: links Blau, rechts Orange
local grau: { [Model]: (boolean) -> () } = {}
local schilder = {}
local function baueKoepfe()
	table.clear(grau)
	for _, schild in schilder do
		schild:Destroy()
	end
	table.clear(schilder)
	for _, feld in { blauFeld, orangeFeld } do
		feld:ClearAllChildren()
		U.reihe(feld, 8, true)
	end
	for _, wer in Players:GetPlayers() do
		if wer:GetAttribute("Dabei") then
			U.portraet(blauFeld, wer, 68, F.Faenger)
		end
	end
	local ordner = workspace:FindFirstChild("Figuren")
	for _, figur in if ordner then ordner:GetChildren() else {} do
		local blau = figur:GetAttribute("Team") == "Blau"
		if not figur:IsA("Model") then
			continue
		end
		local _, stelle = U.portraet(if blau then blauFeld else orangeFeld, figur, 68, if blau then F.Faenger else F.Laeufer)
		grau[figur] = stelle
		if not blau then
			-- Name und Abstand über dem Läufer
			local schild = Instance.new("BillboardGui")
			schild.AlwaysOnTop = true
			schild.Size = UDim2.fromOffset(140, 48)
			schild.StudsOffsetWorldSpace = Vector3.new(0, 4.2, 0)
			schild.ResetOnSpawn = false
			schild.Adornee = figur:FindFirstChild("HumanoidRootPart") :: BasePart?
			schild.Name = figur.Name
			for i, zeile in { { figur.Name, 22, F.Laeufer }, { "", 17, WEISS } } :: { { any } } do
				local text = U.text(schild, zeile[1], zeile[2], zeile[3], UDim2.fromOffset(0, (i - 1) * 23), UDim2.new(1, 0, 0, 24))
				text.Name = if i == 1 then "Wer" else "Meter"
				text.TextStrokeTransparency = 0.2
			end
			schild.Parent = player:WaitForChild("PlayerGui")
			table.insert(schilder, schild)
		end
	end
	for _, feld in { blauFeld, orangeFeld } do
		local anzahl = #feld:GetChildren() - 1 -- ohne das UIListLayout
		feld.Size = UDim2.fromOffset(math.max(0, anzahl * 76 - 8), 68)
	end
end

local function meldung(text: string, farbe: Color3, unten: string?)
	U.schrift(gross, text, 130, farbe, "Noppen")
	unterzeile.Text = unten or ""
	if text ~= "" then
		U.plopp(gross)
	end
end

local letztePhase, letzteZahl, letzteFrei = "", 0, 0
local losBis = 0
local gelandet, warKlettern, warSlide = 0, false, false
local bereich = RaycastParams.new()
bereich.FilterType = Enum.RaycastFilterType.Include
bereich.FilterDescendantsInstances = { workspace:WaitForChild("Arena") }
bereich.RespectCanCollide = true

local function zeigeHinweis(kamera: Camera)
	local treffer = workspace:Raycast(kamera.CFrame.Position, kamera.CFrame.LookVector * 11, bereich)
	local was = treffer and treffer.Instance
	if was and CollectionService:HasTag(was, "Kletterwand") and geschafft.SPACE < 3 then
		tastenText.Text, hinweisA.Text, hinweisB.Text = "SPACE ×2", "Hochlaufen", "an gelben Kanten"
		hinweis.Visible = true
	elseif was and (was.Name == "SlideTor" or was.Name == "Balken") and geschafft.C < 3 then
		tastenText.Text, hinweisA.Text, hinweisB.Text = "C", "Durchsliden", "erst Anlauf nehmen"
		hinweis.Visible = true
	else
		hinweis.Visible = false
	end
end

RunService:BindToRenderStep("FangAnzeige", Enum.RenderPriority.Camera.Value + 2, function()
	local kamera = workspace.CurrentCamera
	passeAn()
	if imStart then
		UserInputService.MouseIconEnabled = true
		kamera.CameraType = Enum.CameraType.Scriptable
		kamera.FieldOfView = 46
		local w = os.clock() * 0.25
		local cf = CFrame.lookAt(Vector3.new(0.4 + math.sin(w) * 1.2, 2.4 + math.sin(w * 0.7) * 0.2, 52.5), Vector3.new(-1.2, 5, 30))
		kamera.CFrame = cf * CFrame.new(0, 0, 0, 1, 0, 0, 0, Config.Dehnung, 0, 0, 0, 1)
		return
	end

	local phase = wert("Phase")
	local rest = math.max(0, (wert("EndetUm") or 0) - workspace:GetServerTimeNow())
	if phase ~= letztePhase then
		letztePhase = phase
		letzteZahl = 0
		meldung("", WEISS)
		if phase == "Countdown" then
			-- jede Runde beginnt mit Blick in die Arena
			kamera.CFrame = CFrame.lookAlong(kamera.CFrame.Position, Vector3.new(0, -0.15, -1))
			baueKoepfe()
			letzteFrei = wert("Frei") or 0
		elseif phase == "Runde" then
			meldung("LOS!", F.Klettern)
			losBis = os.clock() + 0.8
		elseif phase == "Ende" then
			if wert("Gefangen") then
				meldung("GEFANGEN!", F.Faenger, "Punkt für Blau")
			else
				meldung("ENTWISCHT!", F.Laeufer, "Punkt für Orange")
			end
		elseif phase == "Match" then
			if wert("Gewonnen") then
				meldung("GEWONNEN!", F.Klettern, `+{Config.MuenzenMatch} Münzen`)
			else
				meldung("VERLOREN!", F.Laeufer, "Nochmal? Gleich geht es zurück zum Start.")
			end
		end
	end
	if phase == "Countdown" then
		local zahl = math.max(1, math.ceil(rest))
		if zahl ~= letzteZahl then
			letzteZahl = zahl
			meldung(tostring(zahl), F.Klettern)
		end
	elseif phase == "Runde" and losBis > 0 and os.clock() > losBis then
		losBis = 0
		meldung("", WEISS)
	elseif phase == "Intro" and letzteZahl == 0 then
		letzteZahl = -1
		unterzeile.Text = "Gleich geht es los ..."
	end

	-- Uhr und Rundenpunkte
	local sekunden = if phase == "Runde" then math.ceil(rest) else Config.RundenZeit
	if phase == "Ende" or phase == "Match" then
		sekunden = 0
	end
	U.schrift(zeit, string.format("%d:%02d", sekunden // 60, sekunden % 60), 54, if phase == "Runde" and rest <= 10 then F.Gefahr else WEISS, "Flach")
	local blau, orange = wert("PunkteBlau") or 0, wert("PunkteOrange") or 0
	for i, punkt in rundenPunkte do
		punkt.BackgroundColor3 = if i <= blau then F.Faenger elseif i > #rundenPunkte - orange then F.Laeufer else F.Aus
	end

	-- Wer ist noch frei?
	local frei = wert("Frei") or 0
	if frei < letzteFrei and phase ~= "Countdown" then
		FANG:Play()
	end
	letzteFrei = frei
	freiText.Text = if frei == 1 then "Noch 1 Läufer frei" else `Noch {frei} Läufer frei`
	for figur, stelle in grau do
		local gefangen = figur:GetAttribute("Gefangen") == true
		if gefangen and not figur:GetAttribute("Gezeigt") then
			figur:SetAttribute("Gezeigt", true)
			local root = figur:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") then
				Effekte.wuerfel(root.Position, F.Laeufer, 16, 14, 0.3)
			end
		elseif not gefangen then
			figur:SetAttribute("Gezeigt", nil)
		end
		stelle(gefangen)
	end
	for _, schild in schilder do
		local root = schild.Adornee
		local meter = schild:FindFirstChild("Meter")
		if root and root:IsA("BasePart") and meter and meter:IsA("TextLabel") then
			meter.Text = `{math.floor((root.Position - kamera.CFrame.Position).Magnitude)} m`
			schild.Enabled = not (root.Parent and root.Parent:GetAttribute("Gefangen"))
		end
	end

	-- Tasten, Hinweise, Landung
	local klettert = Geteilt.klettern ~= nil
	tastenReihe.Visible = not UserInputService.TouchEnabled or UserInputService.KeyboardEnabled
	leuchte("sprint", Geteilt.sprint and not Geteilt.slide and not klettert)
	leuchte("slide", Geteilt.slide)
	leuchte("klettern", klettert)
	leuchte("springen", os.clock() - Geteilt.gesprungen < 0.35 and not klettert)
	if klettert and not warKlettern then
		geschafft.SPACE += 1
	end
	if Geteilt.slide and not warSlide then
		geschafft.C += 1
	end
	warKlettern, warSlide = klettert, Geteilt.slide
	if Geteilt.gelandet ~= gelandet then
		gelandet = Geteilt.gelandet
		LANDUNG:Play()
		local figur = player.Character
		local root = figur and figur:FindFirstChild("HumanoidRootPart")
		if root and root:IsA("BasePart") then
			Effekte.wuerfel(root.Position - Vector3.new(0, 2.7, 0), F.Insel, 6, 5, 0.1)
		end
	end
	if phase == "Runde" and tastenReihe.Visible then
		zeigeHinweis(kamera)
	else
		hinweis.Visible = false
	end
end)
