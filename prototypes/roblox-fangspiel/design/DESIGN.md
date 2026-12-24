# Tag or Run: Design-Lexikon

**Stilname: „Noppen-Arena“** (englisch *Stud Arena*).
Das ist die Grundlage für alles, was für das Spiel gebaut wird: Maps, Figuren, Animationen, Icons, HUD, Menüs, Schrift, Effekte.

## 0. So benutzt die KI dieses Dokument

1. Vor jeder Arbeit Kapitel 1, 2 und das passende Fachkapitel lesen. Zahlen, Farben und Zeiten von hier nehmen, nicht schätzen.
2. Jede Angabe hat einen Stand:
   - **[Fest]** vom Nutzer entschieden. Nur ändern, wenn der Nutzer es sagt.
   - **[Im Spiel]** ist im Code und kommt aus `src/shared/Config.luau`. Bei Widerspruch gilt der Code.
   - **[Bild]** steht so in den Vorschaubildern, ist aber noch nicht im Spiel.
   - **[Vorschlag]** Startwert, noch nicht ausprobiert. In Studio testen und danach hier eintragen.
3. Bei Widersprüchen gilt: neueste Aussage des Nutzers → [Fest] → [Im Spiel] → [Bild] → [Vorschlag].
4. Fehlt etwas im Lexikon: aus den vorhandenen Regeln ableiten, bauen, als [Vorschlag] hier nachtragen. Nur fragen, wenn eine Entscheidung den Stil ändert.
5. Farben und Zeiten für den Code stehen in `src/shared/Stil.luau`. Beide Dateien immer zusammen ändern.

| Ich will … | Kapitel |
|---|---|
| eine Map bauen | 3, 4, 5, 6, 7, 8 |
| eine Animation oder Bewegung | 9, 10, 11, 13 |
| einen Skill | 10, 11, 12, 14 |
| ein Icon | 4, 14 |
| HUD, Menü, Shop | 4, 14, 15, 16 |
| ein Logo oder Schild | 15 |
| Effekte oder Ton | 12, 17 |
| etwas aus Blender nach Roblox bringen | 18, 19 |
| wissen, ob es fertig ist | 21 |

---

## 1. Der Stil in Kürze

**In einem Satz:** Klassisches Roblox mit Noppen und Blockfiguren, aber sauber beleuchtet, knallig bunt und als Sport-Arena für schnelle Verfolgungsjagden.

In der Roblox-Szene heißt die Richtung „classic“ oder „studs style“. Die Noppen-Arena ist die moderne Fassung davon.

**Fünf Merkmale. Fehlt eines, ist es nicht unser Stil:**

| Merkmal | Bedeutung |
|---|---|
| **Block** | Alles besteht aus Quadern, Keilen und Zylindern. Kanten nur ganz leicht gerundet. |
| **Noppe** | Große Flächen haben ein Noppenraster: eine Noppe pro Stud. |
| **Bonbonfarbe** | Wenige kräftige Farben, dazwischen ruhiges Blaugrau und Weiß. |
| **Farbe = Aktion** | Cyan heißt sliden, Gelb heißt hochklettern. Immer, auf jeder Map. |
| **Tempo** | Schräge Schrift, Pfeile, weites Sichtfeld, Hände in Bewegung. |

**Gefühl:** Spielplatz + Stadion + Fangen in der Pause. Fröhlich, schnell, fair. Nie gruselig, schmutzig oder realistisch.

**Vorbilder und was wir davon nehmen:** *Rivals* und *Sniper Arena* für das aufgeräumte HUD, *Revolver Arena* für die bunte, verspielte Lobby. Nur das Prinzip übernehmen, keine Grafiken kopieren.

| Ja | Nein |
|---|---|
| glattes Plastik mit Noppen | Rost, Dreck, Kratzer, Fototexturen |
| blauer Himmel, Sonne, klare Schatten | Nacht, Nebel, Neonregen |
| weiße Rahmen um farbige Blöcke | schwarze Umrisse um 3D-Objekte in der Map (nur die Schrift hat einen) |
| ein leuchtender Streifen als Hinweis | Neon als Dekoration überall |
| R15-Figuren mit klassischem Gesicht | eigene Figuren, realistische Körper, einzelne Finger |

---

## 2. Unverhandelbar [Fest]

1. **Figur:** Immer der vorhandene Roblox-R15-Charakter des Spielers. Keine eigene Figur bauen.
2. **Ego-Sicht:** Nur Arme und Hände sichtbar, keine Füße und Beine.
3. **Arme:** Hand und Arm sind **ein einziges glattes Stück**. Keine Trennlinien, keine Finger. Rechteckig, Kanten minimal gerundet (0,05 Studs), nicht runder als Roblox selbst.
4. **Armlänge:** So lang, dass man nie ein abgeschnittenes Ende sieht, auch nicht beim Blick nach unten oder zur Seite.
5. **Persönlich:** Die Hände übernehmen das Aussehen des eigenen Charakters.
6. **Gedehnte Sicht (POV):** bleibt, wie sie ist (Kapitel 13).
7. **Roblox-Look:** Roblox-eigene Teile und Bedienelemente zuerst. Blender ergänzt im selben Stil.
8. **Hände leben:** Sie reagieren auf Laufen, Sliden, Drehen, Berühren und Festhalten.
9. **HUD aufgeräumt**, Lobby bunt. Beim Start höchstens ein Fenster, keine Werbekette.

---

## 3. Maße

Einheit ist der **Stud**. Die R15-Figur ist gut 5 Studs hoch.

| Maß | Wert | Stand |
|---|---|---|
| Gehen / Sprint | 17 / 29 Studs pro Sekunde | [Im Spiel] |
| Slide: Anfang → Ende | 42 → 24 in 0,85 s, danach 0,35 s Pause | [Im Spiel] |
| Kriechen | 11 | [Im Spiel] |
| Sprunghöhe | 7,2 | [Im Spiel] |
| Bot-Tempo | 25 | [Im Spiel] |
| Fang-Abstand | 5 | [Im Spiel] |
| Runde / Countdown / Pause | 60 s / 3 s / 4 s | [Im Spiel] |

