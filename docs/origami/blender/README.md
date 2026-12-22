# Papier-Baukasten (Blender)

Alle Bilder `pa_*`, `pb_*`, `pc_*` und `pd_*` im Spiel kommen aus diesen Skripten. Gebaut mit Blender 4.5 LTS, das Spiel selbst bleibt 2D.

    SCHRIFT=schrift.ttf blender -b --factory-startup -P docs/origami/blender/spiele.py -- <ausgabe> pd_ochse
    python3 -I docs/origami/blender/streifen.py <ausgabe> src/assets/origami/neu 84

- `papier.py`: Werkzeuge (Palette, Papier mit Knicken, Licht, Kamera)
- `teile.py`: Münzen, Sterne, Inseln, Türen, Ziffern, Pokal
- `fahrzeuge.py`: Autos, Laster, Rennwagen, Bus, Traktor, Lok
- `leben.py`: Fahnen, Kranich, Fische, Falter, Knöpfe
- `spiele.py`: Ochse, Papierbälle, Eisscholle, Bande, Scheinwerfer, Bühne
- `streifen.py`: macht aus Einzelbildern `name_00.png …` einen Streifen `name.webp`

`neu/` = Bilder für Canvas (`put`, `strip`, `flag`), `dom/` = Bilder für CSS. Farben und Plan je Spiel: `docs/origami/sheet/daten.py`.
