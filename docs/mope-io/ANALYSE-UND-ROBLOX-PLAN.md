# mope.io analysiert, und ein eigener Plan für Roblox

Stand: 24. Dezember 2026, mope.io Version 2.3.1. Dieses Dokument hat zwei Teile. Teil A beschreibt mope.io so vollständig, wie es sich ohne Quellcode belegen lässt. Teil B macht daraus einen Katalog und Plan für ein eigenes, klar zweidimensionales Roblox-Spiel mit dem Arbeitstitel **„Krümel & Koloss“**. Gebaut ist noch nichts.

![Vorschau der Spielszene](vorschau/01-spielszene.png)

## Das Wichtigste vorab

- **mope.io in einem Satz:** Du startest als winziges Tier, frisst dich durch 17 Tiers nach oben, jagst Kleinere, fliehst vor Größeren und hältst dabei deinen Wasserbalken gefüllt.
- **Umfang:** 93 spielbare Standardtiere, 42 seltene Formen, vier Hauptbiome und der Vulkan. Dazu 482 gelistete Skins und einige neuere.
- **Hitboxen:** Es gibt keine veröffentlichten Maße. Die Werte in [Abschnitt 7](#7-formen-und-hitboxen) sind eigene Messungen an den Grafiken und damit **Schätzungen**.
- **Größte Schwächen laut Umfrage der Entwickler:** Cheater und Bots (70 %) und Verzögerungen (39 %). Beides gehört bei uns von Anfang an in den Plan.
- **Vorschlag:** Den Kern „klein wird groß“ übernehmen und mit einer eigenen Regel verbinden. Futter hängt als sichtbare Schleppe hinter dir, kann geklaut werden und zählt erst, wenn du es zum Bau bringst.
- **Erste Version:** zwei Lebensräume mit zusammen zwölf eigenen Tieren. Danach wird anhand von Spieltests entschieden, ob ausgebaut wird.

## Wie sicher sind die Angaben?

| Zeichen | Bedeutung |
|---|---|
| **[O]** | Offiziell: selbst auf mope.io gesehen (Startseite, Bestiarium, Einstellungen, HUD-Editor, Changelog) oder im Entwickler-Blog gelesen |
| **[W]** | Aus dem Fan-Wiki. Oft gut, manchmal veraltet oder widersprüchlich |
| **[M]** | Eigene Messung an Grafiken oder am Bildschirm |
| **[S]** | Schätzung oder Schlussfolgerung |

Ich habe keine laufende Partie gespielt. Vor dem Start verlangt mope.io eine Cloudflare-Prüfung, die ein Mensch bestätigen muss. Alles zum Spielgefühl stützt sich daher auf Texte und Bilder. Weitere offene Punkte stehen in [Abschnitt 13](#13-lücken-und-widersprüche).

## Inhalt

**Teil A, mope.io:** [1 Steckbrief](#1-steckbrief) · [2 Spielablauf](#2-spielablauf) · [3 Regeln und Mechanik](#3-regeln-und-mechanik) · [4 Tiere](#4-alle-spielbaren-tiere) · [5 Seltene Formen](#5-seltene-formen-wildtiere-und-entferntes) · [6 Aussehen](#6-aussehen-und-stil) · [7 Hitboxen](#7-formen-und-hitboxen) · [8 Welt und Nahrung](#8-welt-biome-und-nahrung) · [9 Startbildschirm und Menüs](#9-startbildschirm-und-menüs) · [10 HUD und Steuerung](#10-hud-und-steuerung-im-spiel) · [11 Skins und Shop](#11-skins-shop-und-konto) · [12 Modi, Events, Betrieb](#12-modi-events-und-betrieb) · [13 Lücken](#13-lücken-und-widersprüche)

**Teil B, unser Spiel:** [14 Was wir lernen](#14-was-wir-übernehmen-und-was-nicht) · [15 Idee](#15-spielidee-krümel--koloss) · [16 Tierkatalog](#16-eigener-tierkatalog) · [17 Welt](#17-eigene-welt-und-nahrung) · [18 Stil](#18-stil-konsequent-2d) · [19 Trefferflächen](#19-trefferflächen) · [20 Oberfläche](#20-startbildschirm-hud-und-steuerung) · [21 Technik](#21-technik-in-roblox) · [22 Kosmetik und Geld](#22-kosmetik-und-einnahmen) · [23 Bauplan](#23-bauplan) · [24 Risiken](#24-risiken-und-offene-entscheidungen) · [25 Vorschauen](#25-die-fünf-vorschau-ideen) · [26 Quellen](#26-quellen)

---

# Teil A: mope.io

## 1. Steckbrief

| Punkt | Angabe | Beleg |
|---|---|---|
| Art | Mehrspielerspiel im Browser, Blick von oben, Überleben und Entwicklung | [O] |
| Start | 2. Oktober 2016 (einzelne Wiki-Seiten nennen den 4. Oktober) | [W] |
| Entwickler | Stan Tatarnykov (Clickstan), ab September 2020 Addicting Games, seit August 2024 3AM Experiences | [W] |
| Aktuelle Fassung | Neufassung „v2“ seit 20. Juni 2026, Version 2.3.1 vom 24. Dezember 2026 | [O] |
| Plattformen | Browser, Android, iOS | [O] |
| Spieler online | rund 580 weltweit bei meinem Besuch | [O] |
| Server | neun in Europa, Nord- und Südamerika, Asien und Ozeanien | [W] |
| Plätze je Server | Anzeige live „/500“, Wiki nennt 250 | [O], [W] |
| Spielmodus | nur noch Free For All, darin 1-gegen-1-Arena ab Tier 15 | [O], [W] |

## 2. Spielablauf

1. **Einstieg:** Server wählen, auf Play drücken und ein Tier-1-Tier aussuchen. Das Tier bestimmt das Biom.
2. **Fressen:** Futter mit hellgrünem Rand gibt XP. Je höher das Tier, desto mehr Futterarten sind essbar.
3. **Aufsteigen:** Ist der XP-Balken voll, erscheint oben eine Kartenreihe mit Tieren. Wer 15 Sekunden nicht wählt, bekommt automatisch die erste Karte. Nach dem Aufstieg ist man etwa 5 Sekunden unverwundbar. Eine Wahl aus einem anderen Biom versetzt einen dorthin. [W]
4. **Jagen und fliehen:** Rot umrandete Tiere fressen dich, hellgrüne frisst du. Verstecke, Wasser, Hügel und Fähigkeiten entscheiden die Verfolgung.
5. **Versorgen:** Der Wasserbalken sinkt ständig. Ist er leer, verliert man Leben.
6. **Spitze:** Ab Tier 15 kommen Duelle dazu. Danach geht es um den Schwarzen Drachen (10 Mio. XP) und den Königsdrachen.
7. **Tod:** Der Endbildschirm zeigt Zeit, Todesursache, Kills, Duellsiege, XP und Münzen. Man startet mit einem Teil der XP neu. [W]

**Warum das trägt [S]:** Jeder Aufstieg ist sofort sichtbar, das Risiko wächst mit dem Besitz, und die Farben erklären in einer Sekunde, wer gefährlich ist.

**Zahlen der Entwickler [O]:** Neue Spieler brauchen bis Tier 7 im Mittel 7:45 Minuten, angemeldete 5:20. Von den Toden auf Tier 1 gehen 50 % auf andere Spieler und 38 % auf Durst. Das Verdursten ist also eine große Hürde für Anfänger.

## 3. Regeln und Mechanik

### 3.1 Nahrungskette und Umrandung

| Rand | Bedeutung | Farbe |
|---|---|---|
| Hellgrün | Beute oder essbares Futter | `#4AE05E` [W] |
| Rot | Räuber, kann dich fressen | `#EF3C31` [W] |
| Dunkle Biomfarbe | Neutral, man kann sich nur schieben | je nach Biom [W] |
| Hellgrüne Spitze hinten | Schwanz eines Räubers, den du beißen darfst | wie Beute [W] |
| Cyan und Gelb | die beiden Gegner im Duell | [W] |

Zu nah, zu gleich oder zu weit entfernt in der Kette heißt neutral. Ein Tier der Stufe 1 kann zum Beispiel Tiere ab Stufe 6 nicht in den Schwanz beißen. Eine vollständige Tabelle „wer frisst wen“ habe ich nicht gefunden.

### 3.2 Beißen, Schwanzbiss und Leben [W], neuere Werte [O]

- Man beißt mit der **vorderen Hälfte**. Getroffene Tiere blinken rot, werden **kleiner** und drehen sich zum Angreifer.
- **Schwanzbiss:** Beute kann den hinteren Bereich eines Räubers beißen. Er verliert Leben und 2 % seiner XP. Abklingzeit etwa 4 Sekunden.
- Wiederholte Schwanzbisse am selben Räuber bringen nur noch 100 %, 30 % und dann 15 % der XP, bis 45 Sekunden Ruhe war. 56 % der Befragten mochten diese Änderung nicht. [O]
- **Bisse bis zum Tod:** Tier 1 drei, Tiers 13 und 14 fünf, Schwarzer Drache 12 und Königsdrache 18 Lebenspunkte. Im Duell zehn Bisse ohne Heilung.
- Leben heilt langsam nach, schneller an Heilsteinen und durch Aloe. Schwarzer Drache und Königsdrache heilen nicht von selbst.
- Der Lebensbalken erscheint nur bei Schaden über dem Tier und läuft von Grün über Gelb und Orange zu Rot.

### 3.3 Balken [W]

| Balken | Wer | Regel |
|---|---|---|
| Wasser | fast alle | Sinkt laufend. Unter etwa 20 % Warnung und ein blauer Punkt, den alle sehen. Ab etwa 15 % kein Sprint mehr. Leer: Schaden jede Sekunde |
| Lava | Vulkantiere | Ersetzt Wasser, füllt sich in Lava und nahe am Vulkan |
| Energie | Flugsaurier | Füllt sich durch Futter, Fliegen kostet viel |
| Luft | alle Taucher | Erscheint beim Tauchen, bei null taucht man auf. Riesenkrake und Königskrabbe schaffen 90 Sekunden |
| Luft als Hauptbalken | Seemonster | Füllt sich an der Wasseroberfläche |
| XP | alle | Gelb, ganz unten, Beispiel „119 XP / 400 XP“ |

### 3.4 Bewegung und Aktionen

- Das Tier folgt der Maus, es gibt **keine WASD-Steuerung**. Liegt der Zeiger nah am Tier, wird es langsamer. [W]
- **Sprint** kostet 1 % Wasser und geht alle 1,5 Sekunden. **Spucken** kostet 5 % und schubst Futter und Tiere. [W]
- **Tauchen** macht unangreifbar, führt unter Hügeln durch und hat 2 Sekunden Abklingzeit. Nach einem Treffer ist es 1,8 Sekunden gesperrt. [W], [O]
- **Klettern** auf Bäume, Hügel und Felsen können nur bestimmte Tiere. Hügel vergrößern das Sichtfeld. [W]
- **Gelände bremst:** Die offiziellen Werte je Tier stehen in Abschnitt 4. Der Standard ist 50 % in Wasser und Schlamm, Meerestiere schaffen an Land meist nur 25 %. [O]

### 3.5 Zustände [W]

| Zustand | Wirkung | Typische Quelle | Gegenmittel |
|---|---|---|---|
| Betäubt | sehr langsam, keine Fähigkeit | viele Fähigkeiten | abwarten |
| Eingefroren | noch langsamer als betäubt | Yeti, Mammut, Eismonster | abwarten |
| Brennend | Schaden, dreifacher Wasserverlust | Feuer, Lava, Hitze | Wasser oder Loch |
| Vergiftet | Schaden, etwas langsamer, keine Fähigkeit | Kobra, Igel, Giftsee | im Loch kürzer |
| Blutend | wiederholter Schaden | T-Rex, Hai, Kugelfisch | abwarten |
| Schwitzend | starker Wasserverlust mit Tropfenspur | Komodowaran, Schwarze Witwe, Venusfalle | viel trinken |
| Schleimig | rutscht wie auf Eis | Kamel, Frosch | abwarten |
| Zitternd | Schaden, kein Sprint | Riesenskorpion | im Loch kürzer |
| Im Netz | fest oder langsam, Flieger stürzen ab | Spinnen | freikämpfen |
| Schneestatue | festgefroren mit Schaden | Aqua Yeti | abwarten |
| Schnell | kurzer Temposchub | Chilischote | |
| Heilend | Leben und Wasser steigen | Heilstein, Aloe | |
| Unverwundbar | kein Schaden, kein Angriff | Start, Aufstieg, Duellsieg | |

**Falsches Biom:** Alle 15 Sekunden trifft einen Hitze oder Kälte, bis man zurückkehrt. Ausgenommen sind angepasste Tiere. [W]

### 3.6 Verstecke [W]

- **Großes Loch:** für alle außer Tier 17. **Kleines Loch:** nur Tiers 1 bis 6, Kobra, Spinnen und Löwenjunges.
- Drinnen sinkt der Balken halb so schnell und das Sichtfeld schrumpft. Nach etwa 15 Sekunden wird man auch für andere im Loch unsichtbar.
- **Strudel** im Ozean arbeiten mit Luft statt Wasser. In **Höhlen und Iglus** kann man sich gegenseitig schieben.
- Büsche und Beerenbüsche verdecken Tiere darunter, bei großen Tieren nicht mehr.
- Seit 2.3 schickt der Server verdeckte Tiere nicht mehr an Spieler, die sie nicht sehen dürfen. Das nimmt Cheats die Grundlage. [O]

### 3.7 Duell 1 gegen 1

Ab Tier 15, neue Konten zusätzlich erst ab Konto-Level 17 [O]. Zwei Spieler werden in eine Arena gesperrt und beißen sich in den Schwanz. Die Wand verbrennt, die Fläche schrumpft bis auf einen letzten Ring. Danach heilt alle 5 Sekunden, wer zuletzt gebissen hat, und der andere verliert Leben [O]. Einstellbar sind unter anderem dunkler Hintergrund und feste Kamera [W].

## 4. Alle spielbaren Tiere

Abklingzeiten, Dauer, Geschwindigkeit, XP und Merkmale stammen aus dem offiziellen Bestiarium im Spiel **[O]**, dort alle 103 Einträge einzeln ausgelesen. Biomzuordnung nach Bestiarium, der Vulkan ist dort eine Untergruppe von Land. Die Kurzbeschreibungen verbinden Bestiarium und Wiki [O/W]. Die Spalte „Aussehen“ ist meine Beschreibung der Standardgrafik.

**Merkmale:** B klettert auf Bäume, H auf Hügel, F auf Felsen, V versteckt sich in Büschen, K frisst Knochen.

**Tempo an Land** ist für alle 100 %, außer: reine Meerestiere 25 %, Krabbe 34 %, Königskrabbe 42 %. Schildkröte, Flamingo und Pelikan laufen auch an Land mit 100 %. Prozentwerte beziehen sich auf das eigene Grundtempo. Absolute Geschwindigkeiten veröffentlicht das Spiel nicht.

**Tier 1, ab 0 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Maus (Mouse) | Land | Wasser spucken | – / – | 50 / 50 | B | blaugrau, große rosa Ohren, dünner Schwanz |
| Garnele (Shrimp) | Ozean | Wasser spucken | – / – | 100 / 50 | – | orange, gebogener Fächerschwanz, Fühler |
| Streifenhörnchen (Chipmunk) | Arktis | Wasser spucken | – / – | 50 / 50 | B | ockerbraun mit Längsstreifen, buschiger Schwanz |
| Kängururatte (Kangaroo Rat) | Wüste | Wasser spucken, dazu eine Zweitfähigkeit (8 s), deren Wirkung das Bestiarium nicht nennt | – / – | 50 / 50 | – | sandbraun, langer Schwanz |

**Tier 2, ab 100 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Kaninchen (Rabbit) | Land | Gräbt ein kleines Versteckloch | 20 / – | 50 / 100 | – | graubraun, lange Ohren |
| Taube (Pigeon) | Land | Fliegt | 8 / 20 | 50 / 50 | B H | blaugrau, seitliche Flügel |
| Forelle (Trout) | Ozean | Temposchub | 2,5 / 5 | 100 / 50 | – | rötlich, breite Flossen |
| Schneehase (Arctic Hare) | Arktis | Rollt laut Bestiarium einen Schneeball, laut Hinweistext und Wiki gräbt er ein Loch | 6 / 3 | 50 / 50 | – | weiß, lange Ohren |
| Wüstenhörnchen (Desert Chipmunk) | Wüste | Spuckt Futter aus und sprintet | 9 / – | 50 / 50 | B | orangebraun mit Streifen |

**Tier 3, ab 400 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Maulwurf (Mole) | Land | Gräbt sich unter allem durch | 10 / solange gehalten | 73 / 100 | – | dunkelbraun, helle Grabpfoten |
| Huhn (Chicken) | Land | Flattert und rennt | 6 / 4 | 50 / 100 | B H | braun, roter Kamm |
| Krabbe (Crab) | Ozean | Zieht sich in den Panzer zurück | 1 / solange gehalten | 100 / 17 | H F | rot, breit, zwei Scheren |
| Pinguin (Penguin) | Arktis | Rutscht auf Eis, springt zweitens über Wasser (4 s) | – / solange gehalten | 100 / 50 | – | schwarz mit hellem Gesicht, kleine Flügel |
| Erdmännchen (Meerkat) | Wüste | Gräbt sich unter allem durch | 10 / solange gehalten | 50 / 100 | – | goldbraun, dunkle Augenflecken |

**Tier 4, ab 1.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Schwein (Pig) | Land | Stinkwolke, auch auf Schlamm und Löcher | 11 / – | 100 / 100 | – | rosa, Rüssel, Ringelschwanz |
| Specht (Woodpecker) | Land | Pickt an Bäumen, fliegt | 8 / 5 | 50 / 50 | B H | schwarz mit roter Kappe, langer Schnabel |
| Seepferdchen (Seahorse) | Ozean | Temposchub | 4 / 1 | 100 / 50 | – | gelbgrün, Rückenkamm, schmaler Schwanz |
| Robbe (Seal) | Arktis | Rutscht auf Eis | – / solange gehalten | 100 / 50 | H F | weißgrau, breite Flossen |
| Gürteltier (Armadillo) | Wüste | Rollt sich zur Kugel | 9,5 / 6 | 50 / 50 | H | graubraun, Panzerbänder |

**Tier 5, ab 2.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Hirsch (Deer) | Land | Scharrt Futter frei | 10 / 6,5 | 50 / 50 | – | braun, Geweih |
| Flamingo | Ozean | Sucht im Wasser Futter, fliegt vom Hügel | 10 / 6,5 | 100 / 50 | B H | hellrosa, dunkle Schnabelspitze |
| Kalmar (Squid) | Ozean | Stößt nach einem Treffer Tinte aus | 8 / – | 100 / 50 | – | türkisgrün, Tentakel hinten |
| Rentier (Reindeer) | Arktis | Scharrt Futter frei | 10 / 6,5 | 50 / 50 | – | graubraun, großes Geweih |
| Gazelle | Wüste | Hoher Sprung über Tiere und Hindernisse | 9 / 8 | 50 / 50 | B H F | sandorange, zwei schlanke Hörner |

**Tier 6, ab 4.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Igel (Hedgehog) | Land | Stellt giftige Stacheln auf | 8 / 15 | 50 / 50 | V | braun, Stachelrand |
| Fuchs (Fox) | Land | Zieht andere aus Verstecklöchern | 9 / 0,5 | 50 / 50 | B V | orange, weiße Schnauze, buschiger Schwanz |
| Pfau (Peacock) | Land | Hypnotisiert mit dem Rad, fliegt | 10 / 6 | 50 / 50 | B H V | bläulich mit rosafarbenem Mittelwert, großes Rad |
| Qualle (Jellyfish) | Ozean | Nesselnde Tentakel | 1,5 / – | 100 / 50 | V | rosa, durchscheinend, Tentakel |
| Polarfuchs (Arctic Fox) | Arktis | Zieht andere aus Verstecklöchern | 9 / 0,5 | 50 / 50 | B V | weiß, buschiger Schwanz |
| Fennek (Fennec Fox) | Wüste | Winselt Schallwellen | 12 / – | 50 / 50 | V | cremegelb, sehr große Ohren |

**Tier 7, ab 12.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Zebra | Land | Tritt zur Seite | 8,7 / – | 50 / 50 | V | weiß mit schwarzen Streifen |
| Esel (Donkey) | Land | Tritt nach hinten | 8,7 / – | 50 / 100 | V | graubraun, lange Ohren |
| Ara (Macaw) | Land | Ahmt andere Tiere nach, fliegt | 5 / solange gehalten | 50 / 50 | B H V | rot mit bunten Flügeln |
| Schildkröte (Turtle) | Ozean | Zieht sich in den Panzer zurück | 1 / solange gehalten | 100 / 50 | H F V | braungrün, runder Panzer, vier Flossen |
| Moschusochse (Muskox) | Arktis | Sturmangriff mit den Hörnern | 8,5 / 3 | 50 / 50 | V | dunkelgrau, zottig, geschwungene Hörner |
| Warzenschwein (Warthog) | Wüste | Wühlt Futter frei und stürmt | 10 / 4 | 50 / 50 | V | ockerbraun, Mähne, Hauer |

**Tier 8, ab 25.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Kobra (Cobra) | Land | Spuckt Gift, giftiger Biss | 7 / 10 | 50 / 100 | B V | schwarz, aufgestellter Halsschild |
| Gepard (Cheetah) | Land | Temposchub | 5 / – | 50 / 50 | B V | gelbbraun mit Punkten |
| Stachelrochen (Stingray) | Ozean | Stromschlag im Umkreis | 8 / 0,3 | 100 / 50 | V | grau, rautenförmig und sehr breit |
| Wolf | Arktis | Heult und schwächt damit Beute | 6,5 / 1,5 | 50 / 50 | V | grau, spitze Ohren |
| Schneeeule (Snowy Owl) | Arktis | Fliegt und stößt auf das Fadenkreuz herab | 12 / 10 | 50 / 50 | B H V | weiß, runder Kopf, Flügel |
| Kamel (Camel) | Wüste | Spuckt rutschigen Schleim | 7 / 1 | 50 / 100 | V | sandfarben, Höcker, länglich |

**Tier 9, ab 40.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Gorilla | Land | Wirft Früchte von Baum oder Hügel | 6 / – | 75 / 50 | B H V | dunkelgrau, sehr rund, kräftige Arme |
| Tukan (Toucan) | Land | Fliegt und wirft Früchte | 10 / 7,2 | 50 / 50 | B H V | schwarz, großer bunter Schnabel |
| Kugelfisch (Pufferfish) | Ozean | Bläst sich auf und wird stachelig | 6,5 / 5 | 100 / 50 | V | gelbbraun, rund, kurze Stacheln |
| Schneeleopard (Snow Leopard) | Arktis | Temposchub | 5 / – | 50 / 50 | B H F V | hellgrau mit Flecken |
| Klapperschlange (Rattlesnake) | Wüste | Rasselt und betäubt | 12 / 7 | 50 / 100 | B V | braun gemustert, Rassel am Ende |

**Tier 10, ab 60.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Bär (Bear) | Land | Prankenhieb | 5,5 / 0,1 | 80 / 50 | B H V | braun, fast rund, runde Ohren |
| Löwe (Lion) | Land | Brüllt und stößt zurück | 10 / 1,5 | 50 / 50 | V | gelb, dunkle Mähne |
| Schwertfisch (Swordfish) | Ozean | Sturmangriff mit dem Schwert | 7,5 / 3 | 100 / 50 | V | blau, langes Schwert |
| Pelikan (Pelican) | Ozean | Schöpft Wasser und Beute, wirft sie ab | 10 / 10 | 100 / 50 | B H V | weiß, großer Schnabel |
| Walross (Walrus) | Arktis | Rutscht auf Eis | – / solange gehalten | 100 / 50 | H F V | braun, breit, zwei Stoßzähne |
| Gobibär (Gobi Bear) | Wüste | Prankenhieb | 8,5 / 0,1 | 50 / 50 | B H F V | rotbraun, fast rund |
| Hyäne (Hyena) | Wüste | Lacht und schwächt | 8 / 1,8 | 50 / 50 | V K | sandfarben mit dunklen Flecken |

**Tier 11, ab 90.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Krokodil (Crocodile) | Land | Packt Beute und schleift sie mit | 11 / 6 | 100 / 100 | V K | grün, langer Schwanz, lange Schnauze |
| Tiger | Land | Tarnt sich als Busch, springt aus dem Hinterhalt | 8 / 6 | 100 / 50 | B H V | orange mit schwarzen Streifen |
| Falke (Falcon) | Land | Sturzflug auf das Fadenkreuz | 9 / 10 | 50 / 50 | B H V | graubraun, spitze Flügel |
| Krake (Octopus) | Ozean | Tarnt sich, betäubt den Beißer | 6 / solange gehalten | 100 / 50 | V | orange, acht Arme rundum |
| Vielfraß (Wolverine) | Arktis | Knurrt und stößt zurück | 9,5 / 0,9 | 100 / 100 | B V K | dunkelbraun mit hellen Seitenstreifen |
| Schraubenziege (Markhor) | Arktis | Kopfstoß, wirft in die Luft | 7 / solange gehalten | 50 / 50 | B H F V | hellgrau, gedrehte Hörner |
| Geier (Vulture) | Wüste | Trägt Dinge und lässt sie fallen | 12 / 6 | 50 / 50 | B H F V K | braun, kahler Kopf, Halskrause |

**Tier 12, ab 145.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Nashorn (Rhino) | Land | Sturmangriff mit dem Horn | 8 / 3,5 | 70 / 100 | V | grau, zwei Hörner |
| Giraffe | Land | Stampft | 5 / 3,6 | 50 / 50 | V | gelb mit braunen Flecken |
| Adler (Eagle) | Land | Hebt Beute in die Luft | 13 / 7,5 | 50 / 50 | B H V | braun, weißer Kopf |
| Hai (Shark) | Ozean | Beißt fest und lässt bluten | 9 / 5 | 100 / 50 | V | blaugrau, Rückenflosse, lange Seitenflossen |
| Eisbär (Polar Bear) | Arktis | Prankenhieb | 5,5 / 0,1 | 100 / 50 | B H V | weiß, fast rund |
| Bison | Wüste | Sturmangriff, wirft Tiere hoch | 9 / 3 | 50 / 50 | V | braun, zottige Schultern, kurze Hörner |

**Tier 13, ab 350.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Flusspferd (Hippo) | Land | Lautes Grollen in Wellen | 11,5 / 1 | 100 / 100 | V | graulila, breites Maul |
| Boa (Boa Constrictor) | Land | Umschlingt und erstickt | 7 / 6 | 50 / 100 | B H V | olivbraun gemustert |
| Strauß (Ostrich) | Land | Legt Eier und lenkt die Küken | 3 / 3 | 50 / 100 | V | schwarz-weiß, langer Hals, Flügel |
| Schwertwal (Killer Whale) | Ozean | Schickt Wellen aus | 10 / 5 | 100 / 50 | V | schwarz mit weißen Flecken |
| Säbelzahntiger (Sabertooth Tiger) | Arktis | Doppelter Prankenhieb | 6 / 0,1 | 100 / 50 | H V | goldbraun, lange Eckzähne |
| Komodowaran (Komodo Dragon) | Wüste | Biss, der Wasser entzieht | 10 / 1 | 50 / 100 | B V K | graugrün, sehr lang, gespaltene Zunge |

**Tier 14, ab 650.000 XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Elefant (Elephant) | Land | Schlägt mit dem Rüssel | 5,5 / 0,2 | 75 / 80 | V | blaugrau, große Ohren, Rüssel |
| Riesenspinne (Giant Spider) | Land | Legt Netze | 8 / 15 | 50 / 50 | B H V | braun, acht lange Beine |
| Kasuar (Cassowary) | Land | Rennt an und tritt | 8 / 5,5 | 85 / 80 | V | schwarz, blauer Hals, Helm |
| Blauwal (Blue Whale) | Ozean | Schwanzschlag mit Welle | 5,5 / 0,8 | 100 / 50 | V | dunkelblau, breite Fluke |
| Mammut (Mammoth) | Arktis | Rollt einen wachsenden Schneeball | 6 / 1,3 | 80 / 50 | V | rotbraun, zottig, Stoßzähne |
| Schwarze Witwe (Blackwidow Spider) | Wüste | Angelt mit einem Netzfaden | 8 / solange gehalten | 50 / 100 | B H F V | schwarz mit rotem Zeichen, acht Beine |

**Tier 15, ab 1 Mio. XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Drache (Dragon) | Land | Feuerball, fliegt über alles | 2 / – | 100 / 100 | H F V | grün, breite Flügel |
| T-Rex | Land | Packt und schleift, lässt bluten | 10 / 5,5 | 50 / 100 | V K | dunkelrot, sehr lang, großes Maul |
| Riesenkrake (Kraken) | Ozean | Strudel | 10 / 3,5 | 100 / 50 | V | olivgrün, Tentakel rundum |
| Königskrabbe (King Crab) | Ozean | Schlägt mit den Scheren | 8 / 0,5 | 100 / 21 | H F V | rot, stachelig, ungleiche Scheren |
| Yeti | Arktis | Tarnt sich als Schnee, friert ein | 8 / solange gehalten | 50 / 50 | H V | weiß, fast kreisrund |
| Flugsaurier (Pterodactyl) | Wüste | Sturzflug mit Greifen, eigener Energiebalken | 16 / solange gehalten | 50 / 50 | B H F V K | rotbraun, spannweite Hautflügel |
| Phönix (Phoenix) | Vulkan | Verfolgender Feuerwirbel | 9,5 / 3 | 50 / 100 | H F V | orange, Flammenflügel |

**Tier 16, ab 5 Mio. XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Dinomonster (Dino Monster) | Land | Rennt an und schleudert hoch | 12 / 2,5 | 50 / 100 | H V K | braun, lang, stachelig |
| Seemonster (Sea Monster) | Ozean | Riesiger Strudel, Luft statt Wasser | 10 / 4,5 | 100 / 50 | V K | blaugrün, Flossen und Tentakel |
| Eismonster (Ice Monster) | Arktis | Eiskristalle, die einfrieren | 3 / – | 80 / 50 | H F V K | hellblau, Eiszacken |
| Riesenskorpion (Giant Scorpion) | Wüste | Greift und sticht, Opfer zittert | 8 / 2,5 | 50 / 100 | H F V K | schwarz, Scheren und Stachel |
| Lavamonster (Lava Monster) | Vulkan | Riesiges Senkloch | 9 / 4 | 50 / 100 | H F V K | dunkelrot, glühende Risse |

**Tier 17, ab 10 Mio. XP**

| Tier (Spielname) | Biom | Fähigkeit | Abklingzeit / Dauer in s | Tempo Wasser / Schlamm in % | Merkmale | Aussehen |
|---|---|---|---|---|---|---|
| Schwarzer Drache (Black Dragon) | Vulkan | Mehrere Feuerbälle; Zweitfähigkeit Fliegen (14 s) | 2 / – | 100 / 100 | H F V K | schwarz mit roten Akzenten, größte Flügel |
| Königsdrache (King Dragon) | Vulkan | Feuerstrahl und Schwanzschlag (Wiki, im Bestiarium verdeckt) | ? / ? | ? / ? | – | schwarz mit goldenen Akzenten, größte Form im Spiel |

**Königsdrache:** Im Bestiarium steht er als „???“. Man bekommt ihn, wenn man als Schwarzer Drache alle 13 dort gezeigten Spitzentiere frisst, oder mit Glück 1 zu 1.000 im Aufstiegsmenü. [O]

**Passive Eigenschaften, die mehrere Tiere teilen [W]:** Tier-1-Tiere und das Huhn sprinten bei Verletzung automatisch los. Gepard und Strauß dürfen öfter sprinten. Wölfe, Rentiere und andere arktische Tiere lenken gut auf Eis. Kobra, Klapperschlange und andere haben giftige Bisse. Drachen und Phönix schweben über Gelände.

## 5. Seltene Formen, Wildtiere und Entferntes

### 5.1 Alle 42 seltenen Formen

Die Chance gilt je Aufstiegsmenü. Quoten aus dem Bestiarium [O].

| Grundtier | Seltene Formen |
|---|---|
| Taube | Dove (Weiße Taube) 1:10 |
| Schwein | Pinky Pig 1:10 · Stinky Pig 1:500 |
| Hirsch | Doe (Hirschkuh) 1:5 · Marsh Deer (Sumpfhirsch) 1:100 |
| Rentier | Musk Deer (Moschustier) 1:40 |
| Esel | Jackass 1:56 |
| Ara | Blue Macaw 1:10 · Spix's Macaw 1:3.000 |
| Gepard | Jaguar 1:10 · Leopard 1:11 · Black Panther 1:100 |
| Tukan | Choco 1:3 · Keel-billed 1:4 · Fiery 1:8 · Lava 1:125 · Helmeted Hornbill 1:3.000 |
| Kugelfisch | Yellow Pufferfish 1:3 · Demonfish 1:80 |
| Löwe | Black-Maned 1:77 · White 1:200 · Black 1:500 · Lioness 1:9 · White Lioness 1:200 · Black Lioness 1:500 · Lion Cub 1:19 · White Cub 1:200 · Black Cub 1:500 |
| Tiger | White Tiger 1:20 |
| Falke | Predator Falcon 1:80 · Shaheen Falcon 1:4.000 |
| Schraubenziege | Big Goat 1:47 |
| Geier | Argentavis 1:2.500 |
| Nashorn | White Rhino 1:250 · Black Rhino 1:500 |
| Giraffe | White Giraffe 1:47 · Giraffe Family 1:70 |
| Adler | Golden Eagle 1:250 · Harpy Eagle 1:7.000 · Greater Spotted Eagle 1:7.000 |
| Yeti | Aqua Yeti 1:30 · The Forgotten One 1:300 |

Der Königsdrache ist mit 1:1.000 ebenfalls selten, zählt hier aber zu den 93 Standardtieren.

Manche seltenen Formen sind nur Schmuck, andere spielen sich anders: Die Lava-Variante des Tukans trinkt Lava, Argentavis lässt schwerere Dinge fallen, die Giraffenfamilie besteht aus drei Tieren und der Shaheen-Falke nimmt bei einer Fehllandung selbst Schaden [W], [O].

Seltenheitsfarben laut Wiki: ungewöhnlich `#74e18c`, selten `#4cafff`, episch `#a366ff`, legendär `#fcd13a`, mythisch `#ff5a8f`. Eine andere Wiki-Seite nennt leicht abweichende Töne.

### 5.2 Wildtiere, die niemand spielen kann [O]

Lemming (Tier 1), Entenküken (3), Biene (6), Frosch, Ente, Wütende Ente (7), Schnecke (8) und das Straußenküken (13). Dazu stehen zwei Einträge mit unfertigem Namen im Bestiarium („girabie.name“ und „momaffie.name“). Das sind vermutlich Jungtiere aus einer Aktion, die nicht übersetzt wurden [S].

### 5.3 Entfernt, verworfen oder nie erschienen [W]

- **Entfernt:** Waldtiere (Tarsier, Chukar, Flying Lizard, Kakapo, Swinehoe- und Goldfasan, Raven, Turkey, Bigfoot), Snowman, Snowgirl, Santa, Bird Monster, Girabie und Momaffie als spielbare Tiere.
- **Verworfen:** Snake, Manta Ray, Coyote, Loch-Ness-Monster, Megalodon.
- **Angekündigt, nie erschienen:** Tiefseetiere wie Anglerfisch, Fangzahnfisch und Kragenhai.

## 6. Aussehen und Stil

- **Blick:** genau von oben. Die Tiere schauen im Ruhezustand nach unten und drehen sich in Laufrichtung. [O]
- **Bauplan:** ein fast runder Körper, Kopf vorn angesetzt, kurze Glieder und Schwanz dahinter. Dadurch funktionieren 93 Tiere mit derselben Drehung und Kollision. [M]
- **Augen:** groß, schwarz, mit weißem Lichtpunkt. Sie sind das stärkste Wiedererkennungsmerkmal.
- **Flächen:** satte Farben mit weichen Verläufen und leichtem Schlagschatten. Um das Tier liegt ein kreisförmiger Rand in der Biomfarbe.
- **Boden:** kräftige Grundfarbe mit feinem Gitter. Land ist hellgrün, Ozean dunkelblau, Arktis weiß, Wüste beige und der Vulkan dunkelorange. [W]
- **Gelände:** graue, unregelmäßige Felsen, runde Hügel in Biomfarbe, konzentrisch gezeichnete Löcher. [O], [W]
- **Rückmeldung:** rotes Aufblinken, Schrumpfen bei Schaden, kreisende gelbe Punkte bei Betäubung, vier Blasen beim Tauchen. [W]
- **Ton:** wenige Klänge. Belegt sind Klick, Fressgeräusch, Umschaltgeräusch und wenige Sekunden Musik beim Start. [W]
- **Anpassung:** sieben Farbthemen mit über 60 änderbaren Farben, darunter ein Thema für Farbfehlsichtigkeit. Dazu drei Grafikstufen: Full, Fast und Clear. [O]

## 7. Formen und Hitboxen

> **Achtung, Schätzung.** Das Spiel veröffentlicht keine Hitbox-Maße. Ich habe die 93 Standardgrafiken vermessen. Das zeigt, wie groß ein passender Körperkreis **in der Grafik** wäre. Ob der Server genau diesen Kreis benutzt, ist nicht belegt.

### 7.1 Was belegt ist

- Die vordere Hälfte beißt, der hintere Bereich ist verwundbar. Tier-1-Tiere, Kaninchen und Krabbe haben keinen Schwanzbereich. [W]
- Tiere schieben sich gegenseitig, die Kraft hängt von der Größe ab. [W]
- Tiere wachsen innerhalb ihres Tiers weiter. Der Changelog nennt Größenwerte: Gürteltier 50 bis 70, nun 36 bis 52, Königsdrache höchstens 256 statt 260. **Einheit und Bezug (Radius oder Durchmesser) stehen nicht dabei.** [O]
- Fähigkeiten haben eigene Trefferflächen, die oft nicht zur Grafik passen. Beispiele [W]: Beim Specht ist sie winzig, beim Kasuar sehr kurz, beim Esel kaum länger als die Hufe. Beim Riesenskorpion reicht sie weiter nach vorn, als man sieht. Beim Komodowaran ist sie klein, bleibt aber lange aktiv.
- Der aufgeblasene Kugelfisch hat eine größere Trefferfläche. [W]

### 7.2 Mein Modell [S]

| Bereich | Geschätzte Form | Begründung |
|---|---|---|
| Körper | Kreis um die Bildmitte | Runder Rand im Bestiarium, gleichmäßiges Schieben |
| Maul | vordere Kreishälfte | „vordere Hälfte beißt“ |
| Schwanz | kleiner Abschnitt am hinteren Rand | Hellgrüne Spitze hinten |
| Flügel, Beine, Hörner | wahrscheinlich nur Bild | Sie ragen aus dem Rand heraus |

### 7.3 Messergebnis [M]

Gemessen wurde der größte Kreis, der ganz in die Figur passt.

- Im Mittel (Median) ist eine Figur **1,26-mal so lang wie breit**.
- Der Kreis hat im Median **92 % der Breite** und **72 % der Länge**. Seine Mitte liegt bei etwa 45 bis 56 % der Länge.
- Am rundesten sind Yeti, Gorilla, Gobibär und Bär. Am weitesten weg vom Kreis liegen Schwertfisch, Hai, Riesenskorpion, Komodowaran und Stachelrochen.

**Lesehilfe:** „Kreis : Länge 0,71“ heißt, der Kreisdurchmesser entspricht 71 % der Figurlänge. „Füllgrad“ ist der Anteil der Figurfläche, der im Kreis liegt. Ein niedriger Wert bedeutet viele abstehende Teile.

<details>
<summary><b>Messwerte aller 93 Tiere aufklappen</b></summary>

| Tier | Länge : Breite | Kreis : Breite | Kreis : Länge | Füllgrad |
|---|---|---|---|---|
| Maus | 1,37 | 0,98 | 0,71 | 0,88 |
| Garnele | 1,09 | 0,73 | 0,67 | 0,65 |
| Streifenhörnchen | 1,39 | 0,98 | 0,71 | 0,81 |
| Kängururatte | 1,37 | 0,97 | 0,71 | 0,87 |
| Kaninchen | 1,26 | 0,97 | 0,77 | 0,89 |
| Taube | 1,18 | 0,89 | 0,76 | 0,83 |
| Forelle | 1,08 | 0,80 | 0,74 | 0,78 |
| Schneehase | 1,28 | 0,96 | 0,75 | 0,89 |
| Wüstenhörnchen | 1,37 | 0,97 | 0,71 | 0,82 |
| Maulwurf | 1,36 | 0,99 | 0,73 | 0,89 |
| Huhn | 1,22 | 0,92 | 0,76 | 0,85 |
| Krabbe | 1,03 | 0,86 | 0,84 | 0,75 |
| Pinguin | 1,25 | 0,89 | 0,71 | 0,84 |
| Erdmännchen | 1,40 | 0,99 | 0,71 | 0,89 |
| Schwein | 1,26 | 0,98 | 0,77 | 0,90 |
| Specht | 1,29 | 0,92 | 0,71 | 0,86 |
| Seepferdchen | 1,46 | 0,98 | 0,67 | 0,87 |
| Robbe | 0,93 | 0,67 | 0,72 | 0,77 |
| Gürteltier | 1,31 | 0,96 | 0,73 | 0,88 |
| Hirsch | 1,28 | 0,99 | 0,77 | 0,92 |
| Flamingo | 1,28 | 0,92 | 0,72 | 0,84 |
| Kalmar | 1,43 | 0,94 | 0,66 | 0,67 |
| Rentier | 1,26 | 0,96 | 0,76 | 0,90 |
| Gazelle | 1,26 | 0,96 | 0,76 | 0,88 |
| Igel | 1,22 | 0,96 | 0,79 | 0,89 |
| Fuchs | 1,29 | 0,92 | 0,71 | 0,84 |
| Pfau | 1,49 | 0,96 | 0,64 | 0,77 |
| Qualle | 1,30 | 0,93 | 0,72 | 0,84 |
| Polarfuchs | 1,29 | 0,92 | 0,71 | 0,84 |
| Fennek | 1,31 | 0,92 | 0,70 | 0,85 |
| Zebra | 1,33 | 0,92 | 0,69 | 0,88 |
| Esel | 1,39 | 0,93 | 0,67 | 0,87 |
| Ara | 1,24 | 0,89 | 0,72 | 0,84 |
| Schildkröte | 1,07 | 0,73 | 0,69 | 0,73 |
| Moschusochse | 1,29 | 0,93 | 0,72 | 0,84 |
| Warzenschwein | 1,30 | 0,91 | 0,70 | 0,86 |
| Kobra | 1,41 | 0,98 | 0,70 | 0,89 |
| Gepard | 1,29 | 0,94 | 0,73 | 0,90 |
| Stachelrochen | 0,96 | 0,57 | 0,60 | 0,69 |
| Wolf | 1,38 | 0,96 | 0,69 | 0,85 |
| Schneeeule | 1,07 | 0,87 | 0,82 | 0,84 |
| Kamel | 1,52 | 0,99 | 0,65 | 0,86 |
| Gorilla | 1,04 | 0,93 | 0,89 | 0,84 |
| Tukan | 1,33 | 0,89 | 0,66 | 0,79 |
| Kugelfisch | 1,01 | 0,75 | 0,74 | 0,84 |
| Schneeleopard | 1,26 | 0,95 | 0,75 | 0,91 |
| Klapperschlange | 1,31 | 0,98 | 0,75 | 0,93 |
| Bär | 1,13 | 0,96 | 0,85 | 0,93 |
| Löwe | 1,24 | 0,90 | 0,73 | 0,84 |
| Schwertfisch | 1,33 | 0,75 | 0,56 | 0,76 |
| Pelikan | 1,27 | 0,91 | 0,72 | 0,83 |
| Walross | 0,95 | 0,66 | 0,70 | 0,76 |
| Gobibär | 1,09 | 0,95 | 0,88 | 0,93 |
| Hyäne | 1,26 | 0,97 | 0,77 | 0,91 |
| Krokodil | 1,48 | 0,99 | 0,67 | 0,83 |
| Tiger | 1,36 | 0,99 | 0,73 | 0,89 |
| Falke | 1,27 | 0,91 | 0,72 | 0,81 |
| Krake | 0,98 | 0,68 | 0,70 | 0,53 |
| Vielfraß | 1,39 | 0,97 | 0,70 | 0,83 |
| Schraubenziege | 1,24 | 0,92 | 0,74 | 0,85 |
| Geier | 1,25 | 0,91 | 0,73 | 0,85 |
| Nashorn | 1,30 | 0,99 | 0,76 | 0,87 |
| Giraffe | 1,31 | 0,88 | 0,67 | 0,88 |
| Adler | 1,22 | 0,91 | 0,74 | 0,82 |
| Hai | 1,31 | 0,75 | 0,57 | 0,69 |
| Eisbär | 1,13 | 0,95 | 0,84 | 0,92 |
| Bison | 1,30 | 0,91 | 0,70 | 0,84 |
| Flusspferd | 1,25 | 0,98 | 0,78 | 0,86 |
| Boa | 1,41 | 0,99 | 0,70 | 0,90 |
| Strauß | 1,05 | 0,79 | 0,76 | 0,77 |
| Schwertwal | 1,03 | 0,72 | 0,70 | 0,71 |
| Säbelzahntiger | 1,24 | 0,87 | 0,70 | 0,86 |
| Komodowaran | 1,63 | 0,97 | 0,60 | 0,79 |
| Elefant | 1,33 | 0,92 | 0,69 | 0,83 |
| Riesenspinne | 1,08 | 0,80 | 0,73 | 0,70 |
| Kasuar | 1,19 | 0,93 | 0,78 | 0,88 |
| Blauwal | 1,09 | 0,73 | 0,67 | 0,74 |
| Mammut | 1,33 | 0,92 | 0,69 | 0,85 |
| Schwarze Witwe | 0,87 | 0,66 | 0,75 | 0,69 |
| Drache | 1,03 | 0,74 | 0,72 | 0,77 |
| T-Rex | 1,65 | 1,00 | 0,60 | 0,75 |
| Riesenkrake | 0,99 | 0,71 | 0,72 | 0,65 |
| Königskrabbe | 0,99 | 0,78 | 0,79 | 0,66 |
| Yeti | 1,00 | 0,92 | 0,92 | 0,89 |
| Flugsaurier | 1,22 | 0,84 | 0,69 | 0,66 |
| Phönix | 1,20 | 0,87 | 0,73 | 0,75 |
| Dinomonster | 1,56 | 0,95 | 0,61 | 0,76 |
| Seemonster | 1,09 | 0,73 | 0,67 | 0,72 |
| Eismonster | 1,12 | 0,88 | 0,79 | 0,79 |
| Riesenskorpion | 1,25 | 0,71 | 0,57 | 0,56 |
| Lavamonster | 1,15 | 0,81 | 0,70 | 0,79 |
| Schwarzer Drache | 0,90 | 0,69 | 0,77 | 0,75 |
| Königsdrache | 0,92 | 0,66 | 0,72 | 0,71 |

</details>

## 8. Welt, Biome und Nahrung

### 8.1 Aufbau der Karte [W]

```text
+-------------------------------------+
|               ARKTIS                |
+--------+-------------------+--------+
|        |       LAND        |        |
| OZEAN  ~~~~~~ (VULKAN) ~~~~~  OZEAN |
|        |                   |        |
+--------+-------------------+--------+
|                WÜSTE                |
+-------------------------------------+
```

Die Karte ist rechteckig, Hügel und Wasserstellen werden bei jedem Serverstart neu verteilt. Im Wiki sind fünf Kartenlayouts beschrieben. Welche davon gerade laufen, konnte ich nicht prüfen.

| Biom | Besonderheiten | Spielzeit-Anteil [O] |
|---|---|---|
| Land | Seen, Schlamm, Bäume, Giftsee, viele Beeren und Pilze | 44,3 % |
| Ozean | Wasser füllt sich von selbst, Strudel statt Löcher, Inseln, Strand | 18,6 % |
| Arktis | Rutschige Eisflächen, Iglus, kaltes Wasser bremst Fremde | 12,8 % |
| Wüste | Wasser sinkt schneller, Treibsand, wandernde Oasen, Venusfallen, viel XP | 12,8 % |
| Vulkan | Lava, großer Heilstein, regelmäßige Ausbrüche | 11,5 % |

### 8.2 Gelände [W]

| Element | Wirkung |
|---|---|
| Hügel | Hindernis, für Kletterer Aussichtspunkt mit größerem Sichtfeld |
| Felsen | Hindernis, nur für wenige Kletterer, kein größeres Sichtfeld |
| Baum | Zwei Ebenen, unten durchlaufen oder auf der Krone stehen |
| Wasserstelle, See, Fluss | Trinken, Tauchen, Flüsse haben Strömung |
| Schlamm, Treibsand | Bremst die meisten Tiere, Schlamm wirkt kurz nach |
| Eis | Rutschen ohne Halt |
| Lava | Brand, für Vulkantiere Nahrung |
| Busch, Beerenbusch, Planktonbusch | Sichtschutz und Futterquelle |
| Heilstein | Füllt Leben und Wasser, gibt etwas XP |

### 8.3 Nahrung [W]

XP-Werte stammen aus dem Wiki und können nach v2 abweichen.

| Nahrung | XP | Ab Tier | Ort |
|---|---|---|---|
| Beere, arktische Beere, Plankton | 1 bis 6 | 1, für höhere Tiers nicht mehr essbar | Land, Arktis, Ozean |
| Dattel | 5 bis 20 | 1 | Wüste |
| Brauner Pilz | 10 bis 15 | 4 | Land, Schlamm |
| Seegras | 12 | 6 | Ozean |
| Himbeere | 20 bis 50 | 3 | Büsche |
| Kaktusfeige | 20 bis 60 | 3 bis 11 | Wüste |
| Karotte | 48 | 2 | Schlamm |
| Seestern | 75 | 6 | Ozean, Strand |
| Seerosenblatt | 75 bis 200 | 5 | Seen |
| Roter Pilz | 150 bis 300 | 6 | Land, Vulkan |
| Moltebeere | 150 bis 450 | 5 | Arktis |
| Mango | 20 bis 300 | 4 | Venusfallen |
| Orange | 110 bis 350 | 10 | Wüste |
| Seetang | 200 bis 1.000 | 6 | Ozean |
| Kokosnuss | 200 bis 1.500 | 8 | Bäume |
| Muschel | 400 bis 800 | 11 | Ozean |
| Wassermelonenstück | 500 | 6 | Vulkan |
| Melonenstück | 660 | 6 | Wüste |
| Banane | 800 | 8 | Bäume |
| Arktische Nuss | 1.000 | 7 | Arktis |
| Birne | 1.200 | 7 | Büsche |
| Melone | 1.000 bis 3.000 | 7 | Treibsand |
| Ganze Wassermelone | 1.200 bis 4.800 | 11 | Vulkan |
| Honigwabe | 3.400 bis 4.000 | 1 | Bienenstock |
| Pilzbusch | 3.400 bis 12.000 | 9 | Land, Arktis |
| Fechterschnecke (Conch) | 3.400 bis 12.000 | 11 | Ozean |
| Aloe (ganze Pflanze) | 18.000 bis 36.000 | 11 | Wüste |
| Kaktus | 4.000 bis 105.000 | 12 | Wüste |
| Kleines, mittleres, großes Fleisch | 100 bis 200, 1.000 bis 4.000, 33.000 bis 44.000 | 1, 6, 11 | Tiere, die ohne Jäger sterben |
| Kadaver | etwa 3.000 | nur Knochenfresser | nach jedem Tod ab Tier 6 |
| Ei, goldenes Ei | ab 30, ab 325 | 3 | Enten |
| Ente | 1.000 bis 15.000 | 7 | Seen |

Dazu kommen Wassertropfen ohne XP und verstreute Münzen mit je 5 Münzen und 3 bis 4 XP. Große Nahrung hat eigene Lebenspunkte und muss mehrmals gebissen werden. Pilze zerfallen in kleineres Futter, wenn man sie mit Wasser bespuckt.

### 8.4 Naturereignisse [W]

Tsunami, Vulkanausbruch, Sandsturm, Schneesturm, Kältewelle, Hitzewelle und Regen. Regen ist hilfreich, weil er Wasser und Energie auffüllt. Der frühere Tornado wurde entfernt.

## 9. Startbildschirm und Menüs

Selbst gesehen am 24. Dezember 2026 **[O]**:

| Bereich | Inhalt |
|---|---|
| Hintergrund | Hellgrüne Spielwiese mit Gitter, zu Weihnachten fallender Schnee |
| Links | Scrollbarer Changelog mit Versionsnummern |
| Mitte oben | Logo mit Drache und Maus |
| Mitte | Serverauswahl mit Füllstand („Frankfurt 228/500“), Augen-Knopf zum Zuschauen, Moduswahl FFA, Zahnrad |
| Mitte unten | Name (ohne Anmeldung immer „mope.io“), Werbung, Prüfung und Play-Knopf |
| Rechts oben | Anmelden, Gratis-Gems, dann farbige Kacheln: Shop gelb, Items lila, Leaderboard rot, Awards orange, Passes pink, Animals türkis |
| Rechts unten | Discord, YouTube, Reddit, Wiki, App-Stores, Fehler melden, weitere Spiele, Spielerzahl |
| Unten | Werbebanner, Datenschutz, Nutzungsbedingungen |

**Bestiarium:** Karten je Tier mit Filtern für Biom, „noch nicht getroffen“ und „seltene fehlen“. Die Detailseite zeigt Bild, Tier, Biom, XP, Abklingzeit, drei Tempobalken, Merkmale und seltene Formen mit Quote. Daneben gibt es Jagdlisten und Glücksketten.

**Einstellungen:**

| Reiter | Inhalt |
|---|---|
| Game | Sprache, Jagden anzeigen, HUD anordnen, runde Ecken, Tipps, Chat, Schimpfwortfilter, Textgröße |
| Arena | Darstellung eigener und fremder Duelle (Details nicht lesbar, nur aus Changelog und Wiki bekannt) |
| Graphics | Voreinstellung Full, Fast oder Clear, WebGPU, WebGL oder Canvas, Bildrate 30 bis 120, Auflösung, Kantenglättung, Formqualität, Gerätetest, Farbthemen |
| Audio | nicht auslesbar |
| Controls | Zwei frei belegbare Tasten je Aktion |

**Aufstiegsmenü [W]:** Kartenreihe oben, Karten in Biomfarbe, Zifferntasten 1 bis 9, Rechtsklick für Skins, automatische Wahl nach 15 Sekunden. **Endbildschirm [W]:** „You died“, Zeit, Todesursache, Kills, Duellsiege, XP, Start-XP, Münzen, Weiter.

## 10. HUD und Steuerung im Spiel

### 10.1 Anordnung

Aus dem offiziellen HUD-Editor abgelesen, Fenster 1254 × 876 Bildpunkte, Standardlayout **[M]**:

| Element | links, oben bis rechts, unten | Hinweis |
|---|---|---|
| Rangliste | 10, 10 bis 306, 113 | Top 9 und eigener Platz |
| Duell-Knopf | 602, 10 bis 653, 61 | nur ab Tier 15 |
| Einstellungen | 975, 10 bis 1026, 61 | |
| Beenden | 975, 80 bis 1026, 131 | neu in 2.3 |
| Chat | 975, 150 bis 1026, 201 | anfangs ausgeblendet |
| Zoom + und − | 975, 220 bis 1026, 341 | anfangs ausgeblendet |
| Karte | 1045, 10 bis 1245, 192 | |
| Bildrate, Ping | 1062, 197 bis 1245, 220 | |
| Spielerzahl | 1088, 225 bis 1245, 248 | |
| Sprint | 28, 618 bis 120, 710 | |
| Klettern oder Zweitfähigkeit | 147, 637 bis 239, 729 | |
| Fähigkeit | 10, 738 bis 139, 866 | größter Knopf |
| Tauchen | 165, 757 bis 258, 848 | |
| Tipps | 540, 521 bis 714, 713 | |
| Münzen | 514, 723 bis 740, 761 | |
| Luftbalken | 453, 770 bis 802, 796 | nur beim Tauchen |
| Wasserbalken | 453, 804 bis 802, 831 | |
| XP-Balken | 146, 839 bis 1108, 866 | fast volle Breite |

Fast jedes Element lässt sich verschieben oder ausblenden. Es gibt die Vorlagen Classic, Default und Custom und eine Spiegelung für Linkshänder. Auf dem Handy liegen laut Wiki der Joystick rechts und die Knöpfe links.

**Karte [W]:** weißer Punkt für dich, grüne Punkte Hügel, blaue Punkte Wasserstellen, rote Punkte Beerenbüsche, braune Kreise Schlamm.

### 10.2 Standardtasten [O]

| Aktion | Taste |
|---|---|
| Bewegen | Mauszeiger |
| Fähigkeit | W oder Rechtsklick |
| Zweite Fähigkeit | A |
| Tauchen | X oder W |
| Sprint | Leertaste oder Linksklick |
| Fallenlassen, Klettern | S |
| Apex-Liste (Schwarzer Drache) | S |
| Chat | Enter |
| Bewegung sperren, Fenster schließen | Esc |
| Automatisch aufsteigen | Leertaste |
| Duell-Fadenkreuz | Q |
| Zoom | Mausrad |

## 11. Skins, Shop und Konto

### 11.1 So funktioniert es

- Skins ändern nur das Aussehen. [W]
- **Währungen:** Münzen aus dem Spiel und Gems vor allem gegen echtes Geld. Münzpakete kosten 1,99 bis 99,99 US-Dollar für 2.000 bis 250.000 Münzen, Gems-Pakete liegen in derselben Preisspanne. [W]
- **Angebot:** Je sechs Skins, alle sechs Stunden neu, drei für Münzen und drei für Gems. Golden, Gold-trim und Classic sind dauerhaft zu haben. Die neue Oberfläche zeigt dazu ein großes Paket. [W]
- **Konto-Level 1 bis 60** mit Münzen, Gems, Abzeichen und Avataren. Dazu 116 Erfolge, tägliche Aufgaben, Serien, Jagden und Pässe. [O]
- 30 % der Befragten finden die Preise unfair. [O]

### 11.2 Liste aller gefundenen Skins

Quelle ist die Wiki-Seite „List of skins“ [W], ergänzt um Neuheiten aus dem Changelog [O]. Zahlen sind Preise in **Münzen**, sofern nicht „Gems“ dabeisteht. Gezählt sind **482 Einträge**. Dass ein Skin gelistet ist, heißt nicht, dass er gerade angeboten wird. Namen bleiben im Original.

<details>
<summary><b>Alle Skins aufklappen</b></summary>

**Golden, 27 Skins:** Golden Sabertooth (3.000) · Golden Orca (3.000) · Golden Boa (3.000) · Golden Hippo (3.000) · Golden Komodo (4.000) · Golden Ostrich (4.000) · Golden Mammoth (4.000) · Golden Phoenix (6.000) · Golden Ice Monster (6.000) · Golden Yeti (7.000) · Golden Blackwidow (7.500) · Golden Spider (8.000) · Golden Blue Whale (8.000) · Golden Cassowary (8.500) · Golden Crab (9.000) · Golden Mouse (10.000) · Golden Kraken (10.000) · Golden Elephant (15.000) · Golden Pterodactyl (15.000) · Golden T-Rex (15.000) · Golden Dragon (15.000) · Golden Scorpion (15.000) · Golden Dino Monster (15.000) · Golden Sea Monster (15.500) · Golden Lava Monster (16.000) · Golden King Dragon (20.000) · Golden Black Dragon (25.000)

**Locked, 39 Skins:** Pygmy Hippo (100) · Tree Boa (200) · Ruffled Ostrich (500) · Margala Sabertooth (800) · Night Komodo (1.200) · Purple Mouse (3.000) · Black Mammoth (3.000) · Queen Blackwidow (3.000) · Cotton Cassowary (3.000) · Emerald Pterodactyl (3.000) · Alpha Phoenix (4.000) · Woolly Rhino (5.000) · Okapi (7.000) · Goliath Spider (7.000) · Amethyst Crab (7.000) · Emerald Yeti (7.000) · Chromatic Kraken (7.000) · Knight Dragon (7.000) · Titanite Monster (7.000) · Ember T-Rex (7.500) · Sapphire Monster (8.000) · Amethyst Monster (8.000) · Zonkey (10.000) · Panda (10.000) · Giant Crocodile (10.000) · Hammerhead Shark (10.000) · Tiger Shark (10.000) · Prisma Toucan (15.000) · Albino Orca (15.000) · White Elephant (15.000) · Carnelian Scorpion (15.000) · Citrine Monster (15.000) · Albino Whale (20.000) · Queen Celeste (1.500 Gems) · Queen Scarlet (1.200 Gems) · King Stan (1.500 Gems) · King Shah (1.500 Gems) · Azure Bringer (30.000) · King Ripper (1.800 Gems)

**Storefront, 36 Skins:** Deluxe Shrimp (200) · Monochrome Rabbit (200) · Velvet Chipmunk (100) · Tully Monster (500) · Cuttle Fish (800) · Night Thief (1.000) · Ice Fox (600) · WarT. Hog (500) · Vampire Squid (2.300) · Techno Saber (900) · Goofy Dragon (1.000) · Brazen Bull (4.500) · Clowoud Lion (1.500) · Dowager Varande (2.000) · Leather Back Turtle (1.000) · Ice Toucan (1.000) · Desert Dragon (1.000) · Aqua Phoenix (1.000) · Clownfish (1.100) · Metallic Crab (1.800) · Storm Clowoud Lion (2.300) · Plague Raptor (2.500) · Celestial Cobra (3.200) · Titan Bison (3.500) · Ash Phoenix (3.500) · Sunset Clowoud Lion (3.600) · Emperor Varande (4.000) · Red Giant Phoenix (4.500) · Ice Phoenix (4.600) · Fiery Dragon (5.500) · Forge Dragon (6.500) · Kaiju Rex (6.700) · Mythical Serpent (7.500) · Luckycharm Monster (17.500) · Ruby Devil (12.000) · Queen Flame (1.200 Gems)

**Halloween (2020 bis 2025), 94 Skins:** Cacti Rat (3.500) · Puffermace (3.500) · Zombie Mole (4.500) · Puumpkat (4.500) · Frostaline (4.500) · Wendigo (5.000) · Flammy Hart (5.500) · Equusthulhu (5.500) · Big Cookie (5.500) · Candy Rus (5.500) · Wyrmous (6.000) · Doomedarius (6.000) · Phantom Ray (6.500) · Unicornze (7.500) · Dapper (7.500) · Swampster (8.000) · Gummy Viper (8.500) · Mr. Dollar (10.000) · Burlone (10.000) · Vulgeist (11.000) · Carnageodactyl (12.000) · Grim Ripper (12.500) · Robo Mouse (12.500) · Mantilian (14.000) · Uncle Sam (15.500) · Gargon (15.500) · Light Plague Rat (2.000) · Dark Plague Rat (2.000) · Carrot Rabbit (2.000) · Hot Dog Pig (2.000) · Spideer (2.000) · Candy Corn Warthog (2.000) · Martian Leopard (2.000) · Bloodwidow Spider (2.000) · Magma Dragon (2.000) · Basilisk Cassowary (1.000) · Necromancer Meerkat (3.000) · Dark Matter Crab (3.000) · Black Asura Fox (3.500) · Butcher Pig (5.000) · Void Scuttling Squid (5.000) · Genie Cheetah (7.000) · Acid Husk (7.000) · Golden Devil Goat (8.500) · Sun Hippo (10.500) · Acuti Rhino (12.000) · Chimera Tiger (15.000) · Phantom Gorilla (15.000) · Smile Spider (15.000) · Plasma-core King Crab (17.000) · Frost Wolf (17.000) · Cthulhu Kraken (20.000) · Tartarus Rex (20.000) · Necromus (20.000) · Blood Crystal Monster (25.000) · Planet Eater Monster (25.000) · Dark Matter Warthog (2.000) · Fairy Rabbit (2.000) · Sunset Ostrich (2.000) · Ghastly Jade Lion (2.500) · Fumigator Pig (3.000) · Okami Wolf (4.000) · Ink Rhino (5.000) · Summoner Wolverine (6.500) · Molten Toucan (7.000) · Golem Mammoth (7.500) · Lightwave Elephant (8.000) · Cordycera Dino (8.500) · Bio Mutant T-Rex (9.000) · Blazing Ice Monster (9.500) · Glacial Demon (10.000) · Dimensional Monster (12.000) · Nebuladon Scorpion (13.000) · Behemoth Hive Dragon (15.000) · Belphegor (15.000) · Star Crusher Crab (15.000) · Dr. Brainiopod (17.000) · Bot X-303 (gratis, nicht mehr kaufbar) · Spooky Bear (6.969, nicht mehr kaufbar) · Dr. Lochness (9.999, nicht mehr kaufbar) · Mafia Gorilla (13.999, nicht mehr kaufbar) · Carnival Elephant (15.999, nicht mehr kaufbar) · Sodafish (17.999, nicht mehr kaufbar) · Molten Frost Whale (19.999, nicht mehr kaufbar) · Beach Battle Kraken (21.999, nicht mehr kaufbar) · Storm Dragon (24.999, nicht mehr kaufbar) · Solar Wyvern (24.999, nicht mehr kaufbar) · Hampire (4.000) · Croco Slime (5.000) · Moby Dick (5.000) · Cerberus (500 Gems) · Guardion (400 Gems) · Jawsome Shark (400 Gems) · Witch Cat (600 Gems)

**Sommer, 65 Skins:** Chef Shrimp (1.200) · Playful Munk (1.200) · Bubbly Mouse (2.000) · Snow Cone Hare (2.200) · Floaty Pig (2.200) · Popsicle Trout (2.400) · Countryside Chick (2.500) · Water Gun Horse (2.500) · Forest Spirit Fox (2.500) · Scubakat (3.000) · Coconut Crab (3.000) · Hawaiian Monk (3.000) · Sunburn Reindeer (3.000) · Kiwi Turtle (3.000) · Owrigami (3.300) · Seafoam Jellyfish (3.400) · Playground Zebra (3.400) · Surfer Penguin (3.500) · Fireworks Ox (3.500) · Seacoast Squid (4.000) · Flame Tiki (4.000) · Chocolate Ray (4.000) · Omniball Puffer (4.000) · Coral Queen (4.000) · Pineapple Wolf (4.000) · Walrusmelon (4.400) · Balloon Warrior (4.500) · Surfboardfish (5.000) · Shrub Rhino (5.000) · Explorer Ape (5.500) · Cola Connoisseur (5.500) · Big Hoss (6.000) · Lifeguard Orca (6.000) · Fuchsia Tiger (6.500) · Fruity Ice Markhor (6.500) · Strawbertooth (7.000) · DJ Hyena (7.800) · Mermaid Whale (8.500) · Lost Tourist (9.000) · Surfboard Chomper (9.500) · Squishy Dragon (9.500) · Squishy Kraken (9.500) · Squishy Yeti (9.500) · Leiphant (10.000) · Cryo Coach Monster (11.200) · Ancient Tortoise (15.000) · Super Mouse (1.500) · Balloon Pufferfish (2.000) · Cytokinetic Mole (3.000) · Giant Squid (2.000) · Fly Mango (3.000) · Disco Jellyfish (6.500) · Jackhammer (6.700) · Synth Zebra (7.000) · Meteor Falcon (8.000) · Planet Hippo (10.000) · Bacon Pig (200 Gems) · Trash Turtle (200 Gems) · Coconut Toucan (400 Gems) · Oil Spill Pelican (400 Gems) · Lemonade Croc (400 Gems) · Jogging Ostrich (600 Gems) · Ice Pop Monster (900 Gems) · Bonfire Phoenix (1.200 Gems) · Mope Fried Chicken (8.000)

**Mai 2022, 8 Skins:** Floral Wolverine (4.569) · Thug Pigeon (5.695) · Quilin Giraffe (5.700) · Gobee Bear (6.900) · Pastel Cassowary (9.000) · Na Kika (10.000) · Aberrant Dragon (14.000) · Hydrothoth Kraken (19.700)

**Weihnachten, 17 Skins:** Jolly Rabbit (2.022) · Ice Husk Trout (3.022) · Gingerbread Kraken (9.999) · Peppermint Lava Monster (Preis unbekannt) · Ornamental Mouse (1.000) · Gift Deliverer Penguin (1.500) · Krampus Markhor (4.000) · Evergreen Swordfish (5.000) · Ursa Major (150 Gems) · Ssscarf Boa (200 Gems) · Icicle Pufferfish (250 Gems) · Sealent Night (250 Gems) · Cookiedile (400 Gems) · Wolverbrrrine (400 Gems) · Snowgon (600 Gems) · Classic Snowgon (400 Gems) · King Kringle (1.200 Gems)

**Valentin, 8 Skins:** Valentine Stingray (19.999) · Valentine Walrus (19.999) · Valentine Gorilla (19.999) · Valentine Snow Leopard (19.999) · Valentine Wolverine (19.999) · Valentine Orca (19.999) · Valentine Whale (19.999) · Valentine Mammoth (19.999)

**März 2025, 3 Skins:** Copper Phoenix (600 Gems) · Purple Haze (1.200 Gems) · Rose Dragon (1.200 Gems)

**Cosmic, 7 Skins:** Singularity Phoenix (5.000) · Starlight Toucan (6.500) · Nebula Monster (8.000) · Star Dragon (10.000) · Celestial Phoenix (10.000) · Aurora Black Dragon (10.000) · King Nightbringer (100.000)

**Mope.10 (10. Geburtstag), 14 Skins:** Sundown Flames (1.500 Gems) · Red Firework Eagle (1.200 Gems) · Blue Firework Eagle (1.200 Gems) · Streamline Black Dragon (1.800 Gems) · Classic Colossal (150.000) · Baby Black Dragon (10.000) · Volcanic Kraken (20.000) · Behemoth King Crab (17.000) · Donut Boa (14.000) · Cupcake Monster (18.000) · Wrapped-tor (18.000) · Pike Dragon (15.000) · Legacy Dragon (15.000) · Big Pinata (8.000)

**Promo, 4 Skins:** AG Dragon (gratis) · Apes.io Gorilla (gratis) · Santa Dragon (gratis) · Birthday Mistik (7.500)

**Gold-trim, 67 Skins** (je ein Skin für die Tiere der Tiers 1 bis 12, Paket 32.500 Münzen, Einzelpreis nicht gefunden): Mouse · Shrimp · Chipmunk · Desert Rat · Rabbit · Pigeon · Trout · Arctic Hare · Desert Chipmunk · Mole · Chicken · Crab · Penguin · Meerkat · Pig · Woodpecker · Seahorse · Seal · Armadillo · Deer · Squid · Flamingo · Reindeer · Gazelle · Fox · Hedgehog · Peacock · Jellyfish · Arctic Fox · Fennec Fox · Donkey · Zebra · Macaw · Turtle · Muskox · Warthog · Cobra · Cheetah · Stingray · Wolf · Snowy Owl · Camel · Gorilla · Toucan · Pufferfish · Snow Leopard · Rattlesnake · Bear · Lion · Swordfish · Pelican · Walrus · Gobi Bear · Hyena · Crocodile · Tiger · Falcon · Octopus · Wolverine · Markhor · Vulture · Rhino · Giraffe · Eagle · Shark · Polar Bear · Bison

**Classic, 93 Skins** (alte Optik von 2016 bis 2019, je 1.000 Münzen, Paket 75.000 Münzen): Mouse · Shrimp · Chipmunk · Kangaroo Rat · Rabbit · Pigeon · Trout · Arctic Hare · Desert Chipmunk · Mole · Chicken · Crab · Penguin · Meerkat · Pig · Woodpecker · Seahorse · Seal · Armadillo · Deer · Squid · Flamingo · Reindeer · Gazelle · Fox · Hedgehog · Peacock · Jellyfish · Arctic Fox · Fennec Fox · Zebra · Donkey · Macaw · Turtle · Muskox · Warthog · Cobra · Cheetah · Stingray · Wolf · Snowy Owl · Camel · Gorilla · Toucan · Pufferfish · Snow Leopard · Rattlesnake · Bear · Lion · Swordfish · Pelican · Walrus · Gobi Bear · Hyena · Crocodile · Tiger · Falcon · Octopus · Wolverine · Markhor · Vulture · Rhino · Giraffe · Eagle · Shark · Polar Bear · Bison · Hippo · Boa · Ostrich · Killerwhale · Sabertooth · Komodo Dragon · Elephant · Giant Spider · Cassowary · Blue Whale · Mammoth · Blackwidow Spider · Dragon · T-Rex · Phoenix · Kraken · King Crab · Yeti · Pterodactyl · Dino Monster · Lava Monster · Sea Monster · Ice Monster · Giant Scorpion · Black Dragon · King Dragon

**Neu oder nur im Changelog gefunden:** Astral Phoenix (Konto-Level 30) · Astral Dragon (Level 60) · Wraith Falcon und Pumpkadillo (Halloween-Pass 2026, vorbei) · Nation the Pig und Aqua Pterodactyl (Jubiläumspass)

</details>

**Ältere Standardoptiken [W]:** einfache Kreise ohne Bild (bis Oktober 2016), Classic (2016 bis 2019), Season 1 (seit 2019, heute Standard), Season 2 (Februar 2022 bis November 2024), dazu frühere Winter- und Zombie-Sätze.

## 12. Modi, Events und Betrieb

| Modus | Status [W] | Kernidee |
|---|---|---|
| FFA | aktiv | Hauptspiel |
| 1v1-Arena | aktiv | Duell ab Tier 15 |
| 1v1 Redemption | entfernt | Zehn Computergegner mit Eintrittspreis |
| Team Mode | entfernt | Drei Teams erobern Steine |
| Battle Royale | entfernt | Schrumpfende Zone |
| Zombie Infection | entfernt | Ansteckung |
| Wild Mope | entfernt | Überstarke Fähigkeiten |
| Classic, Sandbox | entfernt | Alter Stand, freies Testen |

- **Weihnachten 2026 [O]:** Ein Schlitten wirft Geschenke ab. Wer eines binnen 45 Sekunden einem anderen Spieler bringt, belohnt beide. Wer es behält, bekommt ein Kopfgeld. Das ist ein schönes Beispiel für Zusammenarbeit in einem Jeder-gegen-jeden-Spiel.
- **Kürbisse [W]:** Rollen vor dem Tier her, geben laufend XP und lassen sich in ein Loch schießen.
- **Stimmung der Spieler [O], 809 Antworten:** 49 % wünschen neue Tiere, 38 % neue Biome, 30 % bessere Leistung. 39 % klagen über Verzögerungen, 70 % sehen Cheater und Bots als Problem.

## 13. Lücken und Widersprüche

| Thema | Stand |
|---|---|
| Laufende Partie | Nicht selbst gespielt, die Prüfung vor dem Start ist nicht bestätigt worden |
| Hitboxen | Keine offiziellen Maße, eigene Schätzung in Abschnitt 7 |
| Absolute Geschwindigkeit, Schaden, Lebenspunkte je Tier | Nicht veröffentlicht, nur Einzelwerte bekannt |
| Wer frisst wen | Keine vollständige Tabelle gefunden |
| Einstellungen Arena und Audio | Reiter vorhanden, Inhalt nicht ausgelesen |
| Tier 6 | Wiki 5.000 XP, Bestiarium und Changelog 4.000 XP. Hier gilt 4.000 |
| Tier 2 | Wiki nennt teils 150 XP, Bestiarium 100 XP |
| Feuerball des Drachen | Wiki 3 Sekunden Abklingzeit, Bestiarium 2 |
| Schwarzer Drache fliegt | Der Changelog führt Flug ab 40 Mio. XP ein, ein späterer Eintrag vom 31. Oktober 2026 nimmt ihn wieder heraus. Das Bestiarium zeigt weiter „FLY“. Ungeklärt |
| Schneehase | Bestiarium nennt „Schneeball rollen“, sein eigener Hinweistext „Loch graben“ |
| Königsdrache | Im Bestiarium verdeckt, seine Werte fehlen deshalb |
| Skins | Einzelpreise der Gold-trim-Skins und der Preis von Peppermint Lava Monster fehlen |
| Aussehen | Farbangaben beschreiben die Season-1-Grafiken und meinen Eindruck, nicht jede Einzelheit |

---

# Teil B: Unser eigenes Spiel für Roblox

## 14. Was wir übernehmen und was nicht

| Beobachtung bei mope.io | Unsere Antwort |
|---|---|
| Klein wird groß ist sofort verständlich | Übernehmen, das ist eine Genre-Idee |
| Farbrand erklärt die Gefahr | Eigene Lösung mit **Form und Farbe**: Punkte, Zacken oder nichts |
| 93 Tiere erschlagen Anfänger | Mit zwölf starten, jedes mit klarer Aufgabe |
| Verdursten tötet 38 % der Anfänger auf Tier 1 | Kein Durstbalken. Spannung kommt aus der Schleppe |
| Schwanzbiss spaltet die Spieler | Ersetzt durch Klauen aus der Schleppe |
| Mausverfolgung ohne Alternative | Tastatur, Maus, Touch und Gamepad von Anfang an |
| Bots und Cheater | Server entscheidet alles, Verdecktes wird nicht gesendet |
| Zufällige seltene Tiere | Besondere Formen durch Aufgaben, nie durch gekauften Zufall |

**Abgrenzung:** Wir übernehmen weder Namen, Logo, Grafiken, Texte noch Skins von mope.io. Auch der Look ist bewusst anders. Tierarten an sich sind frei, unsere Auswahl setzt trotzdem auf andere Tiere. Das ist eine Gestaltungsregel und keine Rechtsberatung.

## 15. Spielidee: „Krümel & Koloss“

> Sammle klein, werde riesig, bring es heim.

**Die eine neue Regel:** Futter macht dich nicht sofort größer. Es hängt sich als **Schleppe** hinter dich. Erst am **Bau** wird daraus Wachstum. Bis dahin kann jedes Tier Krumen vom Ende abzwicken.

**Eine Runde in vier Schritten**

1. **Sammeln:** Krumen einsammeln, die Schleppe wächst und macht dich etwas langsamer.
2. **Abwägen:** Weiter sammeln oder jetzt heim? Volle Schleppen gelten mehr, bis zu 1,5-fach.
3. **Heimbringen:** Drei Sekunden am Bau stehen, dann wird die Schleppe zu Wachstum.
4. **Aufsteigen:** Neues Tier wählen, neue Fähigkeit, neue Gefahr.

**Was es eigen macht**

- **Klauen statt Schwanzbiss:** Kleine Tiere leben gut davon, großen hinterherzuschleichen. Groß sein heißt auch, viel verlieren zu können.
- **Tag und Nacht:** Alle vier Minuten wechselt das Licht. Wiese und Dünen sind am Tag stark, Moor und Höhle in der Nacht.
- **Fährten:** Tiere hinterlassen kurz sichtbare Spuren. Wer gut liest, findet Beute oder meidet Gefahr.
- **Putzer:** Sehr kleine Tiere dürfen auf einem Koloss mitreiten und ihn sauber halten. Beide bekommen Wachstum.
- **Ernährung lenkt die Wahl:** Wer viel Pflanzen heimbringt, bekommt andere Karten als ein Jäger.
- **Weicher Tod:** Du verlierst die Schleppe und eine Stufe, nicht alles.

**Startwerte zum Testen (alles Schätzung)**

| Wert | Vorschlag |
|---|---|
| Spieler je Server | 40 in der ersten Version, 60 als Ziel |
| Stufen in Version 1 | 6, Wachstum ab 0, 60, 180, 420, 900, 1.800 |
| Voller Ausbau | 10 Stufen, weiter mit 3.600, 7.000, 13.000, 24.000, Koloss ab 45.000 |
| Zeit bis Stufe 6 | 12 bis 15 Minuten |
| Länge der Schleppe | 4 Krumen auf Stufe 1, 10 auf Stufe 5, 12 auf Stufe 6 |
| Tempo mit voller Schleppe | 85 % |
| Beute | jede niedrigere Stufe. Gleiche Stufen sind neutral |
| Schutz nach Start und Aufstieg | 5 Sekunden |
| Tag und Nacht | je 4 Minuten |

## 16. Eigener Tierkatalog

![Tiere der ersten Version](vorschau/03-tierkatalog.png)

Fett markiert sind die zwölf Tiere der ersten Version. Dort heißen sie Stufe 1 bis 6, im vollen Ausbau rücken sie auf die Plätze der Tabelle. „Kreis“ ist der Radius des Körperkreises im Verhältnis zur Blattlaus (1,0). Alle Zahlen sind Startwerte zum Ausprobieren.

### Wiese, stark am Tag

| Stufe | Tier | Nahrung | Fähigkeit | Form | Kreis |
|---|---|---|---|---|---|
| 1 | **Blattlaus** | Pflanzen | Hüpfer: kurzer Satz nach vorn | Birne mit Fühlern | 1,0 |
| 2 | **Marienkäfer** | gemischt | Panzer zu: kurz unverwundbar, aber fest am Platz | Halbkugel mit Punkten | 1,2 |
| 3 | **Heuschrecke** | Pflanzen | Weitsprung über Hindernisse | schmales Blatt, Knickbeine | 1,4 |
| 4 | **Zauneidechse** | Fleisch | Schwanz ab: letzte Krume bleibt liegen, dafür Sprint | langes S | 1,7 |
| 5 | **Wiesel** | Fleisch | Durchschlüpfen: rennt unter größeren Tieren hindurch | Bohne mit dunkler Spitze | 2,0 |
| 6 | Feldhamster | Pflanzen | Backentaschen: schützt drei Krumen vor Dieben | dicker Tropfen | 2,3 |
| 7 | **Dachs** | gemischt | Erdwall: schiebt kurz eine Barriere auf | breiter Keil, Streifenkopf | 2,7 |
| 8 | Weißstorch | Fleisch | Schnabelstoß: pickt weit nach vorn | Kreuz mit langem Schnabel | 3,1 |
| 9 | Luchs | Fleisch | Anschleichen: ohne Spuren und Geräusch | Dreieck mit Pinselohren | 3,6 |
| 10 | Auerochse | Pflanzen | Schulterstoß: schiebt alles vor sich her | Block mit Hornbogen | 4,2 |

### Moor, stark in der Nacht

| Stufe | Tier | Nahrung | Fähigkeit | Form | Kreis |
|---|---|---|---|---|---|
| 1 | **Wasserfloh** | Pflanzen | Zucken: ruckartiger Seitensprung | Kreis mit Zweigarmen | 1,0 |
| 2 | **Kaulquappe** | Pflanzen | Schlammwolke: verdeckt die Sicht | Tropfen mit Wellenschwanz | 1,2 |
| 3 | **Libelle** | Fleisch | Luftstopp: hält sofort an und dreht frei | Kreuz aus vier Flügeln | 1,4 |
| 4 | **Kammmolch** | gemischt | Spurkleber: Verfolger werden in der Spur langsamer | Zackenrücken | 1,7 |
| 5 | **Flusskrebs** | gemischt | Klammergriff: hält ein Tier kurz fest | zwei Scheren, Fächer | 2,0 |
| 6 | Nutria | Pflanzen | Schilfburg: baut ein kleines Versteck | runder Block, Paddel | 2,3 |
| 7 | **Fischotter** | Fleisch | Rutschbahn: zieht eine schnelle Spur für alle | lange Welle | 2,7 |
| 8 | Graureiher | Fleisch | Stillstand: im Stehen fast unsichtbar, dann Stoß | Strich mit Flügeln | 3,1 |
| 9 | Hecht | Fleisch | Pfeilstart aus dem Stand, nur im Wasser | Pfeil | 3,6 |
| 10 | Riesenwels | gemischt | Sog: zieht lose Krumen an | breites Maul mit Barteln | 4,2 |

### Höhle, stark in der Nacht

| Stufe | Tier | Nahrung | Fähigkeit | Form | Kreis |
|---|---|---|---|---|---|
| 1 | Springschwanz | Pflanzen | Schnellsprung nach hinten | Komma | 1,0 |
| 2 | Höhlenassel | Pflanzen | Einrollen und weiterkullern | gerippte Bohne | 1,2 |
| 3 | Höhlengrille | gemischt | Zirpen: zeigt kurz alle Umrisse | lange Fühler | 1,4 |
| 4 | Tausendfüßer | Pflanzen | Gliederkette: eigener Körper versperrt den Weg | lange Kette | 1,7 |
| 5 | Grottenolm | Fleisch | Dunkelsinn: spürt Bewegung ohne Licht | blasses Band | 2,0 |
| 6 | Fledermaus | Fleisch | Echo: markiert Schleppen in der Nähe | breites W | 2,3 |
| 7 | Siebenschläfer | Pflanzen | Nickerchen: heilt schnell, ist aber wehrlos | Kugel mit Buschschwanz | 2,7 |
| 8 | Steinmarder | Fleisch | Kabelbiss: löscht Lichter in der Nähe | flacher Keil | 3,1 |
| 9 | Kristallsalamander | gemischt | Blitzlicht: blendet kurz | Körper mit Kristallkamm | 3,6 |
| 10 | Höhlenbär | gemischt | Beben: lässt Krumen aus Schleppen fallen | schwerer Rundblock | 4,2 |

### Dünen, stark am Tag

| Stufe | Tier | Nahrung | Fähigkeit | Form | Kreis |
|---|---|---|---|---|---|
| 1 | Sandfloh | gemischt | Zickzack: drei schnelle Haken | kleiner Haken | 1,0 |
| 2 | Pillendreher | Pflanzen | Kugel rollen: Schleppe wird zur Kugel | Käfer mit Kugel | 1,2 |
| 3 | Skink | Fleisch | Sandschwimmen: kurz unter dem Boden | glatte Spindel | 1,4 |
| 4 | Springmaus | Pflanzen | Doppelsprung | Tropfen mit Quastenschwanz | 1,7 |
| 5 | Dornteufel | Fleisch | Stachelhaut: wer beißt, verliert eine Krume | Stern aus Dornen | 2,0 |
| 6 | Chamäleon | Fleisch | Zungenschuss: holt eine Krume aus der Ferne | Halbmond, Spiralschwanz | 2,3 |
| 7 | Schuppentier | Fleisch | Schuppenkugel: rollt und schubst | Zapfen | 2,7 |
| 8 | Erdferkel | Fleisch | Schnellgraben: öffnet einen Fluchttunnel | lange Schnauze, Ohren | 3,1 |
| 9 | Karakal | Fleisch | Hochsprung: trifft fliegende Tiere | schlankes Dreieck | 3,6 |
| 10 | Oryx | Pflanzen | Speerlauf: gerader Sturm | zwei lange Linien | 4,2 |

### Kolosse, das Ziel des Spiels

| Lebensraum | Koloss | Besonderheit | Kreis |
|---|---|---|---|
| Wiese | Wurzelkoloss | Lässt Büsche wachsen, die allen Schutz geben | 5,5 |
| Moor | Nebelkoloss | Zieht eine Nebelbank mit | 5,5 |
| Höhle | Laternenkoloss | Wandernde Lichtquelle, auch für Beute praktisch | 5,5 |
| Dünen | Dünenkoloss | Verschiebt Dünen und damit Wege | 5,5 |

Höchstens **ein Koloss je Lebensraum** gleichzeitig. Er kann keine Tiere der Stufen 1 bis 3 fressen, sondern lebt von Putzern und Vorräten. So bleibt die Spitze beeindruckend, ohne Anfänger zu vertreiben. Zusammen sind es 40 Tiere und vier Kolosse.

## 17. Eigene Welt und Nahrung

![Karte der Lebensräume](vorschau/04-lebensraeume.png)

| Lebensraum | Eigene Regel | Gelände | Krumen (Wert) |
|---|---|---|---|
| Wiese | Hohes Gras verdeckt kleine Tiere | Büsche, Steine, Maulwurfshügel | Beere 5, Samenkorn 8, Pilz 20 |
| Moor | Spuren bleiben dreimal so lange | Schilf, Seerosen, Schlamm | Alge 5, Schnecke 12, Wasserlilie 20 |
| Höhle | Man sieht nur den eigenen Lichtkegel | Kristalle, Tropfsteine, Gänge | Flechte 6, Leuchtpilz 15, Kristallzucker 30 |
| Dünen | Wind schiebt Krumen langsam weiter | Dünen, Kakteen, Knochen | Dattel 8, Kaktusblüte 15, Honigtopf 35 |

In der Mitte steht der **Riesenbaum**. Er ist neutraler Treffpunkt, wichtigste Landmarke und Ort des Tagesereignisses. Beispiele: Früchteregen, Vollmondnacht, Sandsturm und Hochwasser im Moor.

**Verstecke:** Erdlöcher für kleine Tiere, Dickicht für mittlere, Höhlengänge für große. Ein Versteck schützt 10 Sekunden, danach leuchtet der Eingang. So kann niemand ewig sitzen bleiben.

## 18. Stil: konsequent 2D

**Leitbild:** ausgeschnittenes Papier und Aufkleber auf einem Spielbrett. Keine Perspektive, keine Verläufe, keine 3D-Beleuchtung.

| Regel | Festlegung |
|---|---|
| Blick | exakt von oben, Kamera kippt und dreht nie |
| Farben je Figur | Grundton, eine dunkle Unterkante, ein bis zwei Akzente |
| Rand | cremefarbener Schnittrand `#FFF6E3` um jede Figur |
| Schatten | hart, eine Richtung, 20 % deckend |
| Augen | klein und schlicht, nicht der mope-Look mit großen schwarzen Kugelaugen |
| Silhouette | jedes Tier als schwarze Fläche erkennbar, keine gemeinsame Kreisform |
| Boden | ein Ton plus zweiter Fleckton, kein Gitter |
| Schrift | rund und kräftig, in den Vorschauen Fredoka (freie Lizenz). In Roblox prüfen, welche Schrift ihr am nächsten kommt |
| Bewegung | wenige Einzelteile wackeln: Beine, Schwanz, Flügel. Stauchen beim Fressen, kurzes Zucken beim Treffer |

| Verwendung | Farbe |
|---|---|
| Wiese | `#BCD97F` und `#AACB6C` |
| Moor | `#5FB3B8` und `#8A7A5C` |
| Höhle | `#6D668C` und `#524C70` |
| Dünen | `#F0C878` und `#D9A950` |
| Beute | `#3D7FC4`, gepunktet |
| Gefahr | `#E8483B`, gezackt |
| Text | `#2B2A3D` |

## 19. Trefferflächen

![Trefferflächen und Statusringe](vorschau/05-trefferflaechen.png)

- **Körperkreis:** Einziger Bereich, in dem man getroffen wird. Beine, Ohren, Flügel und Schwanz zählen nicht.
- **Maulbereich:** Sektor von 64 Grad vor dem Körper. Seine Reichweite ist 1,8-mal der Körperradius, gemessen ab der Körpermitte.
- **Schleppe:** ein kleiner Kreis je Krume. Berührt ein fremdes Maul die **letzte** Krume, wechselt sie den Besitzer. Pro Dieb höchstens eine Krume alle 0,6 Sekunden.
- **Schieben:** Kreise drücken sich auseinander, größere Tiere gewinnen.
- **Fähigkeiten:** nur Kreis, Sektor oder gerade Bahn. Die Fläche wird beim Auslösen kurz gezeichnet, damit Bild und Treffer übereinstimmen.
- **Fairness:** Der Kreis ist nie größer als die sichtbare Figur ohne Glieder.

**Statusringe** funktionieren auch ohne Farbe: gepunktet heißt Beute, gezackt heißt Gefahr, kein Ring heißt neutral.

## 20. Startbildschirm, HUD und Steuerung

![Startbildschirm](vorschau/02-startbildschirm.png)

**Startbildschirm:** links Logo, Wahl des Lebensraums und ein großer Startknopf. Rechts vier Menüs, unten das gemeinsame Tagesziel. Keine Werbung, kein Changelog im Weg. Vom Betreten bis zum Spielen höchstens zwei Klicks.

| HUD-Element | Ort | Zweck |
|---|---|---|
| Tierbild mit Wachstumsring, Stufe, Leben | oben links | Wer bin ich, wie weit bin ich |
| Tag-Nacht-Scheibe | oben Mitte | Wann wechselt die Stärke |
| Runde Karte | oben rechts | Lebensräume, Baue, Koloss |
| Kleine Rangliste | unter der Karte | Platz 1, 2 und du, aufklappbar |
| Schleppe mit Wert | unten links | Wie viel riskiere ich |
| Fähigkeit und Abwerfen | unten rechts | Abklingzeit als Kreisfüllung |

**Weitere Bildschirme:** Aufstiegswahl mit zwei oder drei Karten am unteren Rand, Tierbuch, Kleiderkiste, Freunde, Einstellungen und ein kurzer Rückblick nach dem Tod mit „Nochmal“ als erstem Knopf.

| Aktion | Tastatur und Maus | Touch | Gamepad |
|---|---|---|---|
| Bewegen | WASD oder Mausrichtung | Joystick links | linker Stick |
| Fähigkeit | E oder Linksklick | großer Knopf rechts | R2 |
| Krume abwerfen | Q | kleiner Knopf rechts | B |
| Karte | M | Karte antippen | Steuerkreuz oben |

**Zugänglichkeit:** Ringe mit Form und Farbe, abschaltbares Wackeln, Textgröße in drei Stufen, tauschbare Seiten für die Knöpfe. Auf dem Handy liegt die Schleppenanzeige oben unter dem Tierbild, damit unten links Platz für den Joystick bleibt.

## 21. Technik in Roblox

### 21.1 Wie wird es echt 2D?

| Weg | Vorteile | Nachteile |
|---|---|---|
| **A: ScreenGui mit Bildern (Empfehlung)** | Wirklich flach, keine Beleuchtung, volle Kontrolle | Eigene Kollision und Bewegung nötig, viele Bilder gleichzeitig müssen getestet werden |
| B: flache Teile in der 3D-Welt, Kamera von oben | Nutzt die Engine stärker | Wirkt leicht nach 3D, Sortierung und Beleuchtung stören |

Entschieden wird das erst durch einen kleinen Messversuch in Meilenstein 0. Grenze: 60 sichtbare Tiere und 300 Krumen flüssig auf einem Mittelklasse-Handy.

### 21.2 Aufbau

- **Server rechnet alles:** Position, Treffer, Diebstahl, Wachstum. Der Client sendet nur Richtung und Tastendruck und zeigt an.
- **Eigene 2D-Welt:** keine Roblox-Figuren (`Players.CharacterAutoLoads` aus). Die Karte liegt in einem Raster, damit nur Nachbarn geprüft werden.
- **Takt:** 20 Rechenschritte und 10 bis 15 Sendungen je Sekunde als Startwert, dazwischen glättet der Client. Die eigene Figur wird vorausberechnet.
- **Netz:** häufige Positionen als kompakte `buffer` über `UnreliableRemoteEvent`. Im Entwicklerforum werden 1.000 Byte je Nachricht genannt, ältere Quellen 900. Wir planen daher mit höchstens 850. Wichtiges wie Aufstieg und Diebstahl läuft über `RemoteEvent`.
- **Nur Sichtbares senden:** Der Server schickt jedem nur, was er sehen darf. Das spart Daten und verhindert Durchblick-Cheats.
- **Bilder:** Roblox empfiehlt Sammelbilder, die per `ImageRectOffset` ausgeschnitten werden. Kleine Bilder sollten höchstens 256, größere höchstens 512 Bildpunkte haben. Bilder aus einem Vorrat wiederverwenden.
- **Eingabe:** Input Action System für Tastatur, Touch und Gamepad.
- **Speichern:** nur Dauerhaftes, also Kleidung, Tierbuch, Einstellungen und Konto-Fortschritt.

### 21.3 Überschlag fürs Netz [S]

Ein Tier braucht etwa 10 Byte: Kennung 2, Position 4, Richtung 1, Stufe und Zustand 2, Schleppe 1. Bei 40 sichtbaren Tieren sind das 400 Byte je Sendung, bei 15 Sendungen also rund **6 kB pro Sekunde und Spieler**. Krumen werden nur gesendet, wenn sie sich ändern.

## 22. Kosmetik und Einnahmen

| Art | Beispiele | Weg |
|---|---|---|
| Papiermuster | Karopapier, Zeitungsdruck, Sternenhimmel | erspielen |
| Randfarben | Gold, Mint, Koralle | erspielen |
| Hüte und Anhängsel | Blatthut, Schal, Laterne | erspielen oder kaufen |
| Schleppenbänder | Girlande, Perlenkette, Lichterkette | erspielen oder kaufen |
| Spuren | Sternchen, Kleckse | erspielen oder kaufen |
| Tier-Aufkleber | besondere Form je Tier, zwölf zum Start | Aufgaben im Tierbuch |

- **Kein Vorteil gegen Geld**, keine Wachstumsschübe, kein Kauf von Stufen.
- **Kein bezahlter Zufall.** Roblox verlangt dafür offengelegte Quoten und eine Prüfung, wer ihn überhaupt sehen darf. Mit festen Preisen entfällt das.
- Preise legen wir erst nach dem ersten Spieltest fest.
- **Alterseinstufung:** Ziel ist „Minimal“ oder „Mild“. Das Fressen wird deshalb als „plopp, weg“ gezeigt: Papierkonfetti, kein Blut, kein Fleisch. Verbindlich ist erst der Fragebogen von Roblox.

## 23. Bauplan

Jeder Schritt endet mit einer Prüfung. Erst wenn sie bestanden ist, geht es weiter. Zeitangaben fehlen bewusst, weil noch offen ist, wer mitbaut.

| Schritt | Inhalt | Fertig, wenn | Aufwand |
|---|---|---|---|
| **M0 Messversuch** | Weg A und B mit 60 Dummy-Tieren und 300 Krumen | Bildrate auf Handy und PC gemessen, Weg entschieden | klein |
| **M1 Kern** | Ein Tier, Bewegung, Krumen, Schleppe, Bau, Klauen | Fünf Leute spielen zehn Minuten und wollen noch eine Runde | mittel |
| **M2 Nahrungskette** | Wiese mit sechs Tieren, Ringe, Beißen, Tod, Aufstieg | Neue Spieler erkennen Gefahr ohne Erklärung | mittel |
| **M3 Erste Version** | Moor mit sechs Tieren, Tag und Nacht, HUD, Startbildschirm, Touch und Gamepad | 40 Spieler stabil, Stufe 6 nach 12 bis 15 Minuten | groß |
| **M4 Rahmen** | Tierbuch, Kleiderkiste, Speichern, Schutz vor Cheats, Ton | Fortschritt übersteht Serverwechsel, Cheat-Tests bestanden | mittel |
| **M5 Öffentlicher Test** | Fragebogen, kleine Veröffentlichung, Auswertung | Entscheidung mit echten Zahlen: ausbauen, ändern oder aufhören | klein |
| **M6 Ausbau** | Stufen 7 bis 10, Höhle, Dünen, Kolosse, Putzer | je Lebensraum einzeln veröffentlicht | groß |

**Grafikliste für M3:** 12 Tiere mit je 3 bis 5 beweglichen Teilen, 6 Krumen, 10 Geländeteile, 2 Böden, 12 Symbole, Logo. **Ton:** etwa 15 Klänge und zwei ruhige Musikschleifen für Tag und Nacht.

**Was gemessen wird:** Zeit bis zum ersten Aufstieg, Todesursachen je Stufe, Anteil heimgebrachter Krumen, Rundenlänge, Rückkehr am nächsten Tag.

## 24. Risiken und offene Entscheidungen

| Risiko | Gegenmaßnahme |
|---|---|
| Viele Bilder ruckeln auf Handys | M0 vor allem anderen, weniger Teile je Tier, Obergrenze für Sichtbares |
| Schleppe frustriert, weil ständig geklaut wird | Abklingzeit für Diebe, geschützte Krumen, Schutz am Bau |
| Große campen am Bau | Fressverbot rund um den Bau, mehrere Baue je Lebensraum |
| Zu leere Server am Anfang | Karte passt sich der Spielerzahl an, einfache Computertiere füllen auf |
| Zu nah an mope.io | Eigene Regel, eigene Tiere, eigener Look, Gegencheck vor Veröffentlichung |
| Roblox-Grenzen ändern sich | Zahlen vor M0 erneut prüfen |

**Das solltest du entscheiden**

1. **Name:** Bleibt „Krümel & Koloss“? Ob er frei ist, habe ich nicht geprüft. Für ein internationales Publikum bräuchte es einen englischen Zweitnamen.
2. **Schleppe:** Gefällt dir die neue Kernregel, oder soll Fressen wie bei mope.io sofort zählen? Davon hängt fast alles Weitere ab.
3. **Stil:** Passt der Papierschnitt-Look der Vorschauen?
4. **Umfang:** Reichen zwölf Tiere für die erste Version?

**Meine Empfehlung:** Schleppe und Stil bestätigen und dann nur M0 und M1 freigeben.

## 25. Die fünf Vorschau-Ideen

Alle Bilder sind eigene Entwürfe, in Blender 5.3 als flache Flächen mit orthografischer Kamera gerendert. Es sind keine Aufnahmen aus einem fertigen Spiel.

| Nr. | Bild | Zeigt |
|---|---|---|
| 1 | [Spielszene](vorschau/01-spielszene.png) | Schleppe, Dieb, Gefahr, Bau und HUD |
| 2 | [Startbildschirm](vorschau/02-startbildschirm.png) | Logo, Lebensraumwahl, Menüs |
| 3 | [Tierkatalog](vorschau/03-tierkatalog.png) | Die zwölf Tiere der ersten Version |
| 4 | [Lebensräume](vorschau/04-lebensraeume.png) | Karte mit vier Gebieten und Riesenbaum |
| 5 | [Trefferflächen](vorschau/05-trefferflaechen.png) | Körperkreis, Maulbereich, Schleppe, Ringe |

Zum Nachrendern liegt das Blender-Skript unter [`vorschau/vorschauen.py`](vorschau/vorschauen.py).

## 26. Quellen

Alle abgerufen am 24. Dezember 2026.

**mope.io, offiziell**
- Spiel, Changelog, Bestiarium, Einstellungen, HUD-Editor: <https://mope.io/>
- Entwickler-Blog: <https://blog.mope.io/>, darin [Umfrage und Ausblick](https://blog.mope.io/posts/where-mope-goes-next/) und [Update 2.2.1](https://blog.mope.io/posts/update-2-2-1/)

**Fan-Wiki (Mope.io Wiki auf Fandom), zusammengefasst und nicht übernommen**
- Tiere: [Animals](https://mopeio.fandom.com/wiki/Animals) · [Tiers](https://mopeio.fandom.com/wiki/Tiers) · [Species](https://mopeio.fandom.com/wiki/Species) · [Special Abilities](https://mopeio.fandom.com/wiki/Special_Abilities) · [Passive Abilities](https://mopeio.fandom.com/wiki/Passive_Abilities) · [Scrapped features](https://mopeio.fandom.com/wiki/Scrapped_features)
- Skins und Shop: [List of skins](https://mopeio.fandom.com/wiki/List_of_skins) · [Special](https://mopeio.fandom.com/wiki/List_of_skins/Special) · [Skins](https://mopeio.fandom.com/wiki/Skins) · [Shop](https://mopeio.fandom.com/wiki/Shop)
- Mechanik: [Health](https://mopeio.fandom.com/wiki/Health) · [Tail](https://mopeio.fandom.com/wiki/Tail) · [Outline](https://mopeio.fandom.com/wiki/Outline) · [Bar](https://mopeio.fandom.com/wiki/Bar) · [Water](https://mopeio.fandom.com/wiki/Water) · [XP](https://mopeio.fandom.com/wiki/XP) · [Effects](https://mopeio.fandom.com/wiki/Effects) · [Debuff](https://mopeio.fandom.com/wiki/Debuff) · [1v1](https://mopeio.fandom.com/wiki/1v1)
- Welt: [Biomes](https://mopeio.fandom.com/wiki/Biomes) · [Land](https://mopeio.fandom.com/wiki/Land) · [Ocean](https://mopeio.fandom.com/wiki/Ocean) · [Arctic](https://mopeio.fandom.com/wiki/Arctic) · [Desert](https://mopeio.fandom.com/wiki/Desert) · [Volcano](https://mopeio.fandom.com/wiki/Volcano) · [Terrain](https://mopeio.fandom.com/wiki/Terrain) · [Hiding Hole](https://mopeio.fandom.com/wiki/Hiding_Hole) · [Food](https://mopeio.fandom.com/wiki/Food) · [Natural Disasters](https://mopeio.fandom.com/wiki/Natural_Disasters) · [Pumpkin](https://mopeio.fandom.com/wiki/Pumpkin)
- Oberfläche und Betrieb: [Home screen](https://mopeio.fandom.com/wiki/Home_screen) · [Controls](https://mopeio.fandom.com/wiki/Controls) · [Leaderboard](https://mopeio.fandom.com/wiki/Leaderboard) · [Minimap](https://mopeio.fandom.com/wiki/Minimap) · [Upgrade menu](https://mopeio.fandom.com/wiki/Upgrade_menu) · [Settings](https://mopeio.fandom.com/wiki/Settings) · [Game Modes](https://mopeio.fandom.com/wiki/Game_Modes) · [Servers](https://mopeio.fandom.com/wiki/Servers) · [Account](https://mopeio.fandom.com/wiki/Account) · [Audio](https://mopeio.fandom.com/wiki/Audio) · [Changelog 2026](https://mopeio.fandom.com/wiki/Changelog/2026)

**Roblox**
- [Leistung verbessern](https://create.roblox.com/docs/performance-optimization/improve) · [Textur-Vorgaben](https://create.roblox.com/docs/art/modeling/texture-specifications)
- [Server Authority](https://create.roblox.com/docs/projects/server-authority) · [UnreliableRemoteEvent](https://create.roblox.com/docs/reference/engine/classes/UnreliableRemoteEvent) · [Forum zur Nachrichtengröße](https://devforum.roblox.com/t/introducing-unreliableremoteevents/2724155/282)
- [Input Action System](https://create.roblox.com/docs/input/input-action-system)
- [Regeln zu bezahltem Zufall](https://create.roblox.com/docs/production/monetization/randomized-virtual-items-policy) · [Alterseinstufung](https://create.roblox.com/docs/production/promotion/content-maturity)

**Eigene Messung:** 93 Standardgrafiken aus dem Fan-Wiki, auf 100 Bildpunkte verkleinert und nur zum Messen benutzt. Im Repository liegt kein Bild aus mope.io.
