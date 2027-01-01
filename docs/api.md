# API

A comparison is a container with exactly two direct children, each an `<img>` or a `<picture>`. The first is the _before_ image, the second the _after_ image. The first image sets the height of the frame. The [multi-image mode](modes.md#multi-image) accepts more.

Position is always a physical percentage: from the left edge when horizontal, from the top when vertical. `reverse` and right-to-left text do not change that.

## Create

```js
new CompareSlide(target, options);
```

`target` is an element or a selector that matches exactly one element. The constructor throws if the target, images or options are invalid, or if the element already has an instance.

| Static method                | Result                                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CompareSlide.get(element)`  | The instance on that element, or `undefined`                                                                                                                                          |
| `CompareSlide.initAll(root)` | Starts every `[data-compare-slide]` container in `root` (default `document`) and returns the instances. Safe to repeat after adding content. Broken containers are logged and skipped |

## Options

In HTML, use the attribute with a `data-` prefix on a `data-compare-slide` container, or without a prefix on `<compare-slide>`. Options passed in JavaScript win over `data-` attributes. For on/off attributes, an empty value or `true` means on and `false` means off.

| Option           | Attribute         | Default               | Meaning                                                                                                                                             |
| ---------------- | ----------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orientation`    | `orientation`     | `'horizontal'`        | `'horizontal'` or `'vertical'`                                                                                                                      |
| `reverse`        | `reverse`         | `false`               | Show the before image on the right or bottom                                                                                                        |
| `position`       | `position`        | `50`                  | Starting position. Values outside 0–100 are clamped                                                                                                 |
| `disabled`       | `disabled`        | `false`               | Block user input. Methods still work                                                                                                                |
| `clickToMove`    | `click-to-move`   | `true`                | Click or tap an image to move the divider there                                                                                                     |
| `hover`          | `hover`           | `false`               | The divider follows the mouse without a press, and a press drags from anywhere. Touch is unchanged                                                  |
| `keyboard`       | `keyboard`        | `true`                | Allow keyboard control                                                                                                                              |
| `keyboardStep`   | `keyboard-step`   | `1`                   | Points per arrow key. Shift moves ten times as far                                                                                                  |
| `dragArea`       | `drag-area`       | `'handle'`            | `'container'` lets a drag start anywhere. Read [the scrolling note](browser-support.md) first                                                       |
| `aspectRatio`    | `aspect-ratio`    | from the first image  | CSS value such as `'16 / 9'`                                                                                                                        |
| `objectFit`      | `object-fit`      | `'contain'`           | `'contain'`, `'cover'` or `'fill'`                                                                                                                  |
| `objectPosition` | `object-position` | `'center'`            | Any CSS `object-position`                                                                                                                           |
| `labels.enabled` | `labels`          | `false`               | Show labels on the images                                                                                                                           |
| `labels.before`  | `label-before`    | `'Before'`            | Text for the first image, also read by screen readers                                                                                               |
| `labels.after`   | `label-after`     | `'After'`             | Text for the second image, also read by screen readers                                                                                              |
| `sliderLabel`    | `slider-label`    | `'Image comparison'`  | Accessible name. Give each comparison on a page its own                                                                                             |
| `valueText`      |                   | shares of both images | `(position) => string`, read by screen readers                                                                                                      |
| `handle`         |                   | two arrows            | An element to show inside the handle                                                                                                                |
| `plugins`        |                   | `[]`                  | [Modes](modes.md), [full screen](fullscreen.md), [zoom](zoom.md), [linked sliders](sync.md) and your own [plugins](plugins.md). Cannot change later |

Unknown options and invalid values throw a `TypeError`.

## Methods

| Method                          | Effect                                                                        |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `getPosition()`                 | Current position                                                              |
| `setPosition(position, source)` | Move the divider. `source` is optional and defaults to `'api'`                |
| `setOrientation(value)`         | Change orientation                                                            |
| `setReverse(value)`             | Change reverse                                                                |
| `update(options)`               | Change any options except `plugins`. If one value is invalid, nothing changes |
| `reset()`                       | Return to the starting position, orientation and reverse                      |
| `enable()`, `disable()`         | Turn user input on or off                                                     |
| `on(event, handler)`            | Subscribe. Returns a function that unsubscribes                               |
| `off(event, handler)`           | Unsubscribe                                                                   |
| `destroy()`                     | Remove everything the library added and restore the original markup           |

| Property  | Value                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| `element` | The container                                                                  |
| `ready`   | Promise that resolves once both images have loaded or failed. It never rejects |

`ready` waits for lazy images too, so with `loading="lazy"` it may not resolve until the user scrolls near them. The slider itself works right away.

## Events

| Event       | Detail                                   | When                                                                                          |
| ----------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `ready`     | `{ failed }`                             | Both images loaded or failed. `failed` lists the broken ones                                  |
| `change`    | `{ position, previousPosition, source }` | The position changed. `source` is `pointer`, `keyboard`, `api`, `sync` or `animation`         |
| `dragstart` | `{ position }`                           | A drag began                                                                                  |
| `dragend`   | `{ position, cancelled }`                | A drag ended. `cancelled` is true if the browser, a blur, `disable()` or `destroy()` ended it |
| `error`     | `{ error, image }`                       | An image failed to load                                                                       |
| `destroy`   | `{}`                                     | The instance was destroyed                                                                    |

Two optional modules add DOM events of their own, sent from the container: `compare-slide:zoom` with the [view](zoom.md#methods), and `compare-slide:multi-image` with the same detail as its [`onChange`](modes.md#multi-image).

Dragging and hovering emit at most one `change` per animation frame. Clicks, taps and hovering emit `change` without `dragstart`.

Each event is also sent as a bubbling DOM event named `compare-slide:change` and so on, with the same `detail`:

```js
document.addEventListener('compare-slide:change', (event) => {
  console.log(event.target, event.detail.position);
});
```

## Custom element

```js
import { defineCompareSlideElement } from 'compare-slide/element';
defineCompareSlideElement(); // or defineCompareSlideElement('my-comparison')
```

It takes the attributes above without the prefix. It has the properties `position`, `orientation`, `reverse`, `disabled`, `options` (for `valueText`, `handle` and `plugins`; attributes win) and the read-only `instance`, plus `reset()`. It starts once two images are inside and restarts, keeping its position, if they are replaced.

## React and Vue

All options are props. See [frameworks](frameworks.md).
