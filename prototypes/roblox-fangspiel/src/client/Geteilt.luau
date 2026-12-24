-- Was sich Bewegung, Hände und Anzeige auf dem eigenen Gerät teilen.
return {
	slide = false,
	sprint = false,
	klettern = nil :: { seit: number, normal: Vector3 }?,
	gelandet = 0, -- Zeitpunkt der letzten Landung
	gesprungen = 0,
	wand = 0, -- -1 linke, 1 rechte Hand hält sich fest
	optionen = { Dehnung = true, Wackeln = true },
	aermel = nil :: Color3?, -- nil = wie der Charakter
}
