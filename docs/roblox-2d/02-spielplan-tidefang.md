> **Alter Stand.** Name, Papierlook und Tierliste gelten nicht mehr. Gültig ist [04-evolve.md](04-evolve.md). Die weiteren Tiere und Ideen hier bleiben als Vorrat für später.

# Spielplan: TIDEFANG (Arbeitstitel)

Ein eigenes 2D-Fressspiel für Roblox. Die Grundidee des Genres (klein anfangen, fressen, aufsteigen) kommt aus der [Analyse von mope.io](01-analyse-mope-io.md). Name, Tiere, Zeichenstil, Karte, Oberfläche und Skins sind neu. Alle Einzelheiten stehen im [Detailkatalog](03-detailkatalog-tidefang.md).

**Status: nur Plan. Es ist noch nichts gebaut.** Alle Zahlen sind Startwerte zum Testen.

## 1. Kurzfassung

- **Was:** Du bist ein Tier an einer Küste mit Ebbe und Flut. Friss dich in 12 Rängen nach oben.
- **Das Besondere:** Alle vier Minuten steigt oder fällt das Wasser. Aus Wegen wird Meer, aus Jägern werden Gejagte.
- **Aussehen:** Scherenschnitt aus Papier, komplett flach, von oben
- **Für wen:** Roblox-Spieler ab etwa 9 Jahren, zuerst fürs Handy gedacht
- **Runde:** 5 bis 20 Minuten pro Leben, Einstieg jederzeit
- **Server:** Start mit 30 Spielern, dazu 15 bis 20 Computertiere

### Was wir anders machen

| Thema | mope.io | TIDEFANG |
|---|---|---|
| Karte | feste Lebensräume | Karte wechselt mit Ebbe und Flut |
| Ränge | 17, spätes Spiel zäh | 12, Ziel ist Rang 12 in etwa 45 Minuten |
| Tiere | 93 spielbare | 48, zum Start nur 16 |
| Körper | immer ein Kreis | echte Tierformen aus wenigen Kreisen |
| Vorrat | Wasser, Lava, Energie, Luft | nur **Puste** für Sprint, Fähigkeit und Tauchen |
| Warnfarbe | Rot und Grün | Koralle, Ocker und Creme plus Symbol |
| Aufstieg | Tier wählen | Tier wählen **und** eine von drei Fährten |
| Endspiel | Drachen, 1v1 | Mondbrunnen: Titanen kämpfen um die Mitte |

## 2. Vorschaubilder

Fünf Entwürfe, in Blender als flache 2D-Formen erstellt. Sie zeigen die Richtung, nicht das fertige Spiel.

**Startbildschirm**
![Startbildschirm](vorschau/01-startbildschirm.png)

**Spielszene mit HUD**
![Spielszene mit HUD](vorschau/02-spielszene-hud.png)

**Zehn Kreaturen**
![Kreaturen](vorschau/03-kreaturen.png)

**Trefferzonen**
![Trefferzonen](vorschau/04-trefferzonen.png)

**Karte bei Ebbe und Flut**
![Karte](vorschau/05-ebbe-flut-karte.png)

## 3. Spielablauf

1. Lebensraum wählen: Mangrove, Riff, Salzpfanne oder Klippen
2. Als Rang 1 starten, 5 Sekunden geschützt
3. Futter sammeln, Kleinere fressen, Größeren in die Schwachstelle zwicken
4. Rang erreicht: neues Tier wählen
5. Flut oder Ebbe kommt: Revier wechseln oder ausnutzen
6. Rang 12: Titan werden und den Mondbrunnen halten
7. Tod: kurze Erklärung, Neustart auf **etwa dem halben Rang** (abgerundet, aus Rang 9 wird Rang 4)

## 4. Regeln

### 4.1 Ränge

| Rang | XP ab | Rang | XP ab |
|---|---|---|---|
| 1 | 0 | 7 | 5.500 |
| 2 | 100 | 8 | 9.000 |
| 3 | 300 | 9 | 15.000 |
| 4 | 700 | 10 | 25.000 |
| 5 | 1.500 | 11 | 42.000 |
| 6 | 3.000 | 12 | 70.000 |

