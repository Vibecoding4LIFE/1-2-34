# Recherche: 3D-Ausbau, Vorbilder, Werkzeuge, Steuerung

Stand der Recherche; Quellen sind verlinkt. Nichts davon ist installiert oder eingebaut.

## Vorbilder (Monopoly und Verwandte)
- Aymenjdily/Monopoly-a-richup-clone: 3D-Brett (three.js), Stadtkacheln färben sich in der Besitzerfarbe, Figuren laufen Feld für Feld,
  6-stelliger Raumcode, Host-Übergabe, Bots mit Persönlichkeit, Reconnect, Host-Regler. https://github.com/Aymenjdily/Monopoly-a-richup-clone
- iTzMattyz/monopoly-online: 3D-Brett auf Holztisch, flache Ansicht als Schalter, Regeln als Konfigdateien, 285 Engine-Tests. https://github.com/iTzMattyz/monopoly-online
- peter-w07/Monopoly: 2D und 3D umschaltbar, three.js wird erst bei Bedarf geladen. https://github.com/peter-w07/Monopoly
- isoqovjorabek2/monopoly und Jeoff123/Monopoly: Host-Browser ist der Server (WebRTC/PeerJS), läuft auf GitHub Pages, wie 1-2-34. https://github.com/isoqovjorabek2/monopoly
- Ubisoft Monopoly (2024): Schrift über 28 px bei 1080p, keine Information nur über Farbe, Würfeln nie Pflicht, Auto-Zug, Tutorial-Modi.
  https://news.ubisoft.com/en-us/article/6KBIQNPgqtAQWeyvX7UTPI/monopoly-accessibility-spotlight
- Mario Party (Analysen): Minispiele unter 60 Sekunden, Brett als Strategie- und Sozialebene, Verlierer bleiben beschäftigt.
  https://brandonthegamedev.com/5-lessons-from-mario-party-for-board-game-developers/
- Jackbox: Handy als Controller mit wenigen Bausteinen (Zeichnen, Knöpfe, Text). https://www.builtinchicago.org/articles/jackbox-games-design-party-pack

## Skills und Repos (nur gelesen, nicht installiert; vor Installation SKILL.md und scripts/ prüfen)
- majidmanzarpour/threejs-game-skills (MIT): 10 Skills für three.js-Spiele. https://github.com/majidmanzarpour/threejs-game-skills
- CloudAI-X/threejs-skills; Jeffallan/claude-skills (Game Developer); Andrew1326/dominations (Blender-Python-Skill).
  Übersicht: https://snyk.io/articles/top-claude-skills-3d-modeling-game-dev-shader-programming
- Blender-MCP (Blender über Claude steuern), braucht Blender auf dem eigenen Rechner.
- Assets: Kenney (CC0, glTF in vielen Paketen) https://kenney.nl/assets , Quaternius (CC0) https://quaternius.com
- Physik: Rapier, cannon-es (three.js-Handbuch). Netz: Trystero, PeerJS. https://threejs.org/manual/en/libraries-and-plugins.html
- Spielgefühl: Screen-Shake 0,1 bis 0,3 s, Squash und Stretch, Partikel, Easing, Hit-Stop. https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design

## Steuerung (Apple Human Interface Guidelines)
Mindestens 44 x 44 pt für häufige Knöpfe, Bewegung links und Kamera rechts, Stick erscheint wo der Daumen aufsetzt, Kamera per Direktberührung,
jede Taste mit sichtbarem Druckzustand plus Ton und Haptik, Symbole statt Buchstaben, Controller optional, Einzeltasten-Befehle auf der Tastatur,
Belegung vom Spieler änderbar. https://developer.apple.com/design/human-interface-guidelines/game-controls.md

## Lücken
Nichts Verwertbares gefunden zu Catan Universe, Fall Guys, Pummel Party, Kahoot. Lizenzen der Monopoly-Repos waren auf den Seiten nicht sichtbar.
