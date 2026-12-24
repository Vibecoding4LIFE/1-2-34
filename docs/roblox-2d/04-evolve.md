# Evolve: gültiger Stand

Dieses Dokument beschreibt, was im spielbaren Browser-Prototyp steckt und wie daraus das Roblox-Spiel wird. Bei Widersprüchen gilt es vor den Dokumenten 02 und 03.

- Prototyp: `prototypes/evolve/evolve.html`
- Bilder und Werte für Roblox: `prototypes/evolve/roblox/`

## Aussehen

Die Tiere stehen im Mittelpunkt, der Hintergrund bleibt ruhig.

- **Tiere:** rund und pummelig, von oben gesehen. Glatte Farbflächen mit drei bis vier Tönen, große schwarze Augen mit Glanzpunkt, eine Außenlinie in der dunklen Tierfarbe. Jedes Tier hat ein oder zwei klare Merkmale, zum Beispiel Schere, Ringelschwanz oder Hörner. Keine einzelnen Haare oder Schuppen.
- **Pflanzen und Felsen:** drei bis vier Flächen, gedämpfte Farben, feine Linie.
- **Boden:** Muster auf 30 % abgeschwächt, wenig Glitzern auf dem Wasser.

Die Malweise ist an mope.io angelehnt. Alle Figuren sind trotzdem selbst entworfen und gezeichnet, nichts ist kopiert oder nachgezeichnet. So kann das Spiel ohne Ärger auf Roblox stehen.

![Alle 16 Tiere](vorschau/evolve-0-tiere.jpg)

## Die 16 Tiere

| Welt | Stufe | Tier | Lebt | Fähigkeit |
|---|---|---|---|---|
| Mangrove | 1 | Winkerkrabbe | Land und Wasser | **Winken** (6 s): Schwingt die große Schere. Wer davorsteht, läuft kurz falsch herum. |
| Mangrove | 2 | Schlammspringer | Land und Wasser | **Hüpfer** (4 s): Weiter Sprung über Tiere und Steine. |
| Mangrove | 3 | Fischotter | Land und Wasser | **Rolle** (5 s): Schnelle Rolle. Dabei trifft dich niemand. |
| Mangrove | 4 | Nebelparder | Land | **Ansprung** (8 s): Springt vor und hält das erste Ziel fest. |
| Klippen | 1 | Felseidechse | Land | **Schwanz abwerfen** (9 s): Lässt den Schwanz zurück und wird kurz unsichtbar. |
| Klippen | 2 | Papageitaucher | Land und Luft | **Sturzflug** (6 s): Schießt nach vorn und trifft mit dem Schnabel. |
| Klippen | 3 | Luchs | Land | **Lauern** (9 s): Fast unsichtbar für 4 Sekunden. Erster Biss doppelt so stark. |
| Klippen | 4 | Steinbock | Land | **Kopfstoß** (6 s): Rammt mit den Hörnern und stößt weit weg. |
| Riff | 1 | Putzergarnele | Wasser | **Putzen** (9 s): Heilt dich. Jäger lassen dich 4 Sekunden in Ruhe. |
| Riff | 2 | Drückerfisch | Wasser | **Verkeilen** (8 s): Stellt die Stacheln auf. Kaum Schaden für 2,5 Sekunden. |
| Riff | 3 | Muräne | Wasser | **Hinterhalt** (5 s): Blitzschneller Biss geradeaus. |
| Riff | 4 | Manta | Wasser | **Wendeschlag** (7 s): Dreht sich und stößt alles ringsum weg. |
| Salzpfanne | 1 | Springmaus | Land | **Hakenschlag** (3,5 s): Blitzschnelle Wende zum Zeiger. |
| Salzpfanne | 2 | Löffler | Land und Luft | **Seihen** (6 s): Zieht alles Futter vor dir heran. |
| Salzpfanne | 3 | Karakal | Land | **Hochsprung** (6 s): Hoher Sprung. Die Landung trifft alles darunter. |
| Salzpfanne | 4 | Oryx | Land | **Hornfront** (8 s): Senkt die Hörner. Wer dich beißt, verletzt sich. |

| Stufe | Länge | Leben | Biss | Tempo | Punkte nötig |
|---|---|---|---|---|---|
| 1 | 66 | 60 | 26 | 196 | 0 |
| 2 | 92 | 95 | 38 | 190 | 150 |
| 3 | 122 | 145 | 56 | 184 | 600 |
| 4 | 160 | 220 | 82 | 176 | 1.700 |

Rennen macht 1,75-mal so schnell und kostet Puste. Nach Stufe 4 folgen acht Alpha-Stufen zu je 700 Punkten: etwas größer, etwas mehr Leben.

## Regeln

