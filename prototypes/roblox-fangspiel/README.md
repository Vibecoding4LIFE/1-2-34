# Tag or Run: Fangspiel für Roblox (Prototyp)

`TagOrRun.rbxl` in Roblox Studio öffnen (Datei → Aus Datei öffnen) und auf Play (F5) drücken.

| Taste | Aktion |
|---|---|
| W A S D | Laufen |
| Shift (halten) | Sprinten |
| C (halten, im Laufen) | Sliden, auch durch den Tunnel und das Slide-Tor |
| Leertaste | Springen |
| V | Gedehnte Sicht aus/an |

- Tempo, Sichtfeld, Dehnung, Rundenzeit, Bot: `src/shared/Config.luau` (in Studio: ReplicatedStorage → Config)
- Arena: `werkzeug/arena.mjs`, erzeugt `arena.model.json`
- Neu bauen mit [Rojo](https://rojo.space): `node werkzeug/arena.mjs && rojo build -o TagOrRun.rbxl`

Neu bauen überschreibt `TagOrRun.rbxl`. Änderungen, die direkt in Studio gemacht wurden, vorher unter anderem Namen speichern.

## In eine bestehende Welt einbauen

`TagOrRun_Baukasten.rbxm` in Studio in Workspace einfügen (Rechtsklick → Aus Datei einfügen), dann `einbauen.luau` im Bearbeitungsmodus ausführen.

## Design

- [`design/DESIGN.md`](design/DESIGN.md): Design-Lexikon für den Stil „Noppen-Arena“. Vor jeder neuen Map, Animation, Anzeige oder Grafik lesen.
- [`design/PROMPT.md`](design/PROMPT.md): fertiger Prompt für neue Chats, dazu Aufträge zum Einsetzen.
- `design/schrift/`: eigene Schrift „Tag or Run Block“, `design/bilder/`: Zielbilder.

Der neue Look ist noch **nicht** im Spiel eingebaut.

## Vorschauen

Liegen in `vorschau/`. Hintergründe und Symbole kommen aus Blender (`vorschau/blender/`, Python-Paket `bpy`), die Anzeigen aus `vorschau/ui/`.
`roblox.py` und `szene.py` brauchen Original-Teile aus einer Roblox-Studio-Installation (Ordner in der Variable `RBX`). Die liegen absichtlich nicht hier.
