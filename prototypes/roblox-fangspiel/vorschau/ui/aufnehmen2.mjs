// node aufnehmen2.mjs <Arbeitsordner> <liste.json>  liste: [[ziel, seite, {parameter}], ...]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire('/')('playwright'), [wurzel, liste] = process.argv.slice(2), hier = path.dirname(new URL(import.meta.url).pathname)
const srv = http.createServer((q, a) => { const u = decodeURI(q.url.split('?')[0]), p = u.startsWith('/ui/') ? hier + u.slice(3) : wurzel + u
  if (!fs.existsSync(p)) { a.statusCode = 404; return a.end() } const t = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript; charset=utf-8' }[p.split('.').pop()]; if (t) a.setHeader('content-type', t); a.end(fs.readFileSync(p)) }).listen(8125)
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1600, height: 900 } })
g.on('response', (r) => r.status() > 399 && !r.url().includes('favicon') && console.log('fehlt', r.url())); g.on('pageerror', (e) => console.log(String(e)))
for (const [z, s, o = {}] of JSON.parse(fs.readFileSync(liste))) { const q = new URLSearchParams(Object.entries(o).map(([k, v]) => [k, typeof v == 'object' ? JSON.stringify(v) : v])); await g.goto(`http://localhost:8125/ui/${s}?${q}`); await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(250); await g.screenshot({ path: z }) }
await b.close(); srv.close()
