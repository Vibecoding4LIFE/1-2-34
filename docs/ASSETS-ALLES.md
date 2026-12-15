# Alles, was das Spiel noch an Bildern, UI und Bewegung braucht

Gleiche Regeln wie in `docs/CHARAKTERE.md`. Gebaut wird erst, wenn du Bögen schickst.
Status: **fertig** = schon im Spiel, **teils** = Ersatz vorhanden, **offen** = fehlt.

## Gemeinsame Regeln für jeden Bogen
1. Hintergrund komplett einfarbig Magenta `#ff00ff`, keine Schatten, keine Verläufe dahinter.
2. Gleich große Zellen, mindestens 40 Pixel Abstand, nichts überlappt, nichts am Rand.
3. Bogen mindestens 2048 Pixel breit, jedes Teil mindestens 256 Pixel hoch. Unter 128 Pixel nehme ich es nicht.
4. PNG, kein JPEG. Kein Text, keine Zahlen, keine Beschriftung im Bild.
5. Immer dieselben Farben: Rand `#2b2140`, Rosa `#ff5a8a`, Gelb `#ffcc33`, Blau `#5b8ef0`, Grün `#4dc46a`, Lila `#a46cf2`, Rot `#ee4a56`, Papier `#fff3d0`.
6. Immer dieselbe Linie: dicker dunkler Rand, weißer Sticker-Rand außen, runde Ecken.
7. Reihenfolge links nach rechts, oben nach unten, genau wie unten gelistet.
8. Ein Thema pro Bild.
9. Referenzbilder anhängen: `docs/referenz/` (Auswahl, Lobby, Gesichter) plus ein Screenshot des Startbildschirms.

