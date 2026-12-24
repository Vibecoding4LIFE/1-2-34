-- Baut für die Tests die Map auf, startet Server und Client und bewegt den Spieler wie Roblox
local RS, SSS, UIS, RUN = game:GetService("ReplicatedStorage"), game:GetService("ServerScriptService"), game:GetService("UserInputService"), game:GetService("RunService")
RS.Name = "ReplicatedStorage"
local PS = neu("Folder") PS.Name = "PlayerScripts"
local modul, fertig = {}, {}
local function lege(name, eltern, quelle, art) local m = neu(art or "ModuleScript") m.Name = name m.Parent = eltern modul[m] = quelle return m end
local function require(m) assert(typeof(m) == "Instance" and P[m].klasse == "ModuleScript", "require: kein Modul") if fertig[m] == nil then fertig[m] = Q[modul[m]](game, workspace, m, task, os, typeof, REQ, Vector3, Vector2, CFrame, Color3, UDim, UDim2, TweenInfo, Font, Content, Enum, Instance, RaycastParams, warn) end return fertig[m] end
REQ = require
for _, n in { "Config", "Stil", "Bilder", "BlockSchrift" } do lege(n, RS, "shared/" .. n) end
local daten = neu("Folder") daten.Name = "Bilddaten" daten.Parent = RS
for q in Q do local o, n = string.match(q, "(%w+)/(%w+)") if o == "daten" then lege(n, daten, q) end end
local rem = neu("Folder") rem.Name = "Remotes" rem.Parent = RS local st = neu("RemoteEvent") st.Name = "Start" st.Parent = rem
lege("Bot", SSS, "server/Bot")
for _, n in { "Geteilt", "Effekte", "Oberflaeche" } do lege(n, PS, "client/" .. n) end
local arena = neu("Folder") arena.Name = "Arena" arena.Parent = welt
for _, t in TEILE do if t.fest or t.tag then local p = neu(t.klasse) p.Name = t.name p.Size = v3(t.size[1], t.size[2], t.size[3]) p.Position = v3(t.pos[1], t.pos[2], t.pos[3]) p.Parent = arena t.instanz = p if t.tag then P[p].tags[t.tag] = true end
	if t.text then local g = neu("SurfaceGui") g.PixelsPerStud = 20 g.Parent = p local l = neu("TextLabel") l.Text = t.text l.Parent = g end end end
local fp = neu("Folder") fp.Name = "Fluchtpunkte" fp.Parent = arena for _, q in PUNKTE do local p = neu("Part") p.Position = v3(q[1], q[2], q[3]) p.Parent = fp end
for n, ort in { SpielerStart = v3(0, 9.5, 70), BotStart = v3(0, 0.5, -52) } do local p = neu("Part") p.Name = n p.Position = ort p.Parent = arena end
local kam = neu("Camera") kam.Parent = welt P[welt].w.CurrentCamera = kam
SPIELER = neu("Player") SPIELER.Name = "Test" local pg = neu("PlayerGui") pg.Name = "PlayerGui" pg.Parent = SPIELER
P[game:GetService("Players")].w.LocalPlayer = SPIELER
PROTOKOLL = function(s, n, v) if s == RS and n ~= "EndetUm" then print(string.format("%6.2f  %s = %s", ZEIT, n, tostring(v))) end end
local function start(q, art, eltern) local s = lege("x", eltern, q, art) task.spawn(function() Q[q](game, workspace, s, task, os, typeof, require, Vector3, Vector2, CFrame, Color3, UDim, UDim2, TweenInfo, Font, Content, Enum, Instance, RaycastParams, warn) end) end
start("server/Spiel.server", "Script", SSS)
local figur
task.spawn(function() figur = game:GetService("Players"):CreateHumanoidModelFromDescriptionAsync(neu("HumanoidDescription"), Enum.HumanoidRigType.R15) figur.Parent = welt figur:PivotTo(CFrame.new(0, 12.5, 70)) P[SPIELER].w.Character = figur SPIELER.CharacterAdded:Fire(figur) end)
for _, q in { "client/Bewegung.client", "client/Haende.client", "client/Anzeige.client" } do start(q, "LocalScript", PS) end

local dt, blick, wunsch, hoechste = 1 / 60, v3(0, 0, -1), v3(), 0
local SCHRITT = API.enums.HumanoidStateType
local function druecke(taste) UIS.InputBegan:Fire({ KeyCode = Enum.KeyCode[taste] }, false) end
local function springe() local r = figur.HumanoidRootPart if P[figur.Humanoid].boden then P[r].w.AssemblyLinearVelocity = v3(P[r].v.X, 53.2, P[r].v.Z) P[figur.Humanoid].boden = false end end
local function koerper(r, h, richtung, mensch)
	local w = P[r] w.v = w.w.AssemblyLinearVelocity or v3()
	local t = h.WalkSpeed local soll = richtung.Magnitude > 0.01 and richtung.Unit * t or v3()
	if P[h].boden or not mensch then w.v = v3(soll.X, w.v.Y, soll.Z) else w.v = v3(w.v.X + (soll.X - w.v.X) * 0.1, w.v.Y, w.v.Z + (soll.Z - w.v.Z) * 0.1) end
	w.v -= v3(0, 196.2 * dt, 0)
