// node aufnehmen.mjs <Ordner mit lobby.png, spiel.png, sym/> <Schriftordner> <Zielordner>
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire('/')('playwright'); const [bilder, schrift, ziel] = process.argv.slice(2); const hier = path.dirname(new URL(import.meta.url).pathname)
const srv = http.createServer((q, a) => { const u = q.url.split('?')[0]; const p = u.startsWith('/ui/') ? hier + u.slice(3) : u.startsWith('/f/') ? schrift + u.slice(2) : bilder + u
  if (!fs.existsSync(p)) { a.statusCode = 404; return a.end() } if (p.endsWith('.html')) a.setHeader('content-type', 'text/html; charset=utf-8'); if (p.endsWith('.css')) a.setHeader('content-type', 'text/css'); a.end(fs.readFileSync(p)) }).listen(8124)
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1920, height: 1080 } })
g.on('response', (r) => r.status() > 399 && !r.url().includes('favicon') && console.log('fehlt', r.url())); g.on('pageerror', (e) => console.log(String(e)))
for (const [n, d] of [['1-lobby', 'lobby.html'], ['2-im-spiel', 'hud.html' + (process.argv[5] ?? '')], ['3-bauteile', 'bauteile.html']]) { await g.goto('http://localhost:8124/ui/' + d); await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(300); await g.screenshot({ path: `${ziel}/${n}.png` }) }
await b.close(); srv.close()