### 4.2 Wer frisst wen

Fressbar sind Tiere, die **1 bis 4 Ränge** unter dir stehen. Tiefer ist neutral, gleicher Rang auch (außer Rang 12).

| Zeichen | Farbe | Bedeutung |
|---|---|---|
| Dreieck | Koralle `#E2553A` | Gefahr |
| Kreis | Ocker `#EBA53A` | fressbar |
| Strich | Creme `#F6EBD2` | neutral |

### 4.3 Kampf

| Aktion | Wirkung |
|---|---|
| Biss (Kopf trifft Beute) | 34 Schaden auf Rang 1, plus 6 pro Rang, 0,8 s Pause |
| Zwicken (Kopf trifft Schwachstelle eines Jägers) | 8 % vom vollen Leben des Jägers, klaut 2 % XP, 4 s Pause pro Gegner |
| Wiederholtes Zwicken am selben Gegner | XP: 100 %, 40 %, 10 %, nach 45 s wieder voll |
| Leben | 100 auf Rang 1, plus 15 pro Rang |
| Heilung | 2 pro Sekunde, 6 s nach dem letzten Treffer |
| Sieg | 40 % der XP des Opfers, höchstens bis kurz vor den übernächsten Rang |

### 4.4 Puste

- 100 Punkte, füllt sich mit 8 pro Sekunde
- Sprint kostet 20, Fähigkeit 25 bis 40, Tauchen 12 pro Sekunde
- Im falschen Gelände füllt sie sich halb so schnell. Kein Verdursten, dafür bist du müde und langsam

### 4.5 Ebbe und Flut

| Phase | Dauer | Was passiert |
|---|---|---|
| Ebbe | 4:00 | Watt frei, dreifaches Futter, Landwege zur Mitte |
| Ankündigung | letzte 20 s | Wellen am Rand, Glocke, Leiste oben blinkt |
| Flut | 4:00 | Watt ist Wasser, Schwimmer kommen überall hin |

Das Wasser steigt über 20 Sekunden von außen nach innen. Wer an Land gehört, wird im Wasser langsamer, stirbt aber nicht sofort.

### 4.6 Drei Fährten

Ab Rang 4 wählst du beim Aufstieg eine Fährte. Sie gilt für dieses Leben und kann auf Rang 8 gewechselt werden.

| Fährte | Vorteil | Nachteil |
|---|---|---|
| Jäger | +15 % Bissschaden | -10 % Leben |
| Schleicher | Tauchen und Verstecken 30 % länger, leiser | -10 % Bissschaden |
| Panzer | +20 % Leben, Schwachstelle 25 % kleiner | -8 % Tempo |

### 4.7 Endspiel: Mondbrunnen

In der Mitte liegt der Mondbrunnen. Ein Titan, der darin steht, sammelt pro Sekunde Mondpunkte. Je länger er bleibt, desto weiter leuchtet er für alle sichtbar. Zwicken wirkt dort doppelt. So wird der Stärkste zum Ziel des ganzen Servers. Bei 300 Mondpunkten gibt es eine Krone für das Profil, dann beginnt es neu.

### 4.8 Verstecke

Schilf (bis Rang 6), Felsspalt (bis Rang 4), Gezeitentümpel (alle Taucher), Schiffswrack (bis Rang 9). Nach 12 Sekunden steigen Luftblasen auf, damit niemand ewig sitzt.

## 5. Trefferzonen

**Regel:** Der Server kennt nur Kreise. Das Bild darf überstehen, die Zone nicht.

