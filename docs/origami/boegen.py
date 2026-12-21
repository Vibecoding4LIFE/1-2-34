#!/usr/bin/env python3
"""Einzige Quelle für alle Bild-Prompts. `python3 docs/origami/boegen.py` schreibt FIGMA-PROMPTS.md neu; `... B01` druckt einen fertigen Prompt."""
import sys, pathlib
STYLE = """Production sprite sheet for a cozy mobile party game. Handmade ORIGAMI PAPERCRAFT look: every object is folded from matte construction paper with visible fine paper grain, crisp fold creases, large flat triangular facets in 3 to 4 clearly different tones of the same hue, slightly bevelled cut edges. Chunky, rounded, friendly, toy-like proportions with one clear silhouette that stays readable at 48 pixels.
COLOURS: soft pastel paper only. Pink #F285A8, peach #FFB46E, yellow #FFD95E, mint #A8E6BC, sky blue #A6DAF7, lavender #B79BEA, coral #F58E84, cream #FFF1DC, warm kraft #D9B27C, soft slate #7F8FA8 for dark parts. No neon, no pure black, no saturated primary colours.
LIGHT: one soft light from the top left, facets on the lower right darker. No cast shadow on the background.
FORBIDDEN: outlines, black contour lines, gloss, plastic, glow, gradients, text, letters, numbers, logos, watermark, hands, extra objects, grid lines, labels."""
TECH = """LAYOUT: exactly {n} separate objects in a strict grid of {c} columns by {r} rows, equal invisible cells, every object centred in its cell, filling about 75 percent of it, wide empty gaps, nothing touching or cropped. Same scale, same light and same paper for all objects. Background: fully transparent (alpha channel), clean cut-out edges, no glow, no halo, no shadow.
ORDER, left to right, top to bottom: """
TOP = "VIEW: strict orthographic top-down view, camera exactly overhead, no perspective, no visible sides. Vehicles and pointed objects face RIGHT."
SIDE = "VIEW: flat side view at eye level, no perspective, bottom edge standing on a common ground line."
FRONT = "VIEW: front view, slight papercraft relief, like a sticker made of folded paper."
S = [ # id, Titel, wofür, Raster, Ansicht, Objekte
("B01","Karts und Autos von oben","Kart-Sprint, Auto-Fußball",6,2,TOP,"FIRST ROW six racing go-karts with an empty round seat in the middle: pink, peach, mint, lavender, sky blue, yellow; SECOND ROW six compact rounded toy cars with a flat round roof: pink, peach, mint, lavender, sky blue, yellow. Karts and cars share the same overall length and are 1.4 times longer than wide. The front of every vehicle points to the RIGHT edge of the picture, so each vehicle is wider than it is tall"),
("B02","Rennstrecke von oben","Kart-Sprint",4,3,TOP,"round mint tree crown, pink tree crown, small bush, slate rock, cactus, stack of cream and coral tyres, peach traffic cone, banana peel, lavender mystery gift box, two yellow boost chevrons pointing right, slate puddle, yellow star-shaped flower patch"),
("B03","Fußball und Eishockey","Auto-Fußball, Eis-Hockey",4,2,TOP,"cream and sky blue football, flat slate hockey puck, corner flag, straight cream barrier piece, curved corner barrier piece, hockey stick, yellow boost ring, peach whistle"),
("B04","Eis und Wasser von oben","Königsteich",4,3,TOP,"large round ice floe intact, the same floe with fine cracks, the same floe heavily cracked, floe broken into five pieces, three small ice shards, folded water ripple ring, star-shaped water splash, snow pile, small iceberg, lavender swirl of wind, coral warning ring, cream life buoy"),
("B05","Dschungel-Lauf","Lauf-Dschungel",4,3,SIDE,"rounded slate boulder with a mint leaf on top, fallen kraft log, spiky lavender bush, kraft tree trunk hanging horizontally from two mint vines, hanging beehive, hanging curtain of leaves, smiling mint crocodile head looking up out of water, wooden signpost arrow, golden fruit, pink tropical flower, large fern, stone pillar with moss"),
("B06","Körper für alle Tiere, Posen","alle Spiele mit Figuren, Siegerehrung",4,3,SIDE,"twelve poses of the SAME small chubby animal body in plain light cream paper, WITHOUT HEAD, flat neck joint at the same height, two short arms, two short legs, facing right: standing, breathing in, running frame one, running frame two, running frame three, running frame four, jumping, sliding low, pushing with both arms, pulling a rope backwards, cheering with arms up, sitting sadly"),
("B07","Turm und Kanonen","Wackel-Turm, Kanonen-Duell",4,3,SIDE,"wide building block pink, wide building block peach, wide building block mint, wide building block sky blue, crane hook with paper rope, kraft base platform, castle tower intact cream and peach, the same tower damaged, the same tower collapsed, sky blue cannon barrel alone pointing right, kraft cannon wheel carriage alone, coral windsock"),
("B08","Rakete, Ballon, Bombe, Pumpe","Quiz-Rakete, Ballon-Pump, Bomben-Weitergabe",4,3,SIDE,"plain cream rocket pointing up with a round window, rocket flame small, rocket flame large, ringed lavender planet, plain cream balloon small, plain cream balloon very large and tight, six popped paper balloon scraps, coral hand pump up, coral hand pump pressed down, soft slate round bomb with friendly closed eyes, the same bomb with frightened eyes, burnt fuse spark"),
("B09","Schleimspur und Labyrinth von oben","Schleimspur, Labyrinth-Rennen",4,3,TOP,"plain cream round snake body segment, plain cream tapered snake tail pointing left, mint slime drop, golden slime drop, square hedge block, square hedge block with pink flower, straight hedge wall piece, corner hedge wall piece, finish arch with checkered cream and coral flag, golden key, cream floor tile with fold lines, mint floor tile with fold lines"),
("B10","Farbkampf (Spiel 26)","Farbkampf",4,3,TOP,"six different paint splashes made of torn and folded plain cream paper: tiny, small, medium, large, long, star-shaped; then paint bucket, paint roller pointing right, broad brush pointing right, paint bomb, cream floor tile, golden crown"),
("B11","Effekte","alle Spiele",6,4,FRONT,"dust puff small, dust puff medium, dust puff large, dust puff fading, star burst, small four-point spark, ring shock wave thin, ring shock wave thick, water drop, water splash crown, snowflake, leaf, heart, music note, confetti strip pink, confetti strip mint, confetti triangle yellow, confetti spiral lavender, speed line short, speed line long, smoke cloud, dizzy star ring, coral impact star, golden sunburst"),
("B12","Bedien-Icons","Menüs, Lobby, Einstellungen",6,4,FRONT,"house, share arrow, copy sheets, QR frame corners, speaker on, speaker muted, music note, vibrating phone, padlock closed, padlock open, open eye, closed eye, pause bars, play triangle, circular retry arrow, pencil, dustbin, robot head, crown, two people, television, information sign without letter, signal bars full, signal bars crossed out"),
("B13","Spiel-Kacheln 1 bis 13","Spielauswahl, Intro",5,3,FRONT,"traffic light, colour fan of six paper strips, three stacked dice, balloon with pump, tapping hand pointer, bomb with fuse, tower of three wobbly blocks, smiling snake, penguin on ice floe, pile of coins with magnet, hockey stick with puck, toy car with football, cannon"),
("B14","Spiel-Kacheln 14 bis 26","Spielauswahl, Intro",5,3,FRONT,"rope with knot, go-kart with flag, palm tree with vine, hedge spiral maze, rocket with question mark shape, glass jar full of beans, three blank letter tiles, magnifying glass with detective hat, brain made of folded paper, drum with sticks, pencil with paper, trophy with lightning bolt, paint bucket with splash"),
("B15","Reaktionen","Lobby, Ergebnis",4,3,FRONT,"round yellow chick heads with a small pink crown showing: laughing with tears, shocked, in love, angry, crying, sleeping, cool with sunglasses, dizzy; then clapping paper wings, party popper, thumbs-up wing, flame"),
("B16","Zubehör für Figuren","Profil",4,3,FRONT,"party hat, wizard hat, chef hat, pirate hat, baseball cap, winter hat with pompom, flower crown, golden crown, round glasses, star sunglasses, bow tie, headphones"),
("B17","Abzeichen 1 bis 12","Statistik",4,3,FRONT,"round scalloped paper medals, each with one symbol: laurel, flame, lightning, heart, clover, moon, sun, compass, palette, light bulb, music note, shoe with wing"),
("B18","Abzeichen 13 bis 24","Statistik",4,3,FRONT,"round scalloped paper medals, each with one symbol: shield, coin, penguin, bomb, kart, paint bucket, target, trophy, two joined hands, star, snake, puzzle piece"),
("B19","Tierköpfe ohne Kreis","alle Spiele mit Figuren",6,2,FRONT,"FIRST ROW heads only, cut off flat at the neck, looking at the viewer, happy, every head folded from the same plain light cream paper with only small slate and coral details: bunny, fox, bear, cat, frog, panda with slate ears and eye patches; SECOND ROW the same six heads turned three-quarters to the right with open laughing mouth. Simple round dark eyes, small folded nose, no circle or badge behind them"),
]
BG = """Wide landscape game background, handmade ORIGAMI PAPERCRAFT diorama, layered matte construction paper with fine grain, crisp folds, soft pastel palette (pink #F285A8, peach #FFB46E, yellow #FFD95E, mint #A8E6BC, sky blue #A6DAF7, lavender #B79BEA, cream #FFF1DC), soft top-left light, low contrast. All decoration stays in the outer 15 percent at the left and right edge; the middle 70 percent is calm, light and nearly empty because gameplay happens there. No characters, no text, no letters, no frame, no outlines. Aspect ratio 16:9, composition must survive cropping to 21:9 and 4:3. SCENE: """
H = [
("H01","Ampel-Reflex","quiet toy town street with folded houses at both sides and a broad cream road"),
("H02","Farben-Chaos","paint studio with paper fans, colour rolls and brushes at the edges, cream wall"),
("H03","Zahlen-Jagd","school desk from above with paper clips, ruler without marks and folded cranes at the edges"),
("H04","Tipp-Tempo","festival square with bunting, tents and paper lanterns at the edges"),
("H05","Labyrinth-Rennen","castle garden from above with hedges and roses at the edges, light gravel middle"),
("H06","Schleimspur","mossy forest clearing from above with mushrooms and ferns at the edges"),
("H07","Farbkampf","white paper courtyard from above with paint buckets in all colours at the edges"),
("H08","Ladebildschirm","sky full of soft folded clouds with one hot-air balloon at the left edge"),
("H09","Siegerehrung","small theatre stage with pastel curtains, stars and an empty wide podium area"),
]
EX = [
("E03","Tore von oben, 3:2","""Production sprite sheet for a mobile party game. Handmade ORIGAMI PAPERCRAFT, matte construction paper with fine grain, crisp folds, soft pastel colours, no outlines, no gloss, no text. Background fully transparent, no shadow, no glow.
VIEW: floor plan, camera exactly overhead looking straight down, like a map symbol. No perspective, no visible front, no visible height.
Exactly 2 objects side by side, same size, wide gap: two football goals seen from directly above. Each is a flat upright rectangle, twice as tall as wide: a thick folded paper bar runs along the top edge, the left edge and the bottom edge, forming a square bracket "[" shape that is open on the right side; inside the bracket lies a flat white woven paper net. Left object: sky blue #9CCBF0 bars. Right object: coral #F58E84 bars, same orientation."""),
("E01","App-Icon, 1:1","Square app icon, ORIGAMI PAPERCRAFT, one cute round yellow paper chick with a pink folded crown, big friendly eyes, laughing, filling 80 percent of the picture, plain sky blue folded paper background with four large facets, soft pastel, soft top-left light, full bleed, no rounded corners, no text, no letters, no numbers, no outlines."),
("E02","Store-Titelbild, 16:9","Wide key art, ORIGAMI PAPERCRAFT diorama: pink bunny in a kart, orange fox jumping, mint bear holding a golden cup, black and white panda pushing a football, all folded from pastel construction paper, laughing, dynamic group in the lower two thirds, soft clouds and confetti, calm empty upper third for a title, soft top-left light, no text, no letters, no outlines."),
]
def sheet(s):
    i,t,w,c,r,v,o=s; n={"B13":13,"B14":13}.get(i,c*r)
    return f"{STYLE}\n{v}\n"+TECH.format(n=n,c=c,r=r)+o+"."
