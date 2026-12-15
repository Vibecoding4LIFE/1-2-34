# Erweiterte Charaktere: so muss das Material aussehen

Ziel: mehr Köpfe, mehr Gesichter, Zubehör. Ich baue sie ins Spiel, sobald du Bögen nach dieser Anleitung erzeugst.
Gebaut wird erst, wenn du die Bögen schickst.

## So funktioniert die Figur heute
Ein Kopf besteht aus **drei getrennten Ebenen**:
1. **Form** (4 Stück: Kreis, abgerundetes Quadrat, Quadrat, Raute): wird im Spiel gezeichnet, mit dickem dunklem Rand und weißem Sticker-Rand.
2. **Farbe** (12 Stück): füllt die Form.
3. **Gesicht** (12 Stück): nur Augen, Brauen und Mund, ohne Kopf, auf durchsichtigem Grund. Weiße Augäpfel, dunkle Pupillen, Brauen und Mund in dunklem Blaugrau (#3d4560). Größe etwa 100 x 58 Pixel.

Die Regel im Raum: **Form plus Farbe** darf nur einmal vorkommen. Heute sind das 4 x 12 = 48 Looks. Jede neue Form erhöht das um 12.

Das ist wichtig für dich: **Gesichter dürfen keinen Kopf haben.** Nur dann kann ich sie auf jede Form und Farbe setzen.

## Referenzbilder (hänge sie an jede Generierung an)
- `docs/referenz/faces-aktuell.png`: die 12 heutigen Gesichter, einzeln, auf Magenta. So soll ein neues Gesicht aufgebaut sein.
- `docs/referenz/kopf-auswahl.png`: alle Formen, Gesichter und Farben in der Auswahl.
- `docs/referenz/kopf-lobby.png`: Köpfe in verschiedenen Formen und Farben nebeneinander.

## Was ich haben will: vier Bögen

### Bogen 1: neue Gesichter (24 Stück, 6 Spalten x 4 Zeilen)
Nur Augen, Brauen, Mund, evtl. kleine Extras (Tränen, Sternaugen, Herzen, Zzz). **Kein Kopf, keine Haut, keine Wangen.**
Reihenfolge: lachen mit Tränen, Sternaugen, Herzaugen, schlafend, überrascht mit offenem Mund, frech mit Zunge, zwinkernd, verliebt, weinend, wütend knirschend, verwirrt (Spiralaugen), cool mit Sonnenbrille, nervös schwitzend, hungrig, übel (grün), schüchtern, stolz, verschlagen, müde mit Augenringen, panisch, glücklich weinend, genervt, beleidigt, bösartig lachend.

### Bogen 2: neue Formen (8 Stück, 4 Spalten x 2 Zeilen)
Reine Kopfform, **ohne Gesicht**. Füllung in **hellem Grau (#d9d9d9)**, damit ich sie einfärben kann. Dicker dunkler Rand (#2b2140), darum ein weißer Sticker-Rand.
Reihenfolge: Stern, Wolke, Dreieck mit runden Ecken, Sechseck, Herz, Tropfen, Achteck, unregelmäßiger Klecks.

### Bogen 3: Zubehör (24 Stück, 6 x 4)
Jedes Teil sitzt in seiner Zelle genau dort, wo es auf einem Kopf in der **Mitte der Zelle** sitzen würde. Der Kopf selbst wird **nicht** gezeichnet. Stell dir einen unsichtbaren runden Kopf vor, der etwa die Hälfte der Zelle füllt.
Reihenfolge: Katzenohren, Hasenohren, Bärenohren, Hörner, Heiligenschein, Krone, Schleife, Antenne, Kopfhörer, runde Brille, Sonnenbrille, Schnurrbart, Lippenstift, Sommersprossen, Pflaster, Bandana, Stirnband, Piratenaugenklappe, Schnuller, Geweih, Kochmütze, Zauberhut, Mütze, Blume hinter dem Ohr.

### Bogen 4 (optional): Körperposen
Heute haben Figuren keinen Körper. Falls du Körper willst: **eine** neutrale Standpose ohne Kopf (Hals offen), plus Arme in 6 Gesten (winken, jubeln, Daumen hoch, nachdenken, zeigen, schlafen). Nicht nötig, solange das Spiel ohne Körper bleibt.

## Technische Regeln (damit ich es sauber ausschneiden kann)
1. **Hintergrund:** komplett einfarbig Magenta `#ff00ff`. Keine Schatten, keine Verläufe, keine Muster dahinter.
2. **Raster:** gleich große Zellen, **mindestens 40 Pixel Abstand** zwischen allen Teilen. Nichts überlappt, nichts berührt den Rand.
3. **Größe:** der ganze Bogen mindestens **2048 Pixel** breit, jedes Teil mindestens **256 Pixel** hoch. Besser größer. Unter 128 Pixel nehme ich ein Teil nicht (zu unscharf).
4. **Format:** PNG, nicht JPEG. JPEG macht Magenta-Ränder.
5. **Kein Text, keine Zahlen, keine Beschriftung** im Bild.
6. **Gleicher Strich** bei allen Teilen: derselbe dunkle Ton, dieselbe Dicke, runde Ecken. Gesichter in #3d4560, Formen und Zubehör mit Rand in #2b2140.
7. **Reihenfolge** genau wie oben beschrieben (links nach rechts, oben nach unten). So kann ich jedem Teil einen Namen geben, ohne zu raten.
8. **Ein Bogen pro Bild.** Nicht mischen.

## Stil-Block (vor jeden Prompt kopieren)
> Flat 2D sticker illustration in a cozy chunky cartoon style: soft rounded shapes, thick dark outline, a white sticker border around every object where noted, bright warm colours, no gradients, no text, no letters, no numbers, perfectly centered in its grid cell, even 40 pixel gaps between items, solid flat magenta #ff00ff background, consistent line weight across all items. Same style as the reference images.

## Prompts

**Bogen 1 (Gesichter):**
> [Stil-Block] A sheet of 24 cartoon face expressions in a 6 by 4 grid. Each is ONLY the facial features without any head or skin: white eyeballs with dark slate (#3d4560) pupils, thick rounded eyebrows and a mouth, exactly like the first reference image. No head outline, no cheeks, no body. Expressions in order: [Liste aus Bogen 1].

**Bogen 2 (Formen):**
> [Stil-Block] A sheet of 8 empty head shapes in a 4 by 2 grid, no faces. Each shape filled flat light grey (#d9d9d9), thick dark purple outline (#2b2140), thick white sticker border around the outside. Shapes in order: star, cloud, rounded triangle, hexagon, heart, drop, octagon, irregular blob.

**Bogen 3 (Zubehör):**
> [Stil-Block] A sheet of 24 head accessories in a 6 by 4 grid. Each accessory is drawn at the position where it would sit on an invisible round head in the middle of its cell. Do NOT draw the head. Thick dark outline and white sticker border. Items in order: [Liste aus Bogen 3].

## Was ich danach tue
- Gesichter: schneide ich aus, entferne Magenta und lege sie neben die heutigen 12. Das Profil-Auswahlfeld bekommt eine zweite Seite.
- Formen: werden eingefärbt (Multiplizieren auf Grau) und in die Auswahl aufgenommen. Die Einmaligkeit "Form plus Farbe" gilt weiter.
- Zubehör: wird als optionale vierte Zeile in der Auswahl angeboten. Es zählt **nicht** für die Einmaligkeit.
- Alles, was zu klein oder unscharf ist, schreibe ich in eine Offen-Liste wie bei den Icons.
