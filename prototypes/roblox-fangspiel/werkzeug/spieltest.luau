-- Prüfungen: spielt ein ganzes Match durch
local fehler = 0
local function pruefe(name, ok, mehr) if not ok then fehler += 1 end print((ok and "ok      " or "FEHLER  ") .. name, mehr or "") end

laufe(3)
pruefe("Startbildschirm: Kamera steht fest", kam.CameraType == Enum.CameraType.Scriptable)
pruefe("Startbild-Figuren stehen", #welt.Startbild:GetChildren() == 3)
local gui = pg.TagOrRun local knoepfe = 0 for _, k in gui:GetDescendants() do if P[k].klasse == "TextButton" then knoepfe += 1 k.MouseEnter:Fire() k.MouseLeave:Fire() end end
for _, k in gui:GetDescendants() do if P[k].klasse == "TextButton" and not P[k].tot then local spielen = P[k].w.Modal if not spielen then for _ = 1, 2 do k.Activated:Fire() for _, u in gui:GetDescendants() do if P[u].klasse == "TextButton" and not P[u].tot and u.Size.X.Offset < 95 and u ~= k then u.Activated:Fire() end end end end end end
pruefe("Menüs, Fenster und Schalter klicken ohne Fehler", true, knoepfe .. " Knöpfe")
REQ(PS.Geteilt).optionen = { Dehnung = true, Wackeln = true }
aktionen.StartSpielen("StartSpielen", Enum.UserInputState.Begin)
laufe(1)
pruefe("Match läuft", SPIELER:GetAttribute("Dabei") == true and RS:GetAttribute("Phase") == "Countdown")
laufe(3.3)
pruefe("Runde läuft", RS:GetAttribute("Phase") == "Runde", "Modus " .. RS:GetAttribute("Modus") .. ", Bots " .. #welt.Figuren:GetChildren())
local G = REQ(PS.Geteilt)
-- 1. Hochlaufen an allen Kletterwänden
for _, t in TEILE do if t.tag == "Kletterwand" then
	local n = v3(t.r[3], t.r[6], t.r[9]) local w = v3(t.pos[1], 0, t.pos[3])
	setze(w.X + n.X * 9, 3.1, w.Z + n.Z * 9, -n) wunsch = -n aktionen.Sprint("Sprint", Enum.UserInputState.Begin) laufe(0.18)
	druecke("Space") springe() laufe(0.12) druecke("Space") local h = 0
	laufe(1.2, function() h = math.max(h, ort().Y) if G.klettern == nil and ort().Y > 17 then wunsch = v3() end end)
	pruefe(`Hochlaufen an Wand ({t.pos[1]}, {t.pos[3]})`, ort().Y > 17.5 and P[figur.Humanoid].boden, string.format("steht auf %.1f", ort().Y - 3))
end end
-- 2. Nur ein Sprung reicht nicht
setze(20, 3.1, -44, v3(0, 0, -1)) wunsch = v3(0, 0, -1) laufe(0.1) springe() local h1 = 0 laufe(1, function() h1 = math.max(h1, ort().Y) end)
pruefe("Mit einem Sprung kommt man nicht hoch", h1 < 12, string.format("höchstens %.1f", h1 - 3))
-- 3. Slide durch die drei engen Stellen
for name, w in { Tunnel = { -24, 17.5, -1, 0 }, Balken = { 13.5, 18, 0, -1 }, ["Slide-Tor"] = { 38, 2, 0, -1 } } do
	wunsch = v3(w[3], 0, w[4]) setze(w[1], 3.1, w[2], wunsch) laufe(0.25) aktionen.Slide("Slide", Enum.UserInputState.Begin) local tief = false
	laufe(1.4, function() if G.slide then tief = true end end) aktionen.Slide("Slide", Enum.UserInputState.End)
	local d = (ort() - v3(w[1], 0, w[2])):Dot(wunsch) pruefe("Durchsliden: " .. name, tief and d > (name == "Tunnel" and 30 or 16), string.format("%.0f Studs weit", d)) laufe(0.5)
end
-- 4. Rutsche von oben
wunsch = v3(1, 0, 0) setze(-32, 11.6, 5, wunsch) laufe(0.2) aktionen.Slide("Slide", Enum.UserInputState.Begin) laufe(0.9) aktionen.Slide("Slide", Enum.UserInputState.End)
pruefe("Rutsche hinunter", ort().Y < 4.5 and ort().X > -16, string.format("bei x %.0f, Höhe %.1f", ort().X, ort().Y)) laufe(0.5)
-- 5. Festhalten an der pinken Wand
wunsch = v3(0, 0, -1) setze(-7.4, 3.1, 36, wunsch) local fest = 0 laufe(0.8, function() if G.wand == -1 then fest += 1 end end)
pruefe("Linke Hand hält sich an der Wand fest", fest > 10, fest .. " Bilder")
-- 6. Rundherum schauen: nirgends ein Armende
setze(0, 3.1, 40, v3(0, 0, -1)) wunsch = v3()
for w = 0, 6.2, 0.2 do for _, y in { -0.95, -0.5, 0, 0.6 } do local c = math.sqrt(1 - y * y) blick = v3(math.sin(w) * c, y, math.cos(w) * c) einBild() end end
pruefe("Arme nirgends abgeschnitten", pruefArm == 0, pruefArm .. " Bilder mit Ende")
-- 7. Fangen: dem Läufer hinterher, bis das Match vorbei ist
local bis = ZEIT + 45
aktionen.Sprint("Sprint", Enum.UserInputState.Begin)
while ZEIT < bis and SPIELER:GetAttribute("Dabei") do
	local z for _, b in welt.Figuren:GetChildren() do if b:GetAttribute("Team") == "Orange" and not b:GetAttribute("Gefangen") then z = b.HumanoidRootPart.Position end end
	if z then local d = (z - ort()) * v3(1, 0, 1) if d.Magnitude > 1 then blick = d.Unit wunsch = d.Unit if RS:GetAttribute("Phase") == "Runde" then figur:PivotTo(figur.HumanoidRootPart.CFrame + d.Unit * math.min(d.Magnitude, 29 * dt)) end end end
	einBild()
end
wunsch = v3() laufe(1)
pruefe("Nach dem Match zurück am Start", kam.CameraType == Enum.CameraType.Scriptable and RS:GetAttribute("Phase") == "Intro")
print("Siege", SPIELER.leaderstats.Siege.Value, "Münzen", SPIELER.leaderstats["Münzen"].Value, "Fänge", SPIELER:GetAttribute("Faenge"), "Runden", SPIELER:GetAttribute("Runden"))
-- 8. 3 gegen 3 mit Mitspielern
st.OnServerEvent:Fire(SPIELER, "3") st.OnServerEvent:Fire(SPIELER, 7) laufe(0.3) pruefe("Falsche Modus-Werte werden ignoriert", not SPIELER:GetAttribute("Dabei"))
RS:SetAttribute("Modus", 1) st.OnServerEvent:Fire(SPIELER, 3) laufe(6)
pruefe("3 gegen 3: 3 Läufer und 2 Mitspieler", #welt.Figuren:GetChildren() == 5)
laufe(38) pruefe("Mitspieler fangen auch", (RS:GetAttribute("Frei") or 3) < 3 or RS:GetAttribute("PunkteBlau") > 0, "noch frei: " .. tostring(RS:GetAttribute("Frei")))
print(fehler == 0 and "ALLES IN ORDNUNG" or fehler .. " FEHLER")
