// Gibt die Bauteile der Arena als JSON aus, damit Blender dieselbe Map zeigt wie Roblox.
import { teile } from '../../werkzeug/arena.mjs'
import { writeFileSync } from 'node:fs'
writeFileSync(process.argv[2], JSON.stringify(teile))
