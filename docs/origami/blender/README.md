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

## Symbole, Knöpfe, Figuren, Kleidung

- `faltwerk.py`: Werkzeuge für massive Papierkörper, `dinge.py`: alle Symbole (`sym/`) und Knöpfe (`knopf/`), gepackt mit `symbole_packen.py`
- `knopf_licht.py`: macht aus einem Knopf reines Licht und Schatten für Tasten in jeder Farbe
- `figuren.py`: Bewegungen (`f`), große Bilder für Podest und Profil (`p`), Köpfe (`h`), gepackt mit `figuren_packen.py`
- `kleidung.py`: jedes Teil auf jedem Tier und in jeder Bewegung, gepackt mit `kleidung_packen.py` nach `kleid/`
- `bahnen.py`: gefaltete Bögen für die zehn Übergänge (`src/ui/folds.ts`)
- `moderator.py` mit `moderator_packen.py`, `treppe.py`: Kranich und Siegerpodest
- `szenen.py`: Hintergründe (`szene/`), 2400 px breit gerechnet
