-- Bausteine für Menüs und HUD im Stil „Noppen-Arena“ (design/DESIGN.md, Kapitel 16).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Bilder = require(ReplicatedStorage:WaitForChild("Bilder"))
local BlockSchrift = require(ReplicatedStorage:WaitForChild("BlockSchrift"))
local Stil = require(ReplicatedStorage:WaitForChild("Stil"))

local F = Stil.Farbe
local U = {}

function U.rund(objekt: GuiObject, radius: number)
	local ecke = Instance.new("UICorner")
	ecke.CornerRadius = UDim.new(0, radius)
	ecke.Parent = objekt
end

function U.rand(objekt: GuiObject, farbe: Color3, dicke: number): UIStroke
	local rand = Instance.new("UIStroke")
	rand.Color = farbe
	rand.Thickness = dicke
	rand.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	rand.Parent = objekt
	return rand
end

-- Durchsichtiger Behälter. anker = Punkt, der auf pos liegt
function U.feld(eltern: Instance, pos: UDim2, mass: UDim2, anker: Vector2?): Frame
	local feld = Instance.new("Frame")
	feld.BackgroundTransparency = 1
	feld.BorderSizePixel = 0
	feld.AnchorPoint = anker or Vector2.zero
	feld.Position = pos
	feld.Size = mass
	feld.Parent = eltern
	return feld
end

function U.tafel(eltern: Instance, pos: UDim2, mass: UDim2, anker: Vector2?): Frame
	local tafel = U.feld(eltern, pos, mass, anker)
	tafel.BackgroundColor3 = F.Tafel
	tafel.BackgroundTransparency = Stil.Tafel.Durchsichtig
	U.rund(tafel, Stil.Tafel.Radius)
	return tafel
end

function U.reihe(eltern: Instance, abstand: number, waagerecht: boolean): UIListLayout
	local reihe = Instance.new("UIListLayout")
	reihe.FillDirection = if waagerecht then Enum.FillDirection.Horizontal else Enum.FillDirection.Vertical
	reihe.HorizontalAlignment = Enum.HorizontalAlignment.Center
	reihe.VerticalAlignment = Enum.VerticalAlignment.Center
	reihe.SortOrder = Enum.SortOrder.LayoutOrder
	reihe.Padding = UDim.new(0, abstand)
	reihe.Parent = eltern
	return reihe
end

function U.text(eltern: Instance, inhalt: string, groesse: number, farbe: Color3, pos: UDim2, mass: UDim2, links: boolean?): TextLabel
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Font = if groesse >= 20 then Enum.Font.BuilderSansExtraBold else Enum.Font.BuilderSansBold
	label.Text = inhalt
	label.TextSize = groesse
	label.TextColor3 = farbe
	label.TextXAlignment = if links then Enum.TextXAlignment.Left else Enum.TextXAlignment.Center
	label.Position = pos
	label.Size = mass
	label.Parent = eltern
	return label
end

function U.icon(eltern: Instance, name: string, pos: UDim2, groesse: number, anker: Vector2?): ImageLabel
	local bild = Instance.new("ImageLabel")
	bild.BackgroundTransparency = 1
	bild.AnchorPoint = anker or Vector2.zero
	bild.Position = pos
	bild.Size = UDim2.fromOffset(groesse, groesse)
	Bilder.icon(bild, name)
	bild.Parent = eltern
	return bild
end

-- Text in der eigenen Schrift, mittig auf pos. Ersetzt den alten Inhalt des Behälters nur, wenn sich etwas ändert.
function U.schrift(behaelter: Frame, inhalt: string, hoehe: number, farbe: Color3, art: string)
	local schluessel = `{inhalt}|{hoehe}|{farbe:ToHex()}|{art}`
	if behaelter:GetAttribute("Inhalt") == schluessel then
		return
	end
	behaelter:SetAttribute("Inhalt", schluessel)
	local alt = behaelter:FindFirstChild("BlockSchrift")
	if alt then
		alt:Destroy()
	end
	if inhalt ~= "" then
		local neu = BlockSchrift.neu(inhalt, { Hoehe = hoehe, Farbe = farbe, Art = art })
		neu.AnchorPoint = Vector2.new(0.5, 0.5)
		neu.Position = UDim2.fromScale(0.5, 0.5)
		neu.Parent = behaelter
	end
end

local function skala(objekt: GuiObject): UIScale
	local da = objekt:FindFirstChildOfClass("UIScale")
	if da then
		return da
	end
	local neu = Instance.new("UIScale")
	neu.Parent = objekt
	return neu