| Bauform | Kopf | Körper | Schwachstelle | Beispiele |
|---|---|---|---|---|
| Kompakt | 1 × 0,36 | 1 × 0,52 | 1 × 0,36 | Luchs, Robbe, Dachs |
| Schlank | 1 × 0,36 | 2 × 0,43 | 1 × 0,34 | Otter, Hermelin, Eidechse |
| Breit | 1 × 0,40 | 1 × 0,55 und 2 × 0,36 | 1 × 0,36 | Manta, Krabbe, Vögel |
| Lang | 1 × 0,32 | 3 × 0,29 | 1 × 0,30 | Muräne, Schlangen |
| Titan | 1 × 0,40 | 1 × 0,78 | 1 × 0,40 | alle Rang-12-Wesen |

Einheit: halbe Grundlänge des Tieres. Größe = `1,0 + 0,28 × (Rang - 1)`, innerhalb eines Rangs bis +15 %.

**Reihenfolge der Prüfung, 20 Mal pro Sekunde**

1. Kopf gegen Schwachstelle (Zwicken)
2. Kopf gegen Körper oder Kopf (Biss, nur wenn fressbar)
3. Körper gegen Körper (wegschieben, der Größere schiebt stärker)
4. Körper gegen Gelände

**Fairness**

- Nur Treffer, bei denen der Kopf in Blickrichtung liegt (Winkel bis 70°)
- Kopf gegen Kopf: Der höhere Rang gewinnt, bei gleichem Rang prallen beide ab
- Der Server bestimmt jeden Treffer. Er schaut dabei höchstens 150 ms zurück, damit langsames Internet nicht bestraft wird
- Bei Schwanz und Geweih gilt: nur Optik
- Entwickleransicht zeigt alle Kreise im Spiel an (siehe Vorschaubild 4)

## 6. Tierkatalog

48 Tiere: 12 pro Lebensraum. **Fett** heißt: in der ersten spielbaren Version dabei.

### Mangrove

| Rang | Tier | Bauform | Fähigkeit |
|---|---|---|---|
| **1** | Wasserläufer | Breit | Gleiten: kurz über Wasser schießen |
| **2** | Winkerkrabbe | Breit | Winken: Gegner vorn 1 s verwirrt |
| **3** | Schlammspringer | Schlank | Hüpfer: Sprung über Hindernisse |
| **4** | Eisvogel | Breit | Stoßtauchen: gerader Sturz mit Schaden |
| 5 | Wasserspitzmaus | Kompakt | Giftbiss: langsamer Schaden |
| 6 | Nasenbär | Schlank | Wühlen: bringt Futter hervor |
| 7 | Fischotter | Schlank | Rolle: ausweichen, kurz unverwundbar |
| 8 | Fischkatze | Kompakt | Prankenhieb: Fläche vorn |
| 9 | Binturong | Kompakt | Duftspur: Gegner darin werden langsamer |
| 10 | Tapir | Kompakt | Durchbrechen: rammt durch Schilf |
| 11 | Nebelparder | Schlank | Ansprung: greift und hält 1,5 s |
| 12 | Moorhorn (Titan) | Titan | Sumpfgriff: Ranken ziehen im Umkreis |

### Riff

| Rang | Tier | Bauform | Fähigkeit |
|---|---|---|---|
| **1** | Ruderfußkrebs | Kompakt | Zucken: zwei schnelle Sprünge |
| **2** | Putzergarnele | Schlank | Putzen: heilt sich und einen Größeren |
| **3** | Seenadel | Lang | Tarnung im Seegras |
| **4** | Drückerfisch | Breit | Verkeilen: nicht verschiebbar, weniger Schaden |
| 5 | Fangschreckenkrebs | Schlank | Faustschlag: kurz, sehr stark |
| 6 | Muräne | Lang | Hinterhalt: Schnellbiss aus dem Versteck |
| 7 | Sepia | Kompakt | Farbwelle: lenkt ab und verdeckt |
| 8 | Zackenbarsch | Kompakt | Einsaugen: zieht Beute nach vorn |
| 9 | Manta | Breit | Wendeschlag: Druckwelle beim Drehen |
| 10 | Mondfisch | Breit | Kippen: wird zur Barriere |
| 11 | Narwal | Schlank | Lanzenstoß: lange gerade Linie |
| 12 | Riffglocke (Titan) | Titan | Dröhnen: Ringwelle, die Taucher hochholt |

