# 1-2-34 – Partyspiel im Browser

40 Minispiele für 2 bis 12 Spieler. Jeder spielt auf dem eigenen Handy oder PC, ohne App und ohne Konto.

- **Online-Version (mit Freunden):** https://vibecoding4life.github.io/1-2-34/
- **QR-Code zur Startseite:** `docs/qr/1-2-34-qr.png` (nur Code) und `docs/qr/1-2-34-plakat.png` (zum Teilen/Drucken),
  neu erzeugen mit `node scripts/make-qr.mjs [url]`
- **Offline-Version (ein Gerät gegen Bots):** als Claude-Artefakt, gebaut mit `npm run build:offline`

## So wird gespielt

1. Seite öffnen → **Spiel erstellen** → Namen und Avatar wählen.
2. In der Lobby **Link kopieren**, **Teilen** oder den **QR-Code** zeigen. Freunde öffnen den Link
   (`…/?r=CODE`) oder tippen auf **Beitreten** und geben den 6-stelligen Code ein.
3. Der Host stellt unter **Einstellungen ändern** Runden, Dauer, Schwierigkeit, Kategorien, Teams, Passwort,
   Bots und mehr ein. Alle sehen die Einstellungen live.
4. Alle tippen **Ich bin bereit** → **Los geht's**. Vor jedem Spiel kommt eine kurze Erklärung und eine Probe-Runde.
5. Nach jeder Runde gibt es Punkte nach Platz (10, 7, 5, 4, 3 …), am Ende die Siegerehrung mit Titeln.

Weitere Knöpfe auf dem Startbildschirm: **Bestenlisten**, **Statistiken** (mit Abzeichen),
**So wird gespielt** (alle Regeln), **Großer Bildschirm** (ein Laptop oder Fernseher zeigt Code und Rangliste groß),
**Spiel des Tages** (mit Serie und Deko-Belohnungen).

## Die 40 Spiele

Alle 40 sind **fertig**: spielbar mit Menschen und Bots, mit Unit-Tests und mit Ende-zu-Ende-Test über das echte Netz
(die dreizehn neuesten, mit * markiert, bisher nur im Browser mit Bots geprüft).

