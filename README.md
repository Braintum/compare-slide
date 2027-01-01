<img src="https://compare-slide.braintum.com/logo.svg" alt="" width="72" height="72">

# compare-slide

A before/after image slider for any website. Drag, tap, click or use the keyboard to reveal one image over another.

- **Any stack:** plain HTML, React, Vue, or a custom element for Svelte, Angular, Solid and others
- **Any input:** mouse, touch, pen, keyboard and screen readers. Optionally slides on hover
- **Four directions:** horizontal or vertical, normal or reversed
- **Six more modes:** diagonal, circle, blend, toggle, side by side, and three or more images. [Optional modules](docs/modes.md), loaded only if you import them
- **Full screen:** an [optional button](docs/fullscreen.md) that works in every browser
- **Zoom and pan:** look closer at both images at once, by pinch, wheel, buttons or keys. [Optional too](docs/zoom.md)
- **Linked sliders:** move or zoom one and the others follow, with one more [optional module](docs/sync.md)
- **Small:** about 4.9 KiB of JavaScript and 1.5 KiB of CSS (gzip), with no dependencies
- **Safe:** no HTML injection, no network requests, no tracking
- **Typed:** written in strict TypeScript

**[Live demo](https://compare-slide.braintum.com)** · [Examples](https://compare-slide.braintum.com/examples/) · [Documentation](https://compare-slide.braintum.com/docs/)

Found a problem? Please [report it](https://github.com/Braintum/compare-slide/issues).

## Install

```sh
npm install compare-slide
```

### JavaScript

```html
<div id="comparison">
  <img src="before.jpg" alt="Kitchen before the renovation" width="1200" height="800" />
  <img src="after.jpg" alt="Kitchen after the renovation" width="1200" height="800" />
</div>
```

```js
import CompareSlide from 'compare-slide';
import 'compare-slide/style.css';

const comparison = new CompareSlide('#comparison', {
  labels: { enabled: true, before: 'Before', after: 'After' },
});

comparison.on('change', ({ position }) => console.log(position));
```

### React

```jsx
import { CompareSlide } from 'compare-slide/react';
import 'compare-slide/style.css';

<CompareSlide
  before={{ src: 'before.jpg', alt: 'Kitchen before', width: 1200, height: 800 }}
  after={{ src: 'after.jpg', alt: 'Kitchen after', width: 1200, height: 800 }}
/>;
```

### Vue

```vue
<script setup>
import { CompareSlide } from 'compare-slide/vue';
import 'compare-slide/style.css';
</script>

<template>
  <CompareSlide
    :before="{ src: 'before.jpg', alt: 'Kitchen before', width: 1200, height: 800 }"
    :after="{ src: 'after.jpg', alt: 'Kitchen after', width: 1200, height: 800 }"
  />
</template>
```

### Script tag

Copy `style.css` and `compare-slide.global.js` from the package's `dist` folder to your site.

```html
<link rel="stylesheet" href="style.css" />

<div data-compare-slide data-labels>
  <img src="before.jpg" alt="Kitchen before" width="1200" height="800" />
  <img src="after.jpg" alt="Kitchen after" width="1200" height="800" />
</div>

<script src="compare-slide.global.js"></script>
<script>
  CompareSlide.initAll();
</script>
```

## Documentation

- [Frameworks and WordPress](docs/frameworks.md)
- [API: options, methods, events](docs/api.md)
- [Modes: diagonal, circle, blend, toggle, side by side, multi-image](docs/modes.md)
- [Full screen](docs/fullscreen.md)
- [Zoom and pan](docs/zoom.md)
- [Linked sliders](docs/sync.md)
- [Styling](docs/styling.md)
- [Accessibility](docs/accessibility.md)
- [Browser and device support, known limitations](docs/browser-support.md)
- [Writing plugins](docs/plugins.md)
- [Size and performance](docs/performance.md)

## Development

```sh
npm install
npx playwright install chromium firefox webkit
npm run dev     # website: demo, examples and docs
npm run check   # every test and check
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
