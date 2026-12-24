# Analyse: mope.io

Stand: 24. Dezember 2026, Spielversion 2.3.1. Dieses Dokument beschreibt nur das Original. Was wir daraus machen, steht in [02-spielplan-tidefang.md](02-spielplan-tidefang.md).

## 0. Woher die Angaben kommen

| Zeichen | Bedeutung |
|---|---|
| **[Live]** | am 24.12.2026 selbst in Chromium auf mope.io gesehen (Startbildschirm, Shop, Lexikon, Awards, Changelog) |
| **[Wiki]** | Fan-Wiki mit 385 Artikeln, per öffentlicher Schnittstelle ausgewertet. Von Fans gepflegt, teils veraltet |
| **[Gemessen]** | an einem Screenshot ausgemessen, also eine Schätzung |

**Was ich nicht prüfen konnte:** Vor dem Spielen steht eine „Bist du ein Mensch“-Abfrage. Die habe ich nicht umgangen, also habe ich keine Runde selbst gespielt. HUD, Kampf und Tempo stammen aus Wiki, Changelog und Screenshots. Wo sich Wiki und Changelog widersprechen, gilt hier das neuere Changelog.

## 1. Das Spiel in fünf Sätzen

Du startest als winziges Tier auf einer großen Karte von oben. Du frisst Futter und kleinere Tiere, sammelst XP und wirst zum Tier der nächsten Stufe. Größere Tiere fressen dich, du kannst ihnen aber in den Schwanz beißen. Eine zweite Leiste (meist Wasser) zwingt dich, ständig in Bewegung zu bleiben. Ziel ist Stufe 17 mit dem Black Dragon oder dem sehr seltenen King Dragon.

- Erschienen im Oktober 2016, Browser, Android und iOS
- Free-for-all, Server im Menü mit 250 Plätzen angezeigt **[Live]**
- Aktueller Hauptmodus: nur FFA, dazu 1-gegen-1-Arenen ab Stufe 15

## 2. Spielablauf

1. Startbildschirm, Server wählen, Spielen
2. Tier der Stufe 1 aussuchen (vier Lebensräume)
3. Fressen, trinken, verstecken
4. XP-Grenze erreicht: Auswahlmenü mit 4 bis 7 Tieren
5. Neues Tier, 5 Sekunden unverwundbar, eventuell Teleport in den passenden Lebensraum
6. Wiederholen bis Stufe 15, dann Tier-Duelle und 1v1
7. Tod: Übersicht, danach Neustart auf niedrigerer Stufe mit einem Teil der XP

**Warum das motiviert:** Alle ein bis fünf Minuten gibt es ein neues Tier. Der Tod wirft dich zurück, aber nicht auf null. Und auch kleine Tiere haben eine echte Chance gegen große.

## 3. Mechanik im Detail

### 3.1 XP und Stufen

| Stufe | XP ab | Stufe | XP ab |
|---|---|---|---|
| 1 | 0 | 10 | 60.000 |
| 2 | 150 | 11 | 90.000 |
| 3 | 400 | 12 | 145.000 |
| 4 | 1.000 | 13 | 350.000 |
| 5 | 2.000 | 14 | 650.000 |
| 6 | 4.000 (bis Nov. 2026: 5.000) | 15 | 1 Mio. |
| 7 | 12.000 | 16 | 5 Mio. |
| 8 | 25.000 | 17 | 10 Mio. |
| 9 | 40.000 | King Dragon | 1/1000-Chance oder alle Stufe-15/16-Tiere plus einen Black Dragon besiegen |

XP kommt aus Futter, Beute, Schwanzbissen, Kadavern und Heilsteinen. Wer viel XP auf einmal bekommt, überspringt Stufen.

### 3.2 Wer frisst wen

- **Rot umrandet:** kann dich fressen
- **Hellgrün umrandet:** kannst du fressen
- **Dunkler Ton des Lebensraums:** neutral, ihr blockiert euch nur
- Fressbar sind meist die etwa 5 bis 8 Stufen unter dir. Darunter ist ein Tier zu klein und damit sicher.
- Gleiche Stufe tut sich nichts, außer ab Stufe 15 (dort zählt der Schwanzbiss)

Farbwerte laut Wiki: Beute `#4AE05E`, Jäger `#EF3C31`, neutral `#00960A` (Land), `#007CB0` (Ozean), Weiß (Arktis), `#A2931C` (Wüste), `#C85012` (Vulkan).

### 3.3 Leben

- Bisse statt Zahlen: Stufe 1 stirbt nach 3 Bissen, Stufe 13/14 nach 5
- Black Dragon 12 Lebenspunkte, King Dragon 18. Beide heilen nicht von selbst
- Leiste erscheint nur bei Schaden, färbt sich von Grün nach Rot
- Bei Treffer blinkt das Tier rot, **schrumpft leicht** und dreht sich zum Angreifer
- Nach dem Tod bleibt Fleisch oder (ab Stufe 6) ein Kadaver liegen

### 3.4 Wasser, Lava, Energie, Luft

| Vorrat | Wer |
|---|---|
| Wasser | fast alle |
| Lava | Vulkantiere wie Lava Monster und Drachen der Stufe 17 |
| Energie | Pterodactyl |
| Luft | Sea Monster dauerhaft, alle anderen beim Tauchen |

- Leert sich an Land laufend, füllt sich auf Gewässern und durch Tropfen
- Sprint kostet 1 % pro Stoß, alle 1,5 Sekunden, nur über 15 %
- Unter etwa 20 % erscheint eine Warnung und ein blauer Punkt, **den auch Gegner sehen**
- Bei 0 % verlierst du Leben bis zum Tod