| Spiel | Art | Kurz |
|---|---|---|
| Ampel-Reflex | Action | Tippen, sobald es grün wird; Fehlstart kostet Strafzeit |
| Farben-Chaos | Action | Das Wort sagt eine Farbe, die Schrift hat eine andere: richtig wählen |
| Zahlen-Jagd | Action | 1, 2, 3 … der Reihe nach antippen |
| Papierflieger | Rennen | Halten = steigen, loslassen = Sturzflug: durch Ringe, um Gewitterwolken, so weit wie möglich |
| Farbkampf | Action | Alle klecksen auf dieselbe Wand, die größte Fläche gewinnt, allein oder im Team |
| Ballon-Pump | Action | Aufpumpen, aber nicht platzen lassen |
| Tipp-Tempo | Action | So schnell tippen wie möglich, mit Power-Ups |
| Bomben-Weitergabe | Action | Mini-Aufgabe lösen und die Bombe weitergeben, bevor sie platzt |
| Wackel-Turm | Action | Schwingende Blöcke genau stapeln, wer am höchsten baut, gewinnt |
| Schleimspur | Arena | Wurm mit Joystick frei lenken, Boost nutzen, andere in den eigenen Körper lenken |
| Königsteich | Arena | Andere von der schrumpfenden Eisscholle schubsen |
| Münzen-Fang | Arena | Münzen sammeln, Magnet nutzen, andere anrempeln |
| Eis-Hockey | Arena | Rutschiges Mini-Hockey im Team, bis 6 gegen 6 |
| Auto-Fußball | Arena | Kleine Autos schieben einen Riesenball ins Tor, mit Golden Goal |
| Kanonen-Duell | Arena | Ziehen, zielen, loslassen, Wind beachten, Türme treffen |
| Team-Tauziehen | Arena | Im Takt tippen, Power-Momente |
| Kart-Sprint | Rennen | 3 Runden, Drift-Boosts, Turbo, Bananen und Schilde |
| Ochs am Berg | Rennen | Zum Ochsen schleichen, aber stehen bleiben, wenn er schaut |
| Falsche Türen * | Rennen | Durch Türen rennen, manche sind nur aufgemalt; schau, wo die anderen durchkommen |
| Laser-Tanz * | Arena | Feinen Laserstrahlen ausweichen, die Bühne schrumpft, Geister schießen mit |
| Farbinsel * | Arena | Auf die gerufene Farbe rennen, die anderen Inseln versinken |
| Nacht im Museum * | Arena | Diebe verkleiden sich als Ausstellungsstück, der Wächter sucht mit der Taschenlampe, jede Runde ein neuer |
| Papierball-Völkerball * | Arena | Abwerfen, ausweichen, fangen; wer getroffen wird, wechselt die Seite |
| Labyrinth-Rennen | Rennen | Als Erster durch das Labyrinth |
| Quiz-Rakete | Wissen | Quizfragen, Punkte nach Tempo (189 Fragen) |
| Schätz-Duell | Wissen | Zahlen schätzen, wer am nächsten liegt (98 Fragen) |
| Wortblitz | Wissen | Wörter aus denselben Buchstaben bilden (6279 Wörter) |
| Lügen-Detektiv | Wissen | Wahr oder gelogen? Abstimmen |
| 1-2-34 Showdown | Wissen | Das Finale in vier Stufen: Reaktion, Merken, Geschick, Chaos |
| Memory-Blitz | Gedächtnis | Wachsende Folge aus Farben und Tönen nachspielen |
| Rhythmus-Party | Gedächtnis | Noten im Takt treffen |
| Mal-Raten | Kreativ | Einer zeichnet, alle raten (349 Begriffe) |
| Straße frei! * | Rennen | Über Straßen, Flüsse und Gleise hüpfen, fünf Fahrzeuge, vier Power-ups, Schubsen erlaubt |
| Minigolf für alle * | Geschick | Alle schlagen gleichzeitig, fünf von acht Bahnen mit Windmühle, Teich, Flipper, Rohr und Eis |
| Keks-Ritzer * | Geschick | Eine Form aus dem Keks ritzen: zu schnell oder daneben gibt Risse |
| Blinde 7 Sekunden * | Reaktion | Die Uhr verschwindet, drück genau zur richtigen Zeit |
| Was faltet sich da? * | Köpfchen | Ein Bild faltet sich auf, früh erkannt gibt mehr Punkte |
| Auf einer Wellenlänge * | Kreativ | Einer sagt ein Wort, alle stellen den Zeiger zwischen zwei Gegensätze |
| Raumschiff in Panik * | Team | Jeder hat andere echte Schalter und ruft Befehle, das Bordgericht bestraft einen |
| Der Spion weiß nichts * | Reden | Alle kennen den Ort, nur einer nicht. Fragen stellen, abstimmen, verlängern möglich |

## Bekannte Fehler und Grenzen

- **Actionspiele mit gemeinsamer Welt** (Kart, Hockey, Auto-Fußball, Schleimspur, Königsteich, Münzen-Fang) laufen
  bei mehr als 8 Spielern nur flüssig, wenn die direkte Verbindung (WebRTC) klappt. Fällt ein Spieler auf den
  Supabase-Ausweichweg zurück (manche Firmen- oder Mobilfunknetze), wird er mit weniger Bildern pro Sekunde versorgt.
- **Supabase Free:** höchstens 100 Nachrichten pro Sekunde für alle Räume zusammen und 2 Mio. pro Monat. Für Freundesrunden reicht das;
  viele gleichzeitige Räume würden das Limit erreichen.
- **Host-Wechsel** mitten in einer Runde: Die Runde startet ohne Wertung neu.
- **Großer Bildschirm** kann nur einem Raum beitreten, keinen eigenen erstellen. Ergebnis- und Siegerbildschirme
  nutzen dort das Handy-Layout in größerer Schrift.
