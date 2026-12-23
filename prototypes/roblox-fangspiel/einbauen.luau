-- In Studio im Bearbeitungsmodus ausführen, nachdem TagOrRun_Baukasten.rbxm in Workspace eingefügt ist.
local kasten = workspace:FindFirstChild("TagOrRun_Baukasten")
assert(kasten, "TagOrRun_Baukasten fehlt in Workspace")
local ziele = {
	Workspace = workspace,
	ReplicatedStorage = game:GetService("ReplicatedStorage"),
	ServerScriptService = game:GetService("ServerScriptService"),
	StarterPlayerScripts = game:GetService("StarterPlayer").StarterPlayerScripts,
	Lighting = game:GetService("Lighting"),
}
-- Erst prüfen, dann verschieben: nichts Vorhandenes wird überschrieben
for name, ziel in ziele do
	for _, kind in kasten[name]:GetChildren() do
		assert(not ziel:FindFirstChild(kind.Name), `Gibt es schon: {ziel.Name}.{kind.Name}`)
	end
end
for name, ziel in ziele do
	for _, kind in kasten[name]:GetChildren() do
		kind.Parent = ziel
	end
end
kasten:Destroy()

local starter = game:GetService("StarterPlayer")
starter.CameraMode = Enum.CameraMode.LockFirstPerson
starter.EnableMouseLockOption = false
workspace.StreamingEnabled = false
local licht = game:GetService("Lighting")
licht.ClockTime = 14
licht.Brightness = 2.5
licht.GlobalShadows = true
licht.Ambient = Color3.new(0.42, 0.46, 0.58)
licht.OutdoorAmbient = Color3.new(0.5, 0.56, 0.68)
print("Tag or Run ist eingebaut")