**Daraus folgen die Bauhöhen:**

| Hindernis | Höhe | Der Spieler muss … |
|---|---|---|
| Stufe | bis 1,5 | einfach weiterlaufen |
| Springkante | 4–6 | springen (6 = knapp, 5 = bequem) |
| Sperrhöhe | 7,5–12 | außen herum oder Rutsche nehmen |
| **Kletterwand** | **14** (+ 0,9 gelbe Kante) | zweimal Leertaste, hochlaufen |
| Arena-Außenwand | mindestens 18 | Grenze, nie überwindbar |
| **Slide-Durchgang** | **3,4–3,7 frei** | sliden, stehend unmöglich |
| Normaler Durchgang | mindestens 7 frei | laufen und springen |

| Breite | Wert |
|---|---|
| Laufweg | mindestens 8, Hauptweg 12–16 |
| Durchgang | mindestens 6 |
| Slide-Tor | 7–10 |
| Kletterwand | 10–14 breit, 3 dick |
| Abstand vor Kletterwand oder Slide-Tor | mindestens 12 freie Studs Anlauf |

**Raster:** alles auf ganze oder halbe Studs setzen, damit die Noppen an den Kanten nicht zerschnitten werden. Drehungen in 15°-Schritten.

---

## 4. Farben

### 4.1 Farben mit Bedeutung

Diese Farben nie nur zur Dekoration im Laufbereich benutzen.

| Name | Hex | Bedeutung |
|---|---|---|
| **Slide-Cyan** | `#04AFEC` | drunter durch oder runter sliden |
| **Kletter-Gelb** | `#F5CD30` | Kante und Pfeile: hier hoch |
| **Kletter-Lila** | `#8A6FF0` | Fläche der Kletterwand |
| **Gefahr-Rot** | `#E8372B` | Fässer, letzte 10 Sekunden |
| **Fänger-Blau** | `#22B4F5` | Team, das fängt |
| **Läufer-Orange** | `#FF8C1A` | Team, das wegläuft |

Farbe steht nie allein: Slide und Klettern haben zusätzlich Pfeile, Teams zusätzlich Name oder Symbol. So funktioniert es auch bei Farbenblindheit.

### 4.2 Umgebung

| Name | Hex | Wofür |
|---|---|---|
| Boden | `#8C9CD0` | Hauptboden |
| Insel | `#C3CEF0` | erhöhte helle Flächen |
| Wand | `#8FA3DD` | Außenwand, Balkone |
| Dunkelblock | `#4D5A96` | große ruhige Blöcke |
| Kisten-Pink | `#FF66CC` | auffällige Kisten, Orientierung |
| Kisten-Weiß | `#E4E9FB` | ruhige Kisten |
| Rahmen-Weiß | `#F2F3F3` | Kanten, Streben, Bodenlinien |
| Dachblau | `#33406E` | Stadiondach |
| Gras-Grün | `#4BB84A` | außerhalb der Arena |

### 4.3 Oberfläche (GUI)

| Name | Hex | Wofür |
|---|---|---|
| Tafel | `#121215`, 18 % durchsichtig | alle Flächen |
| Text / Text leise | `#FFFFFF` / `#C9CCD6` | Schrift |
| Knopf-Grün | `#2EC466` | **nur** der wichtigste Knopf |
| Aus | `#55585F` | gefangen, gesperrt, leer |

### 4.4 Mischung

- **60 %** ruhig (Blaugrau, Hellblau), **30 %** Weiß und Dunkelblau, **10 %** knallig.
- Höchstens **zwei** knallige Farben direkt nebeneinander, dazwischen ein weißer Rahmen.
- Neue Map = neuer Farbton für die 60 %. Die Bedeutungsfarben aus 4.1 bleiben gleich.

---

## 5. Material und Noppen

| Teil | Material in Roblox | Eigenschaft |
|---|---|---|
| Fast alles | `SmoothPlastic` | Reflectance 0–0,05 |
| Noppenflächen | `Texture` auf den sichtbaren Seiten, klassische Noppen aus dem Roblox-Store (`rbxassetid://18878365966`) | `StudsPerTile = 4`, durchsichtig, die Part-Farbe scheint durch [Im Spiel] |
| Hinweisstreifen | `Neon` | höchstens 0,5 Studs dick |
| Rutschen | `SmoothPlastic`, Reflectance 0,1 | ohne Noppen, damit man „glatt“ sieht |

**Noppe:** Quadrat mit runden Ecken, 0,5 × 0,5 Studs, Abstand 1 Stud, flach. Sie ist nur Textur und hat keine eigene Kollision.
Eigene, kachelbare Dateien (Ersatz, falls die Store-Textur verschwindet): `design/textur/noppen-farbe.png`, `noppen-normal.png`, `noppen-rauheit.png`.

| Noppen: ja | Noppen: nein |
|---|---|
| Boden, Oberseiten, Kistenflächen, Außenwände, Kletterwand | weiße Rahmen, Rutschen, Schilder, Figuren, Arme, Dach, Teile unter 2 Studs |

---

## 6. Licht und Himmel

| Einstellung | Wert | Stand |
|---|---|---|
| Lighting Technology | `Future` | [Im Spiel] |
| Tageszeit | `ClockTime` 10,6, `GeographicLatitude` 25, `Brightness` 2,8 | [Im Spiel] |
| Himmel | klares Roblox-Blau, wenige weiße Wolken | [Bild] |
| Schatten | sichtbar, bläulich, nie schwarz | [Bild] |
| Bloom | 0,35 ab Schwelle 1,6, nur Neon leuchtet leicht | [Im Spiel] |
| Nebel, Tiefenunschärfe | aus | [Vorschlag] |

