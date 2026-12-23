import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode offline`: ONE self-contained index.html (used by the checks and for playing without a network).
// The website: pictures are own files, so a phone loads only what the current screen needs.
export default defineConfig(({ mode }) => {
  const one = mode === 'offline';
  return {
    base: './',
    plugins: one ? [viteSingleFile()] : [],
    build: { target: 'es2020', assetsInlineLimit: one ? 100_000_000 : 2048, chunkSizeWarningLimit: 2000 },
    server: { port: 5173 },
    test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 20000 },
  } as any;
});
