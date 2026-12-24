> **Alter Stand.** Name, Papierlook und Tierliste gelten nicht mehr. Gültig ist [04-evolve.md](04-evolve.md). Die weiteren Tiere und Ideen hier bleiben als Vorrat für später.

# Detailkatalog: TIDEFANG

Die ausführliche Fassung zum [Spielplan](02-spielplan-tidefang.md). Hier steht jede Zahl, jeder Bildschirm und jedes Tier einzeln.

**Status: nur Plan, nichts gebaut.** Alle Werte sind Startwerte, die beim Testen angepasst werden. Längen und Reichweiten sind in Studs, der Maßeinheit von Roblox.

**Inhalt**

1. Eine Runde, Minute für Minute
2. Grundwerte
3. Kampf im Detail
4. Bewegung und Puste
5. Ebbe und Flut im Detail
6. Zustände
7. Alle 48 Tiere
8. Fährten
9. Computertiere
10. Karte und Orte
11. Futter
12. Mondbrunnen
13. Ereignisse
14. Kamera und Zeichnen
15. HUD mit Maßen
16. Alle Bildschirme
17. Einstieg für neue Spieler
18. Animationen und Effekte
19. Töne und Musik
20. Fortschritt, Aufträge, Erfolge
21. Skins
22. Technik
23. Testplan
24. Reihenfolge beim Bauen

## 1. Eine Runde, Minute für Minute

| Zeit | Was du erlebst |
|---|---|
| 0:00 | Du wählst die Mangrove und startest als Wasserläufer. 5 s geschützt, der Rand blinkt. |
| 0:20 | Du sammelst Samen. Ein Schlammspringer mit Koralle-Rand kommt, du gleitest weg. |
| 1:00 | Rang 2. Drei Karten unten im Bild, du nimmst die Winkerkrabbe. |
| 2:40 | Ebbe. Das Watt ist voller Wattwürmer, aber ohne Deckung. |
| 4:00 | Glocke, das Wasser kommt. Alle rennen zu den Inseln, Jäger warten schon am Rand. |
| 7:00 | Rang 5. Du zwickst einen Luchs, während er jemand anderen jagt, und bekommst 2 % seiner XP. |
| 12:00 | Ein Karakal erwischt dich. Der Todesbildschirm zeigt: „Von oben gesprungen“. Du startest auf dem halben Rang neu. |
| 40:00 | Rang 12. Als Titan gehst du zum Mondbrunnen, und der ganze Server sieht dich leuchten. |

## 2. Grundwerte

| Rang | XP ab | Zielzeit im Rang | nötige XP pro Minute | Leben | Biss | Tempo | Länge | Sichthöhe | Neustart auf |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 1,0 min | 100 | 100 | 34 | 36,0 | 4,0 | 44 | 1 |
| 2 | 100 | 1,5 min | 133 | 115 | 40 | 35,3 | 5,1 | 50 | 1 |
| 3 | 300 | 2,0 min | 200 | 130 | 46 | 34,6 | 6,2 | 56 | 1 |
| 4 | 700 | 2,5 min | 320 | 145 | 52 | 33,9 | 7,4 | 62 | 2 |
| 5 | 1.500 | 3,0 min | 500 | 160 | 58 | 33,2 | 8,5 | 68 | 2 |
| 6 | 3.000 | 3,5 min | 714 | 175 | 64 | 32,5 | 9,6 | 74 | 3 |
| 7 | 5.500 | 4,0 min | 875 | 190 | 70 | 31,8 | 10,7 | 80 | 3 |
| 8 | 9.000 | 4,5 min | 1333 | 205 | 76 | 31,1 | 11,8 | 86 | 4 |
| 9 | 15.000 | 5,0 min | 2000 | 220 | 82 | 30,4 | 13,0 | 92 | 4 |
| 10 | 25.000 | 6,0 min | 2833 | 235 | 88 | 29,7 | 14,1 | 98 | 5 |
| 11 | 42.000 | 8,0 min | 3500 | 250 | 94 | 29,0 | 15,2 | 104 | 5 |
| 12 | 70.000 | offen | - | 265 | 100 | 28,3 | 16,3 | 110 | 6 |

Zusammen dauert es im Plan etwa **41 Minuten** von Rang 1 bis Rang 12, wenn du nicht stirbst.

**Formeln**

```text
Leben       = 100 + 15 x (Rang - 1)
Biss        = 34 + 6 x (Rang - 1)
Tempo       = 36 - 0,7 x (Rang - 1)          Studs pro Sekunde
Halbe Länge = 2 x (1 + 0,28 x (Rang - 1))    Studs
Sichthöhe   = 44 + 6 x (Rang - 1)            Studs
Neustart    = halber Rang, abgerundet, mindestens 1
```

**Einfluss der Bauform**

| Bauform | Tempo | Leben |
|---|---|---|
| Kompakt | 100 % | 100 % |
| Schlank | 105 % | 95 % |
| Breit | 98 % | 95 % |
| Lang | 97 % | 95 % |
| Titan | 95 % | 115 % |

## 3. Kampf im Detail

### Wie viele Bisse braucht ein Jäger?

Gerechnet mit Grundleben, ohne Fährte und Bauform.

| Jäger | Biss | Beute 1 Rang tiefer | Beute 2 Rang tiefer | Beute 3 Rang tiefer | Beute 4 Rang tiefer |
|---|---|---|---|---|---|
| 2 | 40 | 3 Bisse | - | - | - |
| 3 | 46 | 3 Bisse | 3 Bisse | - | - |
| 4 | 52 | 3 Bisse | 3 Bisse | 2 Bisse | - |
| 5 | 58 | 3 Bisse | 3 Bisse | 2 Bisse | 2 Bisse |
| 6 | 64 | 3 Bisse | 3 Bisse | 3 Bisse | 2 Bisse |
| 7 | 70 | 3 Bisse | 3 Bisse | 3 Bisse | 2 Bisse |
| 8 | 76 | 3 Bisse | 3 Bisse | 3 Bisse | 2 Bisse |
| 9 | 82 | 3 Bisse | 3 Bisse | 3 Bisse | 2 Bisse |
| 10 | 88 | 3 Bisse | 3 Bisse | 3 Bisse | 2 Bisse |
| 11 | 94 | 3 Bisse | 3 Bisse | 3 Bisse | 3 Bisse |
| 12 | 100 | 3 Bisse | 3 Bisse | 3 Bisse | 3 Bisse |

Fast jeder Kampf dauert zwei bis drei Bisse. Bei 0,8 s Pause zwischen den Bissen hat die Beute also ein bis zwei Sekunden, um zu reagieren.

### Zwicken

- Trifft dein Kopf die Schwachstelle eines Jägers, verliert er **8 % seines vollen Lebens** und 2 % seiner XP. Die XP bekommst du.
- 13 Treffer besiegen jeden Jäger, egal wie groß. Zu dritt geht das in unter 20 Sekunden.
- Danach 4 s Pause gegen dasselbe Ziel und 0,5 s Tempobonus zum Entkommen
- Das Opfer dreht sich **nicht** automatisch um. Es sieht einen Pfeil in Richtung des Angreifers.
- Wiederholung am selben Ziel: 100 %, 40 %, 10 % XP. Nach 45 s Ruhe wieder voll

### Ablauf eines Bisses

| Zeit | Was passiert |
|---|---|
| 0 ms | Der Kopf berührt die Beute, der Server prüft Rang, Winkel und Schutz |
| 0 bis 80 ms | Kopf schnellt vor, kurzer Ton |
| 80 ms | Schaden, Beute blinkt creme, Rückstoß 3 Studs |
| bis 800 ms | Nächster Biss noch nicht möglich |

### Sonderfälle

| Fall | Regel |
|---|---|
| Zwei gleiche Ränge | schieben sich nur, außer auf Rang 12 |
| Zwei Titanen | dürfen sich nur in die Schwachstelle zwicken, 6 % Leben pro Treffer |
| Beute stirbt durch mehrere | wer den meisten Schaden gemacht hat, bekommt 70 % der XP, der Rest wird geteilt |
| Verbindung weg | Tier bleibt 8 s stehen, danach verschwindet es |
| Ziel taucht im selben Moment | der Biss zählt, wenn er vor dem Tauchen beim Server war |
| Geschützt nach Start oder Aufstieg | 5 s, endet sofort beim eigenen Angriff |
| Fünfmal dieselbe Beute in 5 Minuten | nur noch 20 % XP, gegen Absprachen |

### Was nach einem Tod liegen bleibt

Bis Rang 5: nichts. Ab Rang 6: Reste mit 10 % der XP, 20 Sekunden lang, für alle fressbar.

## 4. Bewegung und Puste

| Wert | Größe |
|---|---|
| Beschleunigung | volles Tempo nach 0,25 s |
| Drehen | Rang 1: 540 Grad pro Sekunde, Rang 12: 220 |
| Sprint | 1,7-faches Tempo für 0,5 s, danach 0,6 s Pause, 20 Puste |
| Puste | 100, plus 8 pro Sekunde, im falschen Gelände plus 4 |
| Puste leer | 1,5 s nur 80 % Tempo, dann normal |
| Tauchen | 12 Puste pro Sekunde, 85 % Tempo, nach einem Treffer 1,5 s gesperrt |
| Rückstoß | der Größere schiebt, höchstens 6 Studs |

**Gelände**

| Tierart | Land | Wasser | Watt bei Ebbe |
|---|---|---|---|
| Landtier | 100 % | 55 % | 90 % |
| Wassertier | 55 % | 100 % | 60 % |
| Beides | 92 % | 92 % | 100 % |
| Flieger | 100 % | 75 % | 90 % |

