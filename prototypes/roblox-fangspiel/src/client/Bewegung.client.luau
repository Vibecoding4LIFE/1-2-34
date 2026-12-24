-- Ego-Bewegung: Shift = Sprint, C = Slide, Leertaste = Springen (Roblox-Standard).
-- Zweimal Leertaste an einer Kletterwand = Hochlaufen. C auf einer Rutsche = bis unten durchsliden.
-- V schaltet die gedehnte Sicht zum Vergleich aus und an.
local CollectionService = game:GetService("CollectionService")
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local Geteilt = require(script.Parent:WaitForChild("Geteilt"))
local player = Players.LocalPlayer

local sprintet = false
local slideGedrueckt = false

local figur: Model? = nil
local humanoid: Humanoid? = nil
local root: BasePart? = nil
local normaleHuefte = 2

local geduckt = false
local slideSeit: number? = nil
local slideRichtung = Vector3.zero
local slideBereit = 0
local tempo = Config.Gehen
local neigung = 0
local warInLuft = false
local kletterFrei = true -- einmal pro Sprung, neu nach Bodenkontakt

local arena = workspace:WaitForChild("Arena")
local nurArena = RaycastParams.new()
nurArena.FilterType = Enum.RaycastFilterType.Include
nurArena.FilterDescendantsInstances = { arena }
nurArena.RespectCanCollide = true

local function bindeFigur(neu: Model)
	local h = neu:WaitForChild("Humanoid", 10)
	local r = neu:WaitForChild("HumanoidRootPart", 10)
	if not h or not r or player.Character ~= neu then
		return
	end
	humanoid, root, figur = h :: Humanoid, r :: BasePart, neu
	geduckt, slideSeit = false, nil
	Geteilt.klettern = nil
	h.UseJumpPower = false
	h.JumpHeight = Config.Sprunghoehe
	normaleHuefte = h.HipHeight
end
player.CharacterAdded:Connect(bindeFigur)
if player.Character then
	task.spawn(bindeFigur, player.Character)
end

local function setzeGeduckt(an: boolean)
	if geduckt == an or not humanoid then
		return
	end
	if an then
		normaleHuefte = humanoid.HipHeight
		humanoid.HipHeight = normaleHuefte - 1.5
	else
		humanoid.HipHeight = normaleHuefte
	end
	geduckt = an
end

local function deckeFrei(): boolean
	if not root or not figur then
		return true
	end
	local filter = RaycastParams.new()
	filter.FilterType = Enum.RaycastFilterType.Exclude
	filter.FilterDescendantsInstances = { figur }
	filter.RespectCanCollide = true
	return workspace:Blockcast(root.CFrame, Vector3.new(1.8, 0.5, 1.8), Vector3.new(0, 4, 0), filter) == nil
end

-- Beim Ducken kollidiert nur der Rumpfkern, sonst bleibt der Kopf am Tunnel hängen.
RunService.PreSimulation:Connect(function()
	if not geduckt or not figur then
		return
	end
	for _, teil in figur:GetChildren() do
		if teil:IsA("BasePart") and teil ~= root then
			teil.CanCollide = false
		end
	end
end)

local function taste(name: string, zustand: Enum.UserInputState)
	local an = zustand == Enum.UserInputState.Begin
	if name == "Sprint" then
		sprintet = an
	elseif name == "Slide" then
		slideGedrueckt = an
	elseif name == "Dehnung" and an then
		Geteilt.optionen.Dehnung = not Geteilt.optionen.Dehnung
	end
	return Enum.ContextActionResult.Pass
end
ContextActionService:BindAction("Sprint", taste, true, Enum.KeyCode.LeftShift, Enum.KeyCode.RightShift, Enum.KeyCode.ButtonL3)
ContextActionService:BindAction("Slide", taste, true, Enum.KeyCode.C, Enum.KeyCode.ButtonB)
ContextActionService:BindAction("Dehnung", taste, false, Enum.KeyCode.V)
ContextActionService:SetTitle("Sprint", "Sprint")
ContextActionService:SetTitle("Slide", "Slide")
ContextActionService:SetPosition("Sprint", UDim2.new(1, -170, 1, -90))
ContextActionService:SetPosition("Slide", UDim2.new(1, -170, 1, -150))