### Salzpfanne

| Rang | Tier | Bauform | Fähigkeit |
|---|---|---|---|
| **1** | Salzkrebs | Kompakt | Eintrocknen: kurz unfressbar |
| **2** | Sandgrille | Kompakt | Weitsprung |
| **3** | Springmaus | Kompakt | Hakenschlag: sofortige Wende |
| **4** | Löffler | Breit | Seihen: sammelt Futter im Bogen |
| 5 | Dornschwanz | Schlank | Schwanzhieb nach hinten |
| 6 | Karakal | Kompakt | Hochsprung: holt Fliegende herunter |
| 7 | Oryx | Schlank | Hornfront: Angreifer von vorn verletzen sich |
| 8 | Honigdachs | Kompakt | Trotz: ignoriert Betäubung |
| 9 | Nandu | Breit | Zickzack: drei schnelle Sprints |
| 10 | Schabrackenhyäne | Kompakt | Nachsetzen: schneller bei verletzter Beute |
| 11 | Onager | Schlank | Auskeilen: starker Tritt nach hinten |
| 12 | Salzkoloss (Titan) | Titan | Kristallwall: baut eine Mauer aus Salz |

### Klippen

| Rang | Tier | Bauform | Fähigkeit |
|---|---|---|---|
| **1** | Marienkäfer | Kompakt | Kurzflug |
| **2** | Zaunkönig | Breit | Schmettern: stößt Kleine weg |
| **3** | Felseidechse | Schlank | Schwanz abwerfen: lenkt den Jäger ab |
| **4** | Papageitaucher | Breit | Schnabelfracht: trägt Futter, gibt Bonus |
| 5 | Hermelin | Schlank | Tanz: verlangsamt Zuschauer |
| 6 | Murmeltier | Kompakt | Warnpfiff: zeigt Jäger auf der Karte |
| 7 | Steinmarder | Schlank | Klettersprint über Felsen |
| 8 | Luchs | Kompakt | Lauern: erster Biss +50 % |
| 9 | Steinbock | Kompakt | Kopfstoß mit Rückstoß |
| 10 | Bartgeier | Breit | Knochenwurf auf einen Zielpunkt |
| 11 | Takin | Kompakt | Ansturm über lange Strecke |
| 12 | Sturmwidder (Titan) | Titan | Donnerhuf: drei Wellen nacheinander |

### Fähigkeiten aus 10 Bausteinen

Stoß, Greifen, Fläche vorn, Fläche hinten, Ring, Geschoss, Zielpunkt, Zone am Boden, Eigener Zustand, Barriere. Jede Fähigkeit ist ein Baustein plus Zahlen. So bleibt der Code klein und das Balancing in einer Tabelle.

### Computertiere

Wattwurm, Strandfloh, Einsiedlerkrebs (Futter), Möwe (klaut Futter), Seekuh (friedlich, gibt Deckung), Alte Schildkröte (selten, trägt Perlen).

## 7. Seltene Formen und Skins

**Seltene Formen** ändern nur Aussehen und Bewegungseffekt, nicht die Stärke. Die Chance steht offen im Spiel.

| Form | Chance beim Aufstieg |
|---|---|
| Hell | 1 zu 20 |
| Schatten | 1 zu 60 |
| Mondlicht | 1 zu 400 |

**Skin-Reihen zum Start** (je 4 Stück, 24 gesamt)

| Reihe | Idee | Beispiele |
|---|---|---|
| Papierarten | andere Papiermuster | Zeitungsotter, Karoluchs, Packpapier-Manta, Seidenpapier-Eisvogel |
| Strandgut | aus Fundstücken | Seilmuräne, Korkkrabbe, Segeltuch-Löffler, Bojen-Mondfisch |
| Küche | als Gebäck | Lebkuchen-Hermelin, Waffelkrabbe, Brezelmuräne, Mohn-Marienkäfer |
| Nachtfahrt | leuchtende Ränder | Laternen-Sepia, Neon-Nandu, Sternkarten-Manta, Leuchtturm-Luchs |
| Garten | Blätter und Blüten | Farnotter, Mohn-Oryx, Efeu-Moorhorn, Distel-Dornschwanz |
| Werkstatt | Schrauben und Holz | Zahnrad-Krebs, Hobel-Widder, Blech-Barsch, Schrauben-Seenadel |

