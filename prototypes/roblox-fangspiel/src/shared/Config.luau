-- Alle Stellschrauben an einem Ort. Zahlen ändern, Play drücken, ausprobieren.
return table.freeze({
	-- Bewegung (Studs pro Sekunde)
	Gehen = 17,
	Sprint = 29,
	Kriechen = 11,
	SlideStart = 42,
	SlideEnde = 24,
	SlideDauer = 0.85,
	SlidePause = 0.35,
	Sprunghoehe = 7.2,
	RutscheTempo = 46,

	-- Hochlaufen: zweimal Leertaste an einer Kletterwand
	KletterTempo = 34,
	KletterDauer = 0.75,
	KletterReichweite = 3.4,

	-- Gedehnte Sicht: Sichtfeld in Grad (Roblox erlaubt höchstens 120)
	SichtGehen = 86,
	SichtSprint = 102,
	SichtSlide = 114,
	-- 1 = normales Bild, kleiner = stärker in die Breite gezogen
	Dehnung = 0.8,

	-- Runde
	RundenZeit = 60,
	Countdown = 3,
	Pause = 4,
	FangAbstand = 5,

	-- Match: wer zuerst so viele Runden gewinnt
	RundenZumSieg = 3,
	MatchPause = 6,

	-- Belohnung (gilt nur, solange der Server läuft, wird noch nicht gespeichert)
	MuenzenFang = 10,
	MuenzenMatch = 50,
	Aufgaben = {
		{ Id = "Faenge", Text = "Fange 5 Läufer", Ziel = 5, Lohn = 50 },
		{ Id = "Runden", Text = "Spiele 5 Runden", Ziel = 5, Lohn = 30 },
		{ Id = "Matches", Text = "Gewinne 1 Match", Ziel = 1, Lohn = 100 },
	},

	-- Bots: Läufer und Mitspieler, die mit dir fangen
	BotTempo = 25,
	JaegerTempo = 26,
	BotPlanAlle = 0.45,
})