Schilf bremst alle ab Rang 7 auf 80 %. Felsen sind Hindernisse, außer für Kletterer. Salz halbiert die Puste-Erholung für Wassertiere.

## 5. Ebbe und Flut im Detail

Ein ganzer Kreislauf dauert acht Minuten.

| Zeit | Phase | Sichtbar | Regel |
|---|---|---|---|
| 0:00 bis 3:40 | Ebbe | braunes Watt, Pfützen, Wurmhäufchen | Watt zählt als Watt |
| 3:40 | Warnung | Glocke, Leiste pulsiert, Vögel fliegen auf | keine neuen Startpunkte im Watt |
| 3:40 bis 4:00 | Wasser steigt | Schaumkante wandert von außen nach innen | was hinter der Kante liegt, ist Wasser |
| 4:00 bis 7:40 | Flut | nur Inseln trocken | Watt zählt als Wasser |
| 7:40 bis 8:00 | Wasser fällt | Kante wandert nach außen | Wattfutter erscheint nach und nach |

**Gerechtigkeit**

- Wer an Land gehört und im Watt überrascht wird, behält 3 Sekunden lang 80 % Tempo
- Die Kante ist etwa 40 Studs pro Sekunde schnell. Weglaufen klappt knapp, Vorausplanen klappt immer
- Auf jeder Insel gibt es mindestens zwei Buchten, in die Schwimmer weit hineinkommen
- Bei Ebbe bleiben fünf Rinnen mit Wasser, damit Wassertiere nie eingesperrt sind

## 6. Zustände

| Zustand | Wirkung | Dauer | Zeichen am Tier |
|---|---|---|---|
| Betäubt | 40 % Tempo, keine Fähigkeit | bis 1,5 s | zwei kreisende Papiersterne |
| Festgehalten | keine Bewegung, Zwicken durch andere befreit | bis 1,5 s | Seil um den Körper |
| Verwirrt | Richtung verdreht | 1 s | Spirale |
| Vergiftet | Schaden über Zeit | 4 s | grüne Tropfen |
| Langsam | 60 bis 70 % Tempo | bis 5 s | Wellenlinie am Boden |
| Müde | 80 % Tempo | 1,5 s | hängender Kopf |
| Geschützt | kein Schaden, kein Angriff | 5 s | blinkender Rand |
| Getarnt | unsichtbar ab einer Körperlänge Abstand | je nach Tier | eigener Umriss gestrichelt |

**Schutz vor Dauerketten:** Nach Betäubt, Festgehalten oder Verwirrt bist du 3 Sekunden gegen alle drei immun.

## 7. Alle 48 Tiere

Leben und Tempo sind schon mit der Bauform verrechnet. Alle Trefferzonen sind Radien.

### Mangrove

#### 1. Wasserläufer

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 95 | 34 | 32 / 32 / 35 | 4,0 | beides |

- **Gleiten** (Stoß): Schießt geradeaus über Wasser, an Land nur halb so weit
- **Werte:** 25 Puste, 4 s Abklingzeit, kein Schaden, Reichweite 20, Dauer 0,4 s
- **Dagegen hilft:** Seitlich ausweichen, er kann nicht lenken
- **Immer aktiv:** Hinterlässt kaum Wellen, getauchte Jäger bemerken ihn später
- **Aussehen:** Dunkelbraun, sechs dünne Beine, ockerfarbener Rückenstrich
- **Trefferzonen (Breit):** Kopf 0,8, Körper 1,1 / 0,7 / 0,7, Schwachstelle 0,7

#### 2. Winkerkrabbe

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 109 | 40 | 32 / 32 / 35 | 5,1 | beides |

- **Winken** (Fläche vorn): Große Schere schwingt, Gegner davor laufen 1 s in die falsche Richtung
- **Werte:** 25 Puste, 7 s Abklingzeit, kein Schaden, Reichweite 8, Dauer 1,0 s
- **Dagegen hilft:** Von hinten kommen
- **Immer aktiv:** Läuft seitwärts so schnell wie vorwärts
- **Aussehen:** Pflaume, eine riesige ockerfarbene Schere, Stielaugen
- **Trefferzonen (Breit):** Kopf 1,0, Körper 1,4 / 0,9 / 0,9, Schwachstelle 0,9

#### 3. Schlammspringer

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 124 | 46 | 33 / 33 / 36 | 6,2 | beides |

- **Hüpfer** (Stoß): Springt über Tiere und niedrige Hindernisse
- **Werte:** 25 Puste, 5 s Abklingzeit, kein Schaden, Reichweite 19, Dauer 0,5 s
- **Dagegen hilft:** Landeplatz abpassen, 0,3 s wehrlos
- **Immer aktiv:** Auf Watt 10 % schneller
- **Aussehen:** Petrol, türkise Flossen, ockerfarbener Streifen
- **Trefferzonen (Schlank):** Kopf 1,1, Körper 1,3 / 1,3, Schwachstelle 1,1

#### 4. Eisvogel

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 138 | 52 | 33 / 25 / 30 | 7,4 | Flieger |

- **Stoßtauchen** (Zielpunkt): Kurzer Schatten am Boden, dann Sturz auf den Punkt
- **Werte:** 30 Puste, 8 s Abklingzeit, 42 Schaden, Reichweite 29, Dauer 0,6 s
- **Dagegen hilft:** Schatten sehen und wegsprinten
- **Immer aktiv:** Sieht getauchte Tiere bis Rang 4
- **Aussehen:** Türkisblau, Koralle am Bauch, langer Tintenschnabel
- **Trefferzonen (Breit):** Kopf 1,5, Körper 2,0 / 1,3 / 1,3, Schwachstelle 1,3

#### 5. Wasserspitzmaus

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 160 | 58 | 31 / 31 / 33 | 8,5 | beides |

- **Giftbiss** (Eigener Zustand): Nächster Biss vergiftet: Schaden verteilt über 4 s
- **Werte:** 30 Puste, 10 s Abklingzeit, 35 Schaden, Reichweite 8, Dauer 4,0 s
- **Dagegen hilft:** Abstand halten, bis das Leuchten am Maul endet
- **Immer aktiv:** Puste füllt sich 15 % schneller
- **Aussehen:** Schiefergrau, cremefarbener Bauchrand, spitze Nase
- **Trefferzonen (Kompakt):** Kopf 1,5, Körper 2,2, Schwachstelle 1,5

#### 6. Nasenbär

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 166 | 64 | 34 / 19 / 31 | 9,6 | Land |

- **Wühlen** (Zone am Boden): Gräbt drei Futterstücke aus, auf Watt fünf
- **Werte:** 30 Puste, 12 s Abklingzeit, kein Schaden, Reichweite 10, Dauer 1,5 s
- **Dagegen hilft:** Beim Graben angreifen, er steht still
- **Immer aktiv:** Findet Krabbenkörbe als Punkt auf der Karte
- **Aussehen:** Rotbraun, geringelter langer Schwanz, helle Schnauze
- **Trefferzonen (Schlank):** Kopf 1,7, Körper 2,1 / 2,1, Schwachstelle 1,6

#### 7. Fischotter

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 180 | 70 | 31 / 31 / 33 | 10,7 | beides |

- **Rolle** (Eigener Zustand): Rollt in Laufrichtung, dabei 0,35 s nicht zu treffen
- **Werte:** 30 Puste, 7 s Abklingzeit, kein Schaden, Reichweite 21, Dauer 0,5 s
- **Dagegen hilft:** Rolle abwarten, dann zubeißen
- **Immer aktiv:** Taucht 25 % länger
- **Aussehen:** Braun, helle Rückenfläche, Schnurrhaare, dicker Schwanz
- **Trefferzonen (Schlank):** Kopf 1,9, Körper 2,3 / 2,3, Schwachstelle 1,8

#### 8. Fischkatze

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 205 | 76 | 29 / 29 / 31 | 11,8 | beides |

- **Prankenhieb** (Fläche vorn): Halbkreis vor dem Kopf, schiebt Gegner weg
- **Werte:** 30 Puste, 6 s Abklingzeit, 68 Schaden, Reichweite 14, Dauer 0,2 s
- **Dagegen hilft:** Hinter ihr bleiben
- **Immer aktiv:** Im Wasser nur 5 % langsamer
- **Aussehen:** Olivgrau, Tintenflecken in Reihen, kurze Ohren
- **Trefferzonen (Kompakt):** Kopf 2,1, Körper 3,1, Schwachstelle 2,1

#### 9. Binturong

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 220 | 82 | 30 / 17 / 27 | 13,0 | Land |

- **Duftspur** (Zone am Boden): Zieht 2 s lang eine Spur, Gegner darin 30 % langsamer
- **Werte:** 35 Puste, 11 s Abklingzeit, kein Schaden, Reichweite 52, Dauer 5,0 s
- **Dagegen hilft:** Spur umgehen, sie ist deutlich sichtbar
- **Immer aktiv:** Klettert über Schilf ohne Tempoverlust
- **Aussehen:** Tintenschwarz, struppiger Rand, eingerollter Schwanz
- **Trefferzonen (Kompakt):** Kopf 2,3, Körper 3,4, Schwachstelle 2,3

#### 10. Tapir

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 235 | 88 | 27 / 27 / 30 | 14,1 | beides |

- **Durchbrechen** (Stoß): Rammt geradeaus, bricht durch Schilf und Salzwände
- **Werte:** 35 Puste, 9 s Abklingzeit, 62 Schaden, Reichweite 56, Dauer 0,8 s
- **Dagegen hilft:** Stein zwischen euch bringen, er prallt ab
- **Immer aktiv:** Wird 40 % weniger weggeschoben
- **Aussehen:** Vorn und hinten Tinte, Mitte creme, kurzer Rüssel
- **Trefferzonen (Kompakt):** Kopf 2,5, Körper 3,7, Schwachstelle 2,5