### 3.5 Schwanzbiss

Die wichtigste Idee des Spiels, denn sie macht Kleine gefährlich.

- Nur Beutetiere dürfen den Schwanz eines Jägers beißen
- Kostet das Opfer Leben und etwa 2 % seiner XP, das Opfer dreht sich automatisch um
- Etwa 4 Sekunden Pause zwischen zwei Bissen
- Seit Oktober 2026 gibt derselbe Jäger beim zweiten Mal nur noch 30 %, dann 15 % XP. Nach 45 Sekunden Ruhe wieder voll

### 3.6 Bewegung

- Das Tier läuft zur Maus, Tempo hängt vom Untergrund ab
- Falscher Untergrund: meist 50 % Tempo in Wasser oder Schlamm
- Fremder Lebensraum: alle 15 Sekunden Brennen oder Frieren
- Tauchen macht unsichtbar und unangreifbar, bis die Luft ausgeht. Sichtbar bleiben Blasen. Nach einem Treffer 1,8 Sekunden gesperrt
- Größere Sicht auf Hügeln, Felsen und Bäumen

### 3.7 Zustände

Betäubt, Brennen, Gefroren, Vergiftet, Blutend, Schleim, Gestochen, Chili (schneller), Schwitzen, Schneestatue, Zittern, Gestank, Heilung, Unverwundbar.

### 3.8 1v1-Arena

Ab Stufe 15 per Anfrage, neue Konten seit Dezember 2026 erst ab Kontolevel 17. Runder Ring, der schrumpft. Nur Schwanzbisse zählen, keine Fähigkeiten, 10 Bisse zum Sieg (ohne Heilung). Am Ende verlieren beide laufend Leben. Wer zuletzt getroffen hat, verliert weniger.

### 3.9 Naturereignisse

Tsunami, Vulkanausbruch, Sandsturm, Schneesturm, Kältesturm, Regensturm, Hitzewelle.

## 4. Form und Hitboxen

**Der Aufbau eines Tieres [Gemessen]**

```text
          Kopf ragt vorne heraus (nur Optik)
              ___
            /  o o \
          /          \
         |   Kreis    |   <- farbiger Ring = Grenze des Körpers
          \          /
            \______/
              \  /        <- kleiner grüner Keil = Schwanz
               \/
```

| Teil | Maß (Außenring = 1,0) | Bedeutung |
|---|---|---|
| Körper | Kreis mit Radius 1,0 | praktisch jede Berührung zählt über diesen Kreis |
| Ringbreite | etwa 0,08 | zeigt Freund, Feind oder Beute |
| Kopf | ragt bis etwa 1,2 nach vorn | die vordere Hälfte beißt |
| Schwanzkeil | etwa 30 bis 35° breit, bis etwa 1,17 nach hinten | nur hier dürfen Kleine beißen |
| Flügel, Hörner, Beine | über den Ring hinaus | gelten als Optik |

Grundlage ist ein einzelner Screenshot. Die echten Serverwerte sind nicht öffentlich.

**Was sich daraus ableiten lässt**

- Jedes Tier ist im Kern **gleich geformt**: ein Kreis. Nur Größe und Bild wechseln. Das ist günstig zu berechnen und für Spieler leicht zu lernen.
- Fähigkeiten haben eigene Zonen: Kreis um das Tier (Brüllen), Kegel oder Fläche vorn (Prankenhieb), Fläche hinten (Tritt, Schwanzschlag), Geschoss (Feuer), Zielpunkt (Sturzflug)
- Bild und Trefferzone passen nicht immer: Laut Wiki reicht der Griff des Giant Scorpion weiter nach vorn, als er aussieht. Beim Blue Whale wurde 2026 ein Unterschied zwischen Client und Server behoben
- Pufferfish aufgeblasen: doppelte Größe, damit auch größere Trefferfläche
- Babys der Giraffen-Familie kollidieren nicht mit dem eigenen Spieler
- Löcher gibt es klein (Stufe 1 bis 6 und wenige Ausnahmen) und groß (alle außer Stufe 17)

## 5. Alle Tiere

Das Lexikon im Spiel zählt **103 Tiere und 42 seltene Varianten** **[Live]**: 93 spielbare und 10 Wildtiere (vom Computer gesteuert).

### 5.1 Spielbare Tiere nach Stufe

| Stufe | Land / Vulkan | Ozean | Arktis | Wüste | Zahl |
|---|---|---|---|---|---|
| 1 | Mouse | Shrimp | Chipmunk | Kangaroo Rat (früher Desert Rat) | 4 |
| 2 | Rabbit, Pigeon | Trout | Arctic Hare | Desert Chipmunk | 5 |
| 3 | Mole, Chicken | Crab | Penguin | Meerkat | 5 |
| 4 | Pig, Woodpecker | Sea Horse | Seal | Armadillo | 5 |
| 5 | Deer | Squid, Flamingo | Reindeer | Gazelle | 5 |
| 6 | Fox, Hedgehog, Peacock | Jellyfish | Arctic Fox | Fennec Fox | 6 |
| 7 | Zebra, Donkey, Macaw | Turtle | Muskox | Warthog | 6 |
| 8 | Cobra, Cheetah | Stingray | Wolf, Snowy Owl | Camel | 6 |
| 9 | Gorilla, Toucan | Pufferfish | Snow Leopard | Rattlesnake | 5 |
| 10 | Bear, Lion | Swordfish, Pelican | Walrus | Hyena, Gobi Bear | 7 |
| 11 | Tiger, Crocodile, Falcon | Octopus | Wolverine, Markhor | Vulture | 7 |
| 12 | Rhino, Giraffe, Eagle | Shark | Polar Bear | Bison | 6 |
| 13 | Hippo, Boa, Ostrich | Orca (Killer Whale) | Sabertooth Tiger | Komodo Dragon | 6 |
| 14 | Elephant, Cassowary, Giant Spider | Blue Whale | Mammoth | Black Widow | 6 |
| 15 | Dragon, T-Rex, Phoenix | Kraken, King Crab | Yeti | Pterodactyl | 7 |
| 16 | Dino Monster, Lava Monster | Sea Monster | Ice Monster | Giant Scorpion | 5 |
| 17 | Black Dragon, King Dragon | | | | 2 |