end

-- Aufploppen: erst zu klein, dann etwas zu groß, dann richtig
function U.plopp(objekt: GuiObject)
	local s = skala(objekt)
	s.Scale = 0.6
	TweenService:Create(s, TweenInfo.new(Stil.Zeit.Normal, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

-- Knopf: wächst bei Berührung, drückt sich beim Klick
function U.knopf(eltern: Instance, pos: UDim2, mass: UDim2, anker: Vector2, farbe: Color3, beiKlick: () -> ()): TextButton
	local knopf = Instance.new("TextButton")
	knopf.Text = ""
	knopf.AutoButtonColor = false
	knopf.AnchorPoint = anker
	knopf.Position = pos
	knopf.Size = mass
	knopf.BackgroundColor3 = farbe
	knopf.BorderSizePixel = 0
	U.rund(knopf, Stil.Tafel.RadiusKnopf)
	local s = skala(knopf)
	local function auf(wert: number, zeit: number)
		TweenService:Create(s, TweenInfo.new(zeit, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Scale = wert }):Play()
	end
	knopf.MouseEnter:Connect(function()
		auf(1.04, Stil.Zeit.Schnell)
	end)
	knopf.MouseLeave:Connect(function()
		auf(1, Stil.Zeit.Schnell)
	end)
	knopf.SelectionGained:Connect(function()
		auf(1.04, Stil.Zeit.Schnell)
	end)
	knopf.SelectionLost:Connect(function()
		auf(1, Stil.Zeit.Schnell)
	end)
	knopf.Activated:Connect(function()
		s.Scale = 0.95
		auf(1, Stil.Zeit.Schnell)
		beiKlick()
	end)
	knopf.Parent = eltern
	return knopf
end

-- Kopfbild: echte Spieler über Roblox, Bots als kleine 3D-Ansicht
function U.portraet(eltern: Instance, wer: Player | Model, groesse: number, farbe: Color3): (Frame, (boolean) -> ())
	local feld = U.feld(eltern, UDim2.new(), UDim2.fromOffset(groesse, groesse))
	feld.BackgroundTransparency = 0
	feld.BackgroundColor3 = farbe
	feld.ClipsDescendants = true
	U.rund(feld, math.floor(groesse * 0.18))
	local grau: (boolean) -> ()
	if wer:IsA("Player") then
		local bild = Instance.new("ImageLabel")
		bild.BackgroundTransparency = 1
		bild.Size = UDim2.fromScale(1, 1)
		bild.Parent = feld
		U.rund(bild, math.floor(groesse * 0.18))
		task.spawn(function()
			local ok, adresse = pcall(function()
				return Players:GetUserThumbnailAsync(wer.UserId, Enum.ThumbnailType.HeadShot, Enum.ThumbnailSize.Size150x150)
			end)
			if ok and adresse then
				bild.Image = adresse
			end
		end)
		grau = function(an)
			bild.ImageColor3 = if an then Color3.new(0.4, 0.4, 0.4) else Color3.new(1, 1, 1)
		end
	else
		local sicht = Instance.new("ViewportFrame")
		sicht.BackgroundTransparency = 1
		sicht.Size = UDim2.fromScale(1, 1)
		sicht.Ambient = Color3.fromRGB(190, 195, 210)
		sicht.LightDirection = Vector3.new(0.5, -1, 0.8)
		sicht.Parent = feld
		U.rund(sicht, math.floor(groesse * 0.18))
		local kopie = wer:Clone()
		kopie.Parent = sicht
		local kopf = kopie:FindFirstChild("Head")
		if kopf and kopf:IsA("BasePart") then
			local kamera = Instance.new("Camera")
			kamera.FieldOfView = 26
			local mitte = kopf.Position - Vector3.new(0, 0.12, 0)
			kamera.CFrame = CFrame.lookAt(mitte + kopf.CFrame.LookVector * 5 + kopf.CFrame.RightVector * 1.2 + Vector3.new(0, 0.4, 0), mitte)
			kamera.Parent = sicht
			sicht.CurrentCamera = kamera
		end
		grau = function(an)
			sicht.ImageColor3 = if an then Color3.new(0.4, 0.4, 0.4) else Color3.new(1, 1, 1)
		end
	end
	return feld, function(an)
		feld.BackgroundColor3 = if an then F.Aus else farbe
		grau(an)
	end
end

return U
