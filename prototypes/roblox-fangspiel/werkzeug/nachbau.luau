-- Kleines Test-Roblox: prüft jede Eigenschaft und Methode gegen die echte API-Liste und hat die echte Map als Geometrie.
-- Wird von spieltest.mjs benutzt. API und TEILE kommen von dort.
local ZEIT = 0
local TYP = {}
local echtTypeof = typeof
local function typeof(x) local m = type(x) == "table" and getmetatable(x) return m and TYP[m] or echtTypeof(x) end
-- Vektoren ---------------------------------------------------------------
local V3 = {} TYP[V3] = "Vector3"
local Vector3 = {}
local function v3(x, y, z) return setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, V3) end
Vector3.new, Vector3.zero, Vector3.yAxis, Vector3.one = v3, v3(), v3(0, 1, 0), v3(1, 1, 1)
local VM = {
	Dot = function(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end,
	Cross = function(a, b) return v3(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X) end,
	Lerp = function(a, b, t) return a + (b - a) * t end,
}
V3.__index = function(s, k)
	if k == "Magnitude" then return math.sqrt(s.X ^ 2 + s.Y ^ 2 + s.Z ^ 2) elseif k == "Unit" then return s / s.Magnitude end
	return VM[k] or error("Vector3 hat kein " .. tostring(k), 2)
end
V3.__add = function(a, b) return v3(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end
V3.__sub = function(a, b) return v3(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end
V3.__unm = function(a) return v3(-a.X, -a.Y, -a.Z) end
V3.__mul = function(a, b) if type(a) == "number" then a, b = b, a end if type(b) == "number" then return v3(a.X * b, a.Y * b, a.Z * b) end return v3(a.X * b.X, a.Y * b.Y, a.Z * b.Z) end
V3.__div = function(a, b) return v3(a.X / b, a.Y / b, a.Z / b) end
V3.__eq = function(a, b) return a.X == b.X and a.Y == b.Y and a.Z == b.Z end
local V2 = {} TYP[V2] = "Vector2"
V2.__index = function(_, k) error("Vector2 hat kein " .. tostring(k), 2) end
local Vector2 = { new = function(x, y) return setmetatable({ X = x or 0, Y = y or 0 }, V2) end }
Vector2.zero = Vector2.new()
-- CFrame: Position + 3 Achsen (Spalten)
local CF = {} TYP[CF] = "CFrame"
local function cf(p, x, y, z) return setmetatable({ Position = p, XVector = x or v3(1), YVector = y or v3(0, 1), ZVector = z or v3(0, 0, 1) }, CF) end
local function dreh(c, v) return c.XVector * v.X + c.YVector * v.Y + c.ZVector * v.Z end
local CM = {
	PointToObjectSpace = function(c, p) local d = p - c.Position return v3(d:Dot(c.XVector), d:Dot(c.YVector), d:Dot(c.ZVector)) end,
}
CF.__index = function(c, k)
	if k == "LookVector" then return -c.ZVector elseif k == "RightVector" then return c.XVector elseif k == "UpVector" then return c.YVector end
	return CM[k] or error("CFrame hat kein " .. tostring(k), 2)
end
CF.__mul = function(a, b)
	if getmetatable(b) == V3 then return a.Position + dreh(a, b) end
	return cf(a.Position + dreh(a, b.Position), dreh(a, b.XVector), dreh(a, b.YVector), dreh(a, b.ZVector))
end
CF.__add = function(a, b) return cf(a.Position + b, a.XVector, a.YVector, a.ZVector) end
local CFrame = {}
function CFrame.new(x, y, z, ...)
	if type(x) == "table" then return y and CFrame.lookAt(x, y) or cf(x) end
	if select("#", ...) == 9 then local a, b, c, d, e, f, g, h, i = ... return cf(v3(x, y, z), v3(a, d, g), v3(b, e, h), v3(c, f, i)) end
	return cf(v3(x, y, z))
end
CFrame.identity = CFrame.new()
function CFrame.fromMatrix(p, x, y, z) return cf(p, x, y, z) end
function CFrame.lookAt(von, nach, oben)
	local z = (von - nach).Unit local x = (oben or v3(0, 1, 0)):Cross(z).Unit
	return cf(von, x, z:Cross(x), z)
end
function CFrame.lookAlong(p, r) return CFrame.lookAt(p, p + r) end
function CFrame.Angles(x, y, z)
	local cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
	return cf(v3(), v3(1), v3(0, cx, sx), v3(0, -sx, cx)) * cf(v3(), v3(cy, 0, -sy), v3(0, 1), v3(sy, 0, cy)) * cf(v3(), v3(cz, sz), v3(-sz, cz), v3(0, 0, 1))
end
local C3 = {} TYP[C3] = "Color3"
C3.__eq = function(a, b) return a.R == b.R and a.G == b.G and a.B == b.B end
C3.__index = { ToHex = function(c) return string.format("%02x%02x%02x", math.round(c.R * 255), math.round(c.G * 255), math.round(c.B * 255)) end,
	Lerp = function(a, b, t) return setmetatable({ R = a.R + (b.R - a.R) * t, G = a.G + (b.G - a.G) * t, B = a.B + (b.B - a.B) * t }, C3) end }
local Color3 = { new = function(r, g, b) return setmetatable({ R = r or 0, G = g or 0, B = b or 0 }, C3) end }
Color3.fromRGB = function(r, g, b) return Color3.new(r / 255, g / 255, b / 255) end
Color3.fromHex = function(h) h = string.gsub(h, "#", "") return Color3.fromRGB(tonumber(string.sub(h, 1, 2), 16), tonumber(string.sub(h, 3, 4), 16), tonumber(string.sub(h, 5, 6), 16)) end
local function wertTyp(name, felder) local m = { __index = function(_, k) error(name .. " hat kein " .. tostring(k), 2) end } TYP[m] = name return function(...) local t = {} for i, f in felder do t[f] = (select(i, ...)) or 0 end return setmetatable(t, m) end end
local UDim = { new = wertTyp("UDim", { "Scale", "Offset" }) }
local ud2 = wertTyp("UDim2", { "X", "Y" })
local UDim2 = { new = function(a, b, c, d) return ud2(UDim.new(a, b), UDim.new(c, d)) end, fromScale = function(a, b) return ud2(UDim.new(a, 0), UDim.new(b, 0)) end, fromOffset = function(a, b) return ud2(UDim.new(0, a), UDim.new(0, b)) end }
local TweenInfo = { new = wertTyp("TweenInfo", { "Time", "EasingStyle", "EasingDirection" }) }
local Font = { fromEnum = function(e) return setmetatable({ e = e }, (function() local m = {} TYP[m] = "Font" return m end)()) end }
local CO = {} TYP[CO] = "Content"
local Content = { fromObject = function(o) return setmetatable({ Object = o }, CO) end }
-- Enum
local EI = {} TYP[EI] = "EnumItem"
local Enum = setmetatable({}, { __index = function(s, k)
	local items = API.enums[k] or error("Enum gibt es nicht: " .. k, 2)
	local e = setmetatable({}, { __index = function(_, q) error(`Enum.{k}.{q} gibt es nicht`, 2) end })
	for name, wert in items do rawset(e, name, setmetatable({ Name = name, Value = wert, EnumType = k }, EI)) end
	rawset(s, k, e) return e
end })
-- Ablaufsteuerung -----------------------------------------------------------
local warte = {}
local function lauf(c, ...)
	local r = table.pack(coroutine.resume(c, ...))
	if not r[1] then error("FEHLER IM SKRIPT: " .. tostring(r[2]) .. "\n" .. debug.traceback(c), 0) end
	if coroutine.status(c) ~= "dead" then local w = r[2] table.insert(warte, { c = c, w = w, seit = ZEIT }) end
end
local task = {}
function task.spawn(f, ...) local c = type(f) == "thread" and f or coroutine.create(f) lauf(c, ...) return c end
function task.defer(f, ...) local a = table.pack(...) table.insert(warte, { c = coroutine.create(function() f(table.unpack(a)) end), w = 0, seit = ZEIT }) end
function task.delay(t, f) table.insert(warte, { c = coroutine.create(f), w = t, seit = ZEIT }) end
function task.wait(t) local von = ZEIT coroutine.yield(math.max(t or 0, 1 / 60)) return ZEIT - von end
local os = { clock = function() return ZEIT end }
local function signal()
	local s = { h = {} }
	function s:Connect(f) assert(type(f) == "function", "Connect braucht eine Funktion") local e = { f = f } s.h[e] = true return { Disconnect = function() s.h[e] = nil end, Connected = true } end
	s.Once = s.Connect
	function s:Wait() local r coroutine.yield(function() return r end, s) end
	function s:Wait() local da local v v = s:Connect(function(...) da = table.pack(...) v:Disconnect() end) while not da do coroutine.yield(0) end return table.unpack(da) end
	function s:Fire(...) for e in table.clone(s.h) do task.spawn(e.f, ...) end end
	return s
end
-- Instanzen ---------------------------------------------------------------------
local IN = {} TYP[IN] = "Instance"
local P = setmetatable({}, { __mode = "k" }) -- Innenleben
local function mitglied(klasse, name)
	local k = klasse
	while k do local c = API.klassen[k] if c.m[name] then return c.m[name] end k = c.super end
end
local M, neu = {}, nil
local STANDARD = { Vector3 = v3(), CFrame = CFrame.new(), Color3 = Color3.new(1, 1, 1), UDim2 = UDim2.new(), Vector2 = Vector2.new(), bool = false, string = "", ContentId = "", float = 0, int = 0, double = 0, int64 = 0 }
local VORGABE = { WalkSpeed = 16, HipHeight = 2, Health = 100, FieldOfView = 70, Size_Part = v3(4, 1, 2), PixelsPerStud = 50, ViewportSize = Vector2.new(1600, 900), Archivable = true, KeyboardEnabled = true, Scale = 1, Visible = true, Enabled = true, DisplayName = "Testspieler", UserId = 1 }
IN.__index = function(s, k)
	local p = P[s]
	if M[k] then if not mitglied(p.klasse, k) then error(`{p.klasse} hat keine Methode {k}`, 2) end return M[k] end
	if k == "Parent" then return p.eltern end
	if k == "ClassName" then return p.klasse end
	if k == "Position" and p.w.CFrame then return p.w.CFrame.Position end
	if p.w[k] ~= nil then return p.w[k] end
	local typ = mitglied(p.klasse, k)
	if typ == "E" then p.w[k] = signal() return p.w[k] end
	if typ == "F" then error(`Methode {p.klasse}:{k} ist im Nachbau noch nicht da`, 2) end
	if typ then
		if VORGABE[k] ~= nil then return VORGABE[k] end
		local art = string.gsub(typ, "^P:", "") art = string.gsub(art, "!", "")
		return STANDARD[art]
	end
	for _, c in p.kinder do if P[c].w.Name == k then return c end end
	error(`{k} gibt es nicht in {p.klasse} "{p.w.Name}"`, 2)
end
local function passt(typ, v)
	if v == nil then return true end
	local t = typeof(v)
	if typ == "float" or typ == "int" or typ == "double" or typ == "int64" then return t == "number" and v == v and math.abs(v) < 1e9 end
	if typ == "bool" then return t == "boolean" end
	if typ == "string" or typ == "ContentId" then return t == "string" end
	if API.enums[typ] then return t == "EnumItem" and v.EnumType == typ end
	if API.klassen[typ] then return t == "Instance" and M.IsA(v, typ) end
	return t == typ
end
IN.__newindex = function(s, k, v)
	local p = P[s]
	if k == "Parent" then
		assert(v == nil or typeof(v) == "Instance", "Parent muss eine Instanz sein")
		if p.tot and v then error("Parent ist gesperrt (zerstört)", 2) end
		if p.eltern == v then return end
		if p.eltern then local l = P[p.eltern].kinder table.remove(l, table.find(l, s)) end
		p.eltern = v if v then table.insert(P[v].kinder, s) end return
	end
	local typ = mitglied(p.klasse, k)
	if not typ or string.sub(typ, 1, 2) ~= "P:" then error(`{p.klasse} hat keine Eigenschaft {k}`, 2) end
	if string.find(typ, "!") then error(`{p.klasse}.{k} darf man nicht setzen`, 2) end
	typ = string.sub(typ, 3)
	if not passt(typ, v) then error(`{p.klasse}.{k} erwartet {typ}, bekam {typeof(v)} {tostring(v)}`, 2) end
	if typ == "Vector3" and (v.X ~= v.X or v.Y ~= v.Y or v.Z ~= v.Z) then error(`{k} ist NaN`, 2) end
	if typ == "CFrame" and (v.Position.X ~= v.Position.X or v.ZVector.X ~= v.ZVector.X) then error(`{k} ist NaN`, 2) end
	local alt = p.w[k] p.w[k] = v
	if k == "Position" and M.IsA(s, "BasePart") then p.w.CFrame = CFrame.new(v) end
	if alt ~= v and k == "Value" and p.w.Changed then p.w.Changed:Fire(v) end
end
function neu(klasse)
	local c = API.klassen[klasse] or error("Klasse gibt es nicht: " .. klasse, 2)
	local s = setmetatable({}, IN) P[s] = { klasse = klasse, w = { Name = klasse }, kinder = {}, attr = {}, attrSig = {}, tags = {} }
	if M.IsA(s, "BasePart") then P[s].w.CFrame = CFrame.new() end
	return s
end
local Instance = { new = function(k) assert(not API.klassen[k].fest, k .. " kann man nicht erzeugen") return neu(k) end }
function M.IsA(s, k) local c = P[s].klasse while c do if c == k then return true end c = API.klassen[c].super end return false end
function M.GetChildren(s) return table.clone(P[s].kinder) end
function M.GetDescendants(s) local r = {} local function g(x) for _, c in P[x].kinder do table.insert(r, c) g(c) end end g(s) return r end
function M.FindFirstChild(s, n) assert(type(n) == "string") for _, c in P[s].kinder do if P[c].w.Name == n then return c end end return nil end
function M.FindFirstChildOfClass(s, n) assert(API.klassen[n], n) for _, c in P[s].kinder do if P[c].klasse == n then return c end end return nil end
function M.WaitForChild(s, n, t) local von = ZEIT local c = M.FindFirstChild(s, n) while not c do if t and ZEIT - von > t then return nil end if not t and ZEIT - von > 20 then error("Endlos gewartet auf " .. n) end coroutine.yield(0) c = M.FindFirstChild(s, n) end return c end
function M.Destroy(s) s.Parent = nil P[s].tot = true for _, c in M.GetChildren(s) do M.Destroy(c) end end
function M.ClearAllChildren(s) for _, c in M.GetChildren(s) do M.Destroy(c) end end
function M.Clone(s)
	if P[s].w.Archivable == false then return nil end
	local k = neu(P[s].klasse) for n, v in P[s].w do if type(v) ~= "table" or getmetatable(v) then P[k].w[n] = v end end
	P[k].attr = table.clone(P[s].attr) for _, c in P[s].kinder do local q = M.Clone(c) if q then q.Parent = k end end return k
end
function M.GetAttribute(s, n) return P[s].attr[n] end
function M.SetAttribute(s, n, v) local alt = P[s].attr[n] P[s].attr[n] = v if alt ~= v then if PROTOKOLL then PROTOKOLL(s, n, v) end if P[s].attrSig[n] then P[s].attrSig[n]:Fire() end end end
function M.GetAttributeChangedSignal(s, n) P[s].attrSig[n] = P[s].attrSig[n] or signal() return P[s].attrSig[n] end
function M.PivotTo(s, c) local von = M.FindFirstChild(s, "HumanoidRootPart").Position for _, t in P[s].kinder do if M.IsA(t, "BasePart") then P[t].w.CFrame = c + (P[t].w.CFrame.Position - von) end end end
function M.SetNetworkOwner() end
function M.Play(s) P[s].w.IsPlaying = true end
function M.Stop(s) P[s].w.IsPlaying = false end
function M.AdjustSpeed() end
function M.LoadAnimation(s, a) assert(M.IsA(a, "Animation")) return neu("AnimationTrack") end
function M.MoveTo(s, p) assert(typeof(p) == "Vector3") P[s].ziel = p end
function M.Move(s, v) for _, h in M.GetDescendants(P[s].w.Character) do if P[h].klasse == "Humanoid" then P[h].w.MoveDirection = v end end end
function M.GetState(s) return P[s].w.Zustand or Enum.HumanoidStateType.Running end
function M.FireServer(s, ...) s.OnServerEvent:Fire(SPIELER, ...) end
-- Strahl gegen die echte Map
local function strahlTeil(t, o, d)
	local p, r, g = t.pos, t.r, t.size local lx, ly, lz = o.X - p[1], o.Y - p[2], o.Z - p[3]
	local a = { r[1] * lx + r[4] * ly + r[7] * lz, r[2] * lx + r[5] * ly + r[8] * lz, r[3] * lx + r[6] * ly + r[9] * lz }
	local b = { r[1] * d.X + r[4] * d.Y + r[7] * d.Z, r[2] * d.X + r[5] * d.Y + r[8] * d.Z, r[3] * d.X + r[6] * d.Y + r[9] * d.Z }
	local rein, raus, n = 0, 1, nil
	local function ebene(nx, ny, nz, w) -- Punkte mit n·x <= w sind innen
		local s, v = nx * a[1] + ny * a[2] + nz * a[3] - w, nx * b[1] + ny * b[2] + nz * b[3]
		if math.abs(v) < 1e-9 then if s > 0 then rein = 2 end return end
		local q = -s / v if v < 0 then if q > rein then rein, n = q, { nx, ny, nz } end else raus = math.min(raus, q) end
	end
	for i = 1, 3 do local e = { 0, 0, 0 } e[i] = 1 ebene(e[1], e[2], e[3], g[i] / 2) e[i] = -1 ebene(e[1], e[2], e[3], g[i] / 2) end
	if t.klasse == "WedgePart" then local l = math.sqrt(g[2] ^ 2 + g[3] ^ 2) ebene(0, g[3] / l, -g[2] / l, 0) end
	if rein <= raus and n then return rein, v3(r[1] * n[1] + r[2] * n[2] + r[3] * n[3], r[4] * n[1] + r[5] * n[2] + r[6] * n[3], r[7] * n[1] + r[8] * n[2] + r[9] * n[3]) end
end
local function strahl(o, d)
	local bq, bn, bt = 2, nil, nil
	for _, t in TEILE do if t.fest then local q, n = strahlTeil(t, o, d) if q and q < bq then bq, bn, bt = q, n, t end end end
	return bt and { Position = o + d * bq, Normal = bn, Instance = bt.instanz, Distance = d.Magnitude * bq } or nil
end
function M.Raycast(_, o, d, f) assert(typeof(o) == "Vector3" and typeof(d) == "Vector3" and f) if o.X ~= o.X or d.X ~= d.X then error("Strahl ist NaN", 2) end return strahl(o, d) end
function M.Blockcast(_, c, g, d) return strahl(c.Position, d) end
function M.GetServerTimeNow() return 1000 + ZEIT end
-- Dienste
local dienste = {}
local welt = neu("Workspace") welt.Name = "Workspace"
local bindungen, aktionen = {}, {}
function M.BindToRenderStep(_, n, p, f) assert(type(p) == "number") table.insert(bindungen, { n = n, p = p, f = f }) table.sort(bindungen, function(a, b) return a.p < b.p end) end
function M.BindAction(_, n, f, t, ...) assert(type(t) == "boolean") for _, k in { ... } do assert(typeof(k) == "EnumItem") end aktionen[n] = f end
function M.UnbindAction(_, n) aktionen[n] = nil end
function M.SetTitle() end function M.SetPosition() end function M.SetCoreGuiEnabled() end
function M.GetFocusedTextBox() return nil end
function M.HasTag(_, i, t) return P[i].tags[t] == true end
function M.GetTagged(_, t) local r = {} for _, i in M.GetDescendants(welt) do if P[i].tags[t] then table.insert(r, i) end end return r end
function M.GetPlayers() return SPIELER and { SPIELER } or {} end
function M.GetUserThumbnailAsync() return "rbxthumb://test", true end
function M.Create(_, o, info, ziel) for k, v in ziel do assert(mitglied(P[o].klasse, k), k) end local t = neu("Tween") P[t].ende = function() if not P[o].tot then for k, v in ziel do o[k] = v end end end return t end
local altPlay = M.Play function M.Play(s, ...) altPlay(s) if P[s].ende then P[s].ende() end end
function M.CreateEditableImage(_, o) local e = neu("EditableImage") P[e].w.Size = o.Size return e end
function M.WritePixelsBuffer(e, p, g, b) assert(buffer.len(b) == g.X * g.Y * 4) local q = 0 for i = 3, buffer.len(b) - 1, 388 do q += buffer.readu8(b, i) end P[e].pruef = q end
function M.CreatePath(_, o) return neu("Path") end
function M.ComputeAsync(p, a, b) P[p].a, P[p].b = a, b P[p].w.Status = Enum.PathStatus.Success end
function M.GetWaypoints(p) local d = P[p].b - P[p].a local n = math.max(1, d.Magnitude // 4) local r = {} for i = 0, n do table.insert(r, { Position = P[p].a + d * (i / n), Action = Enum.PathWaypointAction.Walk }) end return r end
function M.CreateHumanoidModelFromDescriptionAsync(_, d, r)
	assert(M.IsA(d, "HumanoidDescription") and r) coroutine.yield(0.05)
	local m = neu("Model") for _, n in { "HumanoidRootPart", "Head", "UpperTorso", "LeftUpperArm", "RightUpperArm", "LeftHand", "RightHand", "LeftFoot", "RightFoot" } do local t = neu("Part") t.Name = n t.Size = v3(2, 2, 1) t.Position = v3(0, n == "Head" and 1.6 or 0, 0) t.Color = Color3.fromHex(n == "UpperTorso" and "#ff0000" or "#eab892") t.Parent = m end
	local h = neu("Humanoid") h.Parent = m neu("Animator").Parent = h neu("BodyColors").Parent = m return m
end
local game = { GetService = function(_, n) if n == "Workspace" then return welt end if not dienste[n] then dienste[n] = neu(n) end return dienste[n] end }
local RaycastParams = { new = function() return neuParams() end }
function neuParams() local e = { FilterType = true, FilterDescendantsInstances = true, RespectCanCollide = true, IgnoreWater = true, CollisionGroup = true } return setmetatable({}, { __newindex = function(s, k, v) assert(e[k], "RaycastParams." .. k) rawset(s, k, v) end }) end
local warn = function(...) print("WARNUNG", ...) end
local workspace = welt
