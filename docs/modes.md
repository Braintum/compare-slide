# Modes

Other ways to compare, as optional modules. You only load what you import. A comparison can use one mode; without one you get the normal slider.

```js
import CompareSlide from 'compare-slide';
import { circle } from 'compare-slide/plugins/modes';
import 'compare-slide/style.css';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#comparison', { plugins: [circle({ x: 40, y: 60 })] });
```

| Mode                                  | Import from                         | What it does                                           |
| ------------------------------------- | ----------------------------------- | ------------------------------------------------------ |
| [`diagonal({ angle })`](#diagonal)    | `compare-slide/plugins/modes`       | A divider that leans                                   |
| [`circle({ x, y })`](#circle)         | `compare-slide/plugins/modes`       | One image inside a circle that grows                   |
| [`blend()`](#blend)                   | `compare-slide/plugins/modes`       | Fades between the images                               |
| [`toggle({ hold })`](#toggle)         | `compare-slide/plugins/modes`       | One image at a time, with two buttons                  |
| [`sideBySide()`](#side-by-side)       | `compare-slide/plugins/modes`       | Both images whole, next to each other                  |
| [`multiImage(options)`](#multi-image) | `compare-slide/plugins/multi-image` | Three or more images, with a divider between each pair |

Each of the two modules has its own `style.css`. Load it as well as the main stylesheet.

## Diagonal

`angle` is the lean in degrees, from `-60` to `60`. The default is `20`. A positive angle leans the top to the right, or lifts the right end of a vertical slider's line. At 0 and 100 one image fills the whole frame, corners included.

## Circle

`x` and `y` are the center in percent from the left and top. Both default to `50`. The position is the size of the circle: 0 is closed, 100 covers the farthest corner. The first image is inside, or outside with `reverse`. Drag the handle on the edge, or click where the edge should be. With `orientation: 'vertical'` the handle sits below or above the center and the up and down keys work.

## Blend

No options. The handle runs along a track near the edge, which `--compare-handle-offset` moves. At 100 only the first image is visible, at 0 only the second.

## Toggle

Clicking the image or a button shows the other image. The buttons use the texts from `labels`. With `hold: true`, press and hold the image to see the other one; it goes back on release. The buttons still work for people who cannot hold.

The position is 100 or 0. A starting position of 50 or more shows the first image; with `reverse` it is the second.

## Side by side

No options. The images sit in two columns, or two rows with `orientation: 'vertical'`. `--compare-gap` sets the space between them (default `4px`). `aspectRatio` applies to the whole frame. There is nothing to move, so the position has no effect.

## Multi-image

```js
import { multiImage } from 'compare-slide/plugins/multi-image';
import 'compare-slide/plugins/multi-image/style.css';

const years = multiImage({
  names: ['1950', '1985', 'Today'],
  onChange: ({ positions }) => console.log(positions),
});
new CompareSlide('#street', { labels: { enabled: true }, plugins: [years] });

years.setPositions([20, 80]);
```

| Option      | Default       | Meaning                                                                                                                   |
| ----------- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `positions` | evenly spaced | Starting positions, one less than there are images                                                                        |
| `minSize`   | `5`           | Smallest share of the frame each image keeps, in percent. With `0` an image can be closed completely                      |
| `names`     | the alt texts | Names for the labels and for screen readers                                                                               |
| `onChange`  |               | Called with `{ positions, previousPositions, index, source }`. `index` is the divider that moved, or `null` for API calls |

| Method                    | Effect                                                        |
| ------------------------- | ------------------------------------------------------------- |
| `getPositions()`          | Current positions, from left to right or top to bottom        |
| `setPositions(positions)` | Moves all dividers. Values too close together are moved apart |
| `reset()`                 | Back to the starting positions                                |

Dividers stop at their neighbors and never change places. Each has its own slider control, named after the images on both sides. A click moves the nearest one.

The dividers have their own positions, so the normal `position`, `getPosition()`, `setPosition()`, `reset()` and the `change`, `dragstart` and `dragend` events do not apply. Create one `multiImage()` for each comparison.

## Which options work in which mode

| Option                                       | Diagonal, circle, blend | Toggle              | Side by side | Multi-image  |
| -------------------------------------------- | ----------------------- | ------------------- | ------------ | ------------ |
| `orientation`                                | Yes                     | No effect           | Yes          | Yes          |
| `reverse`                                    | Yes                     | Yes                 | Yes          | Yes          |
| `position`                                   | Yes                     | Picks the image     | No effect    | Use its own  |
| `clickToMove`, `keyboard`                    | Yes                     | Yes                 | No effect    | Yes          |
| `keyboardStep`, `handle`                     | Yes                     | No effect           | No effect    | Yes (a copy) |
| `hover`, `dragArea`                          | Yes                     | No effect           | No effect    | No effect    |
| `disabled`                                   | Yes                     | Yes                 | No effect    | Yes          |
| `labels.enabled`                             | Yes                     | Buttons always show | Yes          | Yes          |
| `aspectRatio`, `objectFit`, `objectPosition` | Yes                     | Yes                 | Yes          | Yes          |

## Without a build tool

Each module also comes as a script file, in `dist/plugins/modes` and `dist/plugins/multi-image`:

```html
<link rel="stylesheet" href="style.css" />
<link rel="stylesheet" href="plugins/modes/style.css" />
<script src="compare-slide.global.js"></script>
<script src="plugins/modes/modes.global.js"></script>
<script>
  new CompareSlide('#comparison', { plugins: [CompareSlideModes.circle()] });
</script>
```

The other file, `multi-image.global.js`, provides `CompareSlideMultiImage.multiImage()`. Modes have no HTML attributes.

## React, Vue and the custom element

Pass the mode in `plugins`. It is read once, when the component mounts; to change it, give the component a new `key`.

```jsx
const plugins = [circle()];
<CompareSlide before={before} after={after} plugins={plugins} />;
```

On `<compare-slide>`, set the `options` property: `element.options = { plugins: [circle()] }`.

HTML from a server shows the normal 50/50 split until the script runs.