Regel: Der Läufer muss vor jeder Wand auf 60 Studs Abstand sofort erkennbar sein.

---

## 7. Bauteil-Lexikon

| Bauteil | Aufbau | Maße (B × H × T) | Farbe | Tag im Spiel |
|---|---|---|---|---|
| **Noppenkiste** | Quader mit Noppen, weißer Rahmen an allen 12 Kanten | 8 × 8 × 8, 10 × 10 × 10 | Pink, Cyan oder Weiß | – |
| **Dunkelblock** | großer Quader mit Noppen, begehbar | 20 × 8,5 × 20 | Dunkelblock | – |
| **Insel** | flache helle Platte | 1 hoch | Insel | – |
| **Slide-Tor** | Balken auf Stützen, cyan leuchtende Unterkante | 9,4 × 6 × 4, darunter 3,4–3,7 frei | Weiß + Cyan | `SlideTor` |
| **Tunnel** | Durchgang durch einen Dunkelblock, cyan Rand | 7 breit, 3,5 frei | Cyan | `Tunnel` |
| **Rutsche** | glatter Keil mit 3 weißen Pfeilen, weiße Seitenwangen | 7 × 8,5 × 14,5 (rund 30°) | Cyan | `Rutsche` |
| **Kletterwand** | Noppenwand, 3 gelbe Pfeile nach oben auf beiden Seiten, gelbe Kante oben | 12 × 14 × 3 | Lila + Gelb | `Kletterwand` |
| **Festhaltekante** | gelber Balken, steht 0,25 über | 0,9 hoch | Gelb | `Kante` |
| **Fass** | Zylinder mit weißem Ring | 3 hoch, 2,5 dick | Rot | – |
| **Schild** | Tafel mit grünem Rahmen, Block-Schrift | 16 × 7 | Lila, Pink, Türkis | – |
| **Bodenpfeil / Zebrastreifen** | 0,05 über dem Boden | Pfeil 4–6 lang | Weiß | – |
| **Traverse** | weißes Fachwerk hoch über der Arena | 40+ lang | Weiß | – |
| **Tribüne** | 3 Stufen mit Zuschauern | 7 tief je Stufe | Wand | – |
| **Zuschauer** | vereinfachte R15-Figur, zwei Haltungen | Figurgröße | bunt gemischt | – |
| **Palme / Blockhaus** | nur außerhalb der Arena, einfache Form | frei | Grün / bunt | – |

**Neues Bauteil erfinden:** (1) Welche Aktion? → Farbe aus 4.1. (2) Aus höchstens 12 Grundformen bauen. (3) Weißer Rahmen oder farbige Kante. (4) Noppen auf große Flächen. (5) Aus 30 Studs erkennbar? (6) Hier in die Tabelle eintragen.

---

## 8. Map-Regeln

### 8.1 Aufbau

- **Form:** überschaubare Arena mit fester Grenze, Laufbereich etwa 140 × 140 Studs. 1vs1 darf kleiner sein (etwa 90 × 90).
- **Mitte:** ein großer Orientierungspunkt, den man von überall sieht.
- **Wege als Schleifen:** Der Läufer braucht immer mindestens zwei Auswege. Keine Sackgassen.
- **Wechsel:** alle 15–25 Studs eine Entscheidung: sliden, springen, klettern oder außen herum.
- **Drei Ebenen:** Boden, mittlere Blöcke (rund 8,5), hohe Kanten (rund 14). Von jeder Höhe geht eine Rutsche oder ein Sprung hinunter.
- **Fair:** Teams starten gleich weit entfernt vom nächsten Durchgang und sehen sich beim Start nicht direkt an.

### 8.2 Mindestausstattung

| Element | 1vs1 | 2vs2 | 3vs3 |
|---|---|---|---|
| Slide-Tore oder Tunnel | 2 | 3 | 4 |
| Rutschen | 1 | 2 | 3 |
| Kletterwände | 2 | 3 | 4 |
| Schleifen (Rundwege) | 2 | 3 | 4 |

Alle Werte in 8.1 und 8.2 sind [Vorschlag], bis mit echten Spielern getestet wurde.

### 8.3 Themen für weitere Maps [Vorschlag]

Block, Noppe, Bedeutungsfarben und Bewegungen bleiben. Es wechseln nur Grundton, Himmel und Deko.

| Map | Grundton | Besonderheit |
|---|---|---|
| **Stadion** (erste Map) | Blaugrau | Tribünen, Traverse |
| **Dachpark** | Sandbeige | Hochhausdächer, Klimageräte zum Drübersliden |
| **Schulhof** | Hellgrün | Klettergerüst, Tischtennisplatten, Fahrradständer |
| **Hafen** | Türkis | Container in Schleifen, Kran als Orientierung |
| **Süßwarenfabrik** | Rosa-Creme | Förderbänder als schnelle Wege |
| **Schneefort** | Eisblau | lange Rutschen, Fahnen |

### 8.4 Reihenfolge beim Bauen

1. Skizze von oben mit Startpunkten, Schleifen und Aktionen.
2. Grauer Rohbau aus einfachen Blöcken, Maße aus Kapitel 3.
3. Prüfen: alles erreichbar, keine Sackgasse, Bot bleibt nirgends hängen.
4. Spielen und ändern, bis die Verfolgung Spaß macht.
5. Erst dann Farben, Noppen, Rahmen, Schilder, Zuschauer.
6. Danach Schritt 3 wiederholen.

---

## 9. Figur, Arme und Hände

