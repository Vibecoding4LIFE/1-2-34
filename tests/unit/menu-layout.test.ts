import { describe, expect, it } from 'vitest';

const files = import.meta.glob('../../src/ui/screens/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// Every direct child of .page between head and foot gets flex:1 and its own scrolling. With several of them
// the screen height is split up and each area shrinks to a sliver on a phone in landscape (reported bug).
describe('menu pages', () => {
  for (const name of ['howto', 'leaderboards', 'stats', 'profile', 'join']) {
    it(`${name}: exactly one area between head and foot`, () => {
      const src = files[`../../src/ui/screens/${name}.ts`];
      const start = src.search(/h\('div', \{ class: 'page [\w-]+' \}/);
      expect(start).toBeGreaterThan(-1);
      let depth = 0, args = 0, quote = '', i = src.indexOf('(', start), other = 0, buf = '';
      const end = () => { args++; if (args > 2 && buf.trim() && !/page-(head|foot)/.test(buf.slice(0, 60))) other++; buf = ''; };
      for (; i < src.length; i++) {
        const c = src[i];
        if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; buf += c; continue; }
        if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
        if ('\'"`'.includes(c)) quote = c;
        if ('([{'.includes(c)) { depth++; if (depth === 1) continue; }
        if (')]}'.includes(c)) { depth--; if (depth === 0) { end(); break; } }
        if (c === ',' && depth === 1) { end(); continue; }
        buf += c;
      }
      expect(other).toBe(1);
    });
  }
});
