# Frameworks and WordPress

Import `compare-slide/style.css` once in every setup.

| Setup                    | Use                                     | Tested automatically                |
| ------------------------ | --------------------------------------- | ----------------------------------- |
| Plain JavaScript or HTML | `compare-slide` or the script-tag files | Yes                                 |
| React 18 and later       | `compare-slide/react`                   | Yes, with React 19                  |
| Vue 3.4 and later        | `compare-slide/vue`                     | Yes, with Vue 3.5                   |
| Svelte 5                 | `compare-slide/element`                 | Yes                                 |
| Next.js, Nuxt            | the React or Vue component              | Server rendering only, no full app  |
| Angular, Solid, others   | `compare-slide/element`                 | No, the examples below are untested |

## React

```jsx
import { useRef, useState } from 'react';
import { CompareSlide } from 'compare-slide/react';
import 'compare-slide/style.css';

function Comparison() {
  const [position, setPosition] = useState(50);
  const slider = useRef(null);

  return (
    <CompareSlide
      ref={slider}
      before={{ src: 'before.jpg', alt: 'Before', width: 1200, height: 800 }}
      after={{ src: 'after.jpg', alt: 'After', width: 1200, height: 800 }}
      position={position}
      onChange={(detail) => setPosition(detail.position)}
    />
  );
}
```

- Events are `onChange`, `onReady`, `onDragStart`, `onDragEnd` and `onError`. Each receives the event detail.
- `ref` gives you the instance with [all methods](api.md#methods).
- Other props such as `className`, `style` and `id` go to the container.
- `position` moves the divider whenever the prop changes. You can leave it out and let the slider keep its own state.
- `plugins` is read once, when the component mounts.

For `<picture>` or `next/image`, pass two children instead of `before` and `after`. Each must render an `<img>` or `<picture>` as its outermost element:

```jsx
<CompareSlide>
  <Image src={before} alt="Before" />
  <Image src={after} alt="After" />
</CompareSlide>
```

The component is marked `'use client'`, so you can use it in a Next.js server component. Event handlers need a client component, as usual.

## Vue

```vue
<script setup>
import { ref } from 'vue';
import { CompareSlide } from 'compare-slide/vue';
import 'compare-slide/style.css';

const position = ref(50);
const slider = ref(null); // slider.value.instance has all methods
</script>

<template>
  <CompareSlide
    ref="slider"
    v-model:position="position"
    :before="{ src: 'before.jpg', alt: 'Before', width: 1200, height: 800 }"
    :after="{ src: 'after.jpg', alt: 'After', width: 1200, height: 800 }"
    @dragend="(detail) => console.log(detail.position)"
  />
</template>
```

Events are `change`, `ready`, `dragstart`, `dragend` and `error`. Use the default slot with two elements for `<picture>`. For TypeScript, type the ref as `CompareSlideExposed`.

## Svelte

```svelte
<script>
  import { defineCompareSlideElement } from 'compare-slide/element';
  import 'compare-slide/style.css';

  defineCompareSlideElement();
  let position = $state(50);
  // Spread, because Svelte warns about a colon in a written-out attribute name.
  const events = { 'oncompare-slide:change': (e) => (position = e.detail.position) };
</script>

<compare-slide {position} {...events}>
  <img src="before.jpg" alt="Before" width="1200" height="800" />
  <img src="after.jpg" alt="After" width="1200" height="800" />
</compare-slide>
```

## Angular (untested)

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { defineCompareSlideElement } from 'compare-slide/element';

defineCompareSlideElement();

@Component({
  selector: 'app-comparison',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <compare-slide [position]="50" labels>
      <img src="before.jpg" alt="Before" width="1200" height="800" />
      <img src="after.jpg" alt="After" width="1200" height="800" />
    </compare-slide>
  `,
})
export class ComparisonComponent {}
```

Add `compare-slide/style.css` to `styles` in `angular.json`. To listen for changes, call `addEventListener('compare-slide:change', …)` on the element.

## Solid and others (untested)

Call `defineCompareSlideElement()` once and use `<compare-slide>` like any HTML element, or create the core class when your component mounts and call `destroy()` when it unmounts.

## Avoid layout shift in plain HTML

The library adds its classes when it starts. Until then the two images are stacked, so the page can move. To prevent that, write the classes yourself. The comparison then shows as a still 50/50 split before the script runs, or if it never does:

```html
<div class="compare-slide" data-compare-slide>
  <img class="compare-slide__before" src="before.jpg" alt="Before" width="1200" height="800" />
  <img class="compare-slide__after" src="after.jpg" alt="After" width="1200" height="800" />
</div>
```

The React and Vue components do this for you, including on the server.

## WordPress (untested)

There is no WordPress plugin. Copy the two files from `dist` into your theme and load them:

```php
add_action( 'wp_enqueue_scripts', function () {
	$base = get_theme_file_uri( 'compare-slide' );
	wp_enqueue_style( 'compare-slide', "$base/style.css", array(), '1.4.0' );
	wp_enqueue_script( 'compare-slide', "$base/compare-slide.global.js", array(), '1.4.0', true );
	wp_add_inline_script( 'compare-slide', 'CompareSlide.initAll();' );
} );
```

Then use the `data-compare-slide` markup in a Custom HTML block. Image blocks do not work inside it, because WordPress wraps each image in a `<figure>`.