Die Zuordnung zu den Lebensräumen folgt dem Wiki. Bei Vögeln und einzelnen Tieren kann sie im Spiel abweichen.

### 5.2 Wildtiere

Lemming (1), Baby Duck (3), Bee (6), Frog, Duck, Angry Duck, Girabie (7), Snail, Momaffie (8), Ostrich Baby (13).

### 5.3 Die 42 seltenen Varianten

Seltene Varianten sind keine Skins: Sie spielen sich anders, meist mit mehr Leben oder Tempo. Sie ersetzen zufällig das normale Tier im Auswahlmenü.

| Tier | Varianten (Chance) |
|---|---|
| Pigeon | White Dove (10 %) |
| Pig | Pinky Pig (9,8 %), Stinky Pig (0,2 %) |
| Deer | Doe (20 %), Marsh Deer (1 %) |
| Reindeer | Musk Deer (2,5 %) |
| Donkey | Jackass (1,8 %) |
| Macaw | Blue Macaw (10 %), Spix's Macaw (0,03 %) |
| Cheetah | Jaguar (10 %), Leopard (9 %), Black Panther (1 %) |
| Toucan | Choco (30 %), Keel-Billed (23 %), Fiery (12,5 %), Lava (0,8 %), Helmeted Hornbill (0,03 %) |
| Pufferfish | Yellow Pufferfish (30 %), Demon Fish (1,3 %) |
| Lion | Lioness (11,3 %), Lion Cub (5,3 %), Black-Maned (1,3 %), White Lion, White Lioness, White Cub (je 0,5 %), Black Lion, Black Lioness, Black Cub (je 0,1 bis 0,2 %) |
| Tiger | White Tiger (5 %) |
| Falcon | Predator Falcon (1,3 %), Shaheen Falcon (0,03 %) |
| Markhor | Big Goat (2,1 %) |
| Vulture | Argentavis (0,04 %) |
| Rhino | White Rhino (0,4 %), Black Rhino (0,2 %) |
| Giraffe | White Giraffe (2,1 %), Giraffe Family (1,4 %) |
| Eagle | Golden Eagle (0,4 %), Harpy Eagle, Greater Spotted Eagle (je 0,01 %) |
| Yeti | Aqua Yeti (3,3 %), The Forgotten One (0,3 %) |

Der King Dragon (0,1 %) zählt als eigenes Tier. Farbcode laut Wiki: Uncommon ab 2 %, Rare ab 0,4 %, Epic ab 0,1 %, Legendary ab 0,03 %, darunter Mythic.

### 5.4 Entfernt oder nur zeitweise

Waldtiere: Tarsier, Chukar, Flying Lizard, Kakapo, Swinehoe (selten: Golden Pheasant), Raven, Turkey, frühere White Giraffe, Bigfoot. Kauftiere: Snowman, Snowgirl, Bigfoot. Sonderedition: Pakistan Macaw, Toucan und Vulture. Nie erschienen: der Lebensraum Tiefsee.

## 6. Fähigkeiten nach Bauart

Die über 60 Fähigkeiten sind Varianten weniger Grundtypen. Das ist für die Planung wichtiger als jede Einzelheit.

| Bauart | Beispiele im Original |
|---|---|
| Sprint, Stoß | Trout, Seahorse, Cheetah, Snow Leopard, Chicken, Armadillo (rollt), Gazelle (springt) |
| Rammen, Hochwerfen | Warthog, Muskox, Swordfish, Rhino, Bison, Markhor, Cassowary, Dino Monster |
| Greifen, Ziehen | Crocodile, Tiger, Boa, Shark, T-Rex, Komodo Dragon, Giant Scorpion |
| Schlag vorn oder hinten | Bear, Gobi Bear, Polar Bear, Sabertooth (Pranke), Zebra, Donkey (Tritt), Elephant (Rüssel), King Crab (Schere), Blue Whale (Schwanz), Giraffe (Stampfen), Woodpecker (Picken) |
| Kreis um das Tier | Lion, Hippo, Wolverine (Brüllen), Yeti (Frost), Stingray (Strom), Peacock (Hypnose), Hedgehog (Stacheln), Pufferfish (Aufblasen), Pig (Gestank) |
| Schallwelle | Wolf, Hyena, Fennec Fox, Rattlesnake |
| Geschoss | Cobra (Gift), Camel (Spucke), Dragon, Black Dragon, King Dragon (Feuer), Ice Monster (Eis), Mammoth, Arctic Hare (Schneeball), Gorilla (Obst), Desert Chipmunk (Futter) |
| Fliegen, Sturzflug | Pigeon, Toucan, Macaw, Flamingo, Eagle, Falcon, Snowy Owl, Pelican, Vulture, Pterodactyl |
| Sog, Strudel | Kraken, Sea Monster, Lava Monster |
| Wellen | Orca |
| Tarnen | Octopus, Macaw, Black Widow, Yeti |
| Graben, Futter finden | Mole, Meerkat, Rabbit, Deer, Reindeer |
| Loch ausräumen | Fox, Arctic Fox |
| Netze, Diener | Giant Spider, Black Widow, Ostrich (Babys), Phoenix (Feuerwirbel) |
| Panzern | Crab, Turtle |
| Rutschen | Penguin, Seal, Walrus |

