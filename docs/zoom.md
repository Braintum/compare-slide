# Zoom and pan

An optional module to look closer. All images zoom together while the divider stays where it is, so people compare the same detail on both sides. It works with the normal slider, every [mode](modes.md) and [full screen](fullscreen.md).

```js
import CompareSlide from 'compare-slide';
import { zoom } from 'compare-slide/plugins/zoom';
import 'compare-slide/style.css';
import 'compare-slide/plugins/zoom/style.css';

new CompareSlide('#comparison', { plugins: [zoom()] });
```

## What people can do

| Input                    | Zoom                                            | Move the image, once zoomed in   |
| ------------------------ | ----------------------------------------------- | -------------------------------- |
| Buttons                  | In, out and reset                               |                                  |
| Mouse                    | Ctrl and wheel. With `wheel: true`, wheel alone | Drag the image                   |
| Trackpad                 | Pinch                                           | Drag the image                   |
| Touch                    | Two fingers                                     | One finger, or two while zooming |
| Keyboard, slider focused | <kbd>+</kbd> <kbd>-</kbd> <kbd>0</kbd>          | Arrow keys on one of the buttons |

The handle always moves the divider, and so does a click or tap. While zoomed in, dragging the image moves the image, also with `dragArea: 'container'` or `hover`.

## Options

| Option       | Default          | Meaning                                                                                                           |
| ------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `maxScale`   | `4`              | How far people can zoom in                                                                                        |
| `wheel`      | `false`          | Zoom with the mouse wheel alone. The page then scrolls only when the zoom is at its end. Always on in full screen |
| `corner`     | `'bottom-right'` | `'top-left'`, `'top-right'`, `'bottom-left'` or `'bottom-right'`                                                  |
| `inLabel`    | `'Zoom in'`      | Name of the button, as a tooltip and for screen readers                                                           |
| `outLabel`   | `'Zoom out'`     | The same                                                                                                          |
| `resetLabel` | `'Reset zoom'`   | The same. This button shows only while zoomed in                                                                  |
| `onChange`   |                  | Called with the new view after every change, whatever caused it                                                   |

## Methods

Keep the plugin in a variable to control it yourself:

```js
const closer = zoom({ maxScale: 8 });
new CompareSlide('#comparison', { plugins: [closer] });
closer.setView({ scale: 3, x: 25, y: 60 });
```

| Method          | Effect                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `getView()`     | `{ scale, x, y }`. `x` and `y` are the point of the image in the middle of the frame, in percent |
| `setView(view)` | Changes one or more of them at once. Values out of range move to the nearest valid one           |
| `reset()`       | Shows the whole image                                                                            |

The view does not depend on the size of the slider, so you can store it or give it to another one. To keep several sliders together, use [linked sliders](sync.md). `setView` calls `onChange` only if something changed.

Hide the built-in buttons with `.compare-slide__zoom { display: none }` if you make your own. Create one `zoom()` for each comparison.

## Good to know

- **Use large enough images.** Zooming does not load a bigger file. With `srcset`, browsers choose a file for the size on the page, so give `sizes` a larger value, for example `sizes="200vw"` for twice the detail.
- While zoomed in, a finger on the image moves the image and does not scroll the page.
- A pinch on the image zooms the image, not the page. Outside the image nothing changes.
- `disabled` blocks the buttons and all input. The methods still work.
- `reset()` of the slider does not change the zoom.
- The container has `data-cs-zoom`: `in` while zoomed in, otherwise `out`.
- [Modes you draw yourself](plugins.md#drawing-your-own-mode) must take the zoom into account in their own clipping.

Without a build tool, load `plugins/zoom/style.css` and `plugins/zoom/zoom.global.js` from `dist`, and use `CompareSlideZoom.zoom()`. For React, Vue and the custom element, see [modes](modes.md#react-vue-and-the-custom-element); it works the same way.