- **Bestenlisten** zählen nur echte Partien mit mindestens 2 Menschen (keine Bots, kein Debug-Modus).
- **Offline-Version (Artefakt):** kein Beitreten, keine Bestenlisten, kein großer Bildschirm, keine Installation;
  Profil und Statistiken gehen verloren, wenn die Umgebung keinen Speicher erlaubt.
- iOS: Vibration gibt es im Safari nicht (Haptik bleibt dort stumm).

## Annahmen (korrigierbar)

- Punkte pro Platz 10/7/5/4/3/2/1…, letzte Runde doppelt, +2 Comeback-Bonus für den Letzten (alles abschaltbar).
- Standard: 5 Runden, Reihenfolge zufällig, ab 3 Runden ist der Showdown immer das Finale.
- Jeder Spieler darf starten, wenn alle bereit sind; „Nur der Host startet“ ist einstellbar.
- Kein Konto, keine Werbung, keine Käufe. Chat nur mit Emojis, Namen werden gefiltert.
- Gespeichert wird nur auf dem Gerät (Profil, Einstellungen, Statistiken) und für die Bestenliste:
  Name, Avatar, eine zufällige Geräte-ID und die Punkte.
- Veröffentlicht wird **nicht** auf PlayDrop (Wunsch des Nutzers), sondern über GitHub Pages.

## Was von welchem Vorbild übernommen ist

| Vorbild | Übernommen | Bewusst weggelassen |
|---|---|---|
| Jackbox | Beitritt per Link/Code ohne App, versteckbarer Code, Passwort, „Nur Host startet“, Zuschauer, Moderator-Stimme mit Untertiteln, „weniger Bewegung“, getrennte Lautstärken | Publikum mit eigener Abstimmung (bei 12 Spielern selten nötig) |
| Mario Party | Formate (jeder gegen jeden, Teams, Duell, Highscore), Erklärung + Probe vor jedem Spiel, doppelte Punkte im Finale, Comeback-Bonus | Brettspiel-Modus (zu groß für diese Etappe) |
| Fall Guys / Stumble Guys | Party-Einstellungen mit „Auf Standard zurücksetzen“, Bots auffüllen, Lobby-Name, Spielerlimit, Kosmetik | Level-Editor |
| skribbl.io / Gartic Phone / Kahoot | Mal-Raten, eigene Wörter und Fragen vom Host, Punkte nach Tempo, Podium | Freitext-Chat (Sicherheit: nur Emojis) |
| 1 2 3 4 Player Games (App Store) | Viele kurze Minispiele, große Tasten, knallige Farben, sofort losspielen | Alle Spieler an einem Gerät (hier hat jeder sein eigenes Handy), Werbung |

## Entwickeln

```bash
npm install
npm run dev            # http://localhost:5173  (?debug=1 zeigt den 🐞-Knopf: Bots, Spiele einzeln, Ping)
npm test               # Unit-Tests
npm run build          # dist/index.html (eine Datei)
npm run build:offline  # dist-offline/index.html (ein Gerät gegen Bots, ohne Netz)
npm run e2e            # 3 Browser spielen über das echte Netz
node tests/e2e/shots.mjs all   # Screenshots aller Spiele auf kleinen Handys (Sichtprüfung)
```

- Ein neues Spiel: Ordner `src/games/<id>/` mit `index.ts` anlegen. Es wird automatisch gefunden.
  Regeln und Vorlage: `docs/GAMES_GUIDE.md`.
- Design: Farben und Schriften in `src/ui/styles.css`, Texte in `src/i18n/de.ts` und `en.ts`.
- Architektur und Entscheidungen: `docs/DESIGN.md`. Auftrag: `docs/PROMPT.md`.

## Veröffentlichen (GitHub Pages)

1. Einmalig: im Repository **Settings → Pages → Source: „GitHub Actions“**.
2. Jeder Push auf `main` testet, baut und veröffentlicht automatisch (`.github/workflows/pages.yml`).
