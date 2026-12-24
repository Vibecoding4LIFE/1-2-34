-- Lange, glatte Arme in der Ego-Sicht. Hand und Arm sind ein Stück, ohne Finger und ohne Trennlinie.
-- Beine und Füße bleiben unsichtbar. Die Figur selbst bleibt der normale R15-Charakter von Roblox.
-- Die Hände reagieren auf die Welt: Boden beim Sliden, Wand beim Vorbeilaufen, Kletterwand beim Hochlaufen.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Stil = require(ReplicatedStorage:WaitForChild("Stil"))
local Geteilt = require(script.Parent:WaitForChild("Geteilt"))
local Effekte = require(script.Parent:WaitForChild("Effekte"))

local player = Players.LocalPlayer
local DICKE = 0.62 -- wie der R15-Arm
local RUNDUNG = 0.05 -- etwa wie beim R15-Körper
local HAND = 1.7 -- so weit ist die Hautfarbe zu sehen, danach kommt der Ärmel
local AERMEL = 5 -- reicht weit hinter die Kamera, damit nie ein Ende zu sehen ist
local REICHWEITE = 16 -- ab diesem Abstand streckt sich die rechte Hand zum Läufer
local HALB = DICKE / 2

local modell = Instance.new("Model")
modell.Name = "Haende"

type Glied = { teil: BasePart, versatz: CFrame }
type Arm = { haut: { Glied }, stoff: { Glied }, ort: Vector3, anker: Vector3?, seite: number }

local function teil(liste: { Glied }, form: Enum.PartType, groesse: Vector3, versatz: CFrame)
	local neu = Instance.new("Part")
	neu.Shape = form
	neu.Size = groesse
	neu.Material = Enum.Material.SmoothPlastic
	neu.Anchored = true
	neu.CanCollide = false
	neu.CanQuery = false
	neu.CanTouch = false
	neu.CastShadow = false
	neu.Parent = modell
	table.insert(liste, { teil = neu, versatz = versatz })
end

-- Balken mit runden Längskanten von z = von bis z = bis. Die Handspitze liegt bei z = 0.
local function balken(liste: { Glied }, von: number, bis: number)
	local d, kern, lang = RUNDUNG * 2, DICKE - RUNDUNG * 2, bis - von
	local mitte = CFrame.new(0, 0, (von + bis) / 2)
	teil(liste, Enum.PartType.Block, Vector3.new(DICKE, kern, lang), mitte)
	teil(liste, Enum.PartType.Block, Vector3.new(kern, DICKE, lang), mitte)
	for _, a in { -1, 1 } do
		for _, b in { -1, 1 } do
			-- Zylinder liegen in Roblox entlang der X-Achse
			teil(liste, Enum.PartType.Cylinder, Vector3.new(lang, d, d), mitte * CFrame.new(a * kern / 2, b * kern / 2, 0) * CFrame.Angles(0, math.pi / 2, 0))
		end
	end
end

local function baueArm(seite: number): Arm
	local haut: { Glied }, stoff: { Glied } = {}, {}
	local d, kern = RUNDUNG * 2, DICKE - RUNDUNG * 2
	balken(haut, RUNDUNG, HAND)
	balken(stoff, HAND, HAND + AERMEL)
	-- runde Vorderkante
	teil(haut, Enum.PartType.Block, Vector3.new(kern, kern, d), CFrame.new(0, 0, RUNDUNG))
	for _, a in { -1, 1 } do
		teil(haut, Enum.PartType.Cylinder, Vector3.new(kern, d, d), CFrame.new(0, a * kern / 2, RUNDUNG))
		teil(haut, Enum.PartType.Cylinder, Vector3.new(kern, d, d), CFrame.new(a * kern / 2, 0, RUNDUNG) * CFrame.Angles(0, 0, math.pi / 2))
		for _, b in { -1, 1 } do
			teil(haut, Enum.PartType.Ball, Vector3.new(d, d, d), CFrame.new(a * kern / 2, b * kern / 2, RUNDUNG))
		end
	end
	return { haut = haut, stoff = stoff, ort = Vector3.new(seite, -1.6, -1.2), anker = nil, seite = seite }
end

local links, rechts = baueArm(-1), baueArm(1)

local function faerbe(liste: { Glied }, farbe: Color3)
	for _, glied in liste do
		if glied.teil.Color ~= farbe then
			glied.teil.Color = farbe
		end
	end
end