- **Andere Spieler:** normale R15-Charaktere mit Haaren, Kleidung und Gesicht, nichts verändern.
- **Eigene Sicht:** eigener Körper unsichtbar, dafür zwei lange Arme an der Kamera.
- **Arm:** Querschnitt 0,62 × 0,62 Studs, Rundung 0,05. **[Im Spiel]** 6,7 Studs lang. Die Schulter liegt immer so tief, dass der Arm unter dem Bildrand ist, bevor er der Kamera zu nah kommt. So ist nie ein Ende sichtbar.
- **Farbe:** Hand aus `RightHand` / `LeftHand` des eigenen Charakters. **[Im Spiel]** Ab 1,7 Studs hinter der Handspitze folgt der Ärmel in der Farbe des Oberteils: nur Farbwechsel, keine Kante oder Lücke. Im Menü „Avatar“ kann man eine eigene Ärmelfarbe wählen.
- **Klassische Kleidung (Shirt-Textur)** auf die Arme zu übernehmen ist noch offen. Vorher in Studio ausprobieren.
- **Kamera:** Arme immer an die ungedehnte Kamera hängen, sonst werden sie schief.
- **Keine Faust und keine Finger.** Ausdruck kommt nur aus Lage, Drehung und Zeit.

---

## 10. Bewegungen und Skills

### 10.1 Grundbewegungen

| Bewegung | Taste | Wirkung | Stand |
|---|---|---|---|
| Laufen | W A S D | 17 | [Im Spiel] |
| Sprint | Shift halten | 29, Sicht wird weiter | [Im Spiel] |
| Slide | C halten im Laufen | 42 → 24, Figur klein | [Im Spiel] |
| Sprung | Leertaste | 7,2 hoch | [Im Spiel] |
| Gedehnte Sicht | V | an/aus | [Im Spiel] |
| **Hochlaufen** | Leertaste ×2 an einer Kletterwand | die Wand hoch, dann über die Kante | [Fest], [Im Spiel] |
| **Rutsche** | C auf einer Rutsche | Slide endet nicht, bis man unten ist, 46 Tempo | [Im Spiel] |
| **Festhalten** | automatisch | Hand gleitet an nahen Flächen mit, ändert das Tempo nicht | [Fest] als Optik, [Im Spiel] |

**Hochlaufen genau [Im Spiel]:** Erster Druck springt. Zweiter Druck in der Luft, höchstens 3,4 Studs vor einer Fläche mit Tag `Kletterwand` und mit Blick dorthin: mit 34 Studs pro Sekunde nach oben, höchstens 0,75 s. Sobald die Füße über der Kante sind, zieht es den Spieler nach vorn auf die Wand. Einmal pro Sprung, neu nach Bodenkontakt.

### 10.2 Regeln für neue Skills

- Ein Skill hilft beim **Fangen oder Entkommen**. Kein Schaden, keine Waffen.
- Eine Taste, ein klarer Effekt, sofort verständlich.
- Dauer höchstens 2 s, Abklingzeit 8–20 s. Der Gegner sieht ihn kommen und kann reagieren.
- Beide Rollen bekommen gleichwertige Skills. Kein Skill, der mit Robux stärker wird.
- Der Server entscheidet über Wirkung und Abklingzeit. Der Client zeigt sofort die Animation.

| Idee [Vorschlag] | Rolle | Wirkung | Abkling |
|---|---|---|---|
| **Hechtsprung** | Fänger | 0,4 s Sprung nach vorn, Reichweite +2, danach 0,6 s langsam | 10 s |
| **Haken** | Läufer | sofort 90° zur Seite ausweichen | 10 s |
| **Sprungplatte** | beide | legt für 5 s eine Platte, einmal nutzbar | 18 s |
| **Turbo** | beide | 1,5 s lang +20 % Tempo mit Streifen | 15 s |
| **Kistenschild** | Läufer | 1,5 s lang eine Noppenwand hinter sich, 5 Studs hoch | 20 s |

---

## 11. Animationen

### 11.1 Grundregeln

- **Weich, aber schnell:** Bewegung startet sofort beim Tastendruck und schwingt weich aus.
- **Drei Teile:** kurzes Ausholen (0–0,08 s), Aktion, Ausschwingen (0,15–0,3 s).
- **Nie springen:** Zustände immer überblenden. Formel: `x += (ziel - x) * (1 - math.exp(-k * dt))`, mit k = 10 normal, 18 schnell, 6 träge.
- **Hände spiegeln nie exakt:** linke Hand etwas tiefer und bis zu 0,04 s versetzt.
- **Bildmitte frei halten.** Arme bleiben im unteren Drittel, außer beim Greifen und Klettern.
- **Abbruch jederzeit:** Jede Animation lässt sich in höchstens 0,1 s in die nächste überblenden.

### 11.2 Ego-Animationen (Arme)

Werte sind [Vorschlag], außer „Laufen“ und „Greifen“, die in einfacher Form [Im Spiel] sind.

| Name | Auslöser | Was die Hände tun | Zeit |
|---|---|---|---|
| **Ruhe** | steht | heben und senken sich 0,03 Studs | 3 s Schleife |
| **Laufen** | bewegt sich | pendeln gegengleich, Takt folgt dem Tempo | Schleife |
| **Sprint** | Shift | Ausschlag ×1,6, Arme höher, leichter Seitenschwung | 0,15 s Übergang |
| **Greifen** | Läufer näher als 16 | rechte Hand streckt sich zum Läufer | weich, k = 10 |
| **Fangen** | Treffer | Stoß 0,5 nach vorn, Rückprall, kurzer Halt | 0,08 / 0,06 / 0,2 s |
| **Verfehlt** | daneben | Hand schwingt durch und nach unten | 0,3 s |
| **Slide rein** | C | linke Hand geht zum Boden, rechte balanciert vorn | 0,12 s |
| **Slide halten** | im Slide | linke Hand **streicht über den Boden**, zittert 0,02 im Noppentakt, Funken | bis Ende |
| **Slide raus** | Ende | linke Hand drückt ab, kommt hoch | 0,18 s |
| **Festhalten** | feste Fläche seitlich näher als 2,2 | nahe Hand legt sich an, **bleibt kurz am Punkt und wird beim Vorbeilaufen nachgezogen**, löst sich und greift neu | 0,1 s anlegen, alle 2,5 Studs neu |
| **Kurve** | schnelle Drehung | Arme bleiben 0,06 s zurück, nahe Hand stützt sich an der Ecke ab | k = 14 |
| **Anstoßen** | frontal an Wand | beide Hände fangen den Körper ab | 0,1 s |
| **Sprung** | Leertaste | Arme kurz runter, dann hoch | 0,08 / 0,2 s |
| **Landen** | Boden | Arme federn 0,25 nach unten | 0,2 s |
| **Hochlaufen** | Leertaste ×2 | Hände greifen abwechselnd über sich | 0,16 s je Griff |
| **Hochziehen** | an der Kante | beide Hände auf die Kante, drücken nach unten weg | 0,3 s |
| **Gewonnen** | Rundenende | beide Arme hoch | 0,35 s |