**Passive Eigenschaften:** Klettern auf Hügel, Felsen oder Bäume, schnell in Wasser, Schlamm oder Treibsand, Halt auf Eis, dauerhaft schneller, kürzere Sprintpause, Sprint bei Verletzung, Gift bei Biss, Immunität gegen Hitze.

### 6.1 Jedes spielbare Tier einzeln

Grundlage sind die Tierseiten im Wiki. Neue Änderungen am Spiel können dort noch fehlen. „-“ heißt: im Wiki nichts Besonderes genannt.

| Stufe | Tier | Fähigkeit | Immer aktiv |
|---|---|---|---|
| 1 | Mouse | keine | klettert auf Bäume |
| 1 | Shrimp | keine | sprintet bei Verletzung |
| 1 | Chipmunk | keine | klettert auf Bäume |
| 1 | Kangaroo Rat | keine | sprintet bei Verletzung |
| 2 | Rabbit | gräbt ein kleines Loch | schnell im Schlamm |
| 2 | Pigeon | fliegt kurz | klettert auf Hügel und Bäume |
| 2 | Trout | Tempostoß | - |
| 2 | Arctic Hare | gräbt ein kleines Loch | - |
| 2 | Desert Chipmunk | spuckt Futter, das betäubt | klettert auf Bäume |
| 3 | Mole | gräbt eine Schlammspur zum Abtauchen | schnell in Wasser und Schlamm |
| 3 | Chicken | mehrere Sprints hintereinander | startet teils von selbst bei Verletzung |
| 3 | Crab | zieht sich in die Schale zurück | klettert auf Hügel und Felsen |
| 3 | Penguin | rutscht auf Eis | schneller im Wasser |
| 3 | Meerkat | gräbt eine Schlammspur zum Abtauchen | schnell in Schlamm und Treibsand |
| 4 | Pig | Gestankwolke | schnell in Wasser und Schlamm |
| 4 | Woodpecker | pickt, fliegt vom Hügel aus | klettert auf Hügel und Bäume |
| 4 | Sea Horse | Tempostoß | - |
| 4 | Seal | rutscht auf Eis | schnell im Wasser, klettert auf Felsen |
| 4 | Armadillo | rollt sich ein und rollt los | - |
| 5 | Deer | gräbt Futter aus | - |
| 5 | Squid | spritzt Tinte bei Verletzung | immun gegen Tinte |
| 5 | Flamingo | sucht Futter im Wasser, fliegt vom Hügel | hält an Land länger durch |
| 5 | Reindeer | gräbt Futter aus | Halt auf Eis |
| 5 | Gazelle | hoher, lenkbarer Sprung | - |
| 6 | Fox | zieht Tiere aus Löchern | klettert auf Bäume |
| 6 | Hedgehog | Stacheln betäuben ringsum | - |
| 6 | Peacock | Federrad hypnotisiert, fliegt vom Hügel | klettert auf Hügel |
| 6 | Jellyfish | keine | Tentakel stechen |
| 6 | Arctic Fox | zieht Tiere aus Löchern | klettert auf Bäume |
| 6 | Fennec Fox | zwei Schallwolken | sieht Tiere in Löchern |
| 7 | Zebra | tritt schräg nach hinten | - |
| 7 | Donkey | tritt gerade nach hinten | schnell im Schlamm |
| 7 | Macaw | tarnt sich als anderes Tier, fliegt | klettert auf Hügel und Bäume |
| 7 | Turtle | zieht sich in den Panzer zurück | überlebt an Land |
| 7 | Muskox | rammt | Halt auf Eis |
| 7 | Warthog | rammt oder gräbt Futter aus | schnell im Schlamm |
| 8 | Cobra | spuckt Gift | giftiger Biss, immun gegen Gift |
| 8 | Cheetah | Tempostoß | sprintet öfter |
| 8 | Stingray | Stromschlag im Kreis | - |
| 8 | Wolf | Heulen als Schallgeschoss | Halt auf Eis |
| 8 | Snowy Owl | fliegt ein markiertes Ziel an | klettert auf Hügel und Bäume |
| 8 | Camel | spuckt | schnell in Treibsand und Schlamm |
| 9 | Gorilla | wirft Obst | klettert auf Hügel und Bäume |
| 9 | Toucan | fliegt und wirft Obst ab | klettert auf Hügel und Bäume |
| 9 | Pufferfish | bläst sich auf doppelte Größe auf | - |
| 9 | Snow Leopard | Tempostoß | klettert auf Bäume |
| 9 | Rattlesnake | rasselt, Schallringe wachsen | giftiger Biss, schnell in Treibsand |
| 10 | Bear | Prankenhieb | immun gegen Bienen |
| 10 | Lion | Brüllen im Kreis | verträgt die Wüste |
| 10 | Pelican | schöpft Wasser und Beute im Flug | klettert auf Hügel |
| 10 | Swordfish | rammt | - |
| 10 | Walrus | rutscht auf Eis | klettert, schnell im Wasser |
| 10 | Hyena | Lachen als Schallwellen | frisst Kadaver |
| 10 | Gobi Bear | Prankenhieb | klettert auf Hügel und Felsen |
| 11 | Tiger | Ansprung, lässt einen Busch wachsen | verträgt die Arktis |
| 11 | Crocodile | packt und zieht Beute | fast unsichtbar, wenn es still im Wasserloch liegt |
| 11 | Falcon | Sturzflug auf einen Zielpunkt | klettert auf Hügel und Bäume |
| 11 | Octopus | tarnt sich, spritzt bei Treffer Tinte | immun gegen Tinte |
| 11 | Markhor | Kopfstoß, springt von Hügeln | klettert auf Hügel und Felsen |
| 11 | Wolverine | Knurren im Kreis | Halt auf Eis, verträgt Land und Ozean |
| 11 | Vulture | trägt Dinge im Flug und wirft sie ab | frisst Kadaver |
| 12 | Rhino | rammt | schnell in Wasser und Schlamm |
| 12 | Eagle | greift Beute und fliegt mit ihr | klettert auf Hügel und Bäume |
| 12 | Giraffe | stampft abwechselnd | - |
| 12 | Shark | packt und schüttelt, Opfer blutet | - |
| 12 | Polar Bear | Prankenhieb | schnell im Wasser, immun gegen Bienen |
| 12 | Bison | nimmt Tiere auf die Hörner und wirft sie hoch | - |
| 13 | Hippo | Grollen im Kreis | schnell in Wasser und Schlamm |
| 13 | Boa | würgt | klettert, immun gegen Gift |
| 13 | Ostrich | legt Eier, schickt Babys los | schneller, verträgt die Wüste |
| 13 | Orca | große Welle | atmet Futter aus |
| 13 | Sabertooth Tiger | Hieb mit beiden Pranken | Halt auf Eis, schnell im Wasser |
| 13 | Komodo Dragon | Biss lässt schwitzen | schnell in Schlamm und Treibsand |
| 14 | Elephant | Rüsselschlag | spuckt schneller Wasser |
| 14 | Cassowary | stürmt und tritt | schnell in Wasser und Schlamm |
| 14 | Giant Spider | spinnt Netze | giftiger Biss |
| 14 | Blue Whale | Schwanzschlag | atmet Futter aus |
| 14 | Mammoth | rollt einen wachsenden Schneeball | Halt auf Eis |
| 14 | Black Widow | spinnt Netze, tarnt sich | giftiger Biss, läuft auf Netzen |
| 15 | Dragon | Feuerball | fliegt über alles, immun gegen Lava |
| 15 | T-Rex | packt und schüttelt, Opfer blutet | frisst Kadaver |
| 15 | Phoenix | Feuerwirbel, der ein Ziel beschießt | fliegt über alles, Biss brennt |
| 15 | King Crab | Scherenschlag mit Welle | klettert, überlebt an Land |
| 15 | Kraken | Strudel | immun gegen Tinte |
| 15 | Yeti | Frostkreis, tarnt sich als Schneeball | Halt auf Eis |
| 15 | Pterodactyl | greift Beute und fliegt mit ihr | Energie statt Wasser |
| 16 | Dino Monster | rammt und wirft hoch | frisst Kadaver |
| 16 | Lava Monster | Erdloch mit Sog | fliegt über alles, taucht in Lava |
| 16 | Sea Monster | Strudel, der auch Jäger zieht | braucht Luft statt Wasser |
| 16 | Ice Monster | Eiskristall als Geschoss | Halt auf Eis |
| 16 | Giant Scorpion | greift und sticht, Opfer zittert | immun gegen Lava und Gift |
| 17 | Black Dragon | zwei bis drei Feuerbälle | seit Oktober 2026 ohne freies Fliegen |
| 17 | King Dragon | Feuerstrom und Schwanzschlag | fliegt über alles laut Wiki |