Skins ändern nie Trefferzone, Rand oder Warnsymbol.

## 8. Karte

- Quadrat, 2.400 × 2.400 Studs, vier Inseln, Watt dazwischen, Mondbrunnen in der Mitte
- Das Riff ist Flachwasser rund um die Riffinsel und bleibt immer nass
- Laufzeit Rand zu Mitte: etwa 35 Sekunden auf Rang 5
- Höhere Ränge finden besseres Futter näher an der Mitte, Anfänger starten außen
- Startpunkt mindestens 80 Studs vom nächsten Jäger entfernt

| Futter | XP | ab Rang |
|---|---|---|
| Samen, Plankton | 4 | 1 |
| Beere, Algenblatt | 10 | 1 |
| Wattwurm (nur Ebbe) | 25 | 2 |
| Muschel | 60 | 4 |
| Tintenbeere | 120 | 6 |
| Krabbenkorb (3 Bisse) | 400 | 8 |
| Mondfrucht (nur am Brunnen) | 1.500 | 10 |

**Ereignisse** (alle 6 bis 10 Minuten): Springflut (Wasser steigt höher), Nebel (kurze Sicht), Fischschwarm (viel Futter zieht vorbei), Mondnacht (seltene Formen doppelt so häufig).

## 9. Aussehen

- **Stil:** ausgeschnittenes Papier. Creme-Rand, kurzer Schatten nach rechts unten, feine Schraffur im Boden
- **Tiere:** Draufsicht, Kopf vorn, runde weiße Augen, höchstens fünf Farben
- **Alles flach:** keine Verläufe, kein Glanz, keine 3D-Körper

| Farbe | Wert | Einsatz |
|---|---|---|
| Tinte | `#1C2F3F` | Text, Schatten |
| Creme | `#F6EBD2` | Rand, Flächen der Oberfläche |
| Koralle | `#E2553A` | Gefahr, Hauptknopf, Leben |
| Ocker | `#EBA53A` | Beute, XP, Perlen |
| See | `#2F7C86` | Wasser, Nebenknöpfe |
| Moos | `#6E8240` | Mangrove |
| Watt | `#B88B5E` | Ebbefläche |
| Salz | `#E9DDD0` | Salzpfanne |
| Heide | `#8D6A86` | Klippen |

**Schrift:** in den Bildern Lilita One (Titel) und Nunito Sans (Text). Ob beide in Roblox verfügbar sind, prüfen wir beim Bau. Ersatz: Fredoka und Nunito.

**Bewegung:** Watscheln aus zwei Teilen (Körper und Schwanz schwingen versetzt), Biss als kurzer Vorstoß, Treffer als Papierknick, Tod als Papierschnipsel.

**Ton:** Papierrascheln, Holz, Wasser, Glocke zur Flut. Eigene Musik mit Marimba und Kontrabass, bei Flut kommt eine tiefere Stimme dazu.

## 10. Oberfläche

### Startbildschirm

Karte läuft live im Hintergrund. In der Mitte vier Lebensräume und ein großer Knopf **Los geht's**. Darunter Sammlung, Aussehen, Aufträge. Oben rechts Perlen, unten rechts Einstellungen, unten links der Stand der Flut. Kein Changelog-Text, keine Werbung.

### HUD