#### 11. Nebelparder

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 238 | 94 | 30 / 17 / 27 | 15,2 | Land |

- **Ansprung** (Greifen): Springt, hält das erste Ziel 1,5 s fest
- **Werte:** 40 Puste, 12 s Abklingzeit, 103 Schaden, Reichweite 38, Dauer 1,5 s
- **Dagegen hilft:** Verbündete zwicken ihn frei
- **Immer aktiv:** Leise: Schritte sind erst nah zu hören
- **Aussehen:** Sandfarben, große wolkige Flecken, sehr langer Schwanz
- **Trefferzonen (Schlank):** Kopf 2,7, Körper 3,3 / 3,3, Schwachstelle 2,6

#### 12. Moorhorn

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 305 | 100 | 25 / 25 / 27 | 16,3 | beides |

- **Sumpfgriff** (Ring): Ranken wachsen im Kreis und ziehen alles zur Mitte
- **Werte:** 40 Puste, 14 s Abklingzeit, 60 Schaden, Reichweite 49, Dauer 2,0 s
- **Dagegen hilft:** Sprint nach außen im ersten Moment
- **Immer aktiv:** Regt Pilze an: alle 20 s wächst Futter auf ihm, das Kleine klauen können
- **Aussehen:** Moosbedeckter dunkler Panzer, Geweih aus Treibholz, rote Pilze
- **Trefferzonen (Titan):** Kopf 3,3, Körper 6,4, Schwachstelle 3,3


### Riff

#### 1. Ruderfußkrebs

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 100 | 34 | 20 / 36 / 22 | 4,0 | Wasser |

- **Zucken** (Stoß): Zwei kurze Sprünge, Richtung dazwischen frei
- **Werte:** 25 Puste, 4 s Abklingzeit, kein Schaden, Reichweite 8, Dauer 0,2 s
- **Dagegen hilft:** Zweiten Sprung abwarten
- **Immer aktiv:** Für Tiere ab Rang 5 fast durchsichtig
- **Aussehen:** Hellblau, rote Augenpunkte, lange Fühler
- **Trefferzonen (Kompakt):** Kopf 0,7, Körper 1,0, Schwachstelle 0,7

#### 2. Putzergarnele

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 109 | 40 | 20 / 37 / 22 | 5,1 | Wasser |

- **Putzen** (Eigener Zustand): Heilt sich und ein berührtes größeres Tier um 15 % Leben
- **Werte:** 30 Puste, 10 s Abklingzeit, kein Schaden, Reichweite 5, Dauer 3,0 s
- **Dagegen hilft:** Beim Putzen steht sie still
- **Immer aktiv:** Geputzte Jäger sehen sie 10 s als neutral
- **Aussehen:** Koralle, breiter Cremestreifen, weiße Fühler
- **Trefferzonen (Schlank):** Kopf 0,9, Körper 1,1 / 1,1, Schwachstelle 0,9

#### 3. Seenadel

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 124 | 46 | 18 / 34 / 20 | 6,2 | Wasser |

- **Tarnung** (Eigener Zustand): Wird im Seegras unsichtbar, solange sie langsam bleibt
- **Werte:** 25 Puste, 9 s Abklingzeit, kein Schaden, Dauer 6,0 s
- **Dagegen hilft:** Seegras berühren, das Bild flackert
- **Immer aktiv:** Stillstehend füllt sich Puste doppelt
- **Aussehen:** Blattgrün, dünn wie ein Halm, röhrenförmige Schnauze
- **Trefferzonen (Lang):** Kopf 1,0, Körper 0,9 / 0,9 / 0,9, Schwachstelle 0,9

#### 4. Drückerfisch

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 138 | 52 | 18 / 33 / 20 | 7,4 | Wasser |

- **Verkeilen** (Barriere): Nicht verschiebbar, 60 % weniger Schaden
- **Werte:** 30 Puste, 10 s Abklingzeit, kein Schaden, Dauer 2,5 s
- **Dagegen hilft:** Warten, danach ist er müde
- **Immer aktiv:** Biss knackt Muscheln mit einem Treffer
- **Aussehen:** Ocker, blaue Gesichtslinien, eckige Flossen
- **Trefferzonen (Breit):** Kopf 1,5, Körper 2,0 / 1,3 / 1,3, Schwachstelle 1,3

#### 5. Fangschreckenkrebs

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 152 | 58 | 19 / 35 / 21 | 8,5 | Wasser |

- **Faustschlag** (Fläche vorn): Sehr kurzer, sehr starker Schlag
- **Werte:** 35 Puste, 8 s Abklingzeit, 75 Schaden, Reichweite 5, Dauer 0,1 s
- **Dagegen hilft:** Eine Körperlänge Abstand reicht
- **Immer aktiv:** Sieht getarnte Tiere bis Rang 6
- **Aussehen:** Bunt: Türkis, Koralle, Ocker, Keulenarme
- **Trefferzonen (Schlank):** Kopf 1,5, Körper 1,8 / 1,8, Schwachstelle 1,4

#### 6. Muräne

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 166 | 64 | 17 / 32 / 19 | 9,6 | Wasser |

- **Hinterhalt** (Stoß): Schnellbiss, nur aus Versteck oder nach 1 s Stillstand
- **Werte:** 30 Puste, 9 s Abklingzeit, 70 Schaden, Reichweite 29, Dauer 0,3 s
- **Dagegen hilft:** Felsspalten meiden
- **Immer aktiv:** Darf bis Rang 6 in jede Felsspalte
- **Aussehen:** Olivgelb, dunkle Punkte, Rückenflosse über die ganze Länge
- **Trefferzonen (Lang):** Kopf 1,5, Körper 1,4 / 1,4 / 1,4, Schwachstelle 1,4

#### 7. Sepia

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 190 | 70 | 17 / 32 / 19 | 10,7 | Wasser |

- **Farbwelle** (Ring): Muster pulsiert, Gegner sehen kurz drei Trugbilder
- **Werte:** 30 Puste, 10 s Abklingzeit, kein Schaden, Reichweite 21, Dauer 1,5 s
- **Dagegen hilft:** Das echte Tier macht Blasen
- **Immer aktiv:** Wechselt die Farbe mit dem Boden
- **Aussehen:** Sand und Pflaume im Zebramuster, welliger Saum
- **Trefferzonen (Kompakt):** Kopf 1,9, Körper 2,8, Schwachstelle 1,9

#### 8. Zackenbarsch

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 205 | 76 | 17 / 31 / 19 | 11,8 | Wasser |

- **Einsaugen** (Greifen): Zieht Futter und Beute vor das Maul
- **Werte:** 35 Puste, 9 s Abklingzeit, kein Schaden, Reichweite 24, Dauer 0,6 s
- **Dagegen hilft:** Seitlich aus dem Kegel schwimmen
- **Immer aktiv:** Frisst Futter 20 % weiter entfernt
- **Aussehen:** Rostbraun, helle Punkte, sehr breites Maul
- **Trefferzonen (Kompakt):** Kopf 2,1, Körper 3,1, Schwachstelle 2,1

#### 9. Manta

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 209 | 82 | 16 / 30 / 18 | 13,0 | Wasser |

- **Wendeschlag** (Ring): Dreht um 180 Grad und stößt alles weg
- **Werte:** 35 Puste, 9 s Abklingzeit, 41 Schaden, Reichweite 19, Dauer 0,3 s
- **Dagegen hilft:** Nach der Drehung zwicken
- **Immer aktiv:** Gleitet nach Sprints 0,5 s weiter
- **Aussehen:** Nachtblau, cremefarbene Schulterflecken, dünner Schwanz
- **Trefferzonen (Breit):** Kopf 2,6, Körper 3,6 / 2,3 / 2,3, Schwachstelle 2,3

#### 10. Mondfisch

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 246 | 88 | 16 / 29 / 17 | 14,1 | Wasser |

- **Kippen** (Barriere): Legt sich flach, wird zur breiten Mauer
- **Werte:** 35 Puste, 12 s Abklingzeit, kein Schaden, Dauer 3,0 s
- **Dagegen hilft:** Darum herum schwimmen
- **Immer aktiv:** Höchstes Leben auf Rang 10 (+10 %)
- **Aussehen:** Silbergrau, fast rund, zwei hohe Flossen
- **Trefferzonen (Breit):** Kopf 2,8, Körper 3,9 / 2,5 / 2,5, Schwachstelle 2,5

#### 11. Narwal

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 238 | 94 | 17 / 30 / 18 | 15,2 | Wasser |

- **Lanzenstoß** (Stoß): Lange gerade Linie, trifft bis zu drei Ziele
- **Werte:** 40 Puste, 11 s Abklingzeit, 113 Schaden, Reichweite 76, Dauer 0,6 s
- **Dagegen hilft:** Quer zur Linie laufen
- **Immer aktiv:** Ruft bei Flut seine Position nicht auf die Karte
- **Aussehen:** Grau gesprenkelt, cremefarbener gedrehter Zahn
- **Trefferzonen (Schlank):** Kopf 2,7, Körper 3,3 / 3,3, Schwachstelle 2,6

#### 12. Riffglocke

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 305 | 100 | 15 / 27 / 16 | 16,3 | Wasser |

- **Dröhnen** (Ring): Drei Ringwellen, holen Taucher an die Oberfläche
- **Werte:** 40 Puste, 14 s Abklingzeit, 50 Schaden, Reichweite 65, Dauer 1,0 s
- **Dagegen hilft:** Zwischen den Wellen hinein
- **Immer aktiv:** Kleine Fische kreisen um sie und zeigen Verletzungen
- **Aussehen:** Glockenförmige Riesenqualle aus Korallen, türkise Fäden
- **Trefferzonen (Titan):** Kopf 3,3, Körper 6,4, Schwachstelle 3,3


