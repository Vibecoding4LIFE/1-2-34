-- Ein Bot. Team "Orange" rennt weg, Team "Blau" fängt mit dir zusammen. Beide laufen per Pathfinding.
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Config"))

local Stil = require(ReplicatedStorage:WaitForChild("Stil"))

export type Aussehen = { Name: string, Team: string, Haut: Color3, Haar: string }

local Bot = {}
Bot.__index = Bot

-- Notfall-Figur, falls Roblox gerade keine Standardfigur liefert (z. B. offline).
local function einfacheFigur(farbe: Color3): Model
	local model = Instance.new("Model")
	local root = Instance.new("Part")
	root.Name = "HumanoidRootPart"
	root.Size = Vector3.new(2, 2, 1)
	root.Color = farbe
	root.Parent = model
	local kopf = Instance.new("Part")
	kopf.Name = "Head"
	kopf.Size = Vector3.new(1.2, 1.2, 1.2)
	kopf.Color = farbe
	kopf.CFrame = root.CFrame * CFrame.new(0, 1.6, 0)
	kopf.Parent = model
	local gelenk = Instance.new("Motor6D")
	gelenk.Name = "Neck"
	gelenk.Part0 = root
	gelenk.Part1 = kopf
	gelenk.C0 = CFrame.new(0, 1.6, 0)
	gelenk.Parent = root
	local humanoid = Instance.new("Humanoid")
	humanoid.RigType = Enum.HumanoidRigType.R15
	humanoid.HipHeight = 2
	humanoid.Parent = model
	Instance.new("Animator").Parent = humanoid
	model.PrimaryPart = root
	return model
end

-- Echte R15-Figur von Roblox in Teamfarbe
function Bot.figur(wer: Aussehen): (Model, boolean)
	local farbe = if wer.Team == "Blau" then Stil.Farbe.Faenger else Stil.Farbe.Laeufer
	local hose = Color3.fromHex("#2B3350")
	local aussehen = Instance.new("HumanoidDescription")
	aussehen.HeadColor = wer.Haut
	aussehen.LeftArmColor = wer.Haut
	aussehen.RightArmColor = wer.Haut
	aussehen.TorsoColor = farbe
	aussehen.LeftLegColor = hose
	aussehen.RightLegColor = hose
	aussehen.HairAccessory = wer.Haar
	local ok, model = pcall(function()
		return Players:CreateHumanoidModelFromDescriptionAsync(aussehen, Enum.HumanoidRigType.R15)
	end)
	if not ok or not model then
		warn("[Bot] Standardfigur nicht verfügbar, nehme einfache Figur:", model)
		model, ok = einfacheFigur(farbe), false
	end
	-- Ärmel in Teamfarbe, Schuhe weiß. BodyColors würde das sonst zurücksetzen
	local koerper = model:FindFirstChildOfClass("BodyColors")
	if koerper then
		koerper:Destroy()
	end
	for name, ton in { LeftUpperArm = farbe, RightUpperArm = farbe, LeftFoot = Stil.Farbe.Rahmen, RightFoot = Stil.Farbe.Rahmen } do
		local teil = model:FindFirstChild(name)
		if teil and teil:IsA("BasePart") then
			teil.Color = ton
		end
	end
	model.Name = wer.Name
	model:SetAttribute("Team", wer.Team)
	model:SetAttribute("Gefangen", false)
	local humanoid = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	return model, ok
end