-- Haut kommt von den Händen des eigenen Charakters. Ärmel: Oberteil des Charakters oder eigene Wahl.
local function farbenVon(figur: Model)
	for name, arm in { LeftHand = links, RightHand = rechts } do
		local hand = figur:FindFirstChild(name)
		if hand and hand:IsA("BasePart") then
			faerbe(arm.haut, hand.Color)
		end
		local aermel = Geteilt.aermel
		if not aermel then
			local rumpf = figur:FindFirstChild("UpperTorso")
			local hemd = figur:FindFirstChildOfClass("Shirt")
			-- Ein Bild-Shirt hat keine auslesbare Farbe, dann zählt die Teamfarbe
			aermel = if rumpf and rumpf:IsA("BasePart") and not hemd and hand and hand:IsA("BasePart") and rumpf.Color ~= hand.Color
				then rumpf.Color
				else Stil.Farbe.Faenger
		end
		faerbe(arm.stoff, aermel)
	end
end

local arena = workspace:WaitForChild("Arena")
local nurArena = RaycastParams.new()
nurArena.FilterType = Enum.RaycastFilterType.Include
nurArena.FilterDescendantsInstances = { arena }
nurArena.RespectCanCollide = true

local function naechsterLaeufer(von: Vector3): number
	local weit = math.huge
	local ordner = workspace:FindFirstChild("Figuren")
	if ordner then
		for _, figur in ordner:GetChildren() do
			local root = figur:FindFirstChild("HumanoidRootPart")
			if figur:GetAttribute("Team") == "Orange" and not figur:GetAttribute("Gefangen") and root and root:IsA("BasePart") then
				weit = math.min(weit, (root.Position - von).Magnitude)
			end
		end
	end
	return weit
end

local takt, lauf, strecken, funkenPause, farbePause = 0, 0, 0, 0, 0
local gefangenSeit = -10
local freiVorher = 0
ReplicatedStorage:GetAttributeChangedSignal("Frei"):Connect(function()
	local frei = ReplicatedStorage:GetAttribute("Frei") or 0
	if frei < freiVorher and strecken > 0.4 then
		gefangenSeit = os.clock()
	end
	freiVorher = frei
end)