| Ort | Inhalt | Warum dort |
|---|---|---|
| Um das Tier | Bogen links Leben, Bogen rechts Puste | Augen bleiben beim Tier |
| Oben Mitte | Flut-Leiste | wichtigster Zeitgeber |
| Oben links | Bestenliste, **unter** den Roblox-Knöpfen | Roblox belegt die Ecke |
| Oben rechts | runde Karte | freie Ecke |
| Unten Mitte | Rang und XP | kurz ablesen |
| Unten links | Joystick (nur Handy) | linker Daumen |
| Unten rechts | Fähigkeit groß, Sprint und Tauchen klein | rechter Daumen |

### Weitere Bildschirme

| Bildschirm | Inhalt |
|---|---|
| Aufstieg | 3 bis 4 Karten unten im Bild, Tier läuft weiter, 12 s Zeit, dann Wahl im eigenen Lebensraum |
| Tod | „Der Luchs hat dich von hinten erwischt“, Zeit, höchster Rang, Startrang, **Nochmal** |
| Sammlung | alle 48 Tiere, gesehen oder gespielt, seltene Formen, Fähigkeit |
| Aussehen | Skins nach Tier, Vorschau in Bewegung, klarer Preis |
| Aufträge | 3 täglich, 3 wöchentlich |
| Einstellungen | Ton, Qualität, Farbmodus, Joystick fest oder frei, Links- oder Rechtshänder, Bewegung verringern |
| Einstieg | keine Textwand: 4 Hinweise beim ersten Spielen (laufen, fressen, Gefahr, zwicken) |

### Steuerung

| Aktion | PC | Handy | Gamepad |
|---|---|---|---|
| Laufen | Maus oder WASD | Joystick | linker Stick |
| Sprint | Linksklick, Leertaste | Knopf | A |
| Fähigkeit | Rechtsklick, E | Knopf | X |
| Tauchen, Verstecken | Q | Knopf | B |
| Aufstieg wählen | 1 bis 4 | Tippen | Steuerkreuz |

## 11. Umsetzung in Roblox

### 11.1 Wie wird es 2D?

| Weg | Vorteil | Nachteil |
|---|---|---|
| **A: flache Teile in der Welt, Kamera senkrecht von oben (Empfehlung)** | Kamera, Zoom, Partikel und Ebenen kommen von Roblox. Gut in Studio zu bearbeiten | Ebenen brauchen feste Höhen |
| B: alles als Bilder in der Oberfläche | echtes 2D | Kamera, Zoom und Ebenen selbst bauen, bei vielen Objekten langsamer |
| C: Pixel selbst zeichnen | volle Freiheit | zu teuer für Handys |

Bei Weg A steht die Kamera weit oben mit kleinem Blickwinkel (etwa 10°). Dadurch sieht man praktisch keine Perspektive. Der normale Roblox-Körper wird nicht benutzt.

**Ebenen von unten nach oben:** Wasser, Watt, Land, Bodendeko, Futter, getauchte Tiere, Tiere, Schilf und Dächer, Fliegende, Effekte.

### 11.2 Wer rechnet was?

| Server | Gerät des Spielers |
|---|---|
| Position, Tempo, Treffer, XP, Futter, Flut | Eingabe senden, Bilder, Animation, Ton |
| 20 Schritte pro Sekunde | flüssige Bilder dazwischen |
| schickt jedem nur, was er sehen kann | eigenes Tier sofort bewegen, dann sanft korrigieren |

- Das Gerät schickt nur Richtung und gedrückte Knöpfe, nie Treffer oder XP
- Getauchte und versteckte Gegner werden gar nicht erst gesendet, das verhindert Schummeln
- Raster mit 40 Studs großen Feldern für schnelle Trefferprüfung
- Positionen als kompakte Daten: etwa 10 Byte pro Tier, bei 40 sichtbaren Tieren 400 Byte, 15 Mal pro Sekunde. Das passt unter die 900 Byte, die Roblox für diese Art Nachricht nennt
- Speichern: Perlen, Sammlung, Skins, Aufträge. Mit Sitzungssperre, damit nichts doppelt gespeichert wird

### 11.3 Bausteine