## 7. Karte und Gelände

Rechteckige Karte. Land in der Mitte mit dem Vulkan im Zentrum, je ein Ozean links und rechts, Arktis und Wüste an gegenüberliegenden Rändern. Vier Flüsse verbinden die Ozeane und reichen in Arktis und Wüste.

| Lebensraum | Farbe | Besonderes |
|---|---|---|
| Land | Hellgrün | Seen, Schlamm, Beerenbüsche, Bäume, giftiger See |
| Ozean | Dunkelblau | Wasser immer voll, Strudel, Inseln, Kelp |
| Arktis | Weiß-Blau | Eisflächen, Iglus, Arktis-Vulkan |
| Wüste | Sandgelb | Oasen, Treibsand, Kakteen, Fliegenfallen, wenig Wasser, viel XP |
| Vulkan | Braun-Orange | Lava, großer Heilstein, Ausbrüche |

**Verstecke:** kleines und großes Loch, Strudel, Höhle, Iglu, Busch, Baum, Tauchen. In Löchern sinkt der Vorrat langsamer, die Sicht wird kleiner, nach etwa 15 Sekunden bist du auch für andere im Loch unsichtbar.

**Futter:** Beere, Himbeere, Moltebeere, Plankton, Dattel, Karotte, brauner und roter Pilz, Pilzbusch, Seegras, Kelp, Seerose, Seestern, Muschel, Conch, Nuss, Birne, Banane, Kokosnuss, Mango, Orange, Kaktusfeige, Kaktus, Melone, Wassermelone, Aloe, Honigwabe, Ei, Goldei, Fleisch in drei Größen, Kadaver, Paprika, Münze, Kürbis (auch als Ball mit Tor). Die Werte reichen von 1 XP (Beere) bis rund 100.000 XP (Kaktus für hohe Stufen).

## 8. Aussehen