**Technik für Hand an Wand oder Boden:** Raycast von der Schulter zur Seite oder nach unten. Trefferpunkt + 0,31 Studs entlang der Flächennormale (halbe Armdicke) = Handziel. Handfläche zur Fläche drehen. Kein Treffer → zurück zur Laufhaltung.

### 11.3 Figuren-Animationen (die andere sehen)

| Name | Körperhaltung in Grad |
|---|---|
| **Rennen** | Körper 14° nach vorn, Oberarme +72/−62, Ellenbogen 70–75, Hüften +68/−32, Knie −58/−62 |
| **Greifen** | Körper 20° vor, rechter Arm 98° gerade nach vorn, linker nach hinten |
| **Slide** | Körper 52° nach hinten, ein Bein gestreckt, eine Hand hinten am Boden |
| **Klettern** | ein Arm 172° oben, einer 128°, Knie angezogen 74/−82 |
| **Jubeln** | beide Arme 165–170° hoch, kleine Sprünge |

Genaue Gelenkwinkel stehen als `HALTUNG` in `vorschau/blender/roblox.py`. Sie sind Schlüsselposen, Zwischenbilder kommen dazu. R15-Gelenke: Root, Waist, Neck, Shoulder, Elbow, Wrist, Hip, Knee, Ankle.

### 11.4 GUI-Animationen

| Was | Bewegung | Zeit und Kurve |
|---|---|---|
| Knopf Maus drüber | 1,04 groß | 0,12 s Quad Out |
| Knopf gedrückt | 0,95 groß, 4 px runter | 0,08 s |
| Fenster auf | 0,9 → 1 groß, Einblenden | 0,2 s Back Out |
| Fenster zu | 1 → 0,95, Ausblenden | 0,12 s Quad In |
| Punkt gewonnen | 1 → 1,25 → 1 | 0,3 s |
| Große Meldung | 0,6 → 1,08 → 1, steht 1,4 s, weg | 0,2 s / 1,4 s / 0,15 s |
| Countdown-Zahl | 1,6 → 1 pro Sekunde | 0,25 s Back Out |

Ist in den Roblox-Einstellungen „Bewegung reduzieren“ an (`GuiService.ReducedMotionEnabled`), nur einblenden und Kamerawackeln weglassen.

---

## 12. Effekte

Alle Partikel sind **kleine Würfel oder Quadrate**, keine runden Punkte, kein Rauch.

| Effekt | Aussehen | Menge |
|---|---|---|
| Slide-Funken | gelbe Würfelchen `#FFD34D`, 0,03–0,08 Studs, an der Hand | 30 pro Sekunde |
| Slide-Spur | kurzer heller Streifen am Boden | 1 |
| Gefangen | 16 Würfel in Teamfarbe platzen auf, weißer Ring | einmalig 0,4 s |
| Landen | 6 helle Würfel zur Seite | einmalig |
| Tempo | dünne weiße Striche am Bildrand ab Tempo 27 | sehr dezent |
| Sieg | Konfetti aus Noppensteinen | 2 s |

Kamerawackeln: Fangen 0,15 Studs für 0,12 s, Landen 0,08. Sonst keines.

---

## 13. Kamera

| Zustand | Sichtfeld (senkrecht) | Stand |
|---|---|---|
| Gehen | 86° | [Im Spiel] |
| Sprint | 102° | [Im Spiel] |
| Slide | 114° | [Im Spiel] |
| Dehnung | 0,8 (Bild in die Breite gezogen) | [Im Spiel] |

- Beim Slide sinkt die Kamera auf rund 2 Studs und kippt bis 7°. [Im Spiel]
- Beim Festhalten und in Kurven kippt sie bis 3° zur Wand. [Im Spiel] Abschaltbar im Menü „Optionen“.
- Roblox erlaubt höchstens 120° Sichtfeld.
- `V` schaltet die Dehnung ab, falls jemandem schlecht wird. Muss erhalten bleiben.

---

## 14. Icons

**Aussehen:** kleines 3D-Objekt aus Blender. Dicke Form, glänzendes Plastik, eine Hauptfarbe plus höchstens zwei weitere, Licht von links oben, durchsichtiger Hintergrund, kein Text im Bild.

| Regel | Wert |
|---|---|
| Größe | 512 × 512 rendern, muss bei 32 px erkennbar sein |
| Rand | 6–8 % Luft ringsum, nichts angeschnitten |
| Blickwinkel | leicht von rechts oben, für alle gleich |
| Kantenrundung | 0,06, wie bei Roblox-Teilen |
| Details | höchstens 5 Einzelteile |
| Hände | nur der Block-Arm, nie Finger |

**Vorhanden** in `vorschau/symbole/`: aufgaben, einstellungen, garderobe, griff (= fangen), klettern, krone, muenze, schloss, serie, slide, springen, sprint, uhr. Das alte `fangen` hat Finger und wird nicht mehr benutzt.
**Bauen:** `python vorschau/blender/symbole.py <Zielordner> name1,name2`. Jedes Icon ist eine kurze Funktion.

---

## 15. Schrift

### 15.1 „Tag or Run Block“ (eigene Schrift)