end
local function bewege(r, h)
	local w = P[r] local ort, hoehe = w.w.CFrame.Position, h.HipHeight + 1
	local quer = v3(w.v.X, 0, w.v.Z) * dt
	if quer.Magnitude > 0 then for _, y in { -hoehe + 1, 0, 0.9 } do local tr = strahl(ort + v3(0, y, 0), quer + quer.Unit * 1) if tr and tr.Normal.Y < 0.5 then local n = v3(tr.Normal.X, 0, tr.Normal.Z).Unit local ein = quer:Dot(n) if ein < 0 then quer -= n * ein end end end end
	ort += quer + v3(0, w.v.Y * dt, 0)
	local b = strahl(ort + v3(0, 0.5, 0), v3(0, -hoehe - 0.5 - (P[h].boden and 1 or 0), 0))
	if b and w.v.Y <= 0.1 then ort = v3(ort.X, b.Position.Y + hoehe, ort.Z) w.v = v3(w.v.X, 0, w.v.Z) P[h].boden = true else P[h].boden = false end
	h.Parent.PivotTo(h.Parent, CFrame.new(ort)) w.w.AssemblyLinearVelocity = w.v
	P[h].w.FloorMaterial = P[h].boden and Enum.Material.SmoothPlastic or Enum.Material.Air
end
local pruefArm = 0
local function einBild()
	ZEIT += dt
	for i = #warte, 1, -1 do local w = warte[i] if ZEIT - w.seit >= w.w - 1e-6 then table.remove(warte, i) lauf(w.c) end end
	if figur then
		local h, r = figur.Humanoid, figur.HumanoidRootPart
		P[h].w.MoveDirection = wunsch
		if kam.CameraType == Enum.CameraType.Custom then kam.CFrame = CFrame.lookAlong(r.Position + v3(0, h.HipHeight - 0.5, 0), blick) end
		for _, b in bindungen do b.f(dt) end
		koerper(r, h, P[h].w.MoveDirection, true) P[r].w.AssemblyLinearVelocity = P[r].v
		RUN.PreSimulation:Fire(dt) P[r].v = P[r].w.AssemblyLinearVelocity
		bewege(r, h)
		-- Kein abgeschnittener Arm: 0,5 Studs vor der Kamera muss der Arm schon unter dem Bildrand sein
		local arme = kam:FindFirstChild("Haende")
		if arme and kam.CameraType == Enum.CameraType.Custom then
			local b = CFrame.fromMatrix(kam.CFrame.Position, kam.CFrame.XVector.Unit, kam.CFrame.YVector.Unit, kam.CFrame.ZVector.Unit)
			local rand = -math.tan(math.rad(kam.FieldOfView) / 2) / 0.8 * 0.5
			for _, t in arme:GetChildren() do if t.Size.Z == 5 and t.Size.X > 0.6 then
				local c, l = t.CFrame, t.CFrame.LookVector local spitze, ende = b:PointToObjectSpace(c.Position + l * 2.5), b:PointToObjectSpace(c.Position - l * 2.5)
				if spitze.Z < -0.5 and ende.Z > -0.5 then local q = (-0.5 - spitze.Z) / (ende.Z - spitze.Z) local y = spitze.Y + (ende.Y - spitze.Y) * q + 0.31 if y > rand then pruefArm += 1 if pruefArm < 4 then print("ARM ZU SEHEN bei", ZEIT, y, rand, kam.FieldOfView) end end end
			end end
		end
	end
	for _, bot in (welt:FindFirstChild("Figuren") and welt.Figuren:GetChildren() or {}) do local h, r = bot.Humanoid, bot.HumanoidRootPart local z = P[h].ziel if z then local d = (z - r.Position) * v3(1, 0, 1) local s = h.WalkSpeed * dt if h.WalkSpeed > 0 then d = v3(d.X, 0, d.Z) bot:PivotTo(CFrame.new(r.Position.X, 3, r.Position.Z)) end P[r].w.AssemblyLinearVelocity = d.Magnitude > 0.1 and d.Unit * h.WalkSpeed or v3() bot:PivotTo(r.CFrame + (d.Magnitude > s and d.Unit * s or d)) end end
	RUN.Heartbeat:Fire(dt)
end
local function laufe(sek, f) local bis = ZEIT + sek while ZEIT < bis do if f then f() end einBild() end end
local function setze(x, y, z, richtung) figur:PivotTo(CFrame.new(x, y, z)) P[figur.HumanoidRootPart].w.AssemblyLinearVelocity = v3() blick = richtung end
local function ort() return figur.HumanoidRootPart.Position end
