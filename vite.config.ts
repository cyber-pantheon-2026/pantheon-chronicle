import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/** Scan 4-dir walk sheets in public/assets/sprites at build/dev time so we get zero 404s. */
function scanWalk4DirSheets(): string[] {
  const root = path.resolve(__dirname, 'public/assets/sprites');
  try {
    return fs
      .readdirSync(root)
      .filter((f) => f.endsWith('_walk_4dir.png') || f.endsWith('_walk_4dir.webp'))
      .sort();
  } catch {
    return [];
  }
}

export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __WALK_4DIR_SHEETS__: JSON.stringify(scanWalk4DirSheets()),
  },
  server: {
    port: 5181,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