-- Hochlaufen --------------------------------------------------------------------------
local function versucheKlettern()
	local h, r, kamera = humanoid, root, workspace.CurrentCamera
	if not h or not r or not kamera or Geteilt.klettern or not kletterFrei then
		return
	end
	if h.FloorMaterial ~= Enum.Material.Air or ReplicatedStorage:GetAttribute("Phase") ~= "Runde" then
		return
	end
	local blick = kamera.CFrame.LookVector * Vector3.new(1, 0, 1)
	if blick.Magnitude < 0.05 then
		return
	end
	local treffer = workspace:Raycast(r.Position, blick.Unit * Config.KletterReichweite, nurArena)
	if not treffer or not CollectionService:HasTag(treffer.Instance, "Kletterwand") or blick.Unit:Dot(-treffer.Normal) < 0.35 then
		return
	end
	kletterFrei = false
	slideSeit = nil
	Geteilt.klettern = { seit = os.clock(), normal = treffer.Normal }
end

UserInputService.InputBegan:Connect(function(eingabe)
	if eingabe.KeyCode == Enum.KeyCode.Space or eingabe.KeyCode == Enum.KeyCode.ButtonA then
		if not UserInputService:GetFocusedTextBox() then
			versucheKlettern()
		end
	end
end)
-- Handy: JumpRequest kommt beim Halten ständig, nur ein neuer Druck zählt
local letzterWunsch = 0
UserInputService.JumpRequest:Connect(function()
	local jetzt = os.clock()
	if UserInputService.TouchEnabled and jetzt - letzterWunsch > 0.12 then
		versucheKlettern()
	end
	letzterWunsch = jetzt
end)

RunService.PreSimulation:Connect(function()
	local k, r = Geteilt.klettern, root
	if not k then
		return
	end
	if not r or not r.Parent or os.clock() - k.seit > Config.KletterDauer or ReplicatedStorage:GetAttribute("Phase") ~= "Runde" then
		Geteilt.klettern = nil
		return
	end
	local hinein = -k.normal
	if workspace:Raycast(r.Position - Vector3.new(0, 2.7, 0), hinein * (Config.KletterReichweite + 0.6), nurArena) then
		r.AssemblyLinearVelocity = hinein * 4 + Vector3.new(0, Config.KletterTempo, 0)
	else
		-- Füße sind über der Kante: nach vorn auf die Wand ziehen
		r.AssemblyLinearVelocity = hinein * 17 + Vector3.new(0, 20, 0)
		Geteilt.klettern = nil
	end
end)

-- Steht der Spieler auf einer Rutsche? Dann Richtung bergab liefern
local function rutschRichtung(r: BasePart): Vector3?
	local treffer = workspace:Raycast(r.Position, Vector3.new(0, -5, 0), nurArena)
	if treffer and CollectionService:HasTag(treffer.Instance, "Rutsche") and treffer.Normal.Y < 0.98 then
		return (treffer.Normal * Vector3.new(1, 0, 1)).Unit
	end
	return nil
end

