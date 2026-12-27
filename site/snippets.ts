import { defaults, type CompareSlideOptions } from 'compare-slide';

export type Format = 'html' | 'npm' | 'react' | 'vue' | 'element';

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

export function snippet(format: Format, options: CompareSlideOptions): string {
  const set = changed(options);
  const lines = (indent: string, render: (key: string, value: unknown) => string) =>
    set.map(([key, value]) => `\n${indent}${render(key, value)}`).join('');

  switch (format) {
    case 'html':
      return `<link rel="stylesheet" href="compare-slide/style.css">

<div data-compare-slide${htmlAttributes(set, 'data-')}>
${images}
</div>

<script src="compare-slide/compare-slide.global.js"></script>
<script>CompareSlide.initAll();</script>`;
    case 'npm':
      return `// <div id="comparison"><img …><img …></div>
import CompareSlide from 'compare-slide';
import 'compare-slide/style.css';

new CompareSlide('#comparison'${set.length ? `, {${lines('  ', (key, value) => `${key}: ${js(value)},`)}\n}` : ''});`;
    case 'react':
      return `import { CompareSlide } from 'compare-slide/react';
import 'compare-slide/style.css';

export function Comparison() {
  return (
    <CompareSlide
      before={{ src: 'before.jpg', alt: 'Describe the first image', width: 1200, height: 800 }}
      after={{ src: 'after.jpg', alt: 'Describe the second image', width: 1200, height: 800 }}${lines('      ', (key, value) => `${key}={${js(value)}}`)}
    />
  );
}`;
    case 'vue':
      return `<script setup>
import { CompareSlide } from 'compare-slide/vue';
import 'compare-slide/style.css';
</script>

<template>
  <CompareSlide
    :before="{ src: 'before.jpg', alt: 'Describe the first image', width: 1200, height: 800 }"
    :after="{ src: 'after.jpg', alt: 'Describe the second image', width: 1200, height: 800 }"${lines('    ', (key, value) => `:${kebab(key)}="${escape(js(value))}"`)}
  />
</template>`;
    case 'element':
      return `<!-- Once, in your JavaScript:
import { defineCompareSlideElement } from 'compare-slide/element';
import 'compare-slide/style.css';
defineCompareSlideElement();
-->
<compare-slide${htmlAttributes(set, '')}>
${images}
</compare-slide>`;
  }
}
