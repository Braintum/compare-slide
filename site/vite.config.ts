import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path('.'),
  // Relative URLs, so the site works on any path or static host.
  base: './',
  build: { outDir: path('../site-dist'), emptyOutDir: true },
  resolve: {
    alias: [
      { find: 'compare-slide/style.css', replacement: path('../src/styles/core.css') },
      { find: 'compare-slide', replacement: path('../src/index.ts') },
    ],
  },
});
