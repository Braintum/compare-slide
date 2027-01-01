// Measures what a consumer pays: each entry bundled and minified, then compressed.
// Fails when a budget is exceeded. Budgets are in bytes of gzip.
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { build } from 'vite';

const budgets = {
  'dist/index.js': 5120,
  'dist/element/index.js': 6144,
  'dist/react/index.js': 6144,
  'dist/vue/index.js': 6144,
  'dist/plugins/modes/index.js': 2560,
  'dist/plugins/multi-image/index.js': 3072,
  'dist/plugins/fullscreen/index.js': 1536,
  'dist/plugins/zoom/index.js': 3072,
  'dist/plugins/sync/index.js': 1024,
  'dist/style.css': 2048,
  'dist/plugins/modes/style.css': 2048,
  'dist/plugins/multi-image/style.css': 1024,
  'dist/plugins/fullscreen/style.css': 1024,
  'dist/plugins/zoom/style.css': 2048,
};

const measure = async (file) => {
  if (file.endsWith('.css')) return readFileSync(file);
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      minify: true,
      lib: { entry: file, formats: ['iife'], name: 'x', fileName: 'x' },
      rolldownOptions: {
        external: ['react', 'vue'],
        output: { globals: { react: 'R', vue: 'V' } },
      },
    },
  });
  return Buffer.from(result[0].output[0].code);
};

const rows = await Promise.all(
  Object.entries(budgets).map(async ([file, budget]) => {
    const code = await measure(file);
    const gzip = gzipSync(code, { level: 9 }).length;
    const brotli = brotliCompressSync(code, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
    }).length;
    return { file, minified: code.length, gzip, brotli, budget, ok: gzip <= budget };
  }),
);
console.table(rows);
if (rows.some((row) => !row.ok)) process.exitCode = 1;
