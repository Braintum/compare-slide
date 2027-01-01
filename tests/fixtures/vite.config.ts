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
      { find: 'compare-slide/plugins/sync', replacement: src('plugins/sync/index.ts') },
      {
        find: 'compare-slide/plugins/fullscreen/style.css',
        replacement: src('plugins/fullscreen/style.css'),
      },
      { find: 'compare-slide/plugins/fullscreen', replacement: src('plugins/fullscreen/index.ts') },
      {
        find: 'compare-slide/plugins/zoom/style.css',
        replacement: src('plugins/zoom/style.css'),
      },
      { find: 'compare-slide/plugins/zoom', replacement: src('plugins/zoom/index.ts') },
      {
        find: 'compare-slide/plugins/modes/style.css',
        replacement: src('plugins/modes/style.css'),
      },
      { find: 'compare-slide/plugins/modes', replacement: src('plugins/modes/index.ts') },
      {
        find: 'compare-slide/plugins/multi-image/style.css',
        replacement: src('plugins/multi-image/style.css'),
      },
      {
        find: 'compare-slide/plugins/multi-image',
        replacement: src('plugins/multi-image/index.ts'),
      },
      { find: 'compare-slide/style.css', replacement: src('styles/core.css') },
      { find: 'compare-slide/element', replacement: src('element/index.ts') },
      { find: 'compare-slide/react', replacement: src('react/index.ts') },
      { find: 'compare-slide/vue', replacement: src('vue/index.ts') },
      { find: 'compare-slide', replacement: src('index.ts') },
    ],
  },
});
