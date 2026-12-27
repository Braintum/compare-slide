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
