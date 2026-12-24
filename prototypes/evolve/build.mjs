// node build.mjs  ->  evolve.html (eine Datei, ohne Internet spielbar)
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const d = new URL('.', import.meta.url), t = f => r(new URL(f, d), 'utf8'), b = f => 'data:font/woff2;base64,' + r(new URL(f, d)).toString('base64');
const css = t('src/style.css').replace('FONT500', b('kanit-latin-500-normal.woff2')).replace('FONT700', b('kanit-latin-700-normal.woff2'));
const js = ['art', 'tiere', 'rig', 'welt', 'ton', 'spiel', 'bild', 'ui', 'main'].map(f => `// ===== ${f}.js\n` + t(`src/${f}.js`)).join('\n');
w(new URL('evolve.html', d), t('index.src.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js));