- **Beute:** Tiere mit niedrigerer Stufe. Gelber Rand und gelber Punkt.
- **Gefahr:** Tiere mit höherer Stufe. Roter Rand und rotes Dreieck.
- **Gleiche Stufe:** Duell mit etwa halbem Schaden.
- **Schwanz:** Auch ein kleines Tier kann ein großes am Schwanz erwischen. Das kostet das große 12 % Leben und bringt dem kleinen Puste und Punkte.
- **Trefferkreise:** Der Kopf beißt, der Körper steckt ein, der Schwanz ist die Schwachstelle. Die Kreise folgen der gezeichneten Form.
- **Verstecken:** In Farn, Schilf, Heide und Korallen sehen dich andere nicht, solange du nicht kämpfst. Stufe 4 ist dafür zu groß.
- **Entwickeln:** Bei genug Punkten wählst du eines von vier Tieren. Ein Tier aus einer anderen Welt bringt dich dorthin.
- **Erwischt:** Du startest eine Stufe tiefer und behältst höchstens die Hälfte der Punkte.

## Welt, Ebbe und Flut

Vier Welten und in der Mitte die Quelle mit besonders gutem Futter.

| Welt | Bild | Merkmal |
|---|---|---|
| Mangrove | ![Mangrove](vorschau/evolve-1-mangrove.jpg) | Dichte Kronen. Über dir werden sie durchsichtig. |
| Klippen | ![Klippen](vorschau/evolve-2-klippen.jpg) | Felsen als Deckung, Heide als Versteck. |
| Riff | ![Riff](vorschau/evolve-3-riff.jpg) | Die Lagune bleibt auch bei Ebbe voll Wasser. |
| Salzpfanne | ![Salzpfanne](vorschau/evolve-4-salz.jpg) | Weit und offen, kaum Deckung. |
| Watt bei Ebbe | ![Watt](vorschau/evolve-5-watt.jpg) | Der Meeresboden verbindet alle Welten, nur Rinnen bleiben. |

Flut und Ebbe dauern im Prototyp je 75 Sekunden, der Wechsel 14 Sekunden. Das ist absichtlich kurz, damit man beides schnell testen kann. Für das fertige Spiel sind 4 Minuten geplant.

Landtiere schwimmen langsam und verlieren in tiefem Wasser nach 9 Sekunden Leben. Wassertiere verlieren an Land nach 9 Sekunden Leben. Winkerkrabbe, Schlammspringer und Fischotter können beides, Vögel fliegen darüber.

## HUD

Maße in Pixeln bei großem Bildschirm. Schrift: Kanit, in Roblox als `Enum.Font.Kanit` vorhanden.

| Teil | Platz | Größe |
|---|---|---|
| Tierfeld mit Porträt, Leben, Puste, Punkten | unten Mitte, Abstand 14 | 424 breit, Porträt 84 × 84 |
| Fähigkeit mit Abklingring | rechts neben dem Tierfeld | 86 rund |
| Gezeiten mit Wasserglas und Restzeit | oben Mitte, Abstand 12 | 226 breit |
| Karte mit echtem Wasserstand | oben rechts | 172 breit |
| Rangliste | unter der Karte | 172 breit |
| Pause | oben links | 46 × 46 |

Auf dem Handy wandert das Tierfeld nach oben links. Links entsteht beim Berühren ein Steuerkreis, rechts liegen „Rennen“ und die Fähigkeit.

## Weg nach Roblox

Fertig in `prototypes/evolve/roblox/`:

- 133 Bilder: Körper und bewegliche Teile aller Tiere in normal, rot und gelb, dazu Pflanzen, Futter, Böden und die Karte in sechs Wasserständen. Kein Bild ist größer als 1024 × 1024.
- `EvolveDaten.luau`: alle Werte, Gelenkpunkte, Trefferkreise und Bildmaße.
- `EvolveHoehe.luau`: die Höhenkarte. Server und Spieler rechnen damit aus, wo Wasser ist.

| Im Prototyp | In Roblox |
|---|---|
| Körper biegt sich in 26 schmalen Streifen | `ImageLabel` je Streifen mit `ImageRectOffset`; weniger Streifen bei fernen Tieren |
| Beine, Flügel, Flossen | eigene `ImageLabel` mit `Rotation` am Gelenkpunkt |
| Wasser aus einem Grafikprogramm | sechs Kartenbilder, die ineinander überblenden, dazu bewegtes Wasserlicht. Roblox erlaubt keine eigenen Grafikprogramme, deshalb wird das Wasser dort etwas einfacher. |
| Regeln im Browser | Server entscheidet über Leben, Punkte und Bisse; Spieler senden nur Richtung, Rennen und Fähigkeit |

Noch offen:

1. Bilder mit dem eigenen Roblox-Konto hochladen und die Nummern in `EvolveDaten.luau` eintragen.
2. Spiel in Roblox Studio aufbauen: Server, Zeichnung, HUD, Speichern.
3. Mit echten Spielern testen. Der Prototyp hat nur Computertiere.
4. Den Namen prüfen. „Evolve“ heißt schon ein Spiel von 2015.