- Reine Draufsicht, flache Farbflächen, keine Texturen, kaum Schatten
- Feines quadratisches Gitter über dem Boden, das Tempo sichtbar macht
- Körper immer rund, große schwarze Augen mit weißem Punkt, Muster in zwei bis drei Tönen
- Ringfarbe trägt die wichtigste Information
- Gelände aus überlappenden Kreisen mit dunklerem Rand
- Bewegung: Flügelschlag, leichtes Atmen, Rotblinken, schwebende XP-Zahlen, Futter fliegt ins Maul
- Seit November 2026 kann man über 60 Kartenfarben selbst ändern, auch farbenblind-sicher

## 9. Bildschirme

### 9.1 Startbildschirm [Live]

| Bereich | Inhalt |
|---|---|
| Hintergrund | grüne Fläche mit Gitter |
| Mitte | Logo mit Drache und Maus, Server mit Spielerzahl, Zuschauen, Modus, Einstellungen, Name, Spielen |
| Links | Changelog zum Scrollen |
| Rechts oben | Login, Gratis-Gems, Shop, Items, Leaderboard, Awards, Passes, Animals |
| Rechts unten | Discord, YouTube, Reddit, App-Stores, Fehler melden, Spieler online |

### 9.2 HUD im Spiel

| Ort | Inhalt |
|---|---|
| Oben links | Bestenliste (Top 9 plus du), Aufträge, Jagden, Chat |
| Oben rechts | Minikarte, du als weißer Punkt, daneben Einstellungen |
| Oben Mitte | Auswahlmenü, 1v1-Knopf, Meldungen |
| Unten Mitte | Wasserleiste, darunter XP-Leiste über die ganze Breite, Münzen |
| Unten seitlich | runde Knöpfe: Fähigkeit, Sprint, Tauchen, Ablegen oder Klettern. Die Abklingzeit läuft als dunkler Kreis ab |
| Am Tier | Name, Lebensleiste bei Schaden, Chat-Blase |

### 9.3 Auswahlmenü

Reihe kleiner Karten von oben, Farbe nach Lebensraum, Tierbild und Name, Tasten 1 bis 10. Rechtsklick zeigt Skins. Nach 15 Sekunden wird automatisch gewählt.

### 9.4 Todesbildschirm

Überlebenszeit, Kills, Siege, XP, Münzen. Seit Oktober und November 2026 auch: was dich getötet hat, wie viel XP zur nächsten Stufe fehlte, auf welcher Stufe du weitermachst.

### 9.5 Steuerung

| Aktion | PC | Handy |
|---|---|---|
| Laufen | Maus | Joystick |
| Sprint | Linksklick, Leertaste | Knopf |
| Fähigkeit | W, Rechtsklick | Knopf |
| Zweite Fähigkeit | A | Knopf |
| Tauchen | X oder W im Wasser | Knopf |
| Wasser ausspucken, klettern | S | Knopf |
| Chat | Enter | Knopf |
| 1v1 | Q | Knopf |
| Zoom | Mausrad | zwei Finger |

Einstellungen: Allgemein, Grafik (Presets Full, Fast, Clear), Audio, Tasten, Arena, HUD-Editor, zehn Sprachen.

## 10. Fortschritt und Geld

- **MopeCoins:** durch Spielen. **Gems:** Echtgeld, Angebote, Belohnungen
- Preise in US-Dollar: 1,99 bis 99,99 für beide Währungen
- Shop: Tagesangebote (sechs Skins, -20 %), Pakete, Suche. Skins ändern nur das Aussehen, einige haben eigene Effekte
- Kontolevel 1 bis 60, danach Sterne
- 116 Achievements, Tages- und Wochenaufträge, Pässe mit Stufen
- Lexikon, Jagdliste für Seltene, Seltenheits-Ketten, Bestenlisten
- Events: Halloween, Weihnachten, Jubiläum

## 11. Alle Skins

**481 Einträge** in der Skin-Liste des Wikis, inklusive nicht mehr käuflicher. In Klammern das Tier, wenn es nicht im Namen steht. Ganz neue Belohnungs-Skins (zum Beispiel Astral Phoenix, Astral Dragon, Wraith Falcon, Pumpkadillo) kommen dazu, die Liste ist also nicht garantiert vollständig.

