# Grundlage fuer die Ueberarbeitung: je Spiel Farben, Elemente, Plan. st: 1 = fertig, 0 = geplant
PAL = [('Rosa','#F285A8','Knöpfe, Team, Spieler 1'),('Pfirsich','#FFB46E','Wärme, Hinweise'),('Gelb','#FFD95E','Hauptknopf, Belohnung'),('Mint','#A8E6BC','Weiter, richtig, Wiese'),('Himmelblau','#A6DAF7','Himmel, Wasser, Eis'),('Lavendel','#B79BEA','Nacht, Rätsel, Extras'),('Koralle','#F58E84','Gefahr, Gegner'),('Gold','#F5C242','Münzen, Pokale'),('Creme','#FFF9EE','Papier, Flächen, Ränder'),('Karton','#D9B27C','Holz, Wände, Kanten'),('Tinte','#2B211C','Text und Zeichen')]
G = {
'ampel-reflex':('Ampelreflex',['koralle','gelb','mint'],'amp_05_rot_an amp_06_gelb_an amp_07_gruen_an amp_01_gehaeuse pc_ziel','Lampen leuchten beim Umschalten auf, Zielflaggen wehen neben der Ampel, Papierknall beim schnellsten Tipp.'),
'auto-fussball':('Autofußball',['mint','blau','koralle'],'pe_auto_blau pe_auto_rot ball tor_blau tor_rot pc_wimpel_blau pc_wimpel_rot','Eckfahnen in Teamfarbe wehen, Papierknall beim Tor, Ball rollt sichtbar.'),
'ballon-pump':('Ballonpumpe',['himmel','gelb','mint'],'ballon pumpe bal_02_ballon_geplatzt pa_knall pc_ballon','Ballon zittert vor dem Platzen, neuer Papierknall, Heißluftballons im Himmel.'),
'blinde-sieben':('Blinde 7 Sekunden',['lavendel','creme','gold'],'obj_19_stoppuhr pa_stern','Farbiger Boden mit Sternen, Ergebnis springt auf das Lineal, Stern für den besten Tipp.'),
'bomben-weitergabe':('Bombe weitergeben',['pfirsich','koralle','creme'],'bombe bombe_a bombe_f bom_01_lunte_funke pa_knall','Neue Explosion aus Papier, Bombe pocht schneller, Figuren zucken zusammen.'),
'eis-hockey':('Eishockey',['himmel','blau','koralle'],'puck schlaeger floor_04_eis pc_wimpel_blau pc_wimpel_rot','Fahnen an den Toren, Eissplitter beim Abprallen, Papierknall beim Tor.'),
'falsche-tueren':('Falsche Türen',['pfirsich','karton','rosa','blau'],'pa_tuer_0 pa_tuer_1 pa_tuer_2 pa_tuer_3 pa_tuer_4 pa_wand pc_ziel','Türen und Wände aus gefaltetem Papier, Zielfahne weht am Ende.'),
'faltet-sich':('Was faltet sich da?',['pfirsich','gelb','koralle'],'fig_03_gluehbirne turm_k kaktus planet rakete','Blatt mit echtem Papierschatten, richtige Antwort springt nach vorn.'),
'farben-chaos':('Farbenchaos',['koralle','blau','mint','gelb'],'','Karten kippen beim Wechsel um, Treffer lösen Papierfetzen in der Farbe aus.'),
'farbinsel':('Farbinsel',['himmel','rosa','gelb','lavendel'],'pa_insel_0 pa_insel_1 pa_insel_2 pa_insel_3 pa_insel_4 pa_insel_5 pa_insel_6 pc_fisch','Inseln aus Papierklötzen mit Schaumrand, Fische springen aus dem Wasser.'),
'farbkampf':('Farbkampf',['rosa','mint','pfirsich'],'obj_22_pinsel item_08_feuer','Farbkleckse mit Papierkante, volle Extras platzen mit dem Papierknall auf.'),
'kanonen-duell':('Kanonenduell',['himmel','mint','rosa'],'turm rohr lafette kan_07_kugel pc_windsack pa_knall','Windsack zeigt echten Wind, Fahnen auf den Türmen, neuer Einschlag.'),
'kart-sprint':('Kartrennen',['mint','koralle','lavendel'],' kiste banane pc_ziel','Zielfahnen wehen an der Linie, Reifenstaub beim Driften.'),
'keks-ritzer':('Keksritzer',['rosa','karton','himmel'],'pa_keks pa_teller','Keks und Teller neu gebaut, Krümel aus Papier.'),
'koenigsteich':('Königsteich',['himmel','lavendel','koralle'],'pc_fisch item_10_wind','Fische schwimmen unter dem Eis, Schollen mit dicker Papierkante.'),
'labyrinth-rennen':('Labyrinth',['creme','karton','mint'],'pc_ziel pa_stern','Wände mit Höhe und Schatten, Zielfahne weht, Extras drehen sich.'),
'laser-tanz':('Lasertanz',['lavendel','gelb','rosa'],'pc_stern','Lampen drehen sich, Sterne im Dunkeln, Lichtkegel weich.'),
'luegen-detektiv':('Lügendetektiv',['creme','pfirsich','mint'],'mas_03_denkend','Karte dreht sich beim Auflösen um, Knöpfe mit Tiefe.'),
'mal-raten':('Malen und Raten',['rosa','lavendel','gelb'],'mal_01_whiteboard mal_07_pinsel mal_08_radierer mal_10_papierkorb','Richtige Antwort löst Papierknall aus, Werkzeuge federn.'),
'memory-blitz':('Memory Blitz',['pfirsich','blau','mint','gelb'],'','Tasten drücken sich tief ein und leuchten in ihrer Farbe.'),
'minigolf':('Minigolf für alle',['mint','karton','koralle'],'pc_wimpel_rot pa_puffer pa_fluegel pa_rohr_0 pa_rohr_1','Fahne, Puffer, Mühle und Rohre neu; Banden aus Karton.'),
'muenzen-fang':('Münzenfang',['pfirsich','gold','creme'],'pa_muenze pa_krone item_02_magnet','Münzen drehen sich, neue Krone, Funkeln beim Einsammeln.'),
'nacht-im-museum':('Nacht im Museum',['lavendel','gold','rosa'],'pa_muenze pa_krone busch_l','Münzen drehen sich und funkeln im Dunkeln.'),
'ochs-am-berg':('Ochs am Berg',['mint','rosa','karton'],'pc_falter pc_ziel','Schmetterlinge über der Wiese, Ochse schnaubt, Zielfahne weht.'),
'papier-voelkerball':('Völkerball',['blau','koralle','karton'],'ball pc_wimpel_blau pc_wimpel_rot pa_knall','Teamfahnen am Feld, Papierknall beim Abwurf.'),
'papierflieger':('Papierflieger',['himmel','gelb','lavendel'],'pa_stern pc_ballon pc_windsack fig_06_papierflieger','Sterne drehen sich, Ballons und Windsäcke in der Landschaft.'),
'quiz-rakete':('Quizrakete',['blau','koralle','mint','lavendel'],'rakete flamme_s pc_stern','Raketen wackeln beim Schub, Sterne im Himmel, Antworten federn.'),
'raumschiff':('Raumschiff in Panik',['nacht','pfirsich','mint'],'raum_rakete raum_alien raum_fels_1 raum_motte_1 raum_schrott','Seit Bogen N01 eigene Bilder; Papierknall beim Laser.'),
'rhythmus-party':('Rhythmusparty',['pfirsich','rosa','mint','blau'],'rhy_02_taktmarke obj_21_note','Bühne pulst im Takt, Treffer als Papierstern.'),
'schaetz-duell':('Schätzduell',['creme','koralle','gelb'],'obj_20_fragezeichen','Tasten mit Tiefe, Ergebnisse klappen nacheinander auf.'),
'schleimspur':('Schleimspur',['mint','himmel','pfirsich'],'blume_o sch_04_futter pa_stern pa_knall','Futter dreht sich, Papierknall beim Zusammenstoß.'),
'showdown':('1-2-34 Showdown',['pfirsich','blau','mint','gelb','rosa','lavendel'],'','Schon in Pastell; Tasten mit Tiefe und Vibration.'),
'spion':('Der Spion weiß nichts',['lavendel','creme','rosa'],'pa_karte','Neue Geheimkarte, die beim Halten umklappt.'),
'strasse-frei':('Straße frei!',['mint','nacht','gelb','himmel'],'pb_auto0_ab pb_auto1_ab pb_auto2_auf pb_auto3_ab pb_auto4_auf pb_laster0_ab pb_laster1_auf pb_laster2_ab pb_laster3_ab pb_laster4_auf pb_renner0_ab pb_renner1_auf pb_bus_ab pb_traktor_ab pb_lok_ab pb_wagen1 pa_stamm','Alle Fahrzeuge neu mit eigenem Charakter, richtige Abstände, Rauch und Fahrtwind.'),
'team-tauziehen':('Tauziehen',['blau','koralle','mint'],'tau_02_seil pc_wimpel_rot pc_wimpel_blau','Fahnen auf beiden Seiten, Staub an den Füßen, Seil zittert.'),
'tipp-tempo':('Tipptempo',['pfirsich','gelb','mint'],'tip_01_flaeche tip_02_flaeche_gedrueckt','Fläche federt stärker, Papierfetzen im Tipptempo.'),
'wackel-turm':('Wackelturm',['rosa','creme','mint'],'block_1 block_2 block_3 haken','Fahne auf dem höchsten Turm, Staub beim Aufsetzen.'),
'wellenlaenge':('Auf einer Wellenlänge',['himmel','lavendel','creme'],'','Skala und Zeiger mit Papierschatten, Treffer mit Papierknall.'),
'wortblitz':('Wortblitz',['rosa','mint','gelb'],'','Buchstaben springen in das Wort, richtige Wörter lösen Fetzen aus.'),
'zahlen-jagd':('Zahlenjagd',['pfirsich','rosa','mint','blau'],'zahl_01_blau zahl_02_rot zahl_03_pfirsich zahl_04_gelb zahl_05_mint zahl_06_rosa zahl_07_lavendel','Gefundene Zahl klappt weg, Papierstern beim Treffer.'),
}
FERTIG = set('ampel-reflex auto-fussball ballon-pump bomben-weitergabe eis-hockey falsche-tueren farben-chaos farbinsel kanonen-duell kart-sprint keks-ritzer koenigsteich labyrinth-rennen laser-tanz luegen-detektiv memory-blitz minigolf muenzen-fang nacht-im-museum ochs-am-berg papier-voelkerball papierflieger quiz-rakete rhythmus-party schaetz-duell schleimspur showdown spion strasse-frei team-tauziehen wackel-turm wortblitz'.split())
ALLG = [('Logo, Countdown, Pokal','pa_ziffer_1 pa_ziffer_2 pa_ziffer_3 pa_ziffer_4 pa_pokal*8','Kacheln falten sich auf, die Ziffer springt heraus. Der Pokal dreht sich bei der Siegerehrung.'),
('Knöpfe und Steuerung','kn_rosa_k0 kn_gelb_k0 kn_gruen_k0 kn_blau_k0 kn_lila_k0 kn_orange_k0 kn_rot_k0 kn_creme_k0 kn_rosa_k1 kn_blau_k1 st_lauf_b st_lauf_k st_ziel_b st_ziel_k','Gefalteter Karton in acht Farben, hoch und eingedrückt. Beim Drücken vibriert das Handy.'),
('Fahnen','pc_wimpel_rot*8 pc_wimpel_blau*8 pc_wimpel_gelb*8 pc_ziel*8 pc_windsack*8','Acht Bilder je Fahne, sie wehen in jedem Spiel gleich.'),
('Leben im Hintergrund','pc_kranich*8 pc_falter*6 pc_fisch*6 pc_windrad pc_ballon pc_flocke pc_blatt pc_stern','Kraniche, Schmetterlinge, Fische, Windräder, Ballons, Schnee und Blätter, passend zum Ort.'),
('Belohnung und Treffer','pa_muenze*8 pa_stern*8 pa_krone pa_knall*7','Münzen und Sterne drehen sich. Der Papierknall ersetzt alle alten Explosionen.')]
ALLG += [('Symbole','anger arm arrow arrowD arrowL arrowU bell bird blocks bolt book boom brain calendar cap cash check chili circle clap clapper clover cookie cool detective diamondb dish door drum eyes finger friend frost gamepad ghost gift glove golf grad green halo helmet hockey ice island jar ladybug lantern laugh letters liar link lock mad monkey moon mute numbers ox palette paper party paw pencil phone pizza planet player players podium poop radio rainbow robot rock roll ruler sad scroll search shock shoe siren smile smilesmall smirk snake sound spiral square stats sunhat sweatsmile ten ticket tophat torch trade tri tv volley wheel x x2 yellow zip','Die neuen Symbole, einzeln in Blender gefaltet.'),('Übergänge','papier_rosa papier_gelb papier_mint papier_lila papier_blau papier_pfirsich','Zehn verschiedene Faltungen in sechs Papierfarben. Eine Faltung kommt erst wieder, wenn alle anderen dran waren.'),('Kleidung','kleidung','Hüte, Brille, Schal, Fliege und Umhang zum Freispielen, auf jedes Tier einzeln angepasst.')]
ALLG += [('Moderator','moderator*22','Ein Kranich mit Mikrofon führt durch die Party: Er redet, wartet und jubelt.'),('Siegertreppe','po_1 po_2 po_3','Platz 1 mit Rosette, Krone, Lorbeer und Wimpeln, Platz 2 mit Band und Sternen, Platz 3 schlicht. Sie fahren aus dem Bühnenboden hoch.')]
ALLG += [('Falten für Karten',' '.join(f'fe_{a}_{f}' for a in ('ecke','doppel','faecher') for f in ('rosa','gelb','mint','blau','lila','creme')),'Umgeknickte Ecke, doppelte Ecke und Fächer wie am Logo, je in sechs Farben.'),('Leiste und Böden','bo_leiste bo_weg bo_wiese','Der Papierstreifen für Punkte und Personen, dazu Laufbahn und Wiese für Ochs am Berg.')]
FIG = ['tier_%d' % i for i in range(12)]
