// Builds dist/: ES modules with types, two script-tag bundles, and the stylesheet.
import { execFile } from 'node:child_process';
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { build } from 'vite';

const run = promisify(execFile);
const target = ['chrome105', 'firefox121', 'safari16'];
const shared = { configFile: false, logLevel: 'warn', publicDir: false };

await rm('dist', { recursive: true, force: true });

const modules = build({
  ...shared,
  build: {
    target,
    sourcemap: true,
    emptyOutDir: false,
    lib: {
      entry: {
        index: 'src/index.ts',
        'element/index': 'src/element/index.ts',
        'react/index': 'src/react/index.ts',
        'vue/index': 'src/vue/index.ts',
        'plugins/modes/index': 'src/plugins/modes/index.ts',
        'plugins/multi-image/index': 'src/plugins/multi-image/index.ts',
        'plugins/fullscreen/index': 'src/plugins/fullscreen/index.ts',
        'plugins/zoom/index': 'src/plugins/zoom/index.ts',
        'plugins/sync/index': 'src/plugins/sync/index.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: {
      external: ['react', 'vue'],
      output: { entryFileNames: '[name].js', chunkFileNames: 'chunks/[name].js' },
    },
  },
});

const script = (entry, file, name) =>
  build({
    ...shared,
    build: {
      target,
      sourcemap: true,
      minify: true,
      emptyOutDir: false,
      lib: { entry, name, formats: ['iife'], fileName: () => file },
    },
  });

const css = (input, file) =>
  build({
    ...shared,
    build: {
      target,
      emptyOutDir: false,
      rolldownOptions: {
        input: { style: input },
        output: { assetFileNames: file },
      },
    },
  });

const plugin = (name, global) => [
  script(`src/plugins/${name}/index.ts`, `plugins/${name}/${name}.global.js`, global),
  css(`src/plugins/${name}/style.css`, `plugins/${name}/style.css`),
];

await Promise.all([
  modules,
  script('src/global.ts', 'compare-slide.global.js', 'CompareSlide'),
  script('src/element/global.ts', 'compare-slide-element.global.js', 'CompareSlideElement'),
  css('src/styles/core.css', 'style.css'),
  ...plugin('modes', 'CompareSlideModes'),
  ...plugin('multi-image', 'CompareSlideMultiImage'),
  ...plugin('fullscreen', 'CompareSlideFullscreen'),
  ...plugin('zoom', 'CompareSlideZoom'),
  // Nothing to style.
  script('src/plugins/sync/index.ts', 'plugins/sync/sync.global.js', 'CompareSlideSync'),
  run('npx', ['tsc', '-p', 'tsconfig.build.json']),
  cp('LICENSE', 'dist/LICENSE'),
]);

// Next.js needs this marker to treat the component as client code.
const react = 'dist/react/index.js';
const code = await readFile(react, 'utf8');
if (!code.startsWith("'use client'")) await writeFile(react, `'use client';${code}`);

// Declarations need file extensions to work in Node's own module resolution.
const { stdout } = await run('find', ['dist', '-name', '*.d.ts']);
await Promise.all(
  stdout
    .trim()
    .split('\n')
    .map(async (file) => {
      const text = await readFile(file, 'utf8');
      await writeFile(
        file,
        text.replace(
          /(from\s+|import\()(['"])(\.[^'"]*)\2/g,
          (_, start, quote, path) =>
            `${start}${quote}${/^\.\.?$/.test(path) ? `${path}/index` : path}.js${quote}`,
        ),
      );
    }),
);

// Lets TypeScript accept `import 'compare-slide/style.css'` without a bundler's own types.
await writeFile('dist/style.css.d.ts', 'export {};\n');
