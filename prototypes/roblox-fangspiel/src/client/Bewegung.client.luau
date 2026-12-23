-- Ego-Bewegung: Shift = Sprint, C = Slide, Leertaste = Springen (Roblox-Standard).
-- V schaltet die gedehnte Sicht zum Vergleich aus und an.
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local player = Players.LocalPlayer

local sprintet = false
local slideGedrueckt = false
local gedehnt = true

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

local function bindeFigur(neu: Model)
	local h = neu:WaitForChild("Humanoid", 10)
	local r = neu:WaitForChild("HumanoidRootPart", 10)
	if not h or not r or player.Character ~= neu then
		return
	end
	humanoid, root, figur = h :: Humanoid, r :: BasePart, neu
	geduckt, slideSeit = false, nil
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
		gedehnt = not gedehnt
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
		h.WalkSpeed, h.JumpHeight = 0, 0
		return
	end
	h.JumpHeight = Config.Sprunghoehe

	local jetzt = os.clock()
	local amBoden = h.FloorMaterial ~= Enum.Material.Air
	local v = r.AssemblyLinearVelocity
	local flach = Vector3.new(v.X, 0, v.Z)

	if slideGedrueckt and not geduckt and amBoden and flach.Magnitude > 10 and jetzt > slideBereit then
		slideSeit = jetzt
		slideRichtung = flach.Unit
		setzeGeduckt(true)
	end

	if slideSeit then
		local t = (jetzt - slideSeit) / Config.SlideDauer
		local gesprungen = h:GetState() == Enum.HumanoidStateType.Jumping
		if t >= 1 or gesprungen or not slideGedrueckt then
			slideSeit = nil
			slideBereit = jetzt + Config.SlidePause
		else
			tempo = Config.SlideStart + (Config.SlideEnde - Config.SlideStart) * t * t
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
end)

-- Nach der Roblox-Kamera: Sichtfeld, Neigung und Dehnung
RunService:BindToRenderStep("FangSicht", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local kamera = workspace.CurrentCamera
	if not kamera or kamera.CameraType == Enum.CameraType.Scriptable then
		return
	end
	local v = if root then root.AssemblyLinearVelocity else Vector3.zero
	local schnell = Vector3.new(v.X, 0, v.Z).Magnitude
	local anteil = math.clamp((schnell - Config.Gehen) / (Config.Sprint - Config.Gehen), 0, 1)
	local sicht = if slideSeit
		then Config.SichtSlide
		else Config.SichtGehen + (Config.SichtSprint - Config.SichtGehen) * anteil
	if not gedehnt then
		sicht = 70
	end
	local weich = 1 - math.exp(-9 * dt)
	kamera.FieldOfView += (sicht - kamera.FieldOfView) * weich

	local zielNeigung = if slideSeit then math.rad(5) else -kamera.CFrame.RightVector:Dot(v) * 0.0012
	neigung += (zielNeigung - neigung) * weich
	local cf = kamera.CFrame * CFrame.Angles(0, 0, neigung)
	if gedehnt then
		-- verkürzte Hochachse = Bild wirkt in die Breite gezogen
		cf *= CFrame.new(0, 0, 0, 1, 0, 0, 0, Config.Dehnung, 0, 0, 0, 1)
	end
	kamera.CFrame = cf
end)