-- Nach FangSicht (Camera + 1), damit die Hände der fertigen Kamera folgen
RunService:BindToRenderStep("FangHaende", Enum.RenderPriority.Camera.Value + 3, function(dt)
	local kamera = workspace.CurrentCamera
	local figur = player.Character
	local root = figur and figur:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = figur and figur:FindFirstChildOfClass("Humanoid")
	if not kamera or not figur or not root or not humanoid or kamera.CameraType == Enum.CameraType.Scriptable then
		modell.Parent = nil
		return
	end
	modell.Parent = kamera
	-- Eigener Körper bleibt für dich ganz unsichtbar, auch Beine und Füße
	for _, stueck in figur:GetDescendants() do
		if stueck:IsA("BasePart") then
			stueck.LocalTransparencyModifier = 1
		end
	end
	farbePause -= dt
	if farbePause <= 0 then
		farbePause = 0.5
		farbenVon(figur)
	end

	local jetzt = os.clock()
	local v = root.AssemblyLinearVelocity
	local tempo = Vector3.new(v.X, 0, v.Z).Magnitude
	local amBoden = humanoid.FloorMaterial ~= Enum.Material.Air
	local weich = 1 - math.exp(-10 * dt)
	lauf += ((if amBoden then math.clamp(tempo / Config.Sprint, 0, 1) else 0.15) - lauf) * weich
	takt += dt * (5 + tempo * 0.28)

	local nah = 0
	if ReplicatedStorage:GetAttribute("Phase") == "Runde" then
		nah = math.clamp(1 - (naechsterLaeufer(root.Position) - 5) / (REICHWEITE - 5), 0, 1)
	end
	strecken += (nah - strecken) * weich

	-- Kamera ohne Dehnung nehmen, sonst wären die Blöcke schief
	local auge = kamera.CFrame.Position
	local basis = CFrame.fromMatrix(auge, kamera.CFrame.XVector.Unit, kamera.CFrame.YVector.Unit, kamera.CFrame.ZVector.Unit)
	local vorn = basis.LookVector * Vector3.new(1, 0, 1)
	vorn = if vorn.Magnitude > 0.05 then vorn.Unit else root.CFrame.LookVector
	local seitlich = Vector3.new(-vorn.Z, 0, vorn.X)

	local schwung = math.sin(takt) * lauf
	local atmen = math.sin(jetzt * 2.1) * 0.03
	local landen = jetzt - Geteilt.gelandet
	local federn = if landen < 0.25 then -0.25 * math.sin(landen / 0.25 * math.pi) else 0
	if not amBoden and not Geteilt.klettern then
		federn += 0.18 -- im Sprung gehen die Arme hoch
	end
	local stoss = jetzt - gefangenSeit
	local vorstoss = if stoss < 0.3 then 0.5 * math.sin(stoss / 0.3 * math.pi) else 0

	Geteilt.wand = 0
	for _, arm in { links, rechts } do
		local s = arm.seite
		local gegen = schwung * s
		-- Laufhaltung im Kamerabild, linke Hand etwas tiefer
		local ziel = Vector3.new(
			s * 0.92,
			(if s < 0 then -1.02 else -0.92) + atmen + federn - gegen * 0.14,
			-1.35 - gegen * 0.3
		)
		local schnell = 12
		local welt: Vector3? = nil

		if Geteilt.klettern then
			-- abwechselnd über sich greifen
			local k = Geteilt.klettern
			local griff = ((jetzt - k.seit) / 0.32 + (if s > 0 then 0 else 0.5)) % 1
			local hoch = 1.5 - griff * 2.2
			local treffer = workspace:Raycast(auge + Vector3.new(0, hoch, 0) + seitlich * s * 0.8, -k.normal * 5, nurArena)
			ziel = Vector3.new(s * 0.75, hoch, -1.5)
			if treffer then
				welt = treffer.Position + treffer.Normal * 0.1
			end
			schnell = 24
			arm.anker = nil
		elseif Geteilt.slide and s < 0 then
			-- linke Hand streicht über den Boden
			local treffer = workspace:Raycast(auge + vorn * 1.9 - seitlich * 1.6, Vector3.new(0, -7, 0), nurArena)
			ziel = Vector3.new(-0.95, -1.3, -1.7)
			if treffer then
				local zittern = math.sin(jetzt * 70) * 0.02
				welt = treffer.Position + treffer.Normal * (HALB * 0.8 + zittern)
				funkenPause -= dt
				if funkenPause <= 0 then
					funkenPause = 1 / 15
					Effekte.wuerfel(treffer.Position + treffer.Normal * 0.1, Stil.Farbe.Funken, 2, 5, 0.06)
				end
			end
			schnell = 20
			arm.anker = nil
		elseif Geteilt.slide then
			ziel = Vector3.new(0.9, -0.62, -1.75)
			arm.anker = nil
		elseif s > 0 and strecken > 0.05 then
			-- nach dem Läufer greifen
			ziel = ziel:Lerp(Vector3.new(0.6, -0.52, -1.95 - vorstoss), strecken)
			arm.anker = nil
		else
			-- Festhalten: Hand bleibt kurz an der Wand und wird beim Vorbeilaufen nachgezogen
			local anker = arm.anker
			if anker then
				local vor = (anker - auge):Dot(vorn)
				local quer = (anker - auge):Dot(seitlich) * s
				if vor < 0.85 or vor > 2.6 or quer < 0.35 or quer > 2.4 or tempo < 2 then
					arm.anker = nil
				end
			end
			if not arm.anker and tempo > 4 then
				local treffer = workspace:Raycast(auge - Vector3.new(0, 0.55, 0), (seitlich * s + vorn * 1.05).Unit * 3, nurArena)
				if treffer and math.abs(treffer.Normal.Y) < 0.3 then
					arm.anker = treffer.Position + treffer.Normal * HALB
				end
			end
			if arm.anker then
				welt = arm.anker
				schnell = 22
				Geteilt.wand = s
			end
		end
		if welt then
			ziel = basis:PointToObjectSpace(welt)
		end
		-- Nie hinter oder zu dicht vor die Kamera
		ziel = Vector3.new(math.clamp(ziel.X, -2.4, 2.4), math.clamp(ziel.Y, -3.2, 2), math.clamp(ziel.Z, -3, -0.95))
		arm.ort = arm.ort:Lerp(ziel, 1 - math.exp(-schnell * dt))

		-- Schulter so tief, dass der Arm unter dem Bildrand liegt, bevor er der Kamera zu nah kommt.
		-- So sieht man nie eine abgeschnittene Stelle.
		local hand = arm.ort
		local rand = -(math.tan(math.rad(kamera.FieldOfView) / 2) / (if Geteilt.optionen.Dehnung then Config.Dehnung else 1) * 0.5 + HALB + 0.06)
		local schulterZ = 0.9
		local schulterY = math.min(-1.25, hand.Y + (rand - hand.Y) * (schulterZ - hand.Z) / (-0.5 - hand.Z))
		local schulter = Vector3.new(s * 1.15, schulterY, schulterZ)
		local lage = basis * CFrame.lookAt(hand, hand + (hand - schulter), Vector3.yAxis)
		for _, liste in { arm.haut, arm.stoff } do
			for _, glied in liste do
				glied.teil.CFrame = lage * glied.versatz
			end
		end
	end
end)