### Salzpfanne

#### 1. Salzkrebs

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 100 | 34 | 33 / 33 / 36 | 4,0 | beides |

- **Eintrocknen** (Eigener Zustand): Wird zur Kugel: unfressbar, aber schiebbar
- **Werte:** 30 Puste, 9 s Abklingzeit, kein Schaden, Dauer 2,0 s
- **Dagegen hilft:** Warten oder ins Wasser schieben
- **Immer aktiv:** Verliert auf Salz keine Puste
- **Aussehen:** Rosa, feine Beinchen, heller Panzer
- **Trefferzonen (Kompakt):** Kopf 0,7, Körper 1,0, Schwachstelle 0,7

#### 2. Sandgrille

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 115 | 40 | 35 / 19 / 32 | 5,1 | Land |

- **Weitsprung** (Stoß): Weiter Sprung nach vorn
- **Werte:** 25 Puste, 5 s Abklingzeit, kein Schaden, Reichweite 20, Dauer 0,5 s
- **Dagegen hilft:** Landung abpassen
- **Immer aktiv:** Hört Jäger: Pfeil am Rand, wenn einer nah ist
- **Aussehen:** Sandgelb, kräftige Hinterbeine, lange Fühler
- **Trefferzonen (Kompakt):** Kopf 0,9, Körper 1,3, Schwachstelle 0,9

#### 3. Springmaus

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 130 | 46 | 35 / 19 / 31 | 6,2 | Land |

- **Hakenschlag** (Stoß): Sofortige Wende um bis zu 120 Grad
- **Werte:** 25 Puste, 4 s Abklingzeit, kein Schaden, Reichweite 9, Dauer 0,2 s
- **Dagegen hilft:** Nicht direkt hinterher, sondern versetzt jagen
- **Immer aktiv:** Sprint kostet 20 % weniger
- **Aussehen:** Hellbraun, riesige Ohren, Schwanz mit Quaste
- **Trefferzonen (Kompakt):** Kopf 1,1, Körper 1,6, Schwachstelle 1,1

#### 4. Löffler

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 138 | 52 | 33 / 25 / 30 | 7,4 | Flieger |

- **Seihen** (Fläche vorn): Schwingt den Schnabel, sammelt alles Futter im Bogen
- **Werte:** 25 Puste, 6 s Abklingzeit, kein Schaden, Reichweite 9, Dauer 1,0 s
- **Dagegen hilft:** Von hinten kommen
- **Immer aktiv:** Flachwasser bremst ihn nicht
- **Aussehen:** Creme, rosa Flügel, schwarzer Löffelschnabel
- **Trefferzonen (Breit):** Kopf 1,5, Körper 2,0 / 1,3 / 1,3, Schwachstelle 1,3

#### 5. Dornschwanz

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 152 | 58 | 35 / 19 / 31 | 8,5 | Land |

- **Schwanzhieb** (Fläche hinten): Schlägt nach hinten, schützt die Schwachstelle
- **Werte:** 30 Puste, 7 s Abklingzeit, 46 Schaden, Reichweite 8, Dauer 0,2 s
- **Dagegen hilft:** Erst Hieb auslösen, dann zwicken
- **Immer aktiv:** Schwachstelle nimmt 20 % weniger Schaden
- **Aussehen:** Steingrau, stacheliger dicker Schwanz, Schuppenmuster
- **Trefferzonen (Schlank):** Kopf 1,5, Körper 1,8 / 1,8, Schwachstelle 1,4

#### 6. Karakal

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 175 | 64 | 32 / 18 / 29 | 9,6 | Land |

- **Hochsprung** (Zielpunkt): Springt senkrecht, trifft auch Fliegende
- **Werte:** 30 Puste, 8 s Abklingzeit, 58 Schaden, Reichweite 19, Dauer 0,5 s
- **Dagegen hilft:** Am Boden bleiben
- **Immer aktiv:** Sieht Schatten von Fliegenden größer
- **Aussehen:** Rotbraun, schwarze Ohrpinsel, helles Kinn
- **Trefferzonen (Kompakt):** Kopf 1,7, Körper 2,5, Schwachstelle 1,7

#### 7. Oryx

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 180 | 70 | 33 / 18 / 30 | 10,7 | Land |

- **Hornfront** (Eigener Zustand): Senkt die Hörner, Angreifer von vorn verletzen sich
- **Werte:** 30 Puste, 9 s Abklingzeit, 49 Schaden, Reichweite 5, Dauer 2,0 s
- **Dagegen hilft:** Seitlich oder hinten angreifen
- **Immer aktiv:** Volles Tempo auf Salz auch ohne Puste
- **Aussehen:** Beige, Tintenmaske, zwei lange gerade Hörner
- **Trefferzonen (Schlank):** Kopf 1,9, Körper 2,3 / 2,3, Schwachstelle 1,8

#### 8. Honigdachs

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 205 | 76 | 31 / 17 / 28 | 11,8 | Land |

- **Trotz** (Eigener Zustand): Keine Betäubung, kein Festhalten, 25 % weniger Schaden
- **Werte:** 35 Puste, 12 s Abklingzeit, kein Schaden, Dauer 3,0 s
- **Dagegen hilft:** Weglaufen und abwarten
- **Immer aktiv:** Gift wirkt nur halb so lang
- **Aussehen:** Schwarz, breiter grauer Rückenmantel
- **Trefferzonen (Kompakt):** Kopf 2,1, Körper 3,1, Schwachstelle 2,1

#### 9. Nandu

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 209 | 82 | 31 / 17 / 28 | 13,0 | Land |

- **Zickzack** (Stoß): Drei schnelle Sprints, Richtung jedes Mal neu
- **Werte:** 35 Puste, 9 s Abklingzeit, kein Schaden, Reichweite 26, Dauer 1,2 s
- **Dagegen hilft:** In Engstellen treiben
- **Immer aktiv:** Höchstes Tempo auf Rang 9 (+5 %)
- **Aussehen:** Graubraun, Federkranz, langer Hals
- **Trefferzonen (Breit):** Kopf 2,6, Körper 3,6 / 2,3 / 2,3, Schwachstelle 2,3

#### 10. Schabrackenhyäne

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 235 | 88 | 30 / 16 / 27 | 14,1 | Land |

- **Nachsetzen** (Eigener Zustand): 20 % schneller, solange verletzte Beute in Sicht ist
- **Werte:** 35 Puste, 12 s Abklingzeit, kein Schaden, Dauer 4,0 s
- **Dagegen hilft:** Verstecken bricht die Jagd ab
- **Immer aktiv:** Bekommt von Resten doppelt XP
- **Aussehen:** Dunkelbraun, struppige Mähne, geringelte Beine
- **Trefferzonen (Kompakt):** Kopf 2,5, Körper 3,7, Schwachstelle 2,5

#### 11. Onager

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 238 | 94 | 30 / 17 / 27 | 15,2 | Land |

- **Auskeilen** (Fläche hinten): Tritt nach hinten, stößt weit weg
- **Werte:** 35 Puste, 8 s Abklingzeit, 113 Schaden, Reichweite 18, Dauer 0,3 s
- **Dagegen hilft:** Schräg von vorn angreifen
- **Immer aktiv:** Sprint reicht 15 % weiter
- **Aussehen:** Sand und Creme, dunkler Aalstrich, Stehmähne
- **Trefferzonen (Schlank):** Kopf 2,7, Körper 3,3 / 3,3, Schwachstelle 2,6

#### 12. Salzkoloss

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 305 | 100 | 27 / 15 / 24 | 16,3 | Land |

- **Kristallwall** (Barriere): Bogen aus sechs Salzkristallen, jeder hält 80 Schaden aus
- **Werte:** 40 Puste, 15 s Abklingzeit, 40 Schaden, Reichweite 49, Dauer 6,0 s
- **Dagegen hilft:** Rammen oder außen herum
- **Immer aktiv:** Hinterlässt Salz, auf dem Wassertiere langsamer sind
- **Aussehen:** Block aus weißen Kristallen, sechs Beine, Pflaume im Kern
- **Trefferzonen (Titan):** Kopf 3,3, Körper 6,4, Schwachstelle 3,3


### Klippen

#### 1. Marienkäfer

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 100 | 34 | 36 / 27 / 32 | 4,0 | Flieger |

- **Kurzflug** (Stoß): Fliegt kurz über alles hinweg
- **Werte:** 25 Puste, 5 s Abklingzeit, kein Schaden, Reichweite 16, Dauer 0,8 s
- **Dagegen hilft:** Landung abpassen
- **Immer aktiv:** Auf Blüten doppelt so schnell Puste
- **Aussehen:** Koralle, Tintenpunkte, kleine Flügel
- **Trefferzonen (Kompakt):** Kopf 0,7, Körper 1,0, Schwachstelle 0,7

#### 2. Zaunkönig

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 109 | 40 | 35 / 26 / 31 | 5,1 | Flieger |

- **Schmettern** (Ring): Lauter Ruf stößt Tiere bis Rang 5 weg
- **Werte:** 25 Puste, 7 s Abklingzeit, kein Schaden, Reichweite 8, Dauer 0,3 s
- **Dagegen hilft:** Zwei Körperlängen Abstand
- **Immer aktiv:** Versteckt sich im Schilf 50 % länger
- **Aussehen:** Rundlich, braun gebändert, hochgestellter Schwanz
- **Trefferzonen (Breit):** Kopf 1,0, Körper 1,4 / 0,9 / 0,9, Schwachstelle 0,9

#### 3. Felseidechse

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 124 | 46 | 36 / 20 / 33 | 6,2 | Land |

