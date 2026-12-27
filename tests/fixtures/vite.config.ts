import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

const src = (path: string) => fileURLToPath(new URL(`../../src/${path}`, import.meta.url));

export default defineConfig({
  mode: 'development',
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [svelte({ configFile: false })],
  logLevel: 'warn',
  build: {
    outDir: fileURLToPath(new URL('../../node_modules/.fixtures', import.meta.url)),
    emptyOutDir: true,
    // Development builds of React and Vue, so their warnings fail the tests.
    minify: false,
    rolldownOptions: {
      input: ['blank', 'react', 'vue', 'svelte'].map((name) =>
        fileURLToPath(new URL(`${name}-page.html`, import.meta.url)),
      ),
    },
  },
  resolve: {
    alias: [
      { find: 'compare-slide/style.css', replacement: src('styles/core.css') },
      { find: 'compare-slide/element', replacement: src('element/index.ts') },
      { find: 'compare-slide/react', replacement: src('react/index.ts') },
      { find: 'compare-slide/vue', replacement: src('vue/index.ts') },
      { find: 'compare-slide', replacement: src('index.ts') },
    ],
  },
});
