// Measures size against other libraries, and drag performance and memory with many instances.
// Run `npm run build` first. Takes under a minute.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { build } from 'vite';

const exec = promisify(execFile);
const dir = await mkdtemp(join(tmpdir(), 'compare-slide-bench-'));

async function sizes() {
  const rivals = {
    'img-comparison-slider': '8.0.7',
    'image-compare-viewer': '1.6.2',
    beerslider: '1.0.3',
    'react-compare-slider': '4.0.0',
  };
  await writeFile(join(dir, 'package.json'), '{"type":"module","private":true}');
  const specs = Object.entries(rivals).map(([name, version]) => `${name}@${version}`);
  await exec(
    'npm',
    [
      'i',
      '--ignore-scripts',
      '--legacy-peer-deps',
      '--prefer-offline',
      '--no-audit',
      '--no-fund',
      ...specs,
    ],
    { cwd: dir },
  );
  const entries = { ...Object.fromEntries(specs.map((s, i) => [s, Object.keys(rivals)[i]])) };
  entries['compare-slide (this build)'] = join(process.cwd(), 'dist/index.js');
  entries['compare-slide/react (this build)'] = join(process.cwd(), 'dist/react/index.js');
  return Promise.all(
    Object.entries(entries).map(async ([name, target], i) => {
      const entry = join(dir, `entry-${i}.js`);
      await writeFile(entry, `import * as x from ${JSON.stringify(target)}; globalThis.x = x;`);
      const [result] = await build({
        root: dir,
        configFile: false,
        logLevel: 'error',
        define: { 'process.env.NODE_ENV': '"production"' },
        build: {
          write: false,
          minify: true,
          lib: { entry, formats: ['iife'], name: 'x', fileName: 'x' },
          rolldownOptions: { external: [/^react(-dom)?(\/|$)/], output: { globals: () => 'R' } },
        },
      });
      return { name, 'js gzip': gzipSync(result.output[0].code, { level: 9 }).length };
    }),
  );
}

async function performance() {
  const browser = await chromium.launch({
    args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addStyleTag({ content: await readFile('dist/style.css', 'utf8') });
  await page.addScriptTag({ content: await readFile('dist/compare-slide.global.js', 'utf8') });
  const rows = [];
  for (const count of [1, 10, 50]) {
    rows.push(
      await page.evaluate(async (count) => {
        const canvas = Object.assign(document.createElement('canvas'), {
          width: 1600,
          height: 1000,
        });
        const src = canvas.toDataURL();
        document.body.innerHTML =
          `<div style="width:400px"><img src="${src}"><img src="${src}"></div>`.repeat(count);
        const all = [...document.body.children].map((el) => new window.CompareSlide(el));
        await Promise.all(all.map((c) => c.ready));
        const frames = [];
        let work = 0;
        let last = await new Promise(requestAnimationFrame);
        for (let i = 0; i < 240; i++) {
          const before = window.performance.now();
          for (const c of all) c.setPosition((i * 7) % 100);
          work += window.performance.now() - before;
          const now = await new Promise(requestAnimationFrame);
          frames.push(now - last);
          last = now;
        }
        frames.sort((a, b) => a - b);
        all.forEach((c) => c.destroy());
        return {
          instances: `${count}, all moving`,
          'median frame ms': +frames[120].toFixed(1),
          'p95 frame ms': +frames[228].toFixed(1),
          'script ms per frame': +(work / 240).toFixed(3),
        };
      }, count),
    );
  }
  const heap = await page.evaluate(async () => {
    const cycle = async (times) => {
      for (let i = 0; i < times; i++) {
        document.body.innerHTML = '<div><img><img></div>';
        new window.CompareSlide(document.body.firstElementChild).destroy();
        // Let pending promises and removed nodes go, as on a real page.
        if (i % 50 === 0) await new Promise((done) => setTimeout(done));
      }
      await new Promise((done) => setTimeout(done, 100));
      window.gc();
      return window.performance.memory.usedJSHeapSize;
    };
    const start = await cycle(500);
    return {
      'heap growth after 1000 create/destroy cycles, KiB': Math.round(
        ((await cycle(1000)) - start) / 1024,
      ),
      'and after 5000 more': Math.round(((await cycle(5000)) - start) / 1024),
    };
  });
  const version = browser.version();
  await browser.close();
  return { rows, heap, version };
}

try {
  console.table(await sizes());
  const { rows, heap, version } = await performance();
  console.table(rows);
  console.log(
    heap,
    `Chromium ${version}, headless, ${cpus()[0].model}, ${new Date().toISOString().slice(0, 10)}`,
  );
} finally {
  await rm(dir, { recursive: true, force: true });
}