- **Schwanz abwerfen** (Eigener Zustand): Schwanz bleibt liegen, Jäger verlieren kurz das Ziel
- **Werte:** 30 Puste, 15 s Abklingzeit, kein Schaden, Dauer 3,0 s
- **Dagegen hilft:** Auf das Tier achten, nicht auf den Schwanz
- **Immer aktiv:** Klettert auf Felsen
- **Aussehen:** Moosgrün, helle Rautenreihe, dünner Schwanz
- **Trefferzonen (Schlank):** Kopf 1,1, Körper 1,3 / 1,3, Schwachstelle 1,1

#### 4. Papageitaucher

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 138 | 52 | 33 / 25 / 30 | 7,4 | Flieger |

- **Schnabelfracht** (Eigener Zustand): Sammelt bis zu fünf Futterstücke, alle zusammen +30 % XP
- **Werte:** 25 Puste, 10 s Abklingzeit, kein Schaden, Dauer 10,0 s
- **Dagegen hilft:** Vorher treffen, dann fällt alles herunter
- **Immer aktiv:** Taucht so gut wie Wassertiere
- **Aussehen:** Tinte und Creme, Schnabel in Koralle und Ocker
- **Trefferzonen (Breit):** Kopf 1,5, Körper 2,0 / 1,3 / 1,3, Schwachstelle 1,3

#### 5. Hermelin

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 152 | 58 | 35 / 19 / 31 | 8,5 | Land |

- **Tanz** (Ring): Dreht sich, Tiere bis Rang 8 werden 40 % langsamer
- **Werte:** 30 Puste, 10 s Abklingzeit, kein Schaden, Reichweite 17, Dauer 1,5 s
- **Dagegen hilft:** Außerhalb des Kreises bleiben
- **Immer aktiv:** Passt in kleine Felsspalten
- **Aussehen:** Im Sommer braun, im Winterereignis weiß, schwarze Schwanzspitze
- **Trefferzonen (Schlank):** Kopf 1,5, Körper 1,8 / 1,8, Schwachstelle 1,4

#### 6. Murmeltier

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 175 | 64 | 32 / 18 / 29 | 9,6 | Land |

- **Warnpfiff** (Ring): Alle Jäger im Umkreis erscheinen auf der Karte
- **Werte:** 25 Puste, 14 s Abklingzeit, kein Schaden, Reichweite 77, Dauer 5,0 s
- **Dagegen hilft:** Leise anschleichen, Schleicher bleiben unsichtbar
- **Immer aktiv:** Heilt in Verstecken doppelt so schnell
- **Aussehen:** Graubraun, rundlich, Schneidezähne
- **Trefferzonen (Kompakt):** Kopf 1,7, Körper 2,5, Schwachstelle 1,7

#### 7. Steinmarder

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 180 | 70 | 33 / 18 / 30 | 10,7 | Land |

- **Klettersprint** (Stoß): Läuft 1,5 s über Felsen und Dächer
- **Werte:** 30 Puste, 8 s Abklingzeit, kein Schaden, Reichweite 43, Dauer 1,5 s
- **Dagegen hilft:** Auf der anderen Seite warten
- **Immer aktiv:** Felsen bremsen ihn nie
- **Aussehen:** Braun, heller Kehlfleck, buschiger Schwanz
- **Trefferzonen (Schlank):** Kopf 1,9, Körper 2,3 / 2,3, Schwachstelle 1,8

#### 8. Luchs

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 205 | 76 | 31 / 17 / 28 | 11,8 | Land |

- **Lauern** (Eigener Zustand): Schleicht geduckt, erster Biss +50 %
- **Werte:** 30 Puste, 10 s Abklingzeit, 114 Schaden, Dauer 5,0 s
- **Dagegen hilft:** Geduckte Umrisse im Schilf beachten
- **Immer aktiv:** Sicht 10 % weiter
- **Aussehen:** Sandfarben, Flecken, schwarze Ohrpinsel, Stummelschwanz
- **Trefferzonen (Kompakt):** Kopf 2,1, Körper 3,1, Schwachstelle 2,1

#### 9. Steinbock

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 220 | 82 | 30 / 17 / 27 | 13,0 | Land |

- **Kopfstoß** (Stoß): Kurzer Anlauf, großer Rückstoß. An Felsen +50 % Schaden
- **Werte:** 35 Puste, 8 s Abklingzeit, 74 Schaden, Reichweite 26, Dauer 0,4 s
- **Dagegen hilft:** Nicht vor Felsen stehen
- **Immer aktiv:** Steht auf Klippenkanten, wo andere rutschen
- **Aussehen:** Graubraun, große gebogene Rippenhörner
- **Trefferzonen (Kompakt):** Kopf 2,3, Körper 3,4, Schwachstelle 2,3

#### 10. Bartgeier

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 223 | 88 | 29 / 22 / 26 | 14,1 | Flieger |

- **Knochenwurf** (Zielpunkt): Wirft einen Knochen auf den Zielpunkt
- **Werte:** 35 Puste, 10 s Abklingzeit, 88 Schaden, Reichweite 70, Dauer 0,8 s
- **Dagegen hilft:** Roten Kreis verlassen
- **Immer aktiv:** Frisst Knochenreste
- **Aussehen:** Rostorange Brust, Tintenflügel, Federbart
- **Trefferzonen (Breit):** Kopf 2,8, Körper 3,9 / 2,5 / 2,5, Schwachstelle 2,5

#### 11. Takin

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 250 | 94 | 29 / 16 / 26 | 15,2 | Land |

- **Ansturm** (Stoß): Langer Anlauf, wird immer schneller, lenkt träge
- **Werte:** 40 Puste, 11 s Abklingzeit, 103 Schaden, Reichweite 91, Dauer 1,5 s
- **Dagegen hilft:** Haken schlagen
- **Immer aktiv:** Beim Ansturm nicht festzuhalten
- **Aussehen:** Goldbraun, massige Schultern, kurze Hörner
- **Trefferzonen (Kompakt):** Kopf 2,7, Körper 4,0, Schwachstelle 2,7

#### 12. Sturmwidder

| Leben | Biss | Tempo Land / Wasser / Watt | Länge | Zuhause |
|---|---|---|---|---|
| 305 | 100 | 27 / 15 / 24 | 16,3 | Land |

- **Donnerhuf** (Fläche vorn): Drei Bodenwellen nacheinander, jede breiter
- **Werte:** 40 Puste, 14 s Abklingzeit, 80 Schaden, Reichweite 65, Dauer 1,2 s
- **Dagegen hilft:** Nah an seine Seite, dort trifft keine
- **Immer aktiv:** Bei Nebel und Springflut 5 % schneller
- **Aussehen:** Wolkengraues Fell, spiralige Hörner in Ocker, Funken
- **Trefferzonen (Titan):** Kopf 3,3, Körper 6,4, Schwachstelle 3,3


## 8. Fährten

Ab Rang 4 wählbar, auf Rang 8 einmal wechselbar. Auf Rang 8 kommt ein zweiter Vorteil dazu.

| Fährte | Rang 4 | Rang 8 | Nachteil | Passt zu |
|---|---|---|---|---|
| Jäger | +15 % Bissschaden | Sieg füllt 40 Puste auf | -10 % Leben | Nebelparder, Muräne |
| Schleicher | Verstecke und Tauchen 30 % länger | Erster Treffer aus dem Versteck: Ziel 1 s langsam | -10 % Bissschaden | Otter, Hermelin |
| Panzer | +20 % Leben | Schwachstelle 25 % kleiner | -8 % Tempo | Tapir, Drückerfisch |

Am Tier zeigt ein kleines Papierband am Hals die Fährte: Koralle, Pflaume oder Tinte. So wissen auch Gegner Bescheid.

## 9. Computertiere

| Tier | Zahl | Verhalten | Belohnung |
|---|---|---|---|
| Wattwurm | 60 bei Ebbe | verschwindet im Boden, wenn man rennt | 25 XP |
| Strandfloh | 25 | hüpft weg | 15 XP |
| Einsiedlerkrebs | 12 | zieht sich 2 s zurück, dann wieder offen | 80 XP |
| Möwe | 4 | klaut Futter und fliegt zum Meer, bei Treffer lässt sie es fallen | das Dreifache des Futters |
| Seekuh | 2 | schwimmt langsam im Kreis, unter ihr ist man unsichtbar | keine, sie ist nicht fressbar |
| Alte Schildkröte | 1, alle 10 Minuten | wandert quer über die Karte, Zwicken löst Perlen | 5 Perlen pro Treffer, höchstens 25 |

**Übungsgegner:** Sind weniger als 15 Menschen da, füllen Computerspieler auf. Sie haben ein Zahnrad vor dem Namen, damit niemand getäuscht wird.

| Ihr Zustand | Auslöser | Verhalten |
|---|---|---|
| Sammeln | nichts los | nächstes Futter, das nicht bei einem Jäger liegt |
| Fliehen | Jäger näher als 4 Körperlängen | weg vom Jäger, Richtung Versteck |
| Jagen | Beute näher als 6 Körperlängen | höchstens 6 s, dann aufgeben |
| Zwicken | Schwachstelle frei und Jäger abgelenkt | nur jeder dritte tut das |
| Umziehen | Flutwarnung | in passendes Gelände |

Sie reagieren mit 250 bis 450 ms Verzögerung und steigen höchstens bis Rang 8 auf.

## 10. Karte und Orte

Quadrat von -1.200 bis +1.200. Die Mitte ist 0 / 0, positive Werte liegen rechts und oben.

