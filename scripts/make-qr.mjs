// Printable QR code + share poster for the start page. Usage: node scripts/make-qr.mjs [url]
// Output: docs/qr/1-2-34-qr.png (plain, 1200x1200) and docs/qr/1-2-34-plakat.png (1080x1350, for WhatsApp/print)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const qrcode = require('qrcode-generator');
const { chromium } = require('playwright');

const url = process.argv[2] || 'https://vibecoding4life.github.io/1-2-34/';
const qr = qrcode(0, 'Q'); qr.addData(url); qr.make();
const n = qr.getModuleCount();
let rects = '';
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) rects += `M${x} ${y}h1v1h-1z`;
const svg = (q) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-q} ${-q} ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges"><rect x="${-q}" y="${-q}" width="${n + 2 * q}" height="${n + 2 * q}" fill="#fff"/><path d="${rects}" fill="#0b0320"/></svg>`;
const shown = url.replace(/^https:\/\//, '').replace(/\/$/, '');

const font = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@800;900&display=block">`;
const plain = `<!doctype html><html><head>${font}<style>html,body{margin:0;background:#fff}svg{display:block;width:1200px;height:1200px}</style></head><body>${svg(4)}</body></html>`;
const tiles = [['1', '#ff3d7f', -7], ['2', '#ffd23f', 5], ['3', '#35c8ff', -4], ['4', '#22e3a0', 6]];
const logo = tiles.map(([c, bg, r], i) => (i === 1 || i === 2 ? '<i class="dot"></i>' : '') + `<b style="background:${bg};transform:rotate(${r}deg)">${c}</b>`).join('');
const poster = `<!doctype html><html><head>${font}<style>
*{box-sizing:border-box}html,body{margin:0}
body{width:1080px;height:1350px;font-family:Nunito,"DejaVu Sans",sans-serif;font-weight:900;color:#fff;
 background:radial-gradient(rgba(255,255,255,.07) 3px,transparent 3.5px) 0 0/44px 44px,radial-gradient(circle at 50% 30%,#3a1f85,#12062b 70%);
 display:flex;flex-direction:column;align-items:center;padding-top:70px}
.logo{display:flex;align-items:center;gap:16px}
.logo b{display:grid;place-items:center;width:150px;height:186px;border-radius:24%;font-size:130px;line-height:1;color:#0b0320;border:7px solid #0b0320;box-shadow:0 12px 0 #0b0320}
.logo .dot{width:36px;height:36px;border-radius:50%;background:#fff;border:5px solid #0b0320;box-shadow:0 6px 0 #0b0320}
h1{margin:54px 0 0;font-size:64px;line-height:1.05;text-align:center}
.card{margin-top:40px;background:#fff;border:8px solid #0b0320;border-radius:44px;box-shadow:0 16px 0 #0b0320;padding:26px}
.card svg{display:block;width:560px;height:560px}
p{margin:44px 0 0;font-size:40px;color:#ffd23f;text-align:center}
.url{margin-top:18px;font-size:34px;color:#cdbcff;font-weight:800}
</style></head><body><div class="logo">${logo}</div><h1>Scannen &amp; mitspielen!</h1><div class="card">${svg(1)}</div>
<p>25 Minispiele · 2–12 Spieler · ohne App</p><div class="url">${shown}</div></body></html>`;

const b = await chromium.launch();
for (const [html, w, h, file] of [[plain, 1200, 1200, 'docs/qr/1-2-34-qr.png'], [poster, 1080, 1350, 'docs/qr/1-2-34-plakat.png']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'networkidle' }).catch(() => p.setContent(html));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file });
  console.log('wrote', file, 'for', url);
}
await b.close();
