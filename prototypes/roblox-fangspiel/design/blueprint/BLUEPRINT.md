# Tag or Run: Blueprint

**Für wen:** für KIs und Menschen, die Bilder, Maps oder Spielteile im gleichen Stil machen sollen.
**Was drin ist:** die Figur, die Spielelemente, die fertigen Beispielbilder und der genaue Weg, wie sie mit Python und Blender entstanden sind.
**Was nicht drin ist:** die Schrift. In den Bildern ist sie nur Teil der Oberfläche.

## 0. Zuerst lesen

**Das Spiel:** Fangspiel in Roblox in Ego-Sicht, 1 gegen 1 bis 3 gegen 3. Blau fängt, Orange läuft weg. Der Stil heißt **„Noppen-Arena“**: klassisches Roblox mit Noppen und Blockfiguren, sauber beleuchtet, knallig bunt, in einer Sport-Arena.

**Sieben feste Regeln:**

1. Figuren sind **immer echte Roblox-R15-Charaktere**. Nie eine selbst gebaute Figur.
2. Hände sind **Blöcke**. Keine Finger, kein Daumen, keine Manschette.
3. In der Ego-Sicht sieht man nur zwei lange, glatte Arme. Keine Füße. Nie ein abgeschnittenes Ende.
4. Alles besteht aus Quadern, Keilen und Zylindern. Kanten nur minimal gerundet.
5. Große Flächen haben Noppen: eine Noppe pro Stud.
6. **Cyan = sliden, Gelb = hochklettern.** Auf jeder Map.
7. Heller Tag, blauer Himmel, weiches Plastik. Kein Dreck, keine Nacht, keine Fototexturen.

**Prompt zum Mitgeben an eine andere KI:**

```text
Lies BLUEPRINT.md ganz und sieh dir alle Bilder im Ordner "bilder" an. Das ist der Stil von „Tag or Run“.
Halte die sieben festen Regeln ein. Nimm Maße, Farben und Kamerawerte aus dem Dokument, nicht schätzen.
Wenn du Blender (bpy) benutzen kannst, baue auf den Skripten im Ordner "skripte" auf.
Prüfe dein Ergebnis am Ende gegen Kapitel 7.
Meine Aufgabe: [hier eintragen]
```

## 1. Die Figur

![Figur von vorn, schräg, von der Seite und von hinten](bilder/figur.jpg)

Normaler R15-Charakter von Roblox, gut 5 Studs hoch. 1 Stud ist die Maßeinheit von Roblox. Jedes Glied ist ein eigener Block mit leicht gebrochenen Kanten. Der Kopf ist rund mit dem klassischen Lächeln.

| Teil | Größe B × H × T | Netz-ID | Farbe |
|---|---|---|---|
| `Head` | 1,20 × 1,20 × 1,20 | – | Haut + Gesicht |
| `UpperTorso` | 2,00 × 1,60 × 1,00 | 1699715593 | Teamfarbe |
| `LowerTorso` | 2,00 × 0,40 × 1,00 | 1699715652 | Hose `#2B3350` |
| `LeftUpperArm` | 1,00 × 1,17 × 1,00 | 1699715550 | Teamfarbe |
| `LeftLowerArm` | 1,00 × 1,05 × 1,00 | 1699715541 | Haut |
| `LeftHand` | 1,00 × 0,30 × 1,00 | 1699715537 | Haut |
| `LeftUpperLeg` | 1,00 × 1,22 × 1,00 | 1699715616 | Hose `#2B3350` |
| `LeftLowerLeg` | 1,00 × 1,19 × 1,00 | 1699715610 | Hose `#2B3350` |
| `LeftFoot` | 1,00 × 0,30 × 1,00 | 1699715602 | Weiß `#F2F3F3` |

Rechts gelten die gleichen Maße. Dort hat jedes Teil ein eigenes Netz. Der Kopf ist die Datei `heads/head.mesh` aus Roblox Studio.

**Gelenke** (Angaben x / y / z in Studs, rechts ist x gespiegelt):