| Ort | Mitte | Größe | Besonderheit |
|---|---|---|---|
| Mangrove | -620 / 520 | 760 × 640 | dichtes Schilf, viele Verstecke, kurze Sicht |
| Klippen | 600 / 540 | 740 × 600 | Felsen, Engstellen, Aussichtspunkte |
| Riffinsel | -600 / -540 | 560 × 480 | kleine Insel, ringsum immer nasses Flachwasser |
| Salzpfanne | 590 / -560 | 800 × 600 | offen, keine Deckung, viel Futter |
| Mondbrunnen | 0 / 0 | Radius 170 | Endspiel, bestes Futter |
| Tiefer Rand | alle Kanten | 150 breit | immer Wasser, starke Strömung zurück ins Feld |

**Besondere Orte**

| Ort | Lage | Wozu |
|---|---|---|
| Hohles Wrack | -40 / 640 | Versteck bis Rang 9, zwei Eingänge |
| Wurzelgang | -760 / 420 | Tunnel, nur bis Rang 6 |
| Leuchtturm-Fels | 760 / 700 | wer oben steht, sieht 25 % weiter |
| Schmale Brücke | 420 / 380 | Abkürzung, aber ohne Ausweg |
| Putzstation | -820 / -700 | heilt langsam, Kämpfe sind dort gesperrt, höchstens 10 s |
| Kristallfeld | 700 / -420 | Salzkristalle als Deckung, zerbrechen |
| Krabbenhafen | 60 / -680 | drei Krabbenkörbe, neu alle 90 s |
| Fünf Rinnen | sternförmig zur Mitte | auch bei Ebbe Wasser |

**Startpunkte:** 12 pro Lebensraum am äußeren Inselrand. Gewählt wird der Punkt mit dem größten Abstand zu Jägern, mindestens 80 Studs.

**Wegzeiten** (Rang 5, ohne Sprint): Rand zur Mitte 35 s, Insel zu Insel 30 bis 40 s, einmal quer 72 s.

**Verstecke**

| Versteck | Anzahl | Bis Rang | Plätze | Puste darin |
|---|---|---|---|---|
| Schilf | 90 | 6 | frei | normal |
| Felsspalt | 24 | 4 | 1 | normal |
| Gezeitentümpel | 30, nur bei Ebbe | alle Taucher | 2 | sinkt langsam |
| Wrack | 1 | 9 | 5 | normal |

## 11. Futter

| Futter | XP | ab Rang | Wo | Menge Ebbe / Flut | Neu nach |
|---|---|---|---|---|---|
| Samen | 4 | 1 | Inseln | 320 / 320 | 8 s |
| Plankton | 4 | 1 | Wasser | 160 / 320 | 8 s |
| Beere | 10 | 1 | Mangrove, Klippen | 140 / 140 | 14 s |
| Algenblatt | 10 | 1 | Riff, Rinnen | 100 / 160 | 14 s |
| Wattwurm | 25 | 2 | Watt | 60 / 0 | 20 s |
| Muschel | 60 | 4 | Watt, Riff | 70 / 30 | 30 s |
| Tintenbeere | 120 | 6 | Mangrove, Salzpfanne | 36 / 36 | 45 s |
| Krabbenkorb, 3 Bisse | 400 | 8 | Hafen, Rinnen | 10 / 10 | 90 s |
| Mondfrucht | 1.500 | 10 | Mondbrunnen | 4 / 4 | 120 s |

- Futter wird im Umkreis des Kopfes eingesammelt (1,3-facher Kopfradius) und fliegt in 120 ms ins Maul
- Kleinfutter lohnt sich für Große nicht: Ab 6 Rängen über dem Mindest-Rang gibt es nur noch 25 %. So bleibt es für Anfänger liegen
- Ein Gebiet füllt sich nur nach, wenn kein Spieler den Punkt direkt sieht

## 12. Mondbrunnen

| Regel | Wert |
|---|---|
| Wer sammelt | nur Rang 12, höchstens einer gleichzeitig |
| Tempo | 1 Mondpunkt pro Sekunde |
| Leuchten | ab 60 Punkten auf der Karte sichtbar, ab 150 mit Lichtsäule |
| Zwicken im Kreis | 12 % statt 8 % Leben und klaut 5 Mondpunkte |
| Zwei Titanen im Kreis | keiner sammelt |
| Verlassen | nach 10 s verfallen 2 Punkte pro Sekunde |
| 300 Punkte | Krone fürs Profil, 150 Perlen, Feuerwerk aus Papier, Punkte zurück auf 0 |

**Warum das nötig ist:** Ohne Ziel würden starke Spieler nur Kleine jagen. Der Brunnen zieht sie in die Mitte und macht sie angreifbar.

## 13. Ereignisse

Alle 6 bis 10 Minuten eines davon, nie zwei gleichzeitig.

| Ereignis | Dauer | Wirkung | Ankündigung |
|---|---|---|---|
| Springflut | nächste Flut | Wasser reicht 60 Studs weiter auf die Inseln | doppelte Glocke |
| Nebel | 60 s | Sicht -30 %, Warnsymbole nur noch nah sichtbar | graue Papierschwaden |
| Fischschwarm | 45 s | 80 Futterstücke ziehen durch die Karte | Pfeil am Rand |
| Mondnacht | 90 s | seltene Formen doppelt so häufig, dunklere Farben | Mond auf der Flutleiste |
| Strandgut | 60 s | 5 Kisten mit je 300 XP, brauchen 6 Bisse | Holzklopfen |

**Saison:** Laternenfest im Herbst, Eisgang im Winter, Blütezeit im Frühling, Regatta im Sommer. Eigene Deko, Aufträge und eine Skin-Reihe, keine neuen Kampfwerte.

## 14. Kamera und Zeichnen

- Kamera senkrecht von oben, Blickwinkel 10 Grad, folgt in 0,12 s
- Abstand = Sichthöhe / (2 × tan 5°). Bei Rang 1 sind das rund 251 Studs
- Beim Aufstieg zoomt sie in 0,8 s heraus
- In den Vorschaubildern sind die Tiere größer gezeigt als später im Spiel, damit man Details erkennt
- Breitere Bildschirme sehen nicht mehr: Die Höhe ist fest, seitlich gibt es höchstens 16:9 plus einen abgedunkelten Rand

| Ebene | Höhe | Inhalt |
|---|---|---|
| 0 | 0 | Meer |
| 1 | 0,5 | Watt |
| 2 | 1 | Inseln, Salz |
| 3 | 1,5 | Schraffur, Pfützen, Blumen |
| 4 | 2 | Futter |
| 5 | 2,5 | getauchte Tiere (Schatten und Blasen) |
| 6 | 3 bis 4 | Tiere, kleine über großen |
| 7 | 5 | Schilf, Wrackdach |
| 8 | 6 | Fliegende, mit Schatten auf Ebene 3 |
| 9 | 7 | Effekte, Zahlen |

**Aufbau eines Tierbildes:** Schatten, Papierrand, Körper, Muster, Kopf, Augen, Schwanz. Rand und Körper sind getrennte Bilder, damit nur der Rand die Farbe wechselt. Körper, Kopf und Schwanz sind eigene Teile, damit sie sich bewegen können.

## 15. HUD mit Maßen

Gerechnet für 1920 × 1080. Alles skaliert mit der Bildschirmhöhe, auf dem Handy 1,35-mal so groß.

| Element | Position | Größe | Verhalten |
|---|---|---|---|
| Flutleiste | oben Mitte, 24 vom Rand | 516 × 74 | letzte 20 s pulsiert sie |
| Bestenliste | links, 124 von oben | 276 × 210 | Handy: nur dein Platz, Tippen klappt auf |
| Karte | oben rechts, 24 | Kreis 252 | zeigt Inseln, Flutstand, dich, Titanen am Brunnen |
| Rang und XP | unten Mitte, 30 | 744 × 50 | füllt sich weich, bei Aufstieg ein Riss im Papier |
| Leben | Bogen links am Tier | 160 Grad | nach 4 s bei voller Anzeige ausgeblendet |
| Puste | Bogen rechts am Tier | 160 Grad | bei weniger als 20 wackelt er |
| Fähigkeit | unten rechts | Kreis 192 | Abklingzeit als Schatten, letzte Sekunde als Zahl |
| Sprint, Tauchen | um die Fähigkeit | Kreis 132 und 120 | grau, wenn nicht möglich |
| Joystick | linke Bildhälfte | Kreis 228 | erscheint, wo der Daumen aufsetzt |
| Name und Symbol | über jedem Tier | Schrift 23 | nur in der Nähe, 12 Zeichen, danach gekürzt |
| Schadensrichtung | Bogen um das Tier | 60 Grad | zeigt 1 s, woher der Treffer kam |
| Gefahr außerhalb | Bildrand | Dreieck 40 | nur Jäger, die auf dich zulaufen, höchstens 3 |

**Tippflächen:** mindestens 48 × 48 Punkte. **Text:** mindestens 14 Punkte auf dem Handy. **Farbe allein** trägt nie eine Information, es gibt immer ein Symbol dazu.

## 16. Alle Bildschirme

### 16.1 Laden

Papierwelle füllt sich von unten. Darunter ein Satz mit einem Tipp. Höchstens 5 Sekunden, dann erscheint der Startbildschirm und der Rest lädt weiter.

### 16.2 Startbildschirm

| Element | Funktion | Sonderfall |
|---|---|---|
| Vier Lebensräume | Auswahl, merkt sich die letzte | Kurzinfo beim Halten: Schwierigkeit und Besonderheit |
| Los geht's | startet sofort | wird zu „Weiter auf Rang 4“, wenn du gerade gestorben bist |
| Sammlung, Aussehen, Aufträge | öffnen als Blatt über der Karte | Punkt am Knopf, wenn es etwas Neues gibt |
| Perlen | Stand, Tippen öffnet Aussehen | |
| Freunde | wer gerade auf welchem Server spielt | ausgeblendet, wenn niemand online ist |

