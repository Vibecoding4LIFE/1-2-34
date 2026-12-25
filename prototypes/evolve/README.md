# Evolve (Prototyp)

`evolve.html` im Browser öffnen. Eine Datei, kein Internet nötig.

- `node build.mjs` baut `evolve.html` aus `src/`.
- `node export-roblox.mjs` schreibt Bilder und Werte nach `roblox/` (braucht Playwright). Standard sind die groben Formen aus `src/grob.js`, mit `--fein` die feineren Tiere.
- `rojo build default.project.json -o Evolve.rbxl` im Ordner `roblox/` baut die Spieldatei.

Werte und Tiere stehen in `src/tiere.js`. Beschreibung: `docs/roblox-2d/04-evolve.md`. Schrift: Kanit (SIL Open Font License, `KANIT-LIZENZ.txt`).
