import { defaults, type CompareSlideOptions } from 'compare-slide';
import type * as modes from 'compare-slide/plugins/modes';

export type Format = 'html' | 'npm' | 'react' | 'vue' | 'element';
/** Function names in `compare-slide/plugins/modes`. */
export type Mode = keyof typeof modes;
/** Plugins with a module of their own, and the end of its name in a script tag. */
const standalone = { zoom: 'Zoom', fullscreen: 'Fullscreen' };
const own = (name: Extra): name is keyof typeof standalone => name in standalone;
/** Function names of plugins that the playground can add. */
export type Extra = Mode | keyof typeof standalone;

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Only the options that differ from the defaults. */
function changed(options: CompareSlideOptions): [string, unknown][] {
  return Object.entries(options).flatMap(([key, value]): [string, unknown][] => {
    if (key !== 'labels') {
      return value === defaults[key as keyof typeof defaults] ? [] : [[key, value]];
    }
    const labels = Object.entries(value as object).filter(
      ([name, text]) => text !== defaults.labels[name as keyof typeof defaults.labels],
    );
    return labels.length ? [[key, Object.fromEntries(labels)]] : [];
  });
}

const js = (value: unknown): string =>
  value && typeof value === 'object'
    ? `{ ${Object.entries(value)
        .map(([key, item]) => `${key}: ${js(item)}`)
        .join(', ')} }`
    : typeof value === 'string'
      ? `'${value.replace(/[\\']/g, '\\$&')}'`
      : String(value);

function htmlAttributes(options: [string, unknown][], prefix: string): string {
  return options
    .flatMap(([key, value]) => {
      if (key !== 'labels') return [[kebab(key), value]];
      const { enabled, before, after } = value as Record<string, unknown>;
      return [
        ['labels', enabled],
        ['label-before', before],
        ['label-after', after],
      ];
    })
    .filter(([, value]) => value !== undefined)
    .map(
      ([name, value]) => ` ${prefix}${name}${value === true ? '' : `="${escape(String(value))}"`}`,
    )
    .join('');
}

const images = `  <img src="before.jpg" alt="Describe the first image" width="1200" height="800">
  <img src="after.jpg" alt="Describe the second image" width="1200" height="800">`;

export function snippet(
  format: Format,
  options: CompareSlideOptions,
  extras: Extra[] = [],
): string {
  const set = changed(options);
  const lines = (indent: string, render: (key: string, value: unknown) => string) =>
    set.map(([key, value]) => `\n${indent}${render(key, value)}`).join('');

  /** The module each plugin comes from. */
  const modules = extras.map((name) => (own(name) ? name : 'modes'));
  const some = extras.length > 0;
  const list = `[${extras.map((name) => `${name}()`).join(', ')}]`;
  const imports = extras
    .map((name, i) => `\nimport { ${name} } from 'compare-slide/plugins/${modules[i]}';`)
    .join('');
  const css = modules.map((name) => `\nimport 'compare-slide/plugins/${name}/style.css';`).join('');
  const plugins = some ? `const plugins = ${list};\n` : '';

  switch (format) {
    case 'html':
      if (some) {
        return `<link rel="stylesheet" href="compare-slide/style.css">${modules.map((name) => `\n<link rel="stylesheet" href="compare-slide/plugins/${name}/style.css">`).join('')}

<div id="comparison"${htmlAttributes(set, 'data-')}>
${images}
</div>

<script src="compare-slide/compare-slide.global.js"></script>${modules.map((name) => `\n<script src="compare-slide/plugins/${name}/${name}.global.js"></script>`).join('')}
<script>
  new CompareSlide('#comparison', {
    plugins: [${extras.map((name) => `CompareSlide${own(name) ? standalone[name] : 'Modes'}.${name}()`).join(', ')}],
  });
</script>`;
      }
      return `<link rel="stylesheet" href="compare-slide/style.css">

<div data-compare-slide${htmlAttributes(set, 'data-')}>
${images}
</div>

<script src="compare-slide/compare-slide.global.js"></script>
<script>CompareSlide.initAll();</script>`;
    case 'npm':
      return `// <div id="comparison"><img …><img …></div>
import CompareSlide from 'compare-slide';${imports}
import 'compare-slide/style.css';${css}

new CompareSlide('#comparison'${set.length || some ? `, {${lines('  ', (key, value) => `${key}: ${js(value)},`)}${some ? `\n  plugins: ${list},` : ''}\n}` : ''});`;
    case 'react':
      return `import { CompareSlide } from 'compare-slide/react';${imports}
import 'compare-slide/style.css';${css}

${plugins && `${plugins}\n`}export function Comparison() {
  return (
    <CompareSlide
      before={{ src: 'before.jpg', alt: 'Describe the first image', width: 1200, height: 800 }}
      after={{ src: 'after.jpg', alt: 'Describe the second image', width: 1200, height: 800 }}${lines('      ', (key, value) => `${key}={${js(value)}}`)}${some ? '\n      plugins={plugins}' : ''}
    />
  );
}`;
    case 'vue':
      return `<script setup>
import { CompareSlide } from 'compare-slide/vue';${imports}
import 'compare-slide/style.css';${css}
${plugins && `\n${plugins}`}</script>

<template>
  <CompareSlide
    :before="{ src: 'before.jpg', alt: 'Describe the first image', width: 1200, height: 800 }"
    :after="{ src: 'after.jpg', alt: 'Describe the second image', width: 1200, height: 800 }"${lines('    ', (key, value) => `:${kebab(key)}="${escape(js(value))}"`)}${some ? '\n    :plugins="plugins"' : ''}
  />
</template>`;
    case 'element':
      return `<!-- Once, in your JavaScript:
import { defineCompareSlideElement } from 'compare-slide/element';${imports}
import 'compare-slide/style.css';${css}
defineCompareSlideElement();
${some ? `document.querySelector('compare-slide').options = { plugins: ${list} };\n` : ''}-->
<compare-slide${htmlAttributes(set, '')}>
${images}
</compare-slide>`;
  }
}