**Aussehen [Fest]:** Flache, dicke Block-Buchstaben mit gekappten Ecken, die weich gerundet sind. Etwas kantig, aber nicht hart. Jeder Buchstabe muss sofort erkennbar sein. Die Grundform ist immer flach, Tiefe kommt **nur dezent über Ebenen** dazu. Keine Glanzkanten, keine starken Schrägen: Das war dem Nutzer „zu 3D“.

| Eigenschaft | Wert |
|---|---|
| Strichdicke | überall gleich, 0,17 der Schriftgröße |
| Ecken | gekappt (rund 0,1), danach gerundet (außen 0,03, innen 0,012) |
| Neigung | 8° |
| Strichenden | glatt und gerade. **Keine Haken, Zacken oder Spitzen**, zum Beispiel bei S und 3 |
| Unterscheidung | O breit, 0 schmal. B links gerade, 8 rundum gekappt. G mit Querstrich, 6 geschlossen. ß unten offen |
| Zeichen | Großbuchstaben, Ä Ö Ü ß, Ziffern, Satzzeichen, `← ↑ → ↓ « »`. Kleine Buchstaben zeigen die große Form |

**Fünf Ebenen, von hinten nach vorn.** Alle Maße als Anteil der Schriftgröße:

| Ebene | Aussehen | Farbe |
|---|---|---|
| 1 Rand | dunkle Umrandung, 0,05 breit | `#171B33` (fast schwarz) |
| 2 Tiefe | schmale Seitenfläche, 0,045 nach unten | Grundfarbe, 38 % dunkler |
| 3 Block | flache Vorderseite | Grundfarbe |
| 4 Relief | dünne helle Linie nur an Oberkanten | Weiß, 38 % |
| 5 Noppen | ruhiges Raster, zwei Reihen je Strich, Abstand rund 0,09, Noppe 0,048 | Weiß, 36 %, kleiner Schatten |

**Logo [Fest]:** TAG in Blau, OR klein in Gelb rechts oben, RUN in Orange versetzt darunter. Glatte Vorderseite, hellere Noppen, dunkelblauer Rand `#1B2140`. Dieses Logo nicht glänzender oder tiefer machen.

| Datei in `design/schrift/` | Zweck |
|---|---|
| `TagOrRun-Block.ttf` | die Schrift für Blender, Figma, Canva (nur Fläche) |
| `TagOrRun-Noppen.ttf` | nur die Noppen, deckungsgleich darüberlegen |
| `relief.py` | schreibt jedes Wort mit allen Ebenen als PNG |
| `atlas-noppen.png`, `atlas-glatt.png`, `atlas-flach.png` | fertige Buchstabenbilder für Roblox, dazu `design/icons.png` |
| `BlockSchrift.vorlage.luau` | Vorlage für `src/shared/BlockSchrift.luau`, das den Text im Spiel setzt |
| `schrift_bauen.py`, `atlas_bauen.py` | bauen alles neu |

Ein Wort als Bild (mit `ohne` am Ende ohne Noppen):

```bash
python design/schrift/relief.py "GEFANGEN!" ziel.png "#22b4f5" 200
```

Das Logo baut `vorschau/blender/logo_koepfe.py`.

**Wichtig:** Roblox bietet nach unserem Stand keinen Weg, eigene TTF-Dateien in ein Spiel hochzuladen. Darum der Umweg über Bilder. Sie stecken als Daten in `src/shared/Bilddaten/`, `Bilder.luau` macht daraus beim Start echte Bilder. Vor dem Veröffentlichen besser die vier PNG in Studio hochladen und die IDs oben in `Bilder.luau` eintragen: Sonst braucht das Spiel ein bestätigtes Konto und den Schalter „Allow Mesh / Image APIs“. Geht beides nicht, erscheint automatisch Builder Sans.

```lua
local titel = BlockSchrift.neu("GEFANGEN!", {
	Hoehe = 130,
	Farbe = Stil.Farbe.Faenger,
	Art = "Noppen", -- oder "Glatt" (Knöpfe, Schilder), "Flach" (Uhr)
})
titel.Parent = gui
```

Im Spiel höchstens etwa 130 px Schriftgröße, sonst werden die Bilder unscharf. Größere Wörter mit `relief.py` als eigenes Bild machen.

### 15.2 Welche Schrift wofür

| Zweck | Schrift | Größe bei 1080p |
|---|---|---|
| Logo, Map-Schilder in 3D | Block + Noppen | frei |
| Große Meldungen (GEFANGEN!, 3-2-1) | alle fünf Ebenen | 80–130 |
| Knopf SPIELEN, Moduswahl | Ebenen ohne Noppen, weiß | 40–70 |
| Uhr und kleine Zahlen | nur Fläche | 32–48 |
| Zwischentitel | Builder Sans ExtraBold (Roblox) | 26–34 |
| Normaler Text, Tasten, Listen | Builder Sans Bold / Medium | 20–24, nie unter 18 |

- **Noppen erst ab 80 px Schriftgröße**, darunter stören sie beim Lesen. Unter 40 px nur die Fläche.
- Helle Farben auf dunklem Grund und umgekehrt. Der dunkle Rand bleibt immer, auf hellem wie auf dunklem Hintergrund.
- Block nur für kurze Texte bis etwa 20 Zeichen. Nie für Sätze.
- Spielernamen, Chat und übersetzte Texte immer in Builder Sans, weil Block nicht alle Sprachen kann.

---

## 16. HUD und Menüs

### 16.1 Baukasten

| Element | Aufbau in Roblox |
|---|---|
| **Tafel** | `Frame` `#121215`, Transparenz 0,18 + `UICorner` 12 |
| **Knopf groß** | Knopf-Grün, `UICorner` 14, `UIStroke` 4 dunkel, unten 8 px dunkler Streifen |
| **Knopf normal** | Tafel mit Icon über Text |
| **Aktiv / gewählt** | weißer `UIStroke` 4 oder weiße Fläche mit dunklem Text |
| **Tastenhinweis** | weiße Taste, `UICorner` 8, unten 4 px grau, daneben Text (wie der Roblox-ProximityPrompt) |
| **Porträt** | Kopf vor Teamfarbe, `UICorner` 12. Gefangen: grau und dunkel |
| **Rundenpunkte** | kleine Balken in Teamfarbe, offene Runden grau |

