# Fangspiel für Roblox (Prototyp)

`Place1.rbxl` in Roblox Studio öffnen (Datei → Aus Datei öffnen) und auf Play (F5) drücken.

| Taste | Aktion |
|---|---|
| W A S D | Laufen |
| Shift (halten) | Sprinten |
| C (halten, im Laufen) | Sliden, auch durch den Tunnel und das Slide-Tor |
| Leertaste | Springen |
| V | Gedehnte Sicht aus/an |

- Tempo, Sichtfeld, Dehnung, Rundenzeit, Bot: `src/shared/Config.luau` (in Studio: ReplicatedStorage → Config)
- Arena: `werkzeug/arena.mjs`, erzeugt `arena.model.json`
- Neu bauen mit [Rojo](https://rojo.space): `node werkzeug/arena.mjs && rojo build -o Place1.rbxl`

Neu bauen überschreibt `Place1.rbxl`. Änderungen, die direkt in Studio gemacht wurden, vorher unter anderem Namen speichern.