```text
Server:  Runde, Flut, Bewegung, Treffer, Fähigkeiten, Futter, Computertiere, Speichern, Kauf
Gemeinsam: Tierdaten, Fähigkeitsdaten, Futterdaten, Kartendaten, Formeln
Gerät:   Kamera, Zeichnen, Animation, Eingabe, HUD, Menüs, Ton
```

### 11.4 Leistungsziele

- 60 Bilder pro Sekunde am PC, mindestens 30 auf einem älteren Handy
- Server-Schritt unter 8 ms bei 30 Spielern und 20 Computertieren
- Tierbilder höchstens 512 × 512, mehrere pro Bildbogen mit 1024 × 1024

## 12. Geld verdienen, fair

- **Perlen** verdient man nur beim Spielen, dazu direkte Skin-Käufe mit Robux
- Kein Vorteil im Kampf, keine Zufallskisten, keine künstliche Verknappung mit Countdown
- Ideen: Skin-Reihe als Paket, privater Server, Unterstützer-Abzeichen
- Preise legen wir erst nach dem Test fest

## 13. Bauplan

| Etappe | Inhalt | Fertig, wenn |
|---|---|---|
| 0 | Dieser Plan | du die offenen Fragen in Abschnitt 15 beantwortet hast |
| 1 | Kamera, 1 Tier, Joystick, Futter, 1 Insel | Laufen fühlt sich auf dem Handy gut an |
| 2 | Trefferzonen, Biss, Zwicken, Tod, 4 Ränge | zwei Spieler können fair kämpfen |
| 3 | Ebbe und Flut, 4 Lebensräume, 16 Tiere | ein Wechsel verändert das Spiel spürbar |
| 4 | HUD, Startbildschirm, Aufstieg, Einstieg | neue Spieler kommen ohne Hilfe auf Rang 3 |
| 5 | Ränge 5 bis 8, Fährten, Computertiere | 30 Minuten Spaß ohne Leerlauf |
| 6 | Ränge 9 bis 12, Mondbrunnen, Ereignisse | alle 48 Tiere drin |
| 7 | Sammlung, Skins, Aufträge, Speichern | Fortschritt bleibt nach Neustart |
| 8 | Belastungstest, Balancing, Veröffentlichung | Leistungsziele erreicht |

**Wichtigster Test:** Etappe 2. Wenn Biss und Zwicken keinen Spaß machen, ändern wir das, bevor mehr Tiere dazukommen.

## 14. Risiken

| Risiko | Gegenmittel |
|---|---|
| Verzögerung lässt Treffer unfair wirken | früh mit echtem Handynetz testen, 150 ms Rückblick |
| Leere Server | Computertiere füllen auf |
| Teams jagen Einzelne | gleiche Beute gibt kurz hintereinander weniger XP |
| Flut nervt statt zu überraschen | 20 s Warnung, Dauer im Test anpassen |
| 48 Tiere sind viel Arbeit | 16 zuerst, Rest nur, wenn das Spiel trägt |
| Zu nah am Vorbild | eigener Name, eigene Tiere, Bilder, Karte und Töne. Nichts aus mope.io übernehmen |

## 15. Offene Fragen

1. **Name:** Bleibt es bei TIDEFANG? Ob der Name auf Roblox frei ist, ist noch nicht geprüft.
2. **Stil:** Gefällt dir der Papier-Look?
3. **Umfang zuerst:** Mit 16 Tieren starten (Empfehlung) oder gleich mit allen 48?
4. **Sprache:** Deutsch und Englisch zum Start? Empfehlung: ja, weil die meisten Roblox-Spieler Englisch nutzen.

## 16. Quellen zu Roblox

- [UnreliableRemoteEvent](https://create.roblox.com/docs/reference/engine/classes/UnreliableRemoteEvent): 900 Byte pro Nachricht, etwa 500 Anfragen pro Sekunde und Gerät
- [EditableImage](https://developer.roblox.com/api-reference/class/EditableImage): höchstens 1024 × 1024. Für normale Uploads nennen Forenbeiträge dieselbe Grenze, das prüfen wir beim Bau
