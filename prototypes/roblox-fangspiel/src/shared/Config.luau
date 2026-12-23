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

	-- Bot
	BotTempo = 25,
	BotPlanAlle = 0.45,
})
