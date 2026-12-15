// Renders public/icon.svg to the PWA PNG icons with Playwright: node scripts/make-icons.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch();
const render = async (size, file, { maskable = false } = {}) => {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // maskable: full-bleed background, artwork shrunk into the 80 % safe zone
  const inner = maskable ? `<div style="position:absolute;inset:0;background:#12062b"></div><div style="position:absolute;inset:10%">${svg}</div>` : svg;
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${maskable ? '100%' : size + 'px'};height:${maskable ? '100%' : size + 'px'};display:block}</style>${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
  await page.screenshot({ path: file, omitBackground: true });
  await page.close();
};
await render(192, 'public/icon-192.png');
await render(512, 'public/icon-512.png');
await render(512, 'public/icon-maskable-512.png', { maskable: true });
await render(180, 'public/apple-touch-icon.png');
await browser.close();