**Schwierigkeit:** Mangrove leicht, Riff leicht, Klippen mittel, Salzpfanne schwer.

### 16.3 Aufstieg

```text
        (Spiel läuft weiter)

  +-----------+  +-----------+  +-----------+
  |  [Tier]   |  |  [Tier]   |  |  [Tier]   |
  | Eisvogel  |  |Drückerfisch| | Papageit. |
  | Stoßtauch.|  | Verkeilen |  | Fracht    |
  |     1     |  |     2     |  |     3     |
  +-----------+  +-----------+  +-----------+
         noch 12 s, sonst Eisvogel
```

- Immer das nächste Tier aus deinem Lebensraum plus zwei bis drei andere
- Wechsel des Lebensraums bringt dich an dessen Rand, 1 s Überblendung
- Seltene Form: Karte hat einen goldenen Riss, die Chance steht darauf
- Ab Rang 4 kommt danach die Wahl der Fährte, ebenfalls 12 s

### 16.4 Tod

1. 0,8 s Papierschnipsel, Bild wird langsamer
2. Zeile mit Grund: „Die Muräne kam aus dem Felsspalt“
3. Vier Werte: Zeit, höchster Rang, Zwicker, Perlen
4. Ein Tipp, passend zum Grund: „Halte Abstand zu dunklen Spalten“
5. Großer Knopf **Nochmal (Rang 4)**, klein daneben **Zum Start**

### 16.5 Sammlung

Raster mit 48 Karten, Filter nach Lebensraum und Rang. Unbekannt als Umriss, gesehen in Grau, gespielt in Farbe. Antippen zeigt Werte, Fähigkeit als kurze Vorführung, seltene Formen und deine Zeit damit.

### 16.6 Aussehen

Links das Tier in Bewegung auf drei Böden (Land, Watt, Wasser), rechts die Skins. Knopf zeigt immer den vollen Preis. Nach dem Kauf: **Anlegen** oder **Später**.

### 16.7 Aufträge

Drei Tagesaufträge, drei Wochenaufträge, jeweils mit Fortschritt und Perlen. Einen am Tag darfst du tauschen.

### 16.8 Einstellungen

| Gruppe | Optionen |
|---|---|
| Ton | Gesamt, Musik, Effekte, Warnungen |
| Bild | Qualität (Auto, Niedrig, Hoch), Schraffur an oder aus, Bewegung verringern |
| Farben | Standard, Rot-Grün-Schwäche, Hoher Kontrast |
| Steuerung | Joystick frei oder fest, Größe, Linkshänder, Tasten belegen |
| Sozial | Namen anzeigen, Gesten anzeigen |

### 16.9 Fehler und leere Zustände

| Fall | Text |
|---|---|
| Verbindung weg | „Verbindung unterbrochen. Wir versuchen es noch einmal.“ |
| Speichern klappt nicht | „Dein Fortschritt ist gerade nicht gesichert. Wir probieren es weiter.“ |
| Noch keine Skins | „Hier liegen später deine Skins. Perlen gibt es beim Spielen.“ |
| Keine Freunde online | Bereich wird nicht angezeigt |

### 16.10 Verständigung

Acht Gesten als Papierblasen (Hallo, Danke, Hilfe, Vorsicht, Frieden, Haha, Komm mit, Tschüss), höchstens eine alle 3 s. Der normale Roblox-Chat bleibt, mit dessen eigenem Filter.

## 17. Einstieg für neue Spieler

| Schritt | Auslöser | Hinweis |
|---|---|---|
| 1 | Start | „Zieh, um zu laufen“ (PC: „Dein Tier folgt der Maus“) |
| 2 | nach 3 s | „Friss, was ockerfarben leuchtet“ |
| 3 | erster Jäger in Sicht | „Koralle heißt Gefahr. Sprinte weg.“ |
| 4 | erster Aufstieg | „Such dir dein nächstes Tier aus“ |
| 5 | Jäger dreht dir den Rücken zu | „Zwick ihn hinten“ |
| 6 | erste Flutwarnung | „Das Wasser kommt. Such dir einen Platz.“ |

In den ersten zwei Minuten des allerersten Spiels greifen Computerspieler nicht an. Jeder Hinweis kommt genau einmal.

## 18. Animationen und Effekte

| Bewegung | Dauer | Beschreibung |
|---|---|---|
| Laufen | Schleife | Körper schwingt 6 Grad, Schwanz 14 Grad versetzt, schneller bei Tempo |
| Schwimmen | Schleife | Schwanz 20 Grad, Blasen alle 0,5 s |
| Fliegen | Schleife | Flügel klappen auf 60 % Breite, Schatten weiter weg |
| Biss | 160 ms | Kopf 15 % vor und zurück |
| Treffer | 200 ms | Rand blinkt creme, Knickfalte quer über den Körper |
| Sprint | 500 ms | Körper 8 % länger, zwei Papierstreifen dahinter |
| Tauchen | 250 ms | wird dunkler und kleiner, Ringe im Wasser |
| Aufstieg | 900 ms | Papier faltet sich zusammen und als neues Tier auf |
| Tod | 800 ms | zerfällt in 12 Schnipsel in den Farben des Tieres |
| XP-Zahl | 700 ms | steigt 40 Punkte, kleine Beträge werden zusammengefasst |
| Flutkante | 20 s | zwei Schaumlinien, die obere etwas voraus |

Mit „Bewegung verringern“ fallen Schwingen, Bildwackeln und Falten weg, Treffer bleiben sichtbar.

## 19. Töne und Musik

| Ton | Klang | Regel |
|---|---|---|
| Fressen klein | Papier tupfen | Tonhöhe steigt bei schneller Folge |
| Biss | Karton knickt | |
| Zwicken | Wäscheklammer | für beide deutlich |
| Treffer auf dich | dumpfer Holzschlag | lauteste Stufe |
| Jäger nah | tiefes Klopfen, schneller bei Nähe | abschaltbar |
| Aufstieg | Falten und drei Marimbatöne | |
| Flutwarnung | Schiffsglocke, dreimal | immer hörbar |
| Mondbrunnen | Glasreiben | lauter mit Punkten |
| Fähigkeiten | ein Klang pro Baustein, Tonhöhe nach Rang | 10 Klänge statt 48 |

**Musik:** eigene Stücke in drei Schichten. Ebbe: Marimba und Kontrabass. Flut: dazu tiefe Klarinette. Gefahr: dazu Handtrommel. Die Schichten blenden in 2 s über. Zusammen etwa sechs Minuten Material plus ein Stück für den Startbildschirm.

## 20. Fortschritt, Aufträge, Erfolge

### Perlen verdienen

| Quelle | Perlen |
|---|---|
| Neuer Rang in diesem Leben | Rang × 2 |
| Jede volle Minute überlebt | 3, höchstens 60 pro Leben |
| Zwicken | 1, höchstens 20 pro Leben |
| Tagesauftrag | 60 |
| Wochenauftrag | 250 |
| Neues Tier in der Sammlung | 25 |
| Krone am Mondbrunnen | 150 |

Ein normaler Spieltag mit 30 Minuten bringt etwa 250 bis 350 Perlen.

### Kontostufen 1 bis 40

Benötigte Punkte pro Stufe: `200 + 60 × Stufe`. Punkte gibt es für Spielzeit, Ränge und Aufträge.

| Stufe | Belohnung |
|---|---|
| jede | 50 Perlen |
| 3 | Gesten 5 bis 8 |
| 5, 15, 25, 35 | Namensrahmen |
| 10 | Papierband-Farben |
| 20 | Skin Zeitungsotter |
| 30 | Spur: Papierschiffchen |
| 40 | Skin Goldfalz-Moorhorn |

### Auftragsliste (Auszug, 20 zum Start)

| Tag | Woche |
|---|---|
| Friss 60 Futterstücke | Erreiche dreimal Rang 6 |
| Zwicke 5 Jäger | Spiele 12 verschiedene Tiere |
| Überlebe eine ganze Flut | Zwicke 40 Jäger |
| Erreiche Rang 5 | Überlebe 20 Flutwechsel |
| Setze 15 Fähigkeiten ein | Friss 10 Krabbenkörbe |
| Friss 10 Wattwürmer | Spiele jede Fährte zweimal |
| Entkomme 3 Jägern | Sammle 100 Mondpunkte |
| Verstecke dich 5 Mal | Steige in jedem Lebensraum auf Rang 5 |
| Friss 3 Tiere aus einem anderen Lebensraum | Löse 50 Perlen von der Alten Schildkröte |
| Spiele ein neues Tier | Erreiche einmal Rang 10 |

### Erfolge zum Start

| Erfolg | Bedingung |
|---|---|
| Nasse Füße | erste Flut überlebt |
| Kleiner Schreck | als Rang 1 oder 2 einen Jäger gezwickt |
| Gezeitenkenner | 100 Flutwechsel |
| David | einen Titanen als Rang 8 mit dem letzten Zwicker besiegt |
| Dreimal glatt | drei Angriffen in 10 s entkommen |
| Ganz still | 30 s neben einem Jäger im Versteck |
| Papiertiger | Rang 12 erreicht |
| Alle vier | in jedem Lebensraum einen Titanen gespielt |
| Mondkrone | 300 Mondpunkte |
| Friedlich | Rang 6 ohne einen einzigen Sieg |
| Sammler | 24 Tiere gespielt |
| Vollständig | alle 48 Tiere gespielt |

## 21. Skins

24 Skins zum Start in sechs Reihen. Preise legen wir nach dem Test fest, die Stufe zeigt nur den Aufwand.