## Stil-Block (vor jeden Prompt)
> Flat 2D sticker illustration in a cozy chunky cartoon style: soft rounded shapes, thick dark purple outline (#2b2140), white sticker border around every object, bright warm colours, no gradients except a tiny highlight, no text, no letters, no numbers, perfectly centered in its grid cell, even 40 pixel gaps, solid flat magenta #ff00ff background, consistent line weight across all items. Same style as the reference images.

---

## A. Icons

### A1. Menü und Bedienung (24 Stück, 6 x 4), Status: teils
Würfel, Ticket, Pokal, Statistik, Zahnrad, Fragezeichen, Fernseher, Kreuz, Sprechblase, Kopieren, Teilen, Auge, Auge durchgestrichen, Krone, Haken, Stern, Schloss, Pfeil links, Pfeil rechts, Pfeil hoch, Pfeil runter, Plus, Minus, Haus.

### A2. Spiel-Kacheln (26 Stück, 6 x 5, letzte Zelle leer), Status: teils
Je ein quadratisches Icon mit eigener Farbe. Reihenfolge: Tippen, Ampel, Palette, 123, Ballon, Bombe, Kart, Palme mit Läufer, Spirale (Labyrinth), Hockeyschläger mit Puck, Fußball mit Auto, Schlange, Eisscholle mit Pinguin, Münzen, Kanone, Seil mit Knoten, Rakete mit Fragezeichen, Bonbonglas, ABC-Würfel, Lupe mit Hut (Detektiv), Gehirn, Trommel, Türmchen aus Blöcken, Stift, Pokal mit Blitz, **Farbkampf** (Farbeimer mit Spritzer).

### A3. Reaktionen (16 Stück, 4 x 4), Status: teils
Lachen mit Tränen, Feuer, Klatschen, Schock, Herz, Partyhorn, Krone, Haufen, Daumen hoch, Daumen runter, Gähnen, Weinen, Wut, Sternaugen, Gänsehaut, Raketenstart.

### A4. Abzeichen (24 Plaketten, 6 x 4), Status: **offen**
Runde Plaketten mit je einem Motiv: erster Sieg, Siegesserie, zehn Partien, Höchstpunktzahl, Aufholjagd, schnelle Reaktion, nie danebengetippt, Teamplayer, Glückstreffer, Nachteule, Tagesheld, Champion, Entdecker, Künstler, Quiz-Meister, Rhythmus-Star, Sprinter, Überlebender, Sammler, Königsteich-König, Bomben-Entschärfer, Kartfahrer, Farbkampf-Meister, Alles gespielt.

### A5. Siegerehrung (12 Stück, 4 x 3), Status: teils
Podest mit drei Stufen (ohne Zahlen), Pokal Gold, Pokal Silber, Pokal Bronze, Medaille 1, 2, 3, Rosette, Lorbeerkranz, Siegerband leer, Konfettikanone, Partyhut.

### A6. Kosmetik (alle Hüte, Rahmen, Effekte), Status: teils
Hüte (12): Zylinder, Kappe, Doktorhut, Sonnenhut, Krone, Bauhelm, Piratenhut, Kochmütze, Wikingerhelm, Bommelmütze, Zauberhut, Partyhut.
Rahmen (6, nur Ring mit leerer Mitte): Gold, Neon, Regenbogen, Sterne, Feuer, Blasen.
Effekte (6): Funkeln, Glühen, Flamme, Herzchen, Blitze, Seifenblasen.
Gesichter, Formen und Zubehör: siehe `docs/CHARAKTERE.md`.

### A7. Status und Hinweise (16 Stück, 4 x 4), Status: offen
Gewonnen, Verloren, Gleichstand, Bereit, Wartet, Verbindung gut, Verbindung schwach, Verbindung weg, Ton an, Ton aus, Zuschauer, Host-Krone, Bot (kleiner Roboter), Team Rot, Team Blau, Eingefroren.

---

## B. Oberfläche (UI)

Hier sind **Rahmen und Bausteine** gemeint, die ich im Spiel dehne. Deshalb gelten besondere Regeln: Rahmenteile **ohne Inhalt**, Mitte **leer** (Magenta), Ecken und Kanten gleichmäßig.

### B1. Buttons (6 Farben, je 3 Zustände, 3 Spalten x 6 Zeilen), Status: fertig in CSS
Breite Pillenform, Zustände: normal, gedrückt, gesperrt. Farben: Rosa, Gelb, Blau, Grün, Lila, Rot. Kein Text.
Ich baue Buttons aktuell in CSS. Bilder lohnen sich nur, wenn du eine andere Oberfläche willst (zum Beispiel Holz oder Stoff).

### B2. Karten und Rahmen (8 Stück, 4 x 2), Status: fertig in CSS
Karte mit Papier und dickem Rand, Karte mit Schatten, Karte gewählt (gelber Rand), Karte gesperrt (grau), Sprechblase mit Spitze links, Sprechblase mit Spitze rechts, Chip (Pille), Tab-Leiste mit gewähltem Tab.

### B3. Schalter und Regler (8 Stück, 4 x 2), Status: fertig in CSS
Schalter an, Schalter aus, Regler-Schiene, Regler-Knopf, Ladebalken leer, Ladebalken gefüllt, Zähler (Plus und Minus in einem), Auswahl-Kreis.

### B4. Fenster (6 Stück, 3 x 2), Status: fertig in CSS
Fenster von unten (Sheet), Mitte-Dialog, Toast-Pille, Benachrichtigungs-Punkt, Schließen-Knopf, Griff-Leiste oben am Sheet.

### B5. Bildschirm-Hintergründe (hochkant 9:16, 8 Stück), Status: **offen**
Hellen Papier-Ton, ruhige Muster am Rand, **Mitte frei**. Einer pro Kategorie plus Menü: Menü, Action (Blitze, Sterne), Rennen (Zielflagge, Reifenspuren), Arena (Eiskristalle), Denken (Fragezeichen), Gedächtnis (Karten, Noten), Kreativ (Stifte, Farbspritzer), Finale (Konfetti, Sterne).
Je mindestens 1170 x 2532 Pixel, damit es auf iPhones scharf ist.

### B6. Titelbild und Ladebildschirm (2 Stück), Status: **offen**
- Ladebildschirm 9:16: Blitz klettert über den Ladebalken unten, daneben die Kopf-Sticker, Platz für den Balken. Bisher nur gemerkt.
- Logo "1-2-34" als großes Sticker-Logo (vier Kacheln, wie heute, aber gezeichnet).

---

## C. Spielobjekte pro Spiel (Status: teils, die meisten sind heute gemalt oder Emoji)
Bogen pro Spielgruppe, jedes Objekt einzeln, aus der Seite von oben oder von vorn wie im Spiel.

| Bogen | Objekte |
|---|---|
| C1 Action | Pump-Ballon (Stufen klein, mittel, prall), geplatzter Ballon, Zündschnur-Bombe, Funke, Zahlenkachel (leer), Ampel (rot, gelb, grün als drei Einzelteile), Farbkleckse in 6 Farben, Tipp-Ring |
| C2 Rennen | Kart von oben (vier Farben), Banane, Ölfleck, Turbo-Blitz, Schild, Rakete, Reifenspur, Zielflagge, Strecken-Randstein, Bahn-Stück gerade und Kurve, Läufer-Stein, Baumstamm, Krokodil, Liane, Wand und Boden für Labyrinth |
| C3 Arena | Eisscholle (drei Größen), Puck, Hockeyschläger, Tor, Auto von oben (vier Farben), Fußball, Schleim-Kopf und Schleim-Körper-Stück, Schleim-Futter, Münzstapel, Magnet, Kanone, Kanonenkugel, Tür-Ziel, Tau, Zieh-Linie, Team-Fahnen Rot und Blau |
| C4 Denken und Gedächtnis | Quiz-Rakete mit Flamme, Wolken, Bonbonglas mit Bonbons, Buchstaben-Kachel leer, Detektivhut, Lupe, Karte Vorderseite leer, Karte Rückseite, Trommel, Trommelstöcke, Noten, Block (sechs Farben) |
| C5 Kreativ und Finale | Stift, Pinsel, Radiergummi, Leinwand-Rahmen, Pokal groß, Fahne, Scheinwerfer, Kronen-Platz |
| C6 Farbkampf (neu) | Farbeimer in 12 Farben, Farbspritzer, Farbfeld-Kachel leer, Zugseil mit Knoten, Balken-Anzeige Team A und B |

---

## D. Bewegung und Animation

### Einschätzung
Bildmodelle liefern **keine** Bildfolgen mit gleichen Figuren. Frame-Sheets werden deshalb meist unbrauchbar.
**Mein Vorschlag:** Ich baue die Bewegung selbst aus deinen **stehenden Bildern** (Hüpfen, Quetschen, Wackeln, Drehen, Partikel). Das kostet dich nichts und bleibt scharf. Es wäre eine Änderung gegen den Beschluss "Animation: nichts", daher nur auf dein Wort hin.

### Was ich dafür von dir brauche (stehende Bilder, kein Frame-Sheet)
- **Blitz in 16 Posen** (hast du schon, siehe `docs/BILD-OFFEN.md`): winken, jubeln, nachdenken, traurig, schlafen, Daumen hoch, Detektiv, Partyhut, cool, wütend, schwitzend, staunend, zeigen links, zeigen rechts, Hände vors Gesicht, tanzen. Ich wechsle zwischen den Posen wie bei einem Daumenkino.
- **Effekt-Einzelteile**: Funke, Stern, Herz, Konfetti-Schnipsel in 6 Farben, Rauchwolke, Staub, Wassertropfen, Farbspritzer, Glanz-Streifen, Wellenring. Ich streue sie als Partikel.
- **Zahlen und Zähler**: 3, 2, 1, Los (als große Sticker-Ziffern, Titan-One-Stil), Plus-Eins-Blase, Sterne-Regen.

### Wenn du doch echte Bildfolgen willst (Frame-Sheets)
Nur diese Fälle lohnen sich, je als **eine Zeile** mit gleich großen Zellen, immer **8 Bilder**, Schleife:
1. Münze dreht sich.
2. Explosion Bombe.
3. Konfetti-Schauer.
4. Blitz winkt.
5. Feuer flackert.
6. Ladebalken läuft.
Regeln: gleiche Zellgröße, gleiche Mitte, gleiche Größe des Motivs in jedem Bild, Magenta-Hintergrund, mindestens 256 x 256 je Bild.

### Szenen-Übergänge
Heute: vier farbige Balken wischen über den Bildschirm. Das lasse ich so, außer du willst Bilder. Dann: 4 Wischer-Streifen in den Farben Rosa, Gelb, Blau, Grün, 1170 x 2532, je ein Streifen mit Sticker-Rand.

---

## E. Ton und Schrift (kein Bild)
- **Ton:** "Weich" ist gewählt (Kenney-Sounds, Tonhöhe x0,8, leiser). **Offen**, noch nicht gebaut.
- **Musik:** keine. Falls gewünscht, ruhige Schleifen von 30 bis 60 Sekunden, ohne Gesang.
- **Schrift:** Titan One für Menüs. In den Spielen laufen noch Systemschriften. Wenn du es willst, stelle ich auch die Spiel-HUDs auf Titan One um.

---

## F. Reihenfolge, die ich empfehle
1. **A4 Abzeichen** und **A5 Siegerehrung**: größte sichtbare Lücke.
2. **B5 Hintergründe** und **B6 Ladebildschirm**.
3. **A2 Spiel-Kacheln** in hoher Auflösung (heute nur 76 Pixel).
4. **C2, C3** (Rennen und Arena): damit die Spiele selbst zum Look passen.
5. **D** nur nach Absprache.

## G. Was ich beim Einbauen tue
- Ausschneiden, Magenta entfernen, auf 128 Pixel komprimieren, ins Spiel hängen.
- Zu kleine oder unscharfe Teile schreibe ich in eine Offen-Liste, wie bei den Icons.
- Credits ergänze ich nur, wenn ein fremdes Paket dazukommt. Selbst generierte Bilder brauchen keinen Eintrag.