| Gelenk | verbindet | C0 (am ersten Teil) | C1 (am zweiten Teil) |
|---|---|---|---|
| `LeftWrist` | LeftLowerArm → LeftHand | 0 / -0,50 / 0 | 0 / 0,13 / 0 |
| `LeftElbow` | LeftUpperArm → LeftLowerArm | 0 / -0,33 / 0 | 0 / 0,26 / 0 |
| `LeftShoulder` | UpperTorso → LeftUpperArm | -1,00 / 0,56 / 0 | 0,50 / 0,39 / 0 |
| `Waist` | LowerTorso → UpperTorso | 0 / 0,20 / 0 | 0 / -0,80 / 0 |
| `LeftAnkle` | LeftLowerLeg → LeftFoot | 0 / -0,55 / 0 | 0 / 0,10 / 0 |
| `LeftKnee` | LeftUpperLeg → LeftLowerLeg | 0 / -0,40 / 0 | 0 / 0,38 / 0 |
| `LeftHip` | LowerTorso → LeftUpperLeg | -0,50 / -0,20 / 0 | 0 / 0,42 / 0 |
| `Root` | HumanoidRootPart → LowerTorso | 0 / -0,35 / 0 | 0 / -0,20 / 0 |
| `Neck` | UpperTorso → Head | 0 / 0,80 / 0 | 0 / -0,50 / 0 |

So wird die Lage gerechnet: `Lage(zweites Teil) = Lage(erstes Teil) · C0 · Drehung · C1⁻¹`

### Die vier Charaktere

![Mika, Du, Jonas und Lena beim Laufen](bilder/charaktere.jpg)

| Name | Team | Haut | Oberteil | Frisur (Roblox-ID) |
|---|---|---|---|---|
| **Mika** | Blau, fängt | `#8A5A3C` | `#22B4F5` | 376524487, blond |
| **Du** | Blau, fängt | `#EAB892` | `#22B4F5` | 63690008, braun |
| **Jonas** | Orange, läuft | `#F5CD30` | `#FF8C1A` | 62234425, dunkel |
| **Lena** | Orange, läuft | `#EAB892` | `#FF8C1A` | 451220849, rosa |

Hose bei allen `#2B3350` (Mika in den Szenenbildern `#3F5F9A`), Schuhe weiß.

### Haltungen

![Sieben Haltungen](bilder/haltungen.jpg)

Von links: `stehen`, `rennen`, `rennen2`, `greifen`, `sliden`, `klettern`, `jubeln`. Die Zahlen sind Grad um die x-Achse. Plus heißt bei Schulter und Hüfte nach vorn, bei `Root` minus nach vorn geneigt.

| Haltung | Root | Schulter L / R | Ellbogen L / R | Hüfte L / R | Knie L / R | Hals |
|---|---|---|---|---|---|---|
| `stehen` | 0 | 4 / 4 | 0 / 0 | 0 / 0 | 0 / 0 | 0 |
| `rennen` | −14 | 72 / −62 | 70 / 75 | −32 / 68 | −62 / −58 | 10 |
| `rennen2` | −14 | −62 / 72 | 75 / 70 | 68 / −32 | −58 / −62 | 8, dazu 28 zur Seite |
| `greifen` | −20 | −58 / 98 | 70 / 6 | 72 / −36 | −52 / −50 | 16 |
| `sliden` | 52 | −48 / 62 | 0 / 20 | 42 / 18 | −78 / 0 | −22 |
| `klettern` | 0 | 128 / 172 | 30 / 0 | 74 / 12 | −82 / −26 | 22 |
| `jubeln` | 0 | 170 / 165 | 15 / 20 | 0 / 0 | 0 / 0 | 0 |

`rennen` und `rennen2` sind die zwei Hälften des Laufschritts. Kleine seitliche Drehungen der Schultern stehen in `skripte/blender/roblox.py` unter `HALTUNG`.

## 2. Die Arme in der Ego-Sicht

![Ein Arm als ein Stück](bilder/arm.jpg)

| Maß | Wert |
|---|---|
| Querschnitt | 0,62 × 0,62 Studs, Kanten mit 0,05 gerundet |
| Haut | die ersten 1,7 Studs ab der Handspitze |
| Ärmel | danach 5 Studs in der Farbe des Oberteils, gleiche Dicke |
| Anfang | an der Schulter hinter der Kamera: x ±1,15, y −1,25, z 0,9 |

Punkte im Kamerabild: x rechts, y oben, z minus ist vorn.

| Situation | Linke Hand | Rechte Hand |
|---|---|---|
| **Laufen und greifen** | −0,95 / −1,0 / −1,15 | 0,62 / −0,5 / −1,9, streckt sich zum Läufer |
| **Sliden** | liegt am Boden, gelbe Funken | 0,9 / −0,55 / −1,7 |
| **Festhalten** | liegt an der Wand und zieht beim Laufen mit | 1,0 / −1,15 / −1,3 |
| **Klettern** | greift tiefer an die Wand | greift höher, dann abwechselnd |