function Bot.new(fluchtpunkte: { Vector3 }, start: CFrame, wer: Aussehen, ordner: Instance)
	local model, animierbar = Bot.figur(wer)
	local humanoid = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	local root = model:FindFirstChild("HumanoidRootPart") :: BasePart
	humanoid.UseJumpPower = false
	humanoid.JumpHeight = Config.Sprunghoehe
	humanoid.BreakJointsOnDeath = false

	-- Läufer haben eine orange Umrandung, auch durch Wände sichtbar
	local umriss = Instance.new("Highlight")
	umriss.FillTransparency = 1
	umriss.OutlineColor = Stil.Farbe.Laeufer
	umriss.Enabled = false
	umriss.Parent = model

	model:PivotTo(start)
	model.Parent = ordner
	root:SetNetworkOwner(nil)

	local self = setmetatable({
		model = model,
		humanoid = humanoid,
		root = root,
		umriss = umriss,
		team = wer.Team,
		gefangen = false,
		vorhalt = 0.25, -- so viele Sekunden zielt ein Fänger vor den Läufer
		tempo = if wer.Team == "Blau" then Config.JaegerTempo else Config.BotTempo,
		punkte = fluchtpunkte,
		pfad = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5.5, AgentCanJump = true }),
		aktiv = false,
		lauf = 0, -- zählt hoch, damit alte Denk-Schleifen enden
		ziel = nil :: Vector3?,
		wege = {} :: { PathWaypoint },
		index = 1,
		rennen = nil :: AnimationTrack?,
	}, Bot)

	local animator = humanoid:FindFirstChildOfClass("Animator")
	if animierbar and animator then
		local function lade(id: string): AnimationTrack?
			local animation = Instance.new("Animation")
			animation.AnimationId = id
			local ok, track = pcall(animator.LoadAnimation, animator, animation)
			return if ok then track else nil
		end
		local rennen = lade("rbxassetid://913376220")
		local springen = lade("rbxassetid://507765000")
		if rennen then
			rennen.Looped = true
			rennen.Priority = Enum.AnimationPriority.Movement
			humanoid.Running:Connect(function(tempo)
				if tempo > 1 then
					if not rennen.IsPlaying then
						rennen:Play(0.15)
					end
					rennen:AdjustSpeed(tempo / 16)
				else
					rennen:Stop(0.15)
				end
			end)
		end
		if springen then
			springen.Looped = false
			springen.Priority = Enum.AnimationPriority.Action
			humanoid.Jumping:Connect(function(springt)
				if springt then
					springen:Play(0.05)
				end
			end)
		end
	end
	return self
end

local function flach(v: Vector3): Vector3
	return Vector3.new(v.X, 0, v.Z)
end

-- Spielt kurz durch: Bot läuft erst zu a, dann zu b, Fänger sprintet direkt hinterher.
-- Hoher Wert = lange nicht gefangen und am Ende weit weg.
local SCHRITT, SCHRITTE = 0.25, 20
local function vorausschau(bot: Vector3, jaeger: Vector3, a: Vector3, b: Vector3): number
	local ziel = a
	local weit = Config.BotTempo * SCHRITT
	for n = 1, SCHRITTE do
		local weg = ziel - bot
		local laenge = weg.Magnitude
		if laenge <= weit then
			bot = ziel
			ziel = b
		else
			bot += weg * (weit / laenge)
		end
		local zumBot = bot - jaeger
		local abstand = zumBot.Magnitude
		if abstand <= Config.FangAbstand + Config.Sprint * SCHRITT then
			return n * 10
		end
		jaeger += zumBot * (Config.Sprint * SCHRITT / abstand)
	end
	return SCHRITTE * 10 + (bot - jaeger).Magnitude
end