def get(i):
    for s in S:
        if s[0]==i: return sheet(s)
    for h in H:
        if h[0]==i: return BG+h[2]+"."
    for e in EX:
        if e[0]==i: return e[2]
def md():
    o=["# Figma-Prompts: alles, was dem Spiel noch fehlt","",f"{len(S)} Bögen ({sum({'B13':13,'B14':13}.get(s[0],s[3]*s[4]) for s in S)} Einzelteile), {len(H)} Hintergründe, {len(EX)} Einzelbilder (Icon, Titelbild, Tore) = **{len(S)+len(H)+len(EX)} Bilder**.","",
    "Diese Datei wird aus `boegen.py` erzeugt. Jeder Block ist ein vollständiger Prompt und kann einzeln kopiert werden.","",
    "Regeln: ein Block pro Bild, größte Auflösung, PNG. Immer `docs/origami/stilreferenz.webp` anhängen, wenn das Werkzeug Referenzbilder erlaubt. Creme-weiße Teile (Körper, Ballon, Rakete, Schlange, Farbkleckse) werden im Spiel in der Spielerfarbe eingefärbt; deshalb gibt es sie nur einmal.",""]
    for s in S: o+=[f"## {s[0]} · {s[1]}",f"Für: {s[2]}. Raster {s[3]} x {s[4]}.","","```text",sheet(s),"```",""]
    for h in H: o+=[f"## {h[0]} · Hintergrund {h[1]}","","```text",BG+h[2]+".","```",""]
    for e in EX: o+=[f"## {e[0]} · {e[1]}","","```text",e[2],"```",""]
    return "\n".join(o)
if len(sys.argv)>1: print(get(sys.argv[1]))
else:
    p=pathlib.Path(__file__).parent/"FIGMA-PROMPTS.md"; p.write_text(md()); print(md().split("\n")[2], p.stat().st_size,"Bytes")

import json
DONE={"B01","B03","B05","B06","E01","E03","H01"}
rows=[(x[0],x[1],x[2],sheet(x)) for x in S]+[(h[0],"Hintergrund "+h[1],h[1],get(h[0])) for h in H]+[(e[0],e[1],"App",e[2]) for e in EX]
if len(sys.argv)==1: (pathlib.Path(__file__).parent/"prompts.json").write_text(json.dumps([dict(id=a,t=b,f=c,p=d,ok=a in DONE) for a,b,c,d in rows],ensure_ascii=False))
