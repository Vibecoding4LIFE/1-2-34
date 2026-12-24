-- Nur Arme und Hände in der Ego-Sicht. Beine und Füße bleiben unsichtbar.
-- Die Figur selbst bleibt der normale R15-Charakter von Roblox.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local ARM = Vector3.new(0.62, 0.62, 2) -- Rechteck wie der R15-Arm, Hand und Arm in einem Stück
local RUNDUNG = 0.05 -- Rundung der Kanten, etwa wie beim R15-Körper (größer = runder)
local REICHWEITE = 16 -- ab diesem Abstand streckt sich die rechte Hand zum Läufer

local modell = Instance.new("Model")
modell.Name = "Haende"

type Glied = { teil: BasePart, versatz: CFrame }

-- Ein Quader mit runden Kanten: Flächen, runde Kanten und runde Ecken liegen bündig aneinander.
-- Alles hat dieselbe Farbe, dadurch gibt es keine sichtbaren Übergänge.
local function baueArm(): { Glied }
	local glieder: { Glied } = {}
	local function teil(form: Enum.PartType, groesse: Vector3, versatz: CFrame)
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
		table.insert(glieder, { teil = neu, versatz = CFrame.new(0, 0, ARM.Z / 2 - 0.42) * versatz })
	end
	local d = RUNDUNG * 2
	local innen = ARM - Vector3.new(d, d, d)
	local h = innen / 2
	teil(Enum.PartType.Block, Vector3.new(ARM.X, innen.Y, innen.Z), CFrame.identity)
	teil(Enum.PartType.Block, Vector3.new(innen.X, ARM.Y, innen.Z), CFrame.identity)
	teil(Enum.PartType.Block, Vector3.new(innen.X, innen.Y, ARM.Z), CFrame.identity)
	for _, a in { -1, 1 } do
		for _, b in { -1, 1 } do
			-- Zylinder liegen in Roblox entlang der X-Achse
			teil(Enum.PartType.Cylinder, Vector3.new(innen.X, d, d), CFrame.new(0, a * h.Y, b * h.Z))
			teil(Enum.PartType.Cylinder, Vector3.new(innen.Y, d, d), CFrame.new(a * h.X, 0, b * h.Z) * CFrame.Angles(0, 0, math.pi / 2))
			teil(Enum.PartType.Cylinder, Vector3.new(innen.Z, d, d), CFrame.new(a * h.X, b * h.Y, 0) * CFrame.Angles(0, math.pi / 2, 0))
			for _, c in { -1, 1 } do
				teil(Enum.PartType.Ball, Vector3.new(d, d, d), CFrame.new(a * h.X, b * h.Y, c * h.Z))
			end
		end
	end
	return glieder
end

local rechts, links = baueArm(), baueArm()

-- Farbe direkt von den Händen des eigenen R15-Charakters übernehmen
local function faerbe(figur: Model)
	for name, arm in { RightHand = rechts, LeftHand = links } do
		local hand = figur:WaitForChild(name, 5)
		if hand and hand:IsA("BasePart") then
			local function nimm()
				for _, glied in arm do
					glied.teil.Color = hand.Color
				end
			end
			nimm()
			hand:GetPropertyChangedSignal("Color"):Connect(nimm)
		end
	end
end
player.CharacterAdded:Connect(faerbe)
if player.Character then
	task.spawn(faerbe, player.Character)
end

local function setze(glieder: { Glied }, ort: CFrame)
	for _, glied in glieder do
		glied.teil.CFrame = ort * glied.versatz
	end
end

local takt, lauf, strecken = 0, 0, 0

-- Nach FangSicht (Camera + 1), damit die Hände der fertigen Kamera folgen
RunService:BindToRenderStep("FangHaende", Enum.RenderPriority.Camera.Value + 3, function(dt)
	local kamera = workspace.CurrentCamera
	local figur = player.Character
	local root = figur and figur:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = figur and figur:FindFirstChildOfClass("Humanoid")
	if not kamera or not root or not humanoid or kamera.CameraType == Enum.CameraType.Scriptable then
		modell.Parent = nil
		return
	end
	modell.Parent = kamera
	-- Eigener Körper bleibt für dich ganz unsichtbar, auch Beine und Füße
	for _, teil in figur:GetDescendants() do
		if teil:IsA("BasePart") then
			teil.LocalTransparencyModifier = 1
		end
	end

	local v = root.AssemblyLinearVelocity
	local tempo = Vector3.new(v.X, 0, v.Z).Magnitude
	local amBoden = humanoid.FloorMaterial ~= Enum.Material.Air
	local weich = 1 - math.exp(-10 * dt)
	lauf += ((if amBoden then math.clamp(tempo / 29, 0, 1) else 0.15) - lauf) * weich
	takt += dt * (5 + tempo * 0.28)

	local laeufer = workspace:FindFirstChild("Laeufer")
	local ziel = laeufer and laeufer:FindFirstChild("HumanoidRootPart") :: BasePart?
	local nah = 0
	if ziel and ReplicatedStorage:GetAttribute("Phase") == "Runde" then
		nah = math.clamp(1 - ((ziel.Position - root.Position).Magnitude - 5) / (REICHWEITE - 5), 0, 1)
	end
	strecken += (nah - strecken) * weich

	-- Kamera ohne Dehnung nehmen, sonst wären die Blöcke schief
	local basis = CFrame.fromMatrix(kamera.CFrame.Position, kamera.CFrame.XVector.Unit, kamera.CFrame.YVector.Unit, kamera.CFrame.ZVector.Unit)
	local schwung = math.sin(takt) * lauf
	local r = CFrame.new(1.05, -0.95 - 0.35 * (1 - strecken) - schwung * 0.16, -1.45 - 0.3 * strecken + schwung * 0.3 * (1 - strecken))
		* CFrame.Angles(0.5 - 0.18 * strecken, 0.22, 0.1)
	local l = CFrame.new(-1.35, -1.4 + schwung * 0.16, -1.45 - schwung * 0.3) * CFrame.Angles(0.6, -0.25, -0.1)
	setze(rechts, basis * r)
	setze(links, basis * l)
end)
