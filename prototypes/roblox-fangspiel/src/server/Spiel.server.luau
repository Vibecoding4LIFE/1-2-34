-- Rundenablauf. Der Server entscheidet, wann gefangen wurde.
-- Zustand steht als Attribut auf ReplicatedStorage: Phase = Intro | Countdown | Runde | Ende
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

local fluchtpunkte = {}
for _, teil in punkteOrdner:GetChildren() do
	if teil:IsA("BasePart") then
		table.insert(fluchtpunkte, teil.Position)
	end
end

local zustand = ReplicatedStorage
zustand:SetAttribute("Phase", "Intro")
zustand:SetAttribute("EndetUm", 0)
zustand:SetAttribute("PunkteDu", 0)
zustand:SetAttribute("PunkteBot", 0)
zustand:SetAttribute("Gefangen", false)

local dabei: { [Player]: boolean } = {} -- wer die Einleitung beendet hat
local bot = Bot.new(fluchtpunkte, botStart.CFrame + Vector3.new(0, 3, 0))
bot:stoppe()

local function wurzel(player: Player): BasePart?
	local figur = player.Character
	local humanoid = figur and figur:FindFirstChildOfClass("Humanoid")
	if not figur or not humanoid or humanoid.Health <= 0 then
		return nil
	end
	return figur:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function naechsterJaeger(von: Vector3): Vector3?
	local beste, abstand = nil, math.huge
	for player in dabei do
		local root = wurzel(player)
		if root and (root.Position - von).Magnitude < abstand then
			beste, abstand = root.Position, (root.Position - von).Magnitude
		end
	end
	return beste
end

local function wurdeGefangen(): boolean
	for player in dabei do
		local root = wurzel(player)
		if root and (root.Position - bot.root.Position).Magnitude <= Config.FangAbstand then
			-- nicht durch Wände fangen
			local filter = RaycastParams.new()
			filter.FilterType = Enum.RaycastFilterType.Include
			filter.FilterDescendantsInstances = { arena }
			filter.RespectCanCollide = true
			if not workspace:Raycast(root.Position, bot.root.Position - root.Position, filter) then
				return true
			end
		end
	end
	return false
end

local function phase(name: string, dauer: number)
	zustand:SetAttribute("EndetUm", workspace:GetServerTimeNow() + dauer)
	zustand:SetAttribute("Phase", name)
end

local function rundeSpielen()
	bot:stoppe()
	bot:setzeAuf(botStart.CFrame + Vector3.new(0, 3, 0))
	local n = 0
	for player in dabei do
		if player.Character then
			player.Character:PivotTo(spielerStart.CFrame + Vector3.new(((n + 2) % 5) * 4 - 8, 3.5, 0))
			n += 1
		end
	end

	phase("Countdown", Config.Countdown)
	task.wait(Config.Countdown)

	phase("Runde", Config.RundenZeit)
	bot:starte(naechsterJaeger)
	local ende = os.clock() + Config.RundenZeit
	local gefangen = false
	while os.clock() < ende and next(dabei) and not gefangen do
		RunService.Heartbeat:Wait()
		gefangen = wurdeGefangen()
	end
	bot:stoppe()

	if next(dabei) then
		local name = if gefangen then "PunkteDu" else "PunkteBot"
		zustand:SetAttribute(name, zustand:GetAttribute(name) + 1)
		zustand:SetAttribute("Gefangen", gefangen)
		phase("Ende", Config.Pause)
		task.wait(Config.Pause)
	end
end

startEvent.OnServerEvent:Connect(function(player)
	dabei[player] = true
end)
Players.PlayerRemoving:Connect(function(player)
	dabei[player] = nil
end)

while true do
	if next(dabei) then
		rundeSpielen()
	else
		zustand:SetAttribute("Phase", "Intro")
		task.wait(0.1)
	end
end