Raster 4 px. Außenabstand 16. Abstand zwischen Elementen 8–14. Keine Glas-Effekte, keine Verläufe auf Tafeln, keine Schatten unter Text.

### 16.2 HUD im Spiel

| Platz | Inhalt |
|---|---|
| oben links | frei für die Roblox-Knöpfe |
| oben Mitte | Porträts – Uhr mit Rundenpunkten – Porträts |
| oben rechts | aktuelle Rolle und Ziel in einem kurzen Satz |
| Mitte | nur ein kleiner Punkt, dazu kurze Meldungen |
| unten Mitte | Sprint, Slide, Sprung, Hochlaufen. Aktives leuchtet weiß |
| am Ziel | Name und Abstand über dem Läufer |

- Alles zusammen bedeckt höchstens 15 % des Bildes.
- Tastenhinweise verschwinden nach drei erfolgreichen Benutzungen. [Vorschlag]
- Letzte 10 Sekunden: Uhr rot und jede Sekunde ein kleiner Puls.

### 16.3 Startbildschirm

Hintergrund ist die echte Arena mit rennenden Figuren. Logo oben links, Bestenliste rechts, Moduswahl unten Mitte, darunter der große Knopf **SPIELEN**. Avatar, Aufgaben, Optionen unten links, Münzen unten rechts. Kein Fenster öffnet sich von selbst, außer einmal am Tag höchstens eines.

### 16.4 Andere Geräte

- Mit `UIScale` und Ankerpunkten bauen, nie nur feste Pixel.
- Handy: Knöpfe mindestens 60 px groß, Slide und Sprung rechts unten, Tastenhinweise weg.
- Controller: Auf jedem Bildschirm ist beim Öffnen ein Element ausgewählt.
- Texte auf Deutsch und Englisch planen, 30 % Platz für längere Wörter.

### 16.5 Wortwahl

Kurz, per Du, freundlich: „Du fängst“, „Noch 1 Läufer frei“, „Gefangen!“, „Entwischt!“, „Nochmal?“. Fehler sagen, was zu tun ist.

---

## 17. Ton [Vorschlag]

Kurz, weich, Plastik und Spielzeug, keine realistischen Schläge.

| Ereignis | Klang |
|---|---|
| Schritt | leises Tippen auf Plastik, zwei Varianten im Wechsel |
| Slide | Rauschen mit schnellem Klackern über die Noppen |
| Hand an Wand | weiches Tock, beim Ziehen leises Klackern |
| Fangen | satter Klatscher + zwei helle Töne nach oben |
| Entwischt | zwei Töne nach unten, lustig statt traurig |
| Knopf | Klötzchen klickt ein |
| Letzte 10 s | Ticken, Musik wird schneller |

Nur Töne benutzen, deren Lizenz für Roblox passt.

---

## 18. Technische Grenzen in Roblox

| Thema | Regel |
|---|---|
| Dreiecke | höchstens 20.000 je Mesh laut Roblox-Einstiegsseite (eine andere Roblox-Seite nennt 10.000). Unser Ziel: Bauteil unter 500, Deko unter 2.000 |
| Texturen | Roblox nennt bis 4096 × 4096. Wir nehmen 512 für Noppen und Icons, 1024 für Atlanten |
| Einfache Formen | Quader, Keil, Zylinder als **Part** bauen, nicht als Mesh |
| Mesh | nur für Formen, die mit Parts nicht gehen |
| Maßstab | in Blender 1 Einheit = 1 Stud. Roblox: y zeigt nach oben, Blender: z |
| Kollision | Deko `CanCollide`, `CanTouch`, `CanQuery` aus. Sichtbares Mesh, darunter einfacher Block |
| Zuschauer | wenige Vorlagen, verankert, ohne Humanoid |
| Handy | Ziel 60 Bilder pro Sekunde auf mittlerem Gerät. Noch nicht gemessen |
| Server | entscheidet über Fangen, Punkte, Skills, Münzen. Client zeigt nur an |
| Charakter | stirbt und kommt neu: Verbindungen bei jedem `CharacterAdded` neu aufbauen und alte trennen |
| Animation | über den `Animator` laden, IDs müssen dem Besitzer des Spiels gehören |

---

## 19. Werkzeuge und Ablauf

| Werkzeug | Wofür |
|---|---|
| **Roblox Studio** (mit Roblox-Studio-MCP) | bauen, testen, Bilder und Meshes hochladen |
| **VS Code + Rojo** | Code und Map als Dateien, `rojo build -o TagOrRun.rbxl` |
| **Blender** | Icons, Vorschaubilder, Meshes, Schlüsselposen |
| **GitHub-Repo** | `prototypes/roblox-fangspiel/`, alles Wichtige liegt hier |

Die Cloud-Sitzung erreicht den PC des Nutzers normalerweise nicht. Sie baut Dateien. Einbauen und Testen in Studio macht die Sitzung am PC.

### Wo liegt was

| Ordner | Inhalt |
|---|---|
| `design/` | dieses Lexikon, Prompt, Stil-Werte, Schrift, Noppen-Textur |
| `src/` | Spielcode. `client/Oberflaeche.luau` = Bausteine für Menüs, `shared/Stil.luau` = Farben und Zeiten |
| `werkzeug/arena.mjs` | baut die Map als Daten |
| `werkzeug/pruefen.mjs` | prüft die Map: alles erreichbar, Slide-Stellen nur geduckt, Kletterwände nur mit Leertaste ×2 |
| `werkzeug/spieltest.mjs` | spielt Server und Client in einem nachgebauten Roblox durch, `gui_malen.mjs` zeichnet davon Bilder |
| `vorschau/blender/` | `werk.py` Grundfunktionen, `roblox.py` Figur und Noppen, `szene.py` Map-Bilder, `symbole.py` Icons, `logo_koepfe.py` Logo |
| `vorschau/ui/` | HUD- und Menüentwürfe |

