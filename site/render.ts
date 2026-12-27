import type { Plugin } from 'vite';
import { categories, examples, type Example } from './content/examples';
import { options } from './content/options';
import { fillScenes } from './content/scenes';
import { tokens, type Lang } from './highlight';

const origin = 'https://compare-slide.braintum.com';
const repository = 'https://github.com/Braintum/compare-slide';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function codeBlock(code: string, lang: Lang, label = 'Code'): string {
  const body = tokens(code.trim(), lang)
    .map(([kind, text]) => (kind ? `<i class="t-${kind}">${escape(text)}</i>` : escape(text)))
    .join('');
  return `<div class="code"><button type="button" class="copy" data-copy>Copy</button><pre tabindex="0" role="group" aria-label="${label}"><code>${body}</code></pre></div>`;
}

function renderExample(example: Example): string {
  const { id, title, text, html, css, js } = example;
  const markup = fillScenes(html.trim());
  const blocks = [
    codeBlock(markup, 'html', `${title}: HTML`),
    css && codeBlock(css, 'css', `${title}: CSS`),
    js && codeBlock(js, 'js', `${title}: JavaScript`),
  ].filter(Boolean);
  // The page runs exactly the code it shows.
  return `<article class="example" id="example-${id}">
<div class="stage">${markup}</div>
<h3>${title}</h3>
<p>${text}</p>
<details><summary>Show code</summary>${blocks.join('')}</details>
${css ? `<style>${css}</style>` : ''}
${js ? `<script type="module">${js}</script>` : ''}
</article>`;
}

function find(id: string): Example {
  const example = examples.find((item) => item.id === id);
  if (!example) throw new Error(`Unknown example: ${id}`);
  return example;
}

const allExamples = () =>
  Object.entries(categories)
    .map(
      ([key, { title, text }]) =>
        `<section class="wrap group" id="${key}"><h2>${title}</h2><p class="lead">${text}</p><div class="examples">${examples
          .filter((example) => example.category === key)
          .map(renderExample)
          .join('')}</div></section>`,
    )
    .join('');

const renderOptions = () =>
  options
    .map(({ name, type, value, attribute, text, choices, scene = 'room', spoken }) => {
      const preview = choices
        ? `<div class="option-preview"><div data-compare-slide data-slider-label="Preview of ${name}">${fillScenes(`{{${scene}}}`)}</div>
<div class="choices" role="group" aria-label="Values for ${name}">${choices
            .map(
              ([label, set], i) =>
                `<button type="button" aria-pressed="${i === 0}" data-set="${escape(JSON.stringify(set))}">${escape(label)}</button>`,
            )
            .join(
              '',
            )}</div>${spoken ? '<p class="spoken">Screen readers hear: <output></output></p>' : ''}</div>`
        : '';
      return `<section class="option" id="option-${name.replace('.', '-')}" data-option="${name}"><div><h3><code>${name}</code></h3><p>${text}</p><dl><div><dt>Type</dt><dd><code>${escape(type)}</code></dd></div><div><dt>Default</dt><dd>${value}</dd></div><div><dt>Attribute</dt><dd>${attribute ? `<code>data-${attribute}</code>` : 'JavaScript only'}</dd></div></dl></div>${preview}</section>`;
    })
    .join('');

const head = (path: string) => `<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" href="/logo.svg" type="image/svg+xml" />
<link rel="canonical" href="${origin}${path}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${origin}${path}" />
<meta property="og:image" content="${origin}/og.png" />
<meta name="twitter:card" content="summary_large_image" />`;

const header = (path: string) => {
  const link = (href: string, text: string) =>
    `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${text}</a>`;
  return `<a class="skip" href="#content">Skip to content</a>
<header class="top"><a class="brand" href="/"><img src="/logo.svg" alt="" width="30" height="30" />compare-slide</a>
<nav aria-label="Main">${link('/docs/', 'Docs')}${link('/examples/', 'Examples')}<a class="wide" href="/#playground">Playground</a><a href="${repository}">GitHub</a></nav></header>`;
};

const footer = `<footer class="bottom"><div class="wrap"><a class="brand" href="/"><img src="/logo.svg" alt="" width="30" height="30" />compare-slide</a>
<nav aria-label="Footer"><a href="/docs/">Docs</a><a href="/examples/">Examples</a><a href="${repository}">GitHub</a><a href="${repository}/issues">Report a problem</a><a href="${repository}/blob/main/CHANGELOG.md">Changelog</a></nav>
<p>MIT licensed. Made by <a href="https://braintum.com">Braintum</a>.</p></div></footer>`;

/** Fills the `<!-- @name -->` and `<!--code lang … -->` placeholders in the pages. */
export const render = (): Plugin => ({
  name: 'compare-slide-site',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const page = path.replace(/index\.html$/, '');
      return fillScenes(
        html
          .replace(/<!--code (\w+)\n([\s\S]*?)-->/g, (_, lang: Lang, code: string) =>
            // Keep braces away from the scene filler, which runs last.
            codeBlock(code, lang).replace(/\{\{/g, '{&#123;'),
          )
          .replace(/<!-- @example ([\w-]+) -->/g, (_, id: string) => renderExample(find(id)))
          .replace('<!-- @examples -->', allExamples)
          .replace('<!-- @options -->', renderOptions)
          .replace('<!-- @head -->', () => head(page))
          .replace('<!-- @header -->', () => header(page))
          .replace('<!-- @footer -->', () => footer),
        false,
      );
    },
  },
});
