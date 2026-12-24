-- Hält Augenblicke des laufenden Spiels fest: Oberfläche, Kamera, Arme. Ausgabe: Zeilen "BILD|name|json"
local function js(v)
	local t = typeof(v)
	if t == "Vector3" then return `[{v.X},{v.Y},{v.Z}]` elseif t == "Color3" then return `"#{v:ToHex()}"` elseif t == "string" then return '"' .. string.gsub(string.gsub(v, '"', '\\"'), "\n", " ") .. '"' elseif t == "EnumItem" then return `"{v.Name}"`
	elseif t == "UDim2" then return `[{v.X.Scale},{v.X.Offset},{v.Y.Scale},{v.Y.Offset}]` elseif t == "Vector2" then return `[{v.X},{v.Y}]` elseif t == "UDim" then return `[{v.Scale},{v.Offset}]` elseif t == "Content" then return tostring(P[v.Object].pruef)
	elseif t == "table" then local r = {} if #v > 0 or next(v) == nil then for _, w in v do table.insert(r, js(w)) end return `[{table.concat(r, ",")}]` end for k, w in v do table.insert(r, `"{k}":{js(w)}`) end return `\{{table.concat(r, ",")}}` end
	if t ~= "number" and t ~= "boolean" then return "0" end
	return tostring(v)
end
local function baum(i) local k = {} for _, c in P[i].kinder do table.insert(k, baum(c)) end local w = {} for n, v in P[i].w do if typeof(v) ~= "Instance" and type(v) ~= "function" and not (type(v) == "table" and not getmetatable(v)) then w[n] = v end end return { art = P[i].klasse, w = w, kinder = k } end
local function halt(name)
	local d = { kamera = { p = kam.CFrame.Position, x = kam.CFrame.XVector, y = kam.CFrame.YVector, z = kam.CFrame.ZVector, fov = kam.FieldOfView }, teile = {}, figuren = {}, gui = baum(pg.TagOrRun) }
	local arme = kam:FindFirstChild("Haende")
	if arme then for _, t in arme:GetChildren() do local c = t.CFrame table.insert(d.teile, { p = c.Position, x = c.XVector, y = c.YVector, z = c.ZVector, g = t.Size, farbe = t.Color, form = t.Shape.Name }) end end
	for _, b in (welt.Figuren:GetChildren()) do local r, v = b.HumanoidRootPart, b.HumanoidRootPart.AssemblyLinearVelocity or v3(0, 0, 1) table.insert(d.figuren, { ort = r.Position - v3(0, 3, 0), dreh = math.deg(math.atan2(-v.X, -v.Z)), blau = b:GetAttribute("Team") == "Blau" }) end
	print("BILD|" .. name .. "|" .. js(d))
end
laufe(2) halt("start")
for _, k in pg.TagOrRun:GetDescendants() do local l = P[k].klasse == "TextLabel" and k.Text if l == "Aufgaben" or l == "Optionen" or l == "Avatar" then k.Parent.Activated:Fire() if l == "Avatar" then P[SPIELER].attr.Faenge = 3 end halt(l) k.Parent.Activated:Fire() end end
aktionen.StartSpielen("StartSpielen", Enum.UserInputState.Begin) RS:SetAttribute("Modus", 1)
laufe(1.5) halt("drei") laufe(2.4) halt("los") laufe(0.8)
setze(-1, 3.1, 41, v3(0.15, -0.05, -1).Unit) wunsch = v3(0.15, 0, -1).Unit aktionen.Sprint("Sprint", Enum.UserInputState.Begin) laufe(0.3) halt("laufen")
setze(-7.4, 3.1, 40, v3(0, 0, -1)) wunsch = v3(0, 0, -1) laufe(0.32) halt("festhalten")
setze(13.5, 3.1, 18, v3(0, 0, -1)) laufe(0.15) aktionen.Slide("Slide", Enum.UserInputState.Begin) laufe(0.35) halt("sliden") aktionen.Slide("Slide", Enum.UserInputState.End) laufe(0.6)
setze(20, 3.1, -43, v3(0, 0.25, -1).Unit) wunsch = v3(0, 0, -1) laufe(0.18) springe() laufe(0.1) druecke("Space") laufe(0.2) halt("klettern") laufe(1)
wunsch = v3() setze(20, 3.1, -44, v3(0, 0.1, -1).Unit) laufe(0.7) halt("hinweis")
setze(0, 3.1, 40, v3(0, -0.95, -0.3).Unit) laufe(0.6) halt("unten")
