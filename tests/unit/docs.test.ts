import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import CompareSlide from '../../src/index';
import { options } from '../../site/content/options';
import { attributes, defaults } from '../../src/core/options';

const read = (path: string) => readFileSync(path, 'utf8');
const missing = (names: string[], text: string) => names.filter((name) => !text.includes(name));
const api = read('docs/api.md');

it('documents every option and attribute with its default', () => {
  const { labels, ...flat } = defaults;
  const names = [...Object.keys(flat), ...Object.keys(labels).map((key) => `labels.${key}`)];
  expect(
    missing(
      names.map((name) => `| \`${name}\``),
      api,
    ),
  ).toEqual([]);
  expect(
    missing(
      Object.keys(attributes).map((name) => `| \`${name}\``),
      api,
    ),
  ).toEqual([]);
  for (const [name, value] of Object.entries({ ...flat, 'labels.before': labels.before })) {
    if (value === null || value === '' || typeof value === 'object') continue;
    const row = api.split('\n').find((line) => line.startsWith(`| \`${name}\``))!;
    expect(row).toContain(typeof value === 'string' ? `\`'${value}'\`` : `\`${String(value)}\``);
  }
});

it('documents every method and event', () => {
  // `private` exists only in TypeScript, so read the public names from the source.
  const source = read('src/core/CompareSlide.ts');
  const methods = [...source.matchAll(/^ {2}(?:static )?(\w+)(?:<.*>)?\(/gm)].map((m) => m[1]!);
  const pub = methods.filter((name) => name !== 'constructor');
  expect(pub).toContain('setPosition');
  expect(pub.every((name) => name in CompareSlide.prototype || name in CompareSlide)).toBe(true);
  expect(
    missing(
      pub.map((name) => `${name}(`),
      api,
    ),
  ).toEqual([]);

  const events = read('src/core/types.ts').match(
    /interface CompareSlideEvents \{([\s\S]*?)\n\}/,
  )![1]!;
  const names = [...events.matchAll(/^ {2}(\w+):/gm)].map((m) => `| \`${m[1]}\``);
  expect(names).toHaveLength(6);
  expect(missing(names, api)).toEqual([]);
});

it('documents every CSS variable and plugin context member', () => {
  const variables = [...new Set(read('src/styles/core.css').match(/--compare-[\w-]+/g))];
  expect(
    missing(
      variables.map((name) => `\`${name}\``),
      read('docs/styling.md'),
    ),
  ).toEqual([]);

  const context = read('src/core/types.ts').match(/interface PluginContext \{([\s\S]*?)\n\}/)![1]!;
  const members = [...context.matchAll(/^ {2}(?:readonly )?(\w+)[(:]/gm)].map((m) => `\`${m[1]}`);
  expect(members.length).toBeGreaterThan(8);
  expect(missing(members, read('docs/plugins.md'))).toEqual([]);
});

it('covers the whole API on the documentation site', () => {
  const { labels, ...flat } = defaults;
  const names = [...Object.keys(flat), ...Object.keys(labels).map((key) => `labels.${key}`)];
  expect(options.map(({ name }) => name).sort()).toEqual(names.sort());
  expect(options.flatMap(({ attribute }) => attribute ?? []).sort()).toEqual(
    Object.keys(attributes).sort(),
  );
  for (const [name, value] of Object.entries(flat)) {
    if (value === null || value === '' || typeof value === 'object') continue;
    const shown = typeof value === 'string' ? `'${value}'` : String(value);
    expect(options.find((option) => option.name === name)!.value).toBe(`<code>${shown}</code>`);
  }

  const page = read('site/docs/index.html');
  const variables = [...new Set(read('src/styles/core.css').match(/--compare-[\w-]+/g))];
  const methods = [
    ...read('src/core/CompareSlide.ts').matchAll(/^ {2}(?:static )?(\w+)(?:<.*>)?\(/gm),
  ]
    .map((m) => m[1]!)
    .filter((name) => name !== 'constructor');
  const context = read('src/core/types.ts').match(/interface PluginContext \{([\s\S]*?)\n\}/)![1]!;
  const members = [...context.matchAll(/^ {2}(?:readonly )?(\w+)[(:]/gm)].map((m) => m[1]!);
  const events = ['ready', 'change', 'dragstart', 'dragend', 'error', 'destroy'];
  expect(missing(variables, page)).toEqual([]);
  expect(missing([...methods, ...members], page)).toEqual([]);
  expect(
    missing(
      events.map((name) => `<code>${name}</code>`),
      page,
    ),
  ).toEqual([]);
});

it('documents every mode with its options, methods and CSS variables', () => {
  const sources = ['modes', 'multi-image'].map((name) => read(`src/plugins/${name}/index.ts`));
  const modes = [...sources[0]!.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]!);
  expect(modes).toHaveLength(5);
  const members = sources.flatMap((source) =>
    [...source.matchAll(/interface \w+(?:Options|Plugin)[^{]*\{([\s\S]*?)\n\}/g)].flatMap((m) =>
      [...m[1]!.matchAll(/^ {2}(\w+)\??[(:]/gm)].map((n) => n[1]!),
    ),
  );
  expect(members).toContain('setPositions');
  const variables = ['modes', 'multi-image'].flatMap(
    (name) => read(`src/plugins/${name}/style.css`).match(/--compare-gap/g) ?? [],
  );
  expect(variables.length).toBeGreaterThan(0);
  const names = [...modes, 'multiImage', ...members, '--compare-gap'];
  for (const page of ['docs/modes.md', 'site/docs/index.html']) {
    expect(missing(names, read(page)), page).toEqual([]);
  }
  expect(read('docs/styling.md')).toContain('--compare-gap');
});

it('documents the sync module and the events of modules', () => {
  const source = read('src/plugins/sync/index.ts');
  const members = [
    ...source.matchAll(/export interface Sync(?:Options|Plugin)[^{]*\{([\s\S]*?)\n\}/g),
  ].flatMap((m) => [...m[1]!.matchAll(/^ {2}(\w+)\??[(:]/gm)].map((n) => `\`${n[1]!}`));
  expect(members).toHaveLength(4);
  expect(missing(members, read('docs/sync.md'))).toEqual([]);
  const page = read('site/docs/index.html');
  expect(missing(members, page.replace(/<code>/g, '`'))).toEqual([]);
  const events = ['zoom', 'multi-image'].map(
    (name) => read(`src/plugins/${name}/index.ts`).match(/compare-slide:[\w-]+/)![0],
  );
  for (const text of [page, read('docs/api.md')]) expect(missing(events, text)).toEqual([]);
});

it('documents the zoom module', () => {
  const source = read('src/plugins/zoom/index.ts');
  const members = [
    ...source.matchAll(/export interface Zoom(?:Options|Plugin|View)[^{]*\{([\s\S]*?)\n\}/g),
  ].flatMap((m) => [...m[1]!.matchAll(/^ {2}(\w+)\??[(:]/gm)].map((n) => n[1]!));
  expect(members).toHaveLength(13);
  for (const page of ['docs/zoom.md', 'site/docs/index.html']) {
    expect(missing(members, read(page)), page).toEqual([]);
  }
});

it('documents the full screen module', () => {
  const source = read('src/plugins/fullscreen/index.ts');
  const members = [
    ...source.matchAll(/export interface Fullscreen(?:Options|Plugin)[^{]*\{([\s\S]*?)\n\}/g),
  ].flatMap((m) => [...m[1]!.matchAll(/^ {2}(\w+)\??[(:]/gm)].map((n) => n[1]!));
  expect(members).toHaveLength(6);
  const names = [...members, '--compare-fullscreen-background'];
  for (const page of ['docs/fullscreen.md', 'site/docs/index.html']) {
    expect(missing(names, read(page)), page).toEqual([]);
  }
  expect(read('docs/styling.md')).toContain('--compare-fullscreen-background');
});