## 3. Die Spielelemente

Alle Maße in Studs, Breite × Höhe × Tiefe. Die Figur daneben zeigt die Größe.

![Bauteile, Teil 1](bilder/bauteile-1.jpg)

![Bauteile, Teil 2](bilder/bauteile-2.jpg)

| Element | Wofür | Aufbau und Maße |
|---|---|---|
| **Noppenkiste** | Hindernis, Orientierung | Würfel mit 4 bis 10 Studs Kante, Noppen auf allen Seiten, weißer Rahmen 0,7 dick an allen 12 Kanten |
| **Mauer** | drüberspringen | 11–13 × 6 × 1,4, weiß, blaue Pfosten an den Enden |
| **Slide-Tor** | nur im Slide drunter durch | Block 9 × 6,3 × 2, unten 3,6 frei, leuchtende Kante in Cyan |
| **Kletterwand** | Leertaste ×2: hochlaufen | 10–14 × 14 × 3, lila, oben gelbe Kante 0,9 hoch, 3 gelbe Pfeile auf beiden Seiten |
| **Rutsche** | runtersliden | glatter Keil 7 × 8,5 × 14,5 in Cyan, weiße Wangen, 3 weiße Pfeile, **keine** Noppen |
| **Tunnel** | Slide durch einen Block | 7 breit, 22 lang, 3,9 frei, Eingang leuchtet in Cyan |
| **Fass** | kleines Hindernis | 3,2 hoch, 2,4 dick, rot mit weißem Ring |
| **Balkon** | Startplatz | 36 × 9 × 16, zwei Rampen, durchsichtiges Leuchtschild |
| **Schild** | Deko | Tafel 22–34 × 11–14, grüner Rahmen |
| **Tribüne** | Deko | Wand 14 hoch mit Lichtband, Stufen, einfache Block-Zuschauer |

Dazu kommen Traverse (weißes Fachwerk über der Arena), Dach, Palmen und bunte Hochhäuser im Hintergrund. Die ganze Arena ist ein Achteck, von Wand zu Wand 156 Studs.

### Farben

![Farben](bilder/farben.jpg)

| Name | Hex | Bedeutung |
|---|---|---|
| **Slide-Cyan** | `#04AFEC` | drunter durch oder runter sliden |
| **Kletter-Gelb** | `#F5CD30` | Kante und Pfeile: hier hoch |
| **Kletter-Lila** | `#8A6FF0` | Fläche der Kletterwand |
| **Fänger-Blau** | `#22B4F5` | Team, das fängt |
| **Läufer-Orange** | `#FF8C1A` | Team, das wegläuft |
| **Gefahr-Rot** | `#E8372B` | Fässer, letzte 10 Sekunden |
| **Kisten-Pink** | `#FF66CC` | auffällige Kisten |
| **Kisten-Weiß** | `#E4E9FB` | ruhige Kisten |
| **Rahmen-Weiß** | `#F2F3F3` | Kanten, Linien, Pfosten |
| **Boden** | `#8C9CD0` | Hauptboden |
| **Insel** | `#C3CEF0` | leicht erhöhte Flächen |
| **Wand** | `#8FA3DD` | Außenwand, Balkone |
| **Dunkelblock** | `#4D5A96` | große ruhige Blöcke |
| **Dachblau** | `#33406E` | Stadiondach |
| **Gras-Grün** | `#4BB84A` | Palmen, Umgebung |
| **Knopf-Grün** | `#2EC466` | nur der wichtigste Knopf |

60 % ruhiges Blaugrau, 30 % Weiß und Dunkelblau, 10 % knallig. Zwischen zwei knalligen Farben liegt immer ein weißer Rahmen.

### Icons

![Icons](bilder/icons.jpg)

Von links oben: Fangen, Sprint, Slide, Sprung, Hochlaufen, Münze, Avatar, Aufgaben, Optionen, Siege, Zeit, gesperrt. Alle 3D aus Blender: dicke, runde Formen, glänzendes Plastik, gleicher Winkel. Das Fang-Icon ist ein **Block-Arm**, keine Hand mit Fingern.

## 4. Die Beispielbilder

### Startbildschirm
![Startbildschirm](bilder/1-start.jpg)
Zwei Fänger in Blau jagen Jonas in Orange direkt auf die Kamera zu. Unten Auswahl und großer grüner Knopf, links das Logo.

