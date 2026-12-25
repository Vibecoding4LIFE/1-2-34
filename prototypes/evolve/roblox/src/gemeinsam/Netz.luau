--!strict
-- Paketformat für die Tier-Daten. Ein Tier braucht 13 Byte, damit rund 65 Tiere in ein Paket passen (Grenze: 1000 Byte).
local Netz = {}
Netz.KOPF, Netz.TIER, Netz.MAX = 24, 13, 900
Netz.TAKT = 1 / 20

-- Schalter je Tier
Netz.FLAG = { schild = 1, unsicht = 2, wirr = 4, dash = 8, unver = 16, versteckt = 32, seih = 64, dreh = 128 }

function Netz.schreibeTier(b: buffer, o: number, e: any, art: number, hp: number)
	local F, f = Netz.FLAG, 0
	if e.schild > 0 then f += F.schild end
	if e.unsicht > 0 then f += F.unsicht end
	if e.wirr > 0 then f += F.wirr end
	if e.dash or e.gehalten > 0 or e.stumm > 0 then f += F.dash end
	if e.unver > 0 then f += F.unver end
	if e.versteckt then f += F.versteckt end
	if e.seih > 0 then f += F.seih end
	if e.dreh > 0 then f += F.dreh end
	buffer.writeu16(b, o, e.nr)
	buffer.writeu16(b, o + 2, math.round((e.x + 2600) * 12))
	buffer.writeu16(b, o + 4, math.round((e.y + 2600) * 12))
	buffer.writeu8(b, o + 6, math.floor((e.rot % (2 * math.pi)) / (2 * math.pi) * 256) % 256)
	buffer.writeu8(b, o + 7, math.clamp(math.ceil(hp * 255), 0, 255))
	buffer.writeu8(b, o + 8, f)
	buffer.writeu8(b, o + 9, math.round(math.clamp(e.z, 0, 1) * 15) * 16 + math.round(math.clamp(e.act, 0, 1) * 15))
	buffer.writeu8(b, o + 10, art)
	buffer.writeu8(b, o + 11, math.clamp(math.round(e.len), 0, 255))
	buffer.writeu8(b, o + 12, math.round(math.clamp(e.fly, 0, 1) * 255))
end

function Netz.leseTier(b: buffer, o: number): any
	local f, za = buffer.readu8(b, o + 8), buffer.readu8(b, o + 9)
	return {
		nr = buffer.readu16(b, o), x = buffer.readu16(b, o + 2) / 12 - 2600, y = buffer.readu16(b, o + 4) / 12 - 2600,
		rot = buffer.readu8(b, o + 6) / 256 * 2 * math.pi, hp = buffer.readu8(b, o + 7) / 255, flags = f,
		z = math.floor(za / 16) / 15, act = za % 16 / 15, art = buffer.readu8(b, o + 10), len = buffer.readu8(b, o + 11), fly = buffer.readu8(b, o + 12) / 255,
	}
end

function Netz.hat(flags: number, name: string): boolean
	return bit32.band(flags, Netz.FLAG[name]) ~= 0
end

return Netz