### Welche Skills laden

| Aufgabe | Skill |
|---|---|
| Map | `level-design` |
| HUD, Menü | `game-ui-ux` |
| Charakter, Animation | `roblox-characters` |
| Code | `roblox-luau` |
| Fangen, Skills, Server | `roblox-networking`, `roblox-physics` |
| Speichern, Münzen | `roblox-datastores` |
| Effekte, Gefühl | `game-feel` |
| Icons, Modelle | `create-game-assets` |
| Ton | `audio-design` |

### Nützliche Repos und Quellen

| Quelle | Wofür |
|---|---|
| [rojo-rbx/rojo](https://github.com/rojo-rbx/rojo) | Dateien ↔ Studio, benutzen wir schon |
| [Roblox/creator-docs](https://github.com/Roblox/creator-docs) | offizielle Dokumentation |
| [Blender rig exporter / animation importer](https://devforum.roblox.com/t/blender-rig-exporteranimation-importer/34729) | R15-Animationen aus Blender. Von uns noch nicht getestet, Nutzer melden Probleme je nach Version |
| [TK-DZ/Roblox-IK-R15](https://github.com/TK-DZ/Roblox-IK-R15) | andere R15-Vorlage für Blender, noch nicht getestet |

Vor Benutzung eines fremden Repos: Lizenz lesen, Code ansehen, nur den nötigen Teil nehmen, Quelle notieren. **Original-Dateien von Roblox (Meshes, Texturen, Schriften) nie in das öffentliche Repo legen.**

### Ablauf für jede neue Sache

Lexikon lesen → Vorschaubild → Freigabe vom Nutzer → bauen → prüfen (Kapitel 21) → in Studio testen → Lexikon ergänzen.

---

## 20. Namen

- Deutsch, kurz, ohne Umlaute in Dateinamen: `kletterwand`, `noppen-farbe.png`.
- Roblox-Objekte groß geschrieben: `Kletterwand`, `SlideTor`, `Rutsche`.
- Animationen: `Ego_SlideRein`, `Figur_Rennen`.
- Maps: ein Ordner je Map in Workspace, darin `Boden`, `Hindernisse`, `Deko`, `Startpunkte`, `Fluchtpunkte`.
- Spielelemente über **Tags** erkennen (`CollectionService`), nie über Namen.

---

## 21. Fertig ist es erst, wenn …

**Immer**
- [ ] alle fünf Merkmale aus Kapitel 1 erfüllt sind
- [ ] nichts gegen Kapitel 2 verstößt
- [ ] nur Farben aus Kapitel 4 benutzt sind
- [ ] ein gerendertes Bild angesehen und Fehler behoben wurden
- [ ] ehrlich dabeisteht, was in Studio getestet ist und was nicht

**Map**
- [ ] jede Stelle ist erreichbar und wieder verlassbar, keine Sackgasse
- [ ] Slide-Durchgänge gehen nur geduckt, Kletterwände nur mit Leertaste ×2
- [ ] der Bot läuft 5 Minuten ohne hängen zu bleiben
- [ ] Noppen sind an Kanten nicht zerschnitten, keine flackernden Flächen

**Arme und Animation**
- [ ] kein Armende sichtbar: gerade, ganz nach unten, ganz zur Seite, bei allen drei Sichtfeldern
- [ ] kein Sprung zwischen zwei Animationen
- [ ] Hand steckt nicht in der Wand
- [ ] nach fünfmal Neustart der Figur läuft alles nur einmal

**HUD und Icon**
- [ ] lesbar bei 1280 × 720, 1920 × 1080 und auf dem Handy
- [ ] Icon bei 32 px erkennbar
- [ ] nichts verdeckt Läufer oder Bildmitte

---

## 22. Stand und offene Entscheidungen

| Thema | Stand |
|---|---|
| Erste Map im Noppen-Look, Startbildschirm, HUD, Schrift, lange Arme | gebaut, im Nachbau getestet, in Studio noch nicht |
| Rutschen, Kletterwände, Hochlaufen, Festhalten | gebaut, im Nachbau getestet, in Studio noch nicht |
| Modi 1vs1, 2vs2, 3vs3 | Menschen fangen, Bots füllen auf. Läufer sind immer Bots |
| Echte Spieler als Läufer | noch nicht gebaut |
| Münzen, Siege, Aufgaben | zählen nur, solange man im Spiel ist. Speichern fehlt noch |
| Skills aus 10.2, Themen aus 8.3 | Ideen, Nutzer entscheidet |

---

## 23. Wörterbuch

| Wort | Bedeutung |
|---|---|
| **Stud** | Längeneinheit in Roblox |
| **Noppe** | der kleine Huckel auf den Blöcken |
| **Part** | Grundbaustein in Roblox |
| **R15** | Roblox-Figur aus 15 Teilen |
| **Fänger / Läufer** | wer fängt / wer wegläuft |
| **Slide** | schnelles Rutschen am Boden |
| **Hochlaufen** | mit zweimal Leertaste eine Wand hoch (*wall run*) |
| **Festhalten** | Hand greift beim Vorbeilaufen an eine Fläche |
| **Schleife** | Rundweg ohne Sackgasse |
| **Ego-Sicht / POV** | Blick aus den Augen der Figur |
| **Dehnung** | Bild ist absichtlich in die Breite gezogen |
| **Tafel** | dunkle Fläche hinter GUI-Text |
| **Atlas** | ein Bild mit vielen Buchstaben oder Icons |
| **Tag** | unsichtbares Etikett an einem Objekt für den Code |