### Lobby mit drei Toren
![Lobby mit drei Toren](bilder/9-lobby.jpg)
Die erste Idee vom Anfang, jetzt mit echten Roblox-Figuren und Noppen. Man läuft in ein Tor und wählt damit den Modus: Cyan 1 gegen 1, Pink 2 gegen 2, Orange 3 gegen 3. Die Felder am Boden zeigen die Plätze, Pfeilspuren führen hin. **Stand: nur ein Bild, noch nicht im Spiel gebaut.**

### Die Map von oben
![Map von oben](bilder/2-map.jpg)

### Laufen
![Laufen](bilder/3-laufen.jpg)
Hinweis: In der jetzigen Map steht links zusätzlich eine lange pinke Wand, wie im Bild „Festhalten“.

### Sliden
![Sliden](bilder/4-sliden.jpg)

### Festhalten an der Wand
![Festhalten](bilder/5-festhalten.jpg)

### Klettern
![Klettern](bilder/6-klettern.jpg)

### Blick nach unten
![Blick nach unten](bilder/7-blick-nach-unten.jpg)
Auch hier sieht man keine Füße und kein Ende der Arme.

### Logo
![Logo](bilder/logo.jpg)
TAG in Blau, OR klein in Gelb, RUN in Orange. Helle Noppen auf den Buchstaben, dunkelblauer Rand `#1B2140`.

## 5. So sind die Bilder entstanden

Kein Bild kommt aus einem KI-Bildgenerator. Jedes ist eine echte 3D-Szene, die ein Python-Skript in Blender aufbaut. Darüber liegt eine Oberfläche aus HTML.

![Von grauen Blöcken bis zum fertigen Bild](bilder/schritte.jpg)

| Schritt | Was passiert | Datei |
|---|---|---|
| **1. Bauen** | Die Map ist eine Liste von Blöcken mit Ort, Größe, Drehung und Farbe. Dieselbe Liste wird auch in Roblox benutzt. | `arena.mjs` → `teile.json` |
| **2. Farbe** | Jeder Block bekommt Plastik in seiner Farbe. | `werk.py`, Funktion `mat` |
| **3. Noppen, Licht, Himmel** | Noppen als Textur, Sonne schräg, Roblox-Himmel rundherum. | `roblox.py`: `stein`, `rbx_himmel` |
| **4. Figuren und Arme** | R15-Figuren in eine Haltung bringen, Arme an die Kamera hängen. Dann rendern. | `roblox.py`: `r15`, `arme` |
| **5. Oberfläche** | HTML-Seite über das Bild legen und mit dem Browser (Playwright) fotografieren. | Ordner `skripte/ui` |

### Technische Werte

| Thema | Wert |
|---|---|
| Programm | Blender als Python-Paket `bpy`, Renderer Cycles auf der CPU, Rauschfilter an |
| Bildgröße | 1600 × 900 |
| Farbausgabe | `Standard`, nicht Filmic oder AgX, sonst werden die Farben blass |
| Plastik | Rauheit 0,5, dünner Klarlack 0,05 |
| Noppen | Rauheit 0,42, Klarlack 0,08, ein Bild zeigt 2 × 2 Studs |
| Leuchtkanten | Leuchtstärke 1,0 in der eigenen Farbe |
| Sonne | Drehung 40° / 16° / 22°, Stärke 3,3, Farbe `#FFF4E0`, Winkel 0,03 |
| Himmel | Stärke 1,25 |
| Achsen | Roblox (x, y, z) wird in Blender zu (x, −z, y) |

**Die gedehnte Sicht:** Das Spiel zieht das Bild in die Breite, Faktor 0,8. In Blender: senkrechtes Sichtfeld wie in der Tabelle einstellen, dann `pixel_aspect_y = 1 / 0,8`.

### Kameras zum Nachstellen

Orte in Roblox-Koordinaten, y ist oben.

| Bild | Kamera steht bei | schaut auf | Sichtfeld | Neigung | Dehnung |
|---|---|---|---|---|---|
| Start | 0,4 / 2,4 / 52,5 | −1,2 / 5,0 / 30 | 46° | 0° | keine |
| Map | 6 / 62 / 92 | −1 / 0 / 2 | 47° | 0° | keine |
| Laufen | −1 / 4,6 / 41 | 2,8 / 3,6 / 22 | 102° | −1,5° | 0,8 |
| Sliden | 13,3 / 2,0 / 11,6 | 13,9 / 2,7 / 0 | 108° | 7° | 0,8 |
| Festhalten | −8 / 4,6 / 36,6 | −2,2 / 4,4 / 25 | 102° | −3° | 0,8 |
| Klettern | 17,8 / 8,2 / −46,6 | 18,3 / 12,6 / −51,6 | 96° | 2° | 0,8 |
| Nach unten | −4 / 4,6 / 45 | −3,4 / 0 / 42,2 | 86° | 0° | 0,8 |
| Lobby (eigene Szene) | 0 / 7 / 18 | 0 / 6,4 / −16 | 50° | 0° | keine |

