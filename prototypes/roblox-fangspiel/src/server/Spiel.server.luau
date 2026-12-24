-- Rundenablauf für 1vs1, 2vs2 und 3vs3. Der Server entscheidet, wer gefangen wurde.
-- Blau fängt: alle Spieler, freie Plätze füllen Bots. Orange rennt weg: Bots.
-- Zustand steht als Attribut auf ReplicatedStorage: Phase = Intro | Countdown | Runde | Ende | Match
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerScriptService = game:GetService("ServerScriptService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Bot = require(ServerScriptService:WaitForChild("Bot"))
local startEvent = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("Start") :: RemoteEvent

local arena = workspace:WaitForChild("Arena")
local punkteOrdner = arena:WaitForChild("Fluchtpunkte")
local spielerStart = arena:WaitForChild("SpielerStart") :: BasePart
local botStart = arena:WaitForChild("BotStart") :: BasePart

local hex = Color3.fromHex
local LAEUFER = {
	{ Name = "Jonas", Team = "Orange", Haut = hex("#F5CD30"), Haar = "62234425" },
	{ Name = "Lena", Team = "Orange", Haut = hex("#EAB892"), Haar = "451220849" },
	{ Name = "Emre", Team = "Orange", Haut = hex("#B97A52"), Haar = "376524487" },
}
local JAEGER = {
	{ Name = "Mika", Team = "Blau", Haut = hex("#8A5A3C"), Haar = "376524487" },
	{ Name = "Nele", Team = "Blau", Haut = hex("#EAB892"), Haar = "376548738" },
}

local fluchtpunkte = {}
for _, teil in punkteOrdner:GetChildren() do
	if teil:IsA("BasePart") then
		table.insert(fluchtpunkte, teil.Position)
	end
end

local zustand = ReplicatedStorage
for name, wert in { Phase = "Intro", EndetUm = 0, PunkteBlau = 0, PunkteOrange = 0, Gefangen = false, Modus = 1, Frei = 1, Gewonnen = false } :: { [string]: any } do
	zustand:SetAttribute(name, wert)
end

local ordner = Instance.new("Folder")
ordner.Name = "Figuren"
ordner.Parent = workspace

-- Figuren für den Startbildschirm. Jeder Spieler stellt sie bei sich selbst auf.
task.spawn(function()
	local buehne = Instance.new("Folder")
	buehne.Name = "Buehne"
	for _, wer in { JAEGER[1], JAEGER[2], LAEUFER[1] } do
		local figur = Bot.figur(wer)
		figur.Parent = buehne
	end
	buehne.Parent = ReplicatedStorage
end)

local dabei: { [Player]: boolean } = {} -- wer auf SPIELEN gedrückt hat
local laeufer, jaeger = {}, {}

-- Spieler: Bestenliste und Aufgaben -------------------------------------------------
local function neuerSpieler(player: Player)
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	for _, name in { "Siege", "Münzen" } do
		local wert = Instance.new("IntValue")
		wert.Name = name
		wert.Parent = stats
	end
	for _, aufgabe in Config.Aufgaben do
		player:SetAttribute(aufgabe.Id, 0)
	end
	player:SetAttribute("Dabei", false)
	stats.Parent = player
end
Players.PlayerAdded:Connect(neuerSpieler)
for _, player in Players:GetPlayers() do
	task.spawn(neuerSpieler, player)
end

local function gib(player: Player, name: string, menge: number)
	local stats = player:FindFirstChild("leaderstats")
	local wert = stats and stats:FindFirstChild(name)
	if wert and wert:IsA("IntValue") then
		wert.Value += menge
	end
end

local function zaehle(player: Player, id: string)
	local stand = (player:GetAttribute(id) or 0) + 1
	player:SetAttribute(id, stand)
	for _, aufgabe in Config.Aufgaben do
		if aufgabe.Id == id and stand == aufgabe.Ziel then
			gib(player, "Münzen", aufgabe.Lohn)
		end
	end
end

-- Figuren finden ----------------------------------------------------------------------
local function wurzel(player: Player): BasePart?
	local figur = player.Character
	local humanoid = figur and figur:FindFirstChildOfClass("Humanoid")
	if not figur or not humanoid or humanoid.Health <= 0 then
		return nil
	end
	return figur:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function naechster(von: Vector3, liste: { BasePart }): BasePart?
	local beste, abstand = nil, math.huge
	for _, root in liste do
		local weit = (root.Position - von).Magnitude
		if weit < abstand then
			beste, abstand = root, weit
		end
	end
	return beste
end

local function naechsterJaeger(von: Vector3): BasePart?
	local liste = {}
	for player in dabei do
		local root = wurzel(player)
		if root then
			table.insert(liste, root)
		end
	end
	for _, bot in jaeger do
		table.insert(liste, bot.root)
	end
	return naechster(von, liste)
end


local filter = RaycastParams.new()
filter.FilterType = Enum.RaycastFilterType.Include
filter.FilterDescendantsInstances = { arena }
filter.RespectCanCollide = true

local function beruehrt(root: BasePart, ziel: BasePart): boolean
	local weg = ziel.Position - root.Position
	-- nicht durch Wände fangen
	return weg.Magnitude <= Config.FangAbstand and not workspace:Raycast(root.Position, weg, filter)
end

local function pruefeFang()
	for _, bot in laeufer do
		if bot.gefangen then
			continue
		end
		for player in dabei do
			local root = wurzel(player)
			if root and beruehrt(root, bot.root) then
				bot:fange()
				gib(player, "Münzen", Config.MuenzenFang)
				zaehle(player, "Faenge")
				break
			end
		end
		if not bot.gefangen then
			for _, helfer in jaeger do
				if beruehrt(helfer.root, bot.root) then
					bot:fange()
					break
				end
			end
		end
	end
	local frei = 0
	for _, bot in laeufer do
		if not bot.gefangen then
			frei += 1
		end
	end
	zustand:SetAttribute("Frei", frei)
	return frei
end

-- Ablauf --------------------------------------------------------------------------------
local function phase(name: string, dauer: number)
	zustand:SetAttribute("EndetUm", workspace:GetServerTimeNow() + dauer)
	zustand:SetAttribute("Phase", name)
end

local function anzahlDabei(): number
	local n = 0
	for _ in dabei do
		n += 1
	end
	return n
end

local function auffuellen(liste, vorlagen, soll: number)
	while #liste > soll do
		table.remove(liste):entferne()
	end
	while #liste < soll do
		table.insert(liste, Bot.new(fluchtpunkte, botStart.CFrame + Vector3.new(0, 3, 0), vorlagen[#liste + 1], ordner))
	end
end

local function aufstellen()
	local modus = zustand:GetAttribute("Modus")
	auffuellen(laeufer, LAEUFER, modus)
	auffuellen(jaeger, JAEGER, math.clamp(modus - anzahlDabei(), 0, #JAEGER))
	for i, bot in laeufer do
		bot:stoppe()
		bot:setzeAuf(botStart.CFrame + Vector3.new((i - (modus + 1) / 2) * 7, 3, 0))
	end
	local n = 0
	local function platz(): CFrame
		n += 1
		return spielerStart.CFrame + Vector3.new(((n + 1) % 5) * 5 - 10, 3.5, 0)
	end
	for player in dabei do
		if player.Character then
			player.Character:PivotTo(platz())
		end
	end
	for _, bot in jaeger do
		bot:stoppe()
		bot:setzeAuf(platz())
	end
	zustand:SetAttribute("Frei", modus)
end

local function rundeSpielen()
	aufstellen()
	phase("Countdown", Config.Countdown)
	task.wait(Config.Countdown)

	phase("Runde", Config.RundenZeit)
	for _, bot in laeufer do
		bot:starte(naechsterJaeger)
	end
	for i, bot in jaeger do
		-- Mitspieler teilen sich auf: der zweite nimmt den zweitnächsten Läufer. Ist nur noch einer frei, schneidet er ab.
		bot:starte(function(von)
			local liste = {}
			for _, einer in laeufer do
				if not einer.gefangen then
					table.insert(liste, einer.root)
				end
			end
			table.sort(liste, function(a, b)
				return (a.Position - von).Magnitude < (b.Position - von).Magnitude
			end)
			bot.vorhalt = if i > #liste then 1.2 else 0.25
			return liste[math.min(i, #liste)]
		end)
	end
	local ende = os.clock() + Config.RundenZeit
	local frei = #laeufer
	while os.clock() < ende and next(dabei) and frei > 0 do
		RunService.Heartbeat:Wait()
		frei = pruefeFang()
	end
	for _, bot in laeufer do
		bot:stoppe()
	end
	for _, bot in jaeger do
		bot:stoppe()
	end
	if not next(dabei) then
		return
	end

	local name = if frei == 0 then "PunkteBlau" else "PunkteOrange"
	zustand:SetAttribute(name, zustand:GetAttribute(name) + 1)
	zustand:SetAttribute("Gefangen", frei == 0)
	for player in dabei do
		zaehle(player, "Runden")
	end
	phase("Ende", Config.Pause)
	task.wait(Config.Pause)
end

local function matchSpielen()
	zustand:SetAttribute("PunkteBlau", 0)
	zustand:SetAttribute("PunkteOrange", 0)
	while next(dabei) and math.max(zustand:GetAttribute("PunkteBlau"), zustand:GetAttribute("PunkteOrange")) < Config.RundenZumSieg do
		rundeSpielen()
	end
	if not next(dabei) then
		return
	end
	local gewonnen = zustand:GetAttribute("PunkteBlau") >= Config.RundenZumSieg
	zustand:SetAttribute("Gewonnen", gewonnen)
	if gewonnen then
		for player in dabei do
			gib(player, "Siege", 1)
			gib(player, "Münzen", Config.MuenzenMatch)
			zaehle(player, "Matches")
		end
	end
	phase("Match", Config.MatchPause)
	task.wait(Config.MatchPause)
	-- alle zurück zum Startbildschirm
	for player in dabei do
		player:SetAttribute("Dabei", false)
	end
	table.clear(dabei)
end

startEvent.OnServerEvent:Connect(function(player: Player, modus: unknown)
	if dabei[player] or type(modus) ~= "number" or (modus ~= 1 and modus ~= 2 and modus ~= 3) then
		return
	end
	-- Wer zuerst startet, wählt den Modus. Andere steigen in das laufende Match ein.
	if not next(dabei) and zustand:GetAttribute("Phase") == "Intro" then
		zustand:SetAttribute("Modus", modus)
	end
	dabei[player] = true
	player:SetAttribute("Dabei", true)
end)
Players.PlayerRemoving:Connect(function(player)
	dabei[player] = nil
end)

while true do
	if next(dabei) then
		matchSpielen()
	else
		if zustand:GetAttribute("Phase") ~= "Intro" then
			zustand:SetAttribute("Phase", "Intro")
		end
		task.wait(0.1)
	end
end