| Gruppe | Zahl | Skins |
|---|---|---|
| Gold (komplett golden) | 27 | Golden Sabertooth (Sabertooth Tiger), Golden Orca (Killer Whale), Golden Boa (Boa Constrictor), Golden Hippo, Golden Komodo (Komodo Dragon), Golden Ostrich, Golden Mammoth, Golden Phoenix, Golden Ice Monster, Golden Yeti, Golden Blackwidow (Blackwidow Spider), Golden Spider (Giant Spider), Golden Blue Whale, Golden Cassowary, Golden Crab (King Crab), Golden Mouse, Golden Kraken, Golden Elephant, Golden Pterodactyl, Golden T-Rex, Golden Dragon, Golden Scorpion (Giant Scorpion), Golden Dino Monster, Golden Sea Monster, Golden Lava Monster (Land Monster), Golden King Dragon, Golden Black Dragon |
| Frühe Shop-Skins | 39 | Pygmy Hippo, Tree Boa (Boa Constrictor), Ruffled Ostrich, Margala Sabertooth (Sabertooth Tiger), Night Komodo (Komodo Dragon), Purple Mouse, Black Mammoth, Queen Blackwidow (Blackwidow Spider), Cotton Cassowary, Emerald Pterodactyl, Alpha Phoenix, Woolly Rhino, Okapi (Zebra), Goliath Spider (Giant Spider), Amethyst Crab (King Crab), Emerald Yeti, Chromatic Kraken, Knight Dragon, Titanite Monster (Land Monster), Ember T-Rex, Sapphire Monster (Sea Monster), Amethyst Monster (Ice Monster), Zonkey (Donkey), Panda (Bear), Giant Crocodile, Hammerhead Shark, Tiger Shark, Prisma Toucan, Albino Orca (Killer Whale), White Elephant, Carnelian Scorpion (Giant Scorpion), Citrine Monster (Dino Monster), Albino Whale (Blue Whale), Queen Celeste (King Dragon), Queen Scarlet (King Dragon), King Stan (King Dragon), King Shah (King Dragon), Azure Bringer (Black Dragon), King Ripper (King Dragon) |
| Storefront | 36 | Deluxe Shrimp, Monochrome Rabbit, Velvet Chipmunk (Desert Chipmunk), Tully Monster (Seahorse), Cuttle Fish (Squid), Night Thief (Fox), Ice Fox (Arctic Fox), WarT. Hog (Warthog), Vampire Squid (Octopus), Techno Saber (Sabertooth Tiger), Goofy Dragon, Brazen Bull (Muskox), Clowoud Lion, Dowager Varande (Komodo Dragon), Leather Back Turtle, Ice Toucan, Desert Dragon, Aqua Phoenix, Clownfish (Trout), Metallic Crab, Storm Clowoud Lion, Plague Raptor (Peacock), Celestial Cobra, Titan Bison, Ash Phoenix, Sunset Clowoud Lion, Emperor Varande (Komodo Dragon), Red Giant Phoenix, Ice Phoenix, Fiery Dragon, Forge Dragon, Kaiju Rex (T-Rex), Mythical Serpent (Dragon), Luckycharm Monster (Sea Monster), Ruby Devil (Dino Monster), Queen Flame (King Dragon) |
| Halloween 2020 | 26 | Cacti Rat (Desert Rat), Puffermace (Pufferfish), Zombie Mole, Puumpkat (Meerkat), Frostaline (Snow Leopard), Wendigo (Deer), Flammy Hart (Gazelle), Equusthulhu (Donkey), Big Cookie (Cheetah), Candy Rus (Walrus), Wyrmous (Cobra), Doomedarius (Camel), Phantom Ray (Stingray), Unicornze (Zebra), Dapper (Toucan), Swampster (Hippo), Gummy Viper (Rattlesnake), Mr. Dollar (T-Rex), Burlone (Warthog), Vulgeist (Vulture), Carnageodactyl (Pterodactyl), Grim Ripper (Gorilla), Robo Mouse, Mantilian (Lion), Uncle Sam (Crocodile), Gargon (Dragon) |
| Halloween 2021 | 30 | Light Plague Rat (Mouse), Dark Plague Rat (Mouse), Carrot Rabbit, Hot Dog Pig, Spideer (Reindeer), Candy Corn Warthog, Martian Leopard (Snow Leopard), Bloodwidow Spider (Blackwidow Spider), Magma Dragon, Basilisk Cassowary, Necromancer Meerkat, Dark Matter Crab, Black Asura Fox, Butcher Pig, Void Scuttling Squid, Genie Cheetah, Acid Husk (Vulture), Golden Devil Goat (Markhor), Sun Hippo, Acuti Rhino, Chimera Tiger, Phantom Gorilla, Smile Spider (Giant Spider), Plasma-core King Crab, Frost Wolf (Yeti), Cthulhu Kraken, Tartarus Rex (T-Rex), Necromus (Land Monster), Blood Crystal Monster (Ice Monster), Planet Eater Monster (Land Monster) |
| Halloween 2022 | 21 | Dark Matter Warthog, Fairy Rabbit, Sunset Ostrich, Ghastly Jade Lion, Fumigator Pig, Okami Wolf, Ink Rhino, Summoner Wolverine, Molten Toucan, Golem Mammoth, Lightwave Elephant, Cordycera Dino (Dino Monster), Bio Mutant T-Rex, Blazing Ice Monster, Glacial Demon (Yeti), Dimensional Monster (Sea Monster), Nebuladon Scorpion (Giant Scorpion), Behemoth Hive Dragon, Belphegor (Land Monster), Star Crusher Crab (King Crab), Dr. Brainiopod (Kraken) |
| Halloween 2023 | 10 | Bot X-303 (Blackwidow Spider), Spooky Bear, Dr. Lochness (Trout), Mafia Gorilla, Carnival Elephant, Sodafish (Swordfish), Molten Frost Whale (Blue Whale), Beach Battle Kraken, Storm Dragon, Solar Wyvern (Land Monster) |
| Halloween 2025 | 7 | Hampire (Pig), Croco Slime (Crocodile), Moby Dick (Blue Whale), Cerberus (Wolf), Guardion (Lion), Jawsome Shark, Witch Cat (Cheetah) |
| Sommer 2021 | 45 | Chef Shrimp, Playful Munk (Chipmunk), Bubbly Mouse, Snow Cone Hare (Arctic Hare), Floaty Pig, Popsicle Trout, Countryside Chick (Chicken), Water Gun Horse (Seahorse), Forest Spirit Fox (Arctic Fox), Scubakat (Meerkat), Coconut Crab, Hawaiian Monk (Seal), Sunburn Reindeer, Kiwi Turtle, Owrigami (Snowy Owl), Seafoam Jellyfish, Playground Zebra, Surfer Penguin, Fireworks Ox (Muskox), Seacoast Squid, Flame Tiki (Warthog), Chocolate Ray (Stingray), Omniball Puffer (Pufferfish), Coral Queen (Snow Leopard), Pineapple Wolf, Balloon Warrior (Camel), Surfboardfish (Swordfish), Shrub Rhino, Explorer Ape (Gorilla), Cola Connoisseur (Polar Bear), Big Hoss (Crocodile), Lifeguard Orca (Killer Whale), Fuchsia Tiger (Octopus), Fruity Ice Markhor, Strawbertooth (Sabertooth Tiger), DJ Hyena, Mermaid Whale (Blue Whale), Lost Tourist (Mammoth), Surfboard Chomper (Shark), Squishy Dragon, Squishy Kraken, Squishy Yeti, Leiphant (Elephant), Cryo Coach Monster (Ice Monster), Ancient Tortoise (Sea Monster) |
| Sommer und Weihnachten 2022 | 14 | Super Mouse, Balloon Pufferfish, Cytokinetic Mole, Giant Squid (Kraken), Fly Mango (Flamingo), Disco Jellyfish, Jackhammer (Woodpecker), Synth Zebra, Meteor Falcon, Planet Hippo, Jolly Rabbit, Ice Husk Trout, Gingerbread Kraken, Peppermint Lava Monster (Land Monster) |
| Sommer und Weihnachten 2025 | 16 | Bacon Pig, Trash Turtle, Coconut Toucan, Oil Spill Pelican, Lemonade Croc (Crocodile), Jogging Ostrich, Ice Pop Monster (Ice Monster), Bonfire Phoenix, Mope Fried Chicken, Ornamental Mouse, Gift Deliverer Penguin, Krampus Markhor, Evergreen Swordfish, Ursa Major (Polar Bear), Ssscarf Boa (Boa Constrictor), Icicle Pufferfish |
| Mai 2022 | 8 | Floral Wolverine, Thug Pigeon, Quilin Giraffe, Gobee Bear (Gobi Bear), Pastel Cassowary, Na Kika (Octopus), Aberrant Dragon, Hydrothoth Kraken |
| Weihnachten 2026 | 6 | Sealent Night, Cookiedile (Crocodile), Wolverbrrrine (Wolverine), Snowgon (Dragon), Classic Snowgon (Dragon), King Kringle (King Dragon) |
| Valentinstag | 8 | Valentine Stingray, Valentine Walrus, Valentine Gorilla, Valentine Snow Leopard, Valentine Wolverine, Valentine Orca (Killer Whale), Valentine Whale (Blue Whale), Valentine Mammoth |
| März 2025 | 3 | Copper Phoenix, Purple Haze (Dragon), Rose Dragon |
| Kosmisch | 7 | Singularity Phoenix, Starlight Toucan, Nebula Monster (Land Monster), Star Dragon, Celestial Phoenix, Aurora Black Dragon, King Nightbringer (King Dragon) |
| Legenden (Jubiläum) | 4 | Sundown Flames (Phoenix), Red Firework Eagle, Blue Firework Eagle, Streamline Black Dragon |
| Party (Jubiläum) | 10 | Classic Colossal (Black Dragon), Baby Black Dragon, Volcanic Kraken, Behemoth King Crab, Donut Boa (Boa Constrictor), Cupcake Monster (Ice Monster), Wrapped-tor (T-Rex), Pike Dragon, Legacy Dragon, Big Pinata (Donkey) |
| Gold-Trim | 67 | je ein Skin für jedes Tier der Stufen 1 bis 12, goldene Akzente |
| Classic | 93 | der ursprüngliche Look von 2016 bis 2019, je ein Skin für fast jedes Tier |
| Werbe-Skins | 4 | AG Dragon, Apes.io Gorilla, Santa Dragon, Birthday Mistik (King Dragon) |

