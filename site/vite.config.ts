import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { render } from './render';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path('.'),
  // Made for its own (sub)domain: https://compare-slide.braintum.com
  base: '/',
  plugins: [render()],
  build: {
    outDir: path('../site-dist'),
    emptyOutDir: true,
    rolldownOptions: {
      input: ['index.html', 'docs/index.html', 'examples/index.html'].map((page) => path(page)),
    },
  },
  resolve: {
    alias: [
      { find: 'compare-slide/plugins/sync', replacement: path('../src/plugins/sync/index.ts') },
      {
        find: 'compare-slide/plugins/fullscreen/style.css',
        replacement: path('../src/plugins/fullscreen/style.css'),
      },
      {
        find: 'compare-slide/plugins/fullscreen',
        replacement: path('../src/plugins/fullscreen/index.ts'),
      },
      {
        find: 'compare-slide/plugins/zoom/style.css',
        replacement: path('../src/plugins/zoom/style.css'),
      },
      {
        find: 'compare-slide/plugins/zoom',
        replacement: path('../src/plugins/zoom/index.ts'),
      },
      {
        find: 'compare-slide/plugins/modes/style.css',
        replacement: path('../src/plugins/modes/style.css'),
      },
      { find: 'compare-slide/plugins/modes', replacement: path('../src/plugins/modes/index.ts') },
      {
        find: 'compare-slide/plugins/multi-image/style.css',
        replacement: path('../src/plugins/multi-image/style.css'),
      },
      {
        find: 'compare-slide/plugins/multi-image',
        replacement: path('../src/plugins/multi-image/index.ts'),
      },
      { find: 'compare-slide/style.css', replacement: path('../src/styles/core.css') },
      { find: 'compare-slide/element', replacement: path('../src/element/index.ts') },
      { find: 'compare-slide', replacement: path('../src/index.ts') },
    ],
  },
});
