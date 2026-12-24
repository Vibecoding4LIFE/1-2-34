-- In Studio im Bearbeitungsmodus ausführen, nachdem TagOrRun_Baukasten.rbxm in Workspace eingefügt ist.
-- Ältere Teile von „Tag or Run“ werden nicht gelöscht, sondern ausgeschaltet nach ServerStorage gelegt.
local kasten = workspace:FindFirstChild("TagOrRun_Baukasten")
assert(kasten, "TagOrRun_Baukasten fehlt in Workspace")
local ziele = {
	Workspace = workspace,
	ReplicatedStorage = game:GetService("ReplicatedStorage"),
	ServerScriptService = game:GetService("ServerScriptService"),
	StarterPlayerScripts = game:GetService("StarterPlayer").StarterPlayerScripts,
	Lighting = game:GetService("Lighting"),
}
local archiv = nil
for name, ziel in ziele do
	for _, kind in kasten[name]:GetChildren() do
		local alt = ziel:FindFirstChild(kind.Name)
		while alt do
			if not archiv then
				archiv = Instance.new("Folder")
				archiv.Name = "TagOrRun_Alt_" .. os.date("%Y-%m-%d_%H-%M")
				archiv.Parent = game:GetService("ServerStorage")
			end
			for _, ding in { alt, table.unpack(alt:GetDescendants()) } do
				if ding:IsA("BaseScript") then
					ding.Enabled = false
				end
			end
			alt.Parent = archiv
			alt = ziel:FindFirstChild(kind.Name)
		end
		kind.Parent = ziel
	end
end
kasten:Destroy()

local starter = game:GetService("StarterPlayer")
starter.CameraMode = Enum.CameraMode.LockFirstPerson
starter.EnableMouseLockOption = false
workspace.StreamingEnabled = false
local licht = game:GetService("Lighting")
licht.ClockTime = 10.6
licht.GeographicLatitude = 25
licht.Brightness = 2.8
licht.GlobalShadows = true
licht.Ambient = Color3.new(0.45, 0.49, 0.62)
licht.OutdoorAmbient = Color3.new(0.55, 0.6, 0.74)
licht.EnvironmentDiffuseScale = 0.6
licht.EnvironmentSpecularScale = 0.4
print("Tag or Run ist eingebaut" .. (if archiv then ". Alte Teile liegen in ServerStorage." .. archiv.Name else ""))
