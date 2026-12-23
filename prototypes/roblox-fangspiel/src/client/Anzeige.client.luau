-- Einleitung mit Kameraflug, Countdown, Zeit, Punkte und Abstand zum Bot.
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Config"))
local player = Players.LocalPlayer
local startEvent = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("Start") :: RemoteEvent

local ORANGE = Color3.fromRGB(255, 150, 40)
local PINK = Color3.fromRGB(255, 110, 230)
local CYAN = Color3.fromRGB(90, 220, 255)
local WEISS = Color3.new(1, 1, 1)
local NACHT = Color3.fromRGB(18, 22, 36)

local gui = Instance.new("ScreenGui")
gui.Name = "Fangspiel"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true

local function text(eltern: Instance, inhalt: string, groesse: number, farbe: Color3, pos: UDim2, mass: UDim2): TextLabel
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBold
	label.Text = inhalt
	label.TextSize = groesse
	label.TextColor3 = farbe
	label.TextWrapped = true
	label.AnchorPoint = Vector2.new(0.5, 0)
	label.Position = pos
	label.Size = mass
	label.Parent = eltern
	return label
end

local function rund(objekt: GuiObject, radius: number)
	local ecke = Instance.new("UICorner")
	ecke.CornerRadius = UDim.new(0, radius)
	ecke.Parent = objekt
end

-- Einleitung -----------------------------------------------------------------
local karte = Instance.new("Frame")
karte.AnchorPoint = Vector2.new(0.5, 0.5)
karte.Position = UDim2.fromScale(0.5, 0.5)
karte.Size = UDim2.fromOffset(520, 440)
karte.BackgroundColor3 = NACHT
karte.BackgroundTransparency = 0.12
karte.Parent = gui
rund(karte, 14)

-- auf kleinen Bildschirmen schrumpft die Karte mit
local skala = Instance.new("UIScale")
skala.Parent = karte
local function passeAn()
	local kamera = workspace.CurrentCamera
	if kamera then
		skala.Scale = math.clamp(math.min(kamera.ViewportSize.X / 560, kamera.ViewportSize.Y / 480), 0.4, 1)
	end
end
passeAn()

text(karte, "FANG DEN LÄUFER", 40, ORANGE, UDim2.new(0.5, 0, 0, 24), UDim2.new(1, -40, 0, 46))
text(
	karte,
	`Du hast {Config.RundenZeit} Sekunden. Lauf den orangen Läufer an, um ihn zu fangen. Slide durch den Tunnel im dunklen Block, dort passt er nicht durch!`,
	18,
	WEISS,
	UDim2.new(0.5, 0, 0, 80),
	UDim2.new(1, -60, 0, 72)
)

local tasten = {
	{ "W A S D", "Laufen", CYAN },
	{ "SHIFT", "Sprinten (halten)", PINK },
	{ "C", "Sliden (im Laufen halten)", CYAN },
	{ "SPACE", "Springen", PINK },
}
for i, zeile in tasten do
	local y = 166 + (i - 1) * 44
	local kappe = text(karte, zeile[1], 18, NACHT, UDim2.new(0, 120, 0, y), UDim2.fromOffset(130, 34))
	kappe.BackgroundTransparency = 0
	kappe.BackgroundColor3 = zeile[3]
	rund(kappe, 8)
	local was = text(karte, zeile[2], 18, WEISS, UDim2.new(0, 350, 0, y), UDim2.fromOffset(290, 34))
	was.TextXAlignment = Enum.TextXAlignment.Left
end

local knopf = Instance.new("TextButton")
knopf.AnchorPoint = Vector2.new(0.5, 1)
knopf.Position = UDim2.new(0.5, 0, 1, -24)
knopf.Size = UDim2.fromOffset(280, 54)
knopf.BackgroundColor3 = ORANGE
knopf.Font = Enum.Font.GothamBold
knopf.TextSize = 22
knopf.TextColor3 = NACHT
knopf.Text = "Los geht's (Enter)"
knopf.Modal = true -- gibt die Maus in der Ego-Sicht frei
knopf.Parent = karte
rund(knopf, 10)

