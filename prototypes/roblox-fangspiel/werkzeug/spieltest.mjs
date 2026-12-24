// Spielt Server und Client zusammen durch, ohne Roblox. Aufruf: node spieltest.mjs <API-Dump.json> <Pfad zu luau-web> [spieltest|schnappschuss]
// Den API-Dump gibt es unter https://setup.rbxcdn.com/<version>-API-Dump.json
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const [dump, web, ablauf = 'spieltest'] = process.argv.slice(2), P = path.join(path.dirname(new URL(import.meta.url).pathname), '..')
const { LuauState } = await import(pathToFileURL(web)), log = console.log; console.log = () => {}
const { teile, punkte } = await import('./arena.mjs'); console.log = log
const lua = (v) => v === null || v === undefined ? 'nil' : Array.isArray(v) ? `{${v.map(lua)}}` : typeof v === 'object' ? `{${Object.entries(v).filter(([, w]) => w !== undefined).map(([k, w]) => `[${JSON.stringify(k)}]=${lua(w)}`)}}` : JSON.stringify(v)
const d = JSON.parse(fs.readFileSync(dump)), klassen = {}, enums = {}
for (const c of d.Classes) klassen[c.Name] = { super: c.Superclass === '<<<ROOT>>>' ? undefined : c.Superclass, fest: c.Tags?.includes('NotCreatable'), m: Object.fromEntries(c.Members.map((m) => [m.Name, m.MemberType === 'Property' ? 'P:' + m.ValueType.Name + (m.Tags?.includes('ReadOnly') ? '!' : '') : m.MemberType === 'Event' ? 'E' : 'F'])) }
for (const e of d.Enums) enums[e.Name] = Object.fromEntries(e.Items.map((i) => [i.Name, i.Value]))
const lies = (f) => fs.readFileSync(`${P}/${f}`, 'utf8'), ordner = (o) => fs.readdirSync(`${P}/${o}`).filter((f) => f.endsWith('.luau')).map((f) => [f.replace('.luau', ''), lies(`${o}/${f}`)])
const s = await LuauState.createAsync({})
// Jedes Skript wird einzeln eingelesen, damit Zeilennummern in Fehlern stimmen
const kopf = lies('werkzeug/nachbau.luau').split('\n').join('\n')
const namen = 'game,workspace,script,task,os,typeof,require,Vector3,Vector2,CFrame,Color3,UDim,UDim2,TweenInfo,Font,Content,Enum,Instance,RaycastParams,warn'
const quelle = [...ordner('src/shared').map((q) => ['shared', ...q]), ...ordner('src/shared/Bilddaten').map((q) => ['daten', ...q]), ...ordner('src/client').map((q) => ['client', ...q]), ...ordner('src/server').map((q) => ['server', ...q])]
// Die Datei-Köpfe (--!strict) stören als Funktion nicht
const F = quelle.map(([o, n, t]) => `Q[${JSON.stringify(o + '/' + n)}]=function(${namen}) ${t}\nend`).join('\n')
const code = `local API=${lua({ klassen, enums })} local TEILE=${lua(teile.map(({ name, pos, size, r, klasse, tag, fest, text }) => ({ name, pos, size, r, klasse, tag, fest, text })))} local PUNKTE=${lua(punkte)}
local SPIELER, PROTOKOLL local neuParams
${kopf}
local Q={}
${F}
${lies('werkzeug/spielwelt.luau')}
${lies(`werkzeug/${ablauf}.luau`)}`
const f = await s.loadstring(code, 'spieltest', true); await f()
