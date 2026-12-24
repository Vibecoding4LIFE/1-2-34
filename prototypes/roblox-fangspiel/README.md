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

## Vorschauen für GUI, HUD und Bauteile

Liegen in `vorschau/` (noch in Arbeit, nicht freigegeben). Hintergründe und Symbole kommen aus Blender (`vorschau/blender/`, Python-Paket `bpy`), die Anzeigen aus `vorschau/ui/`.
Die Lobby und das neue HUD sind noch **nicht** im Spiel, nur die Arme und Hände (`src/client/Haende.client.luau`).