| Reihe | Skin | Tier | Aussehen | Stufe |
|---|---|---|---|---|
| Papierarten | Zeitungsotter | Fischotter | Druckzeilen, schwarze Pfoten | einfach |
| | Karoluchs | Luchs | Rechenkästchen, Flecken als Kleckse | einfach |
| | Packpapier-Manta | Manta | braunes Papier, Schnur als Schwanz | mittel |
| | Seidenpapier-Eisvogel | Eisvogel | durchscheinende Lagen | mittel |
| Strandgut | Seilmuräne | Muräne | geflochtenes Tau mit Knoten | mittel |
| | Korkkrabbe | Winkerkrabbe | Korken, Schere aus Flaschenöffner | einfach |
| | Segeltuch-Löffler | Löffler | Nähte und Ösen | einfach |
| | Bojen-Mondfisch | Mondfisch | rot-weiß, Griff oben | mittel |
| Küche | Lebkuchen-Hermelin | Hermelin | Zuckerguss-Rand | einfach |
| | Waffelkrabbe | Winkerkrabbe | Waffelmuster, Beerenaugen | einfach |
| | Brezelmuräne | Muräne | glänzendes Braun, Salzkörner | mittel |
| | Mohn-Marienkäfer | Marienkäfer | Brötchen mit Mohnpunkten | einfach |
| Nachtfahrt | Laternen-Sepia | Sepia | leuchtender Saum | aufwendig |
| | Neon-Nandu | Nandu | Leuchtröhren als Federn | aufwendig |
| | Sternkarten-Manta | Manta | Sternbilder mit Linien | aufwendig |
| | Leuchtturm-Luchs | Luchs | Streifen, Lichtkegel beim Biss | aufwendig |
| Garten | Farnotter | Fischotter | Farnblätter als Fell | mittel |
| | Mohn-Oryx | Oryx | Blüten an den Hörnern | mittel |
| | Efeu-Moorhorn | Moorhorn | überwachsen, Beeren statt Pilze | aufwendig |
| | Distel-Dornschwanz | Dornschwanz | lila Distelköpfe | mittel |
| Werkstatt | Zahnrad-Krebs | Salzkrebs | Messing, drehende Räder | mittel |
| | Hobel-Widder | Sturmwidder | Holzlocken als Fell | aufwendig |
| | Blech-Barsch | Zackenbarsch | Nieten, Klappmaul | mittel |
| | Schrauben-Seenadel | Seenadel | Gewinde am Körper | einfach |

**Feste Regeln für jeden Skin**

- Umriss weicht höchstens 5 % vom Original ab
- Papierrand und Warnsymbol bleiben unverändert
- Tier muss auf 60 Punkten Größe noch erkennbar sein
- Eigene Effekte ja, aber nie größer oder kleiner als die echte Wirkung

## 22. Technik

### 22.1 Projektaufbau

```text
ReplicatedStorage
  Daten        Tiere, Faehigkeiten, Futter, Karte, Skins, Texte (Deutsch, Englisch)
  Gemeinsam    Formeln, Kreisprüfung, Bewegung, Datenpakete
ServerScriptService
  Welt         Takt, Raster, Flut, Futter, Ereignisse, Mondbrunnen
  Tiere        Bewegung, Treffer, Fähigkeiten, Zustände, Aufstieg
  Computer     Computertiere, Computerspieler
  Konto        Speichern, Perlen, Aufträge, Käufe
StarterPlayerScripts
  Eingabe, Vorhersage, Kamera, Zeichner, Animation, Ton
StarterGui
  HUD, Start, Aufstieg, Tod, Sammlung, Aussehen, Aufträge, Einstellungen
```

### 22.2 Ein Server-Schritt (alle 50 ms)

1. Eingaben prüfen und übernehmen
2. Flutstand berechnen
3. Tiere bewegen, Gelände anwenden
4. Raster neu füllen (Felder 40 × 40)
5. Schwachstellen, dann Bisse, dann Wegschieben
6. Fähigkeiten und Zustände
7. Futter, Computertiere (jedes nur in jedem fünften Schritt)
8. Tod, XP, Aufstieg
9. Für jeden Spieler das Sichtbare zusammenstellen und senden

### 22.3 Nachrichten

| Nachricht | Richtung | Art | Wie oft | Größe |
|---|---|---|---|---|
| Eingabe | Gerät an Server | schnell, darf verloren gehen | 20 pro s | 4 Byte |
| Weltbild | Server an Gerät | schnell, darf verloren gehen | 15 pro s | bis 800 Byte |
| Futter neu oder weg | Server an Gerät | sicher | gebündelt, 5 pro s | 6 Byte pro Stück |
| Treffer, Aufstieg, Tod | Server an Gerät | sicher | bei Bedarf | klein |
| Aufstiegswahl, Fährte | Gerät an Server | sicher | bei Bedarf | 1 Byte |
| Kauf, Anlegen | Gerät an Server | Anfrage mit Antwort | bei Bedarf | klein |

**Ein Tier im Weltbild (10 Byte):** Nummer 2, Position 4, Drehung 1, Art 1, Größe 1, Zustand 1. Nah und Wichtiges zuerst, bei Platzmangel fällt Fernes weg.

### 22.4 Schutz vor Schummeln

- Server rechnet alle Positionen selbst. Das Gerät schickt nur Wünsche
- Höchstens 30 Eingaben pro Sekunde, Überschuss wird verworfen
- Jede Fähigkeit prüft Puste, Abklingzeit und Zustand auf dem Server
- Versteckte Tiere werden nicht gesendet, auch nicht auf der Karte
- Käufe werden nur vom Server bestätigt und genau einmal verbucht

### 22.5 Gespeicherte Daten

```text
version, perlen, kontostufe, kontopunkte
tiere:      pro Tier gesehen, gespielt, Zeit, seltene Formen
skins:      gekauft, angelegt pro Tier
auftraege:  heutige, wöchentliche, Fortschritt, Datum
erfolge:    Liste mit Datum
rekorde:    höchster Rang, längstes Leben, Mondkronen
einstellungen
kaeufe:     letzte Kaufnummern gegen doppelte Buchung
```

Gespeichert wird alle 2 Minuten, beim Verlassen und nach jedem Kauf. Eine Sperre verhindert, dass zwei Server gleichzeitig schreiben. Ändert sich das Format, wandelt `version` alte Daten um.

### 22.6 Leistung

| Bereich | Grenze |
|---|---|
| Server-Schritt | 8 ms im Mittel, 15 ms im schlimmsten Fall |
| Sichtbare Teile auf dem Gerät | 600 |
| Bildspeicher | 120 MB auf dem Handy |
| Datenmenge pro Spieler | 15 KB pro Sekunde |
| Niedrige Qualität | ohne Schraffur, Schatten und Schnipsel |

Teile werden wiederverwendet statt neu erzeugt. Die Inseln bestehen aus wenigen großen Bildkacheln.

### 22.7 Was wir messen

Zeit bis zum ersten Aufstieg, Todesgrund pro Rang, gespielte Tiere und ihre Siegquote, Abbruch in den ersten drei Minuten, Bilder pro Sekunde nach Gerät. Nur Spielwerte, keine persönlichen Daten.

## 23. Testplan

| Test | Bestanden, wenn |
|---|---|
| Laufgefühl | 5 Testspieler laufen auf dem Handy ohne Erklärung einen Rundweg |
| Trefferzonen | Entwickleransicht und Bild weichen nirgends mehr als 10 % der Körperlänge ab |
| Langsames Internet | bei 200 ms Verzögerung wirken 9 von 10 Treffern richtig |
| Balance | kein Tier gewinnt mehr als 55 % oder weniger als 45 % gegen gleich starke Beute |
| Rangtempo | mittlere Zeit bis Rang 5 zwischen 6 und 10 Minuten |
| Flut | weniger als 10 % der Tode direkt durch Überraschung bei der Flut |
| Last | 30 Spieler, 20 Computertiere, 30 Minuten ohne Überschreitung der Grenzen |
| Speichern | Verbindung an 5 Stellen kappen, nichts geht verloren oder doppelt |
| Farben | drei Farbsehschwächen simuliert, Gefahr und Beute immer unterscheidbar |
| Einstieg | 8 von 10 neuen Spielern erreichen Rang 3 ohne Hilfe |

**Stellschrauben, falls etwas nicht passt**

| Problem | Zuerst ändern |
|---|---|
| Beute stirbt zu schnell | Pause zwischen Bissen auf 1,0 s |
| Jäger wirken schwach | Tempo pro Rang nur um 0,5 statt 0,7 senken |
| Zwicken zu stark | 8 % auf 6 % |
| Spätes Spiel zäh | Tintenbeeren und Körbe um ein Viertel erhöhen |
| Flut nervt | Phasen auf 5 Minuten verlängern |

## 24. Reihenfolge beim Bauen

| Etappe | Fertige Teile | Abnahme |
|---|---|---|
| 1 | Kamera, Eingabe, Bewegung, Wasserläufer, Samen, leere Mangrove | Laufgefühl |
| 2 | Kreisprüfung, Biss, Zwicken, Puste, Tod, Mangrove Rang 1 bis 4 | Trefferzonen, langsames Internet |
| 3 | Flut, alle vier Inseln, 16 Tiere, Verstecke | Flut |
| 4 | HUD, Start, Aufstieg, Tod, Einstieg, Töne | Einstieg |
| 5 | Rang 5 bis 8, Fährten, Computerspieler | Rangtempo, Balance |
| 6 | Rang 9 bis 12, Mondbrunnen, Ereignisse | Balance |
| 7 | Konto, Sammlung, Aufträge, Skins | Speichern |
| 8 | Leistung, Farben, Übersetzung, geschlossener Test | Last, Farben |

**Bilder pro Tier:** Schatten, Rand, Körper, Kopf, Schwanz, dazu zwei Teile für die Fähigkeit. Für 16 Tiere sind das rund 110 Einzelbilder, für alle 48 rund 340.
