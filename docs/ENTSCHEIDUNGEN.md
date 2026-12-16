# Entscheidungen zum Look (Stand: Katalog-Runde 2)

Nur festgehalten, noch nicht gebaut. Gebaut wird erst auf Zuruf.

## Gesetzt
- **Farbkampf** wird als neues Minispiel (Nr. 26) umgesetzt: alle tippen gleichzeitig, Kleckse in Spielerfarbe, größte Fläche gewinnt. Assets: Kenney Splat Pack.
- **Alles bleibt 2D.** Kein Brettspiel, kein 3D (der 3D-Prototyp liegt unter `prototypes/3d-spieltisch`, wird nicht weiterverfolgt).
- **Font:** Titan One (Google Fonts, SIL OFL; zuvor Chewy, dann Fredoka, auf Wunsch zu dünn). Kenney Future ist zu technisch und fliegt raus.

## Auswahl Katalog Runde 2 (noch nicht gebaut)
1. **Oberfläche:** Variante C (Karton-Sticker: Cremepapier mit Rasterpunkten, dicke Umrisse, Sticker-Knöpfe) mit dem Aufbau von Variante D (Kachel-Raster: große Kacheln für Erstellen/Beitreten, kleine für den Rest).
2. **Inhalt (Farbkampf):** Spielarten A (Klassisch, freie Fläche, größte Fläche gewinnt) und B (Teams, 2 gegen 2 mit Tauzieh-Balken).
3. **Animation:** nichts. Keine neuen Treffer-Animationen.
4. **Figuren:** Variante E (Kopf-Sticker: Gesicht auf Form, ohne Hände, weißer Rand).
5. **Ton:** Variante B (Weich: Kenney-Klänge, Tonhöhe ×0,8, leiser).

## Gemerkt (später)
- **Figuren:** Kenney Shape Characters / Baukasten als Richtung, aber erst später entscheiden.
- **Ladebildschirm:** Zeigt eine Vorschau des Spiels (wie im Mockup „3 · Animation" des Katalogs), unten eine Ladezeile.

## Lizenz-Regel
Nur CC0 (Kenney) kommt als lose Datei ins öffentliche Repo. Alles andere wird nur im fertigen Spiel eingebettet (Spiel ist nur unter Freunden, Entscheidung des Nutzers: Packs mit Weitergabe-Verbot und ohne Lizenzdatei sind für den Spielbetrieb ok). Siehe `docs/RECHERCHE-3D.md` für die Quellen.

## Credits (beschlossen, noch nicht gebaut)
Klein und unauffällig in einer Ecke des Startbildschirms. Genannt werden: Kenney (CC0), Gumdrop Icons, DANI MACCARI (CuteDice), Will Tice / unTied Games (Pixel Effects), gvesster (Free Icon Pack), dobo_ui (Cozy UI), Basic GUI Bundle (Autor unbekannt), Chewy (SIL OFL). Nur die Assets, die wirklich verwendet werden.

## Katalog Runde 3: verworfen
Toonway Filled und Gumdrop-Pastell sind verworfen (Toonway ohne Umlaute, Gumdrop hat zu wenige Icons). Es gilt wieder die Auswahl aus Runde 2: Karton-Sticker mit Kachel-Raster, Chewy, Farbkampf A+B, keine Animation, Kopf-Sticker, Ton B, Credits-Ecke.

## Stand der Umsetzung (Entwicklungsbranch)
- **Gebaut:** Schritt 1 (Kopf-Sticker als Figuren, Form+Farbe pro Raum einmalig, Sperre in der Auswahl) und Schritt 2 (Karton-Sticker-Oberfläche mit Kachel-Raster, Chewy, Credits-Ecke) für die Menü-Bildschirme: Start, Profil, Beitreten, Lobby, Listen, Einstellungen. Spiele, Intro, Ergebnis und Finale behalten den dunklen Party-Look.
- **Offen:** Schritt 3 (Ton Weich), Schritt 4 (Farbkampf als Spiel 26).

## Neustart Grafik (Stand: Optik entfernt)
Auf dem Entwicklungszweig sind alle Bilder, Schriften, CSS-Dateien, Icon- und Figuren-Grafik, Maskottchen-Zeichnung und Design-Dokumente entfernt. Spiellogik, Netzcode, Texte, Fragen und Tests sind unverändert. Der letzte Stand mit Optik liegt auf `main` und im lokalen Tag `design-v1`. Nicht entfernt: Emojis in Texten, Farbwerte und Zeichencode in den Spiel-Canvas, PWA-Symbole in `public/`.