## 12. Stärken und Schwächen

**Übernehmenswert als Prinzip**

1. Ein Blick genügt: Gefahr, Beute oder egal
2. Kleine können Große verletzen
3. Ein Vorrat verhindert langes Herumstehen
4. Häufige, kleine Belohnungen und Auswahl beim Aufstieg
5. Einfache Trefferzonen

**Schwach**

1. Rot und Grün tragen die wichtigste Information, schlecht bei Farbsehschwäche
2. Anfänger sterben oft, ohne zu verstehen warum
3. Von Stufe 14 bis 17 wird es zäh (650.000 bis 10 Mio. XP)
4. 93 Tiere und über 60 Fähigkeiten sind schwer auszugleichen
5. Viele Leisten und Knöpfe auf dem Handy

## 13. Quellen

- [mope.io](https://mope.io), Startseite, Changelog, Shop und Lexikon am 24.12.2026
- Mope.io Wiki: [Animals](https://mopeio.fandom.com/wiki/Animals), [Species](https://mopeio.fandom.com/wiki/Species), [Special Abilities](https://mopeio.fandom.com/wiki/Special_Abilities), [Passive Abilities](https://mopeio.fandom.com/wiki/Passive_Abilities), [Tail](https://mopeio.fandom.com/wiki/Tail), [Outline](https://mopeio.fandom.com/wiki/Outline), [Health](https://mopeio.fandom.com/wiki/Health), [Food](https://mopeio.fandom.com/wiki/Food), [Controls](https://mopeio.fandom.com/wiki/Controls), [Settings](https://mopeio.fandom.com/wiki/Settings), [1v1](https://mopeio.fandom.com/wiki/1v1), [List of skins](https://mopeio.fandom.com/wiki/List_of_skins), [Changelog 2026](https://mopeio.fandom.com/wiki/Changelog/2026)