**Figuren im Startbild** (x / z, Drehung): Du −3,7 / 36,6, 196°, `greifen`. Mika −10,5 / 31, 200°, `rennen2`. Jonas 3,6 / 40,5, 172°, `rennen`. Bei 180° schaut eine Figur zur Kamera.

**Oberfläche:** dunkle Tafeln `#121215` mit 18 % Durchsicht und 12 px Ecken. Knopf-Grün `#2EC466` nur für den wichtigsten Knopf. Die gerade benutzte Taste ist weiß. Gefangene Spieler sind grau.

## 6. Selbst nachbauen

**Du brauchst:** Python mit `bpy`, `numpy` und `Pillow`, dazu Node.js mit Playwright.

**Original-Teile von Roblox** liegen absichtlich nicht bei, weil sie Roblox oder den Erstellern gehören. Die Skripte erwarten sie in einem Ordner, der in der Variable `RBX` steht:

| Datei | Woher |
|---|---|
| `content-avatar/heads/head.mesh`, `content-textures2/face.png`, `content-textures3/` | Inhaltsordner von Roblox Studio |
| `r15.json` und `mesh/` | macht `rig_lesen.py` aus einem R15-Gerüst und den Frisuren mit den IDs aus Kapitel 1 |
| `himmel.png`, `noppe.png` | macht `himmel_bauen.py`. Eigene freie Noppen liegen in `skripte/textur/` |

**Befehle**, im Ordner `skripte`:

```bash
node blender/teile_export.mjs teile.json
```

```bash
RBX=/pfad/zu/rbx python blender/szene.py laufen teile.json schrift.ttf laufen.png 1600 900 32
```

```bash
RBX=/pfad/zu/rbx python blender/lobby_noppen.py schrift.ttf lobby.png 1600 900 24
```

Für `schrift.ttf` geht jede fette Schrift. Statt `laufen` gehen auch `start`, `map`, `sliden`, `festhalten`, `klettern` und `unten`. Ein Bild dauerte bei uns auf 4 Prozessorkernen etwa ein bis zwei Minuten.

**Ohne Blender:** Eine KI, die nur Bilder erzeugt, bekommt die Bilder aus `bilder/` und `hintergrund/` als Vorlage. In `hintergrund/` liegen sie ohne Oberfläche.

**In Roblox:** Figuren mit `Players:CreateHumanoidModelFromDescriptionAsync` erzeugen und die Frisur-IDs bei `HairAccessory` eintragen. Noppen als `Texture` mit `rbxassetid://18878365966` und `StudsPerTile = 4`. Himmel, Netze und Gesicht sind dort schon vorhanden.

## 7. Fertig ist es erst, wenn …

- [ ] nur echte R15-Figuren zu sehen sind
- [ ] nirgends Finger, Daumen oder Manschetten zu sehen sind
- [ ] Blau fängt und Orange läuft
- [ ] Cyan nur sliden und Gelb nur klettern heißt. Einzige Ausnahme sind die Tore der Lobby, dort ist Farbe = Modus
- [ ] große Flächen Noppen haben, Rutschen aber glatt sind
- [ ] kein Armende und keine Füße in der Ego-Sicht zu sehen sind
- [ ] keine schwarzen Flecken an Kanten sind (dann liegen zwei Flächen genau aufeinander)
- [ ] das Bild hell, sauber und bunt wirkt

## 8. Stand

| Teil | Stand |
|---|---|
| Arena, Startbildschirm, Bewegungen, Arme | im Spiel gebaut, in Roblox Studio noch nicht getestet |
| Lobby mit drei Toren | nur als Bild |
| Bilder in diesem Dokument | Entwürfe aus Blender, keine Aufnahmen aus Roblox |

## 9. Was in den Ordnern liegt

| Ordner | Inhalt |
|---|---|
| `bilder/` | alle Bilder aus diesem Dokument |
| `hintergrund/` | die Szenen ohne Oberfläche, als Vorlage |
| `skripte/` | Python-Skripte, Map-Daten, Noppen-Textur, HTML-Oberfläche |
