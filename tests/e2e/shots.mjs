// Visual audit: plays each game once in the OFFLINE build (one device + bots, no network) and saves
// screenshots through the whole round, on several phone viewports.
// Usage: node tests/e2e/shots.mjs <gameId,gameId,...|all> [viewports] [bots] [port]
//   viewports: comma list of WxH (default 375x667,320x568,844x390)   bots: default 4   port: default 5186
// Output: test-results/shots/<gameId>/<WxH>-<nn>-<phase>.png  + console errors at the end.
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const all = readdirSync('src/games').filter((d) => !d.startsWith('_') && d !== 'debug-tap' && existsSync(`src/games/${d}/index.ts`));
const games = !process.argv[2] || process.argv[2] === 'all' ? all : process.argv[2].split(',');
const vps = (process.argv[3] || '375x667,320x568,844x390').split(',').map((s) => s.split('x').map(Number));
const bots = Number(process.argv[4] ?? 4);
const port = Number(process.argv[5] ?? 5186);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A static build (no dev server): other people editing files must not hot-reload the page mid-round.
const outDir = `test-results/shots-build-${port}`;
execFileSync('node_modules/.bin/vite', ['build', '--mode', 'offline', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], { stdio: 'inherit' });
const vite = spawn('node_modules/.bin/vite', ['preview', '--outDir', outDir, '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'pipe' });
vite.stderr.on('data', (d) => process.stderr.write(d));
for (let t = 0; t < 60; t++) { try { await fetch(`http://localhost:${port}/`); break; } catch { await sleep(500); } }
const browser = await chromium.launch();
const errors = [];
try {
  for (const gid of games) {
    for (const [w, hgt] of vps) {
      const dir = `test-results/shots/${gid}`; mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(`${gid} ${w}x${hgt}: ${e.message}`));
      p.on('console', (m) => m.type() === 'error' && !/apple-touch|manifest|wake-lock|favicon/i.test(m.text()) && errors.push(`${gid} ${w}x${hgt} console: ${m.text()}`));
      await p.goto(`http://localhost:${port}/?auto=create&debug=1`);
      await p.waitForFunction(() => window.__s?.state, null, { timeout: 60000 });
      for (let b = 0; b < bots; b++) await p.evaluate(() => window.__s.host({ a: 'addBot' }));
      await p.evaluate(() => window.__s.updateSettings({ duration: 'short' }));
      await sleep(300);
      await p.evaluate((g) => window.__s.host({ a: 'debugStartGame', gameId: g }), gid);
      const t0 = Date.now(); let last = '', n = 0, nextShot = 0;
      const shot = async (tag) => { await p.screenshot({ path: `${dir}/${w}x${hgt}-${String(++n).padStart(2, '0')}-${tag}.png` }); };
      while (Date.now() - t0 < 150000) {
        const ph = await p.evaluate(() => window.__s?.state?.phase ?? 'reload').catch(() => 'reload'); // dev server may reload the page
        if (ph === 'reload') { await sleep(500); continue; }
        if (ph !== last) { last = ph; await sleep(800); if (ph !== 'lobby') await shot(ph); nextShot = Date.now() + 3000; }
        if ((ph === 'lobby' && Date.now() - t0 > 8000) || ph === 'final') break; // debug round is over
        if (ph === 'playing' && Date.now() > nextShot) { await shot('play'); nextShot = Date.now() + 7000; }
        if (ph === 'playing') {
          await p.mouse.click(20 + Math.random() * (w - 110), 80 + Math.random() * (hgt - 120)).catch(() => {});
          await p.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'][Math.floor(Math.random() * 4)]).catch(() => {});
        }
        await sleep(200);
      }
      console.log(`${gid} ${w}x${hgt}: ${n} shots`);
      await ctx.close();
    }
  }
} finally {
  console.log('errors:', errors.length ? '\n' + errors.join('\n') : 'none');
  await browser.close(); vite.kill();
}
