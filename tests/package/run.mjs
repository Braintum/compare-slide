// Packs the library, installs the tarball in an empty project and uses it like a customer would.
import { execFile } from 'node:child_process';
import { access, cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { build } from 'vite';

const exec = promisify(execFile);
const run = async (command, args, cwd) => {
  try {
    return (await exec(command, args, { cwd })).stdout;
  } catch (error) {
    throw new Error(`${command} ${args.join(' ')}\n${error.stdout}${error.stderr}`, {
      cause: error,
    });
  }
};
const root = process.cwd();
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const dir = await mkdtemp(join(tmpdir(), 'compare-slide-'));
const check = async (name, test) => {
  await test();
  console.log(`ok  ${name}`);
};
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

try {
  assert(!pkg.dependencies, 'The package must have no runtime dependencies');
  const [{ filename, files }] = JSON.parse(
    await run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', dir], root),
  );
  const names = files.map((file) => file.path);
  assert(
    !names.some((name) => /^(src|tests|site|docs)\//.test(name)),
    'Unexpected files in tarball',
  );
  for (const file of ['LICENSE', 'README.md', 'dist/style.css']) {
    assert(names.includes(file), `${file} is missing from the tarball`);
  }

  await writeFile(join(dir, 'package.json'), '{"type":"module","private":true}');
  const dev = (name) => `${name}@${pkg.devDependencies[name]}`;
  const peers = ['react', 'react-dom', 'vue', 'typescript', '@types/react', '@types/react-dom'];
  await run(
    'npm',
    ['i', '--prefer-offline', '--no-audit', '--no-fund', join(dir, filename), ...peers.map(dev)],
    dir,
  );

  await writeFile(
    join(dir, 'ssr.mjs'),
    `import assert from 'node:assert';
import CompareSlide, { CompareSlide as Named, defaults } from 'compare-slide';
import { defineCompareSlideElement } from 'compare-slide/element';
import { CompareSlide as ReactSlide } from 'compare-slide/react';
import { CompareSlide as VueSlide } from 'compare-slide/vue';
import * as modes from 'compare-slide/plugins/modes';
import { multiImage } from 'compare-slide/plugins/multi-image';
import { fullscreen } from 'compare-slide/plugins/fullscreen';
import { zoom } from 'compare-slide/plugins/zoom';
import { sync } from 'compare-slide/plugins/sync';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createSSRApp, h } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
assert.equal(typeof window, 'undefined');
assert.equal(CompareSlide, Named);
assert.equal(defaults.position, 50);
for (const plugin of [...Object.values(modes), multiImage, fullscreen, zoom, sync]) assert(plugin().id);
defineCompareSlideElement();
const props = { before: { src: 'a.jpg', alt: 'A' }, after: { src: 'b.jpg', alt: 'B' }, position: 30, reverse: true };
for (const html of [
  renderToString(createElement(ReactSlide, props)),
  await renderVue(createSSRApp({ render: () => h(VueSlide, props) })),
]) {
  for (const part of ['compare-slide__before', 'compare-slide__after', '--compare-position:30%', 'data-cs-reverse', 'a.jpg'])
    assert(html.includes(part), part + ' missing in ' + html);
}
`,
  );
  await writeFile(
    join(dir, 'types.tsx'),
    `import CompareSlide, { type ChangeDetail, type ComparePlugin } from 'compare-slide';
import { defineCompareSlideElement, type CompareSlideElement } from 'compare-slide/element';
import { CompareSlide as ReactSlide } from 'compare-slide/react';
import { CompareSlide as VueSlide } from 'compare-slide/vue';
import { diagonal, type DiagonalOptions } from 'compare-slide/plugins/modes';
import { multiImage, type MultiImageChange } from 'compare-slide/plugins/multi-image';
import 'compare-slide/style.css';
import 'compare-slide/plugins/modes/style.css';
import 'compare-slide/plugins/multi-image/style.css';
import { fullscreen, type FullscreenOptions } from 'compare-slide/plugins/fullscreen';
import 'compare-slide/plugins/fullscreen/style.css';
const full: FullscreenOptions = { corner: 'top-left' };
export const screen = fullscreen(full);
import { zoom, type ZoomView } from 'compare-slide/plugins/zoom';
import 'compare-slide/plugins/zoom/style.css';
import { sync, type SyncPlugin } from 'compare-slide/plugins/sync';
export const linked: SyncPlugin = sync({ zoom: false });
export const closer = zoom({ maxScale: 5, onChange: (view: ZoomView) => view.scale });
const lean: DiagonalOptions = { angle: 10 };
export const more = [diagonal(lean), multiImage({ onChange: (d: MultiImageChange) => d.positions })];
const plugin: ComparePlugin = { id: 'x', install: ({ onRender }) => onRender((s) => s.position.toFixed()) };
const c = new CompareSlide('#x', { orientation: 'vertical', plugins: [plugin] });
c.on('change', (d: ChangeDetail) => d.position);
// @ts-expect-error unknown orientation
c.setOrientation('diagonal');
defineCompareSlideElement();
const el: CompareSlideElement = document.createElement('compare-slide');
el.position = 3;
export const jsx = <ReactSlide before={{ src: 'a' }} onChange={(d) => d.source} />;
export const vue = VueSlide;
`,
  );
  const tsc = (...options) =>
    run(
      join(dir, 'node_modules/.bin/tsc'),
      [
        '--noEmit',
        '--strict',
        '--skipLibCheck',
        '--jsx',
        'react-jsx',
        '--target',
        'es2022',
        ...options,
        'types.tsx',
      ],
      dir,
    );

  await writeFile(join(dir, 'core.js'), `import C from 'compare-slide'; globalThis.x = C;`);
  await cp(join(dir, 'node_modules/compare-slide/dist'), join(dir, 'cdn'), { recursive: true });
  const images = ['red', 'blue']
    .map(
      (fill) =>
        `<img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='40'%3E%3Crect width='60' height='40' fill='${fill}'/%3E%3C/svg%3E">`,
    )
    .join('');
  await writeFile(
    join(dir, 'cdn.html'),
    `<!doctype html><link rel="stylesheet" href="cdn/style.css">
<div data-compare-slide data-position="20">${images}</div><compare-slide position="40">${images}</compare-slide><div id="circle">${images}</div>
<script src="cdn/compare-slide.global.js"></script><script src="cdn/compare-slide-element.global.js"></script>
<script src="cdn/plugins/modes/modes.global.js"></script><script src="cdn/plugins/multi-image/multi-image.global.js"></script><script src="cdn/plugins/fullscreen/fullscreen.global.js"></script><script src="cdn/plugins/zoom/zoom.global.js"></script><script src="cdn/plugins/sync/sync.global.js"></script>
<script>CompareSlide.initAll();
new CompareSlide('#circle', { position: 60, plugins: [CompareSlideModes.circle(), CompareSlideFullscreen.fullscreen(), CompareSlideZoom.zoom(), CompareSlideSync.sync()] });
CompareSlideMultiImage.multiImage();</script>`,
  );

  await Promise.all([
    check('server rendering in Node, without a DOM', () => run('node', ['ssr.mjs'], dir)),
    check('types with bundler resolution', () =>
      tsc('--module', 'esnext', '--moduleResolution', 'bundler'),
    ),
    check('types with Node resolution', () =>
      tsc('--module', 'nodenext', '--moduleResolution', 'nodenext'),
    ),
    check('imports inside the type files point to real files', async () => {
      const dist = join(dir, 'node_modules/compare-slide/dist');
      const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.d.ts'));
      for (const file of files) {
        const text = await readFile(join(dist, file), 'utf8');
        for (const [, path] of text.matchAll(/(?:from\s+|import\()['"](\.[^'"]*)['"]/g)) {
          assert(path.endsWith('.js'), `${file} imports ${path} without an extension`);
          await access(join(dist, dirname(file), path.replace(/\.js$/, '.d.ts')));
        }
      }
    }),
    check('importing the core leaves out everything optional', async () => {
      const [result] = await build({
        root: dir,
        configFile: false,
        logLevel: 'error',
        build: {
          write: false,
          lib: { entry: join(dir, 'core.js'), formats: ['es'], fileName: 'x' },
        },
      });
      assert(
        !/customElements|useState|defineComponent|multi-image|side-by-side|requestFullscreen|cs-zoom/.test(
          result.output[0].code,
        ),
        'Not tree-shaken',
      );
    }),
    check('script tags in a plain HTML page', async () => {
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage();
        await page.goto(`file://${join(dir, 'cdn.html')}`);
        const values = await page
          .getByRole('slider')
          .evaluateAll((inputs) => inputs.map((input) => input.value));
        assert(values.join() === '20,40,60', `Got ${values}`);
      } finally {
        await browser.close();
      }
    }),
  ]);
} finally {
  await rm(dir, { recursive: true, force: true });
}