function Bot._plane(self, jaeger: Vector3)
	local hier = self.root.Position
	local abstand = (jaeger - hier).Magnitude
	local liste = {}
	for _, punkt in self.punkte do
		if (flach(punkt) - flach(hier)).Magnitude > 10 then
			local wert = -math.huge
			for _, danach in self.punkte do
				wert = math.max(wert, vorausschau(flach(hier), flach(jaeger), flach(punkt), flach(danach)))
			end
			if self.ziel == punkt then
				wert += 8 -- nicht ständig umentscheiden
			end
			table.insert(liste, { punkt = punkt, wert = wert + math.random() * 6 })
		end
	end
	table.sort(liste, function(a, b)
		return a.wert > b.wert
	end)

	local ersatz, ersatzZiel = nil, nil
	for i = 1, math.min(3, #liste) do
		local punkt = liste[i].punkt
		local ok = pcall(function()
			self.pfad:ComputeAsync(self.root.Position, punkt)
		end)
		if ok and self.pfad.Status == Enum.PathStatus.Success then
			local wege = self.pfad:GetWaypoints()
			local sicher = true
			for n = 1, math.min(10, #wege) do
				if (wege[n].Position - jaeger).Magnitude < math.min(9, abstand * 0.7) then
					sicher = false
					break
				end
			end
			if sicher then
				return wege, punkt
			elseif not ersatz then
				ersatz, ersatzZiel = wege, punkt
			end
		end
	end
	return ersatz, ersatzZiel
end

-- Fänger: auf kurze Entfernung direkt vor den Läufer, sonst Weg suchen
function Bot._jage(self, ziel: BasePart)
	local hier = self.root.Position
	local dort = ziel.Position + flach(ziel.AssemblyLinearVelocity) * self.vorhalt
	local weg = dort - hier
	if weg.Magnitude < 30 and math.abs(weg.Y) < 3 then
		local filter = RaycastParams.new()
		filter.FilterType = Enum.RaycastFilterType.Include
		filter.FilterDescendantsInstances = { workspace:FindFirstChild("Arena") :: Instance }
		filter.RespectCanCollide = true
		if not workspace:Raycast(hier - Vector3.new(0, 2, 0), weg, filter) then
			return { { Position = hier }, { Position = dort } }
		end
	end
	local ok = pcall(function()
		self.pfad:ComputeAsync(hier, dort)
		if self.pfad.Status ~= Enum.PathStatus.Success then
			self.pfad:ComputeAsync(hier, ziel.Position) -- vorausgedachter Punkt liegt in einer Wand
		end
	end)
	return if ok and self.pfad.Status == Enum.PathStatus.Success then self.pfad:GetWaypoints() else nil
end

function Bot._folge(self)
	local wege = self.wege
	while wege[self.index] and (flach(wege[self.index].Position) - flach(self.root.Position)).Magnitude < 2.5 do
		self.index += 1
	end
	local punkt = wege[self.index]
	if not punkt then
		return
	end
	self.humanoid:MoveTo(punkt.Position)
	if punkt.Action == Enum.PathWaypointAction.Jump then
		self.humanoid.Jump = true
	end
end

-- finde liefert den nächsten Gegner: für Läufer den nächsten Fänger, für Fänger den nächsten Läufer
function Bot.starte(self, finde: (Vector3) -> BasePart?)
	self:stoppe()
	self.aktiv = true
	self.humanoid.WalkSpeed = self.tempo
	self.umriss.Enabled = self.team == "Orange"
	local lauf = self.lauf

	-- Planen
	task.spawn(function()
		while self.aktiv and self.lauf == lauf do
			local gegner = finde(self.root.Position)
			if gegner then
				local wege, ziel
				if self.team == "Blau" then
					wege = self:_jage(gegner)
				else
					wege, ziel = self:_plane(gegner.Position)
				end
				if self.lauf ~= lauf then
					return
				end
				if wege then
					self.wege, self.ziel, self.index = wege, ziel, 2
				end
			end
			task.wait(if self.team == "Blau" then 0.2 else Config.BotPlanAlle)
		end
	end)

	-- Laufen, und freispringen, wenn er festhängt
	task.spawn(function()
		local letzte, seit = self.root.Position, os.clock()
		while self.aktiv and self.lauf == lauf do
			self:_folge()
			if (self.root.Position - letzte).Magnitude > 2 then
				letzte, seit = self.root.Position, os.clock()
			elseif os.clock() - seit > 0.8 then
				self.ziel = nil
				self.humanoid.Jump = true
				self.humanoid:MoveTo(self.root.Position + Vector3.new(math.random(-12, 12), 0, math.random(-12, 12)))
				seit = os.clock()
				task.wait(0.3)
			end
			task.wait(0.05)
		end
	end)
end

function Bot.stoppe(self)
	self.aktiv = false
	self.lauf += 1
	self.wege, self.index, self.ziel = {}, 1, nil
	self.umriss.Enabled = false
	self.humanoid.WalkSpeed = 0
	self.humanoid:MoveTo(self.root.Position)
end

function Bot.fange(self)
	self:stoppe()
	self.gefangen = true
	self.model:SetAttribute("Gefangen", true)
end

function Bot.entferne(self)
	self:stoppe()
	self.model:Destroy()
end

function Bot.setzeAuf(self, ort: CFrame)
	self.gefangen = false
	self.model:SetAttribute("Gefangen", false)
	self.root.AssemblyLinearVelocity = Vector3.zero
	self.model:PivotTo(ort)
end

return Bot