-- Spielanzeige ----------------------------------------------------------------
local hud = Instance.new("Frame")
hud.Size = UDim2.fromScale(1, 1)
hud.BackgroundTransparency = 1
hud.Visible = false
hud.Parent = gui
local zeit = text(hud, "60", 44, WEISS, UDim2.new(0.5, 0, 0, 40), UDim2.fromOffset(200, 48))
local punkte = text(hud, "", 20, WEISS, UDim2.new(0.5, 0, 0, 90), UDim2.fromOffset(300, 26))
local gross = text(hud, "", 64, ORANGE, UDim2.new(0.5, 0, 0.3, 0), UDim2.new(0.9, 0, 0, 80))
for _, label in { zeit, punkte, gross } do
	label.TextStrokeTransparency = 0.4
end
local ziel = Instance.new("Frame")
ziel.AnchorPoint = Vector2.new(0.5, 0.5)
ziel.Position = UDim2.fromScale(0.5, 0.5)
ziel.Size = UDim2.fromOffset(5, 5)
ziel.BackgroundColor3 = WEISS
ziel.BorderSizePixel = 0
ziel.Parent = hud
rund(ziel, 3)

local schild = Instance.new("BillboardGui")
schild.AlwaysOnTop = true
schild.Size = UDim2.fromOffset(120, 30)
schild.StudsOffsetWorldSpace = Vector3.new(0, 4.5, 0)
schild.ResetOnSpawn = false
local meter = text(schild, "", 18, ORANGE, UDim2.fromScale(0.5, 0), UDim2.fromScale(1, 1))
meter.TextStrokeTransparency = 0.3

gui.Parent = player:WaitForChild("PlayerGui")
schild.Parent = player.PlayerGui

-- Ablauf ------------------------------------------------------------------------
local inEinleitung = true

local function beenden()
	if not inEinleitung then
		return
	end
	inEinleitung = false
	ContextActionService:UnbindAction("EinleitungStart")
	knopf.Modal = false
	karte.Visible = false
	hud.Visible = true
	workspace.CurrentCamera.CameraType = Enum.CameraType.Custom
	startEvent:FireServer()
end
knopf.Activated:Connect(beenden)
ContextActionService:BindAction("EinleitungStart", function(_, zustand)
	if zustand == Enum.UserInputState.Begin then
		beenden()
	end
	return Enum.ContextActionResult.Sink
end, false, Enum.KeyCode.Return, Enum.KeyCode.KeypadEnter, Enum.KeyCode.ButtonA)

local beginn = os.clock()
local letztePhase = ""
RunService:BindToRenderStep("FangAnzeige", Enum.RenderPriority.Camera.Value + 2, function()
	local kamera = workspace.CurrentCamera
	if inEinleitung then
		-- langsamer Rundflug über die Arena
		passeAn()
		UserInputService.MouseIconEnabled = true
		kamera.CameraType = Enum.CameraType.Scriptable
		kamera.FieldOfView = 80
		local w = (os.clock() - beginn) * 0.12
		kamera.CFrame = CFrame.lookAt(Vector3.new(math.sin(w) * 66, 34, math.cos(w) * 66), Vector3.new(0, 4, 0))
		return
	end

	local phase = ReplicatedStorage:GetAttribute("Phase")
	if phase ~= letztePhase then
		letztePhase = phase
		if phase == "Countdown" then
			-- jede Runde beginnt mit Blick in die Arena
			kamera.CFrame = CFrame.lookAlong(kamera.CFrame.Position, Vector3.new(0, -0.15, -1))
		end
	end
	local rest = math.max(0, (ReplicatedStorage:GetAttribute("EndetUm") or 0) - workspace:GetServerTimeNow())
	punkte.Text = `Du {ReplicatedStorage:GetAttribute("PunkteDu") or 0} : {ReplicatedStorage:GetAttribute("PunkteBot") or 0} Läufer`
	zeit.Text = if phase == "Runde" then tostring(math.ceil(rest)) else ""
	zeit.TextColor3 = if rest <= 10 then ORANGE else WEISS
	if phase == "Countdown" then
		gross.Text = tostring(math.max(1, math.ceil(rest)))
	elseif phase == "Runde" then
		gross.Text = if rest > Config.RundenZeit - 0.8 then "LOS!" else ""
	elseif phase == "Ende" then
		gross.Text = if ReplicatedStorage:GetAttribute("Gefangen") then "GEFANGEN!" else "ENTWISCHT!"
	else
		gross.Text = ""
	end

	local bot = workspace:FindFirstChild("Laeufer")
	local botRoot = bot and bot:FindFirstChild("HumanoidRootPart")
	schild.Adornee = botRoot
	if botRoot then
		meter.Text = `{math.floor((botRoot.Position - kamera.CFrame.Position).Magnitude)} m`
	end
end)