-- Direkt nach der Roblox-Steuerung, damit die Slide-Richtung gewinnt
RunService:BindToRenderStep("FangBewegung", Enum.RenderPriority.Input.Value + 1, function(dt)
	local h, r = humanoid, root
	if not h or not r or not r.Parent then
		return
	end
	if ReplicatedStorage:GetAttribute("Phase") ~= "Runde" then
		setzeGeduckt(false)
		slideSeit = nil
		tempo = 0
		Geteilt.slide, Geteilt.sprint = false, false
		h.WalkSpeed, h.JumpHeight = 0, 0
		return
	end
	h.JumpHeight = Config.Sprunghoehe
	Geteilt.sprint = sprintet and h.MoveDirection.Magnitude > 0.1

	local jetzt = os.clock()
	local amBoden = h.FloorMaterial ~= Enum.Material.Air
	local v = r.AssemblyLinearVelocity
	local flach = Vector3.new(v.X, 0, v.Z)

	if amBoden then
		kletterFrei = true
		if warInLuft then
			Geteilt.gelandet = jetzt
		end
	elseif not warInLuft and r.AssemblyLinearVelocity.Y > 10 then
		Geteilt.gesprungen = jetzt
	end
	warInLuft = not amBoden

	if slideGedrueckt and not geduckt and amBoden and flach.Magnitude > 10 and jetzt > slideBereit then
		slideSeit = jetzt
		slideRichtung = flach.Unit
		setzeGeduckt(true)
	end

	if slideSeit then
		local bergab = rutschRichtung(r)
		if bergab and bergab:Dot(slideRichtung) > 0.2 then
			-- auf der Rutsche läuft der Slide weiter, bis man unten ist
			slideSeit = jetzt
			slideRichtung = slideRichtung:Lerp(bergab, 1 - math.exp(-6 * dt)).Unit
		end
		local t = (jetzt - slideSeit) / Config.SlideDauer
		local gesprungen = h:GetState() == Enum.HumanoidStateType.Jumping
		if t >= 1 or gesprungen or not slideGedrueckt then
			slideSeit = nil
			slideBereit = jetzt + Config.SlidePause
		else
			tempo = if bergab then Config.RutscheTempo else Config.SlideStart + (Config.SlideEnde - Config.SlideStart) * t * t
			player:Move(slideRichtung, false)
		end
	end
	if not slideSeit then
		if geduckt and deckeFrei() then
			setzeGeduckt(false)
		end
		local ziel = if geduckt then Config.Kriechen elseif sprintet then Config.Sprint else Config.Gehen
		-- schnell beschleunigen, Schwung aus dem Slide langsam verlieren
		local rate = if tempo > ziel then 3 else 9
		if h.MoveDirection.Magnitude < 0.1 then
			tempo = Config.Gehen * 0.6
		else
			tempo += (ziel - tempo) * (1 - math.exp(-rate * dt))
		end
	end
	h.WalkSpeed = tempo
	Geteilt.slide = slideSeit ~= nil
end)

-- Nach der Roblox-Kamera: Sichtfeld, Höhe, Neigung und Dehnung
RunService:BindToRenderStep("FangSicht", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local kamera = workspace.CurrentCamera
	if not kamera or kamera.CameraType == Enum.CameraType.Scriptable then
		return
	end
	local optionen = Geteilt.optionen
	local v = if root then root.AssemblyLinearVelocity else Vector3.zero
	local schnell = Vector3.new(v.X, 0, v.Z).Magnitude
	local anteil = math.clamp((schnell - Config.Gehen) / (Config.Sprint - Config.Gehen), 0, 1)
	local sicht = if slideSeit
		then Config.SichtSlide
		else Config.SichtGehen + (Config.SichtSprint - Config.SichtGehen) * anteil
	if not optionen.Dehnung then
		sicht = 70
	end
	local weich = 1 - math.exp(-9 * dt)
	kamera.FieldOfView += (sicht - kamera.FieldOfView) * weich
	if humanoid then
		-- im Slide noch etwas tiefer als die geduckte Figur, bei der Landung kurz federn
		local seit = os.clock() - Geteilt.gelandet
		local federn = if optionen.Wackeln and seit < 0.2 then -0.25 * math.sin(seit / 0.2 * math.pi) else 0
		local tief = Vector3.new(0, (if slideSeit then -0.8 else 0) + federn, 0)
		humanoid.CameraOffset = humanoid.CameraOffset:Lerp(tief, 1 - math.exp(-14 * dt))
	end

	local zielNeigung = 0
	if optionen.Wackeln then
		zielNeigung = if slideSeit then math.rad(-7) else -kamera.CFrame.RightVector:Dot(v) * 0.0012 - Geteilt.wand * math.rad(3)
	end
	neigung += (zielNeigung - neigung) * weich
	local cf = kamera.CFrame * CFrame.Angles(0, 0, neigung)
	if optionen.Dehnung then
		-- verkürzte Hochachse = Bild wirkt in die Breite gezogen
		cf *= CFrame.new(0, 0, 0, 1, 0, 0, 0, Config.Dehnung, 0, 0, 0, 1)
	end
	kamera.CFrame = cf
end)
