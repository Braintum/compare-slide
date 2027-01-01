# Full screen

An optional module that adds a button to show the comparison on the whole screen. It works with the normal slider and with every [mode](modes.md).

```js
import CompareSlide from 'compare-slide';
import { fullscreen } from 'compare-slide/plugins/fullscreen';
import 'compare-slide/style.css';
import 'compare-slide/plugins/fullscreen/style.css';

new CompareSlide('#comparison', { plugins: [fullscreen()] });
```

| Option       | Default               | Meaning                                                                                 |
| ------------ | --------------------- | --------------------------------------------------------------------------------------- |
| `corner`     | `'bottom-right'`      | `'top-left'`, `'top-right'`, `'bottom-left'` or `'bottom-right'`                        |
| `enterLabel` | `'Enter full screen'` | Name of the button, as a tooltip and for screen readers                                 |
| `exitLabel`  | `'Exit full screen'`  | Name of the button while full screen is on                                              |
| `onChange`   |                       | Called with `true` or `false` after full screen was entered or left, whatever caused it |

To use your own button, keep the plugin in a variable and call its methods:

```js
const full = fullscreen();
new CompareSlide('#comparison', { plugins: [full] });
myButton.addEventListener('click', () => full.enter());
```

| Method    | Effect                                                                          |
| --------- | ------------------------------------------------------------------------------- |
| `enter()` | Opens it. Browsers only allow real full screen right after a click or key press |
| `exit()`  | Closes it                                                                       |

Hide the built-in button with `.compare-slide__fullscreen { display: none }` if you do not need it, but then offer another way out: touch screens have no Escape key.

Create one `fullscreen()` for each comparison.

## What happens

- The comparison keeps its shape and is centered, so 0 and 100 stay at the edges of the image. `--compare-fullscreen-background` sets the color around it (default `#000`).
- The position does not change.
- Escape, the button or leaving full screen in the browser closes it.
- **Without browser support,** or where full screen is not allowed (some iframes), the slider fills the browser window instead. Escape and the button close it. Focus is not trapped: tabbing on to the page behind closes it too.
- The container has `data-cs-fullscreen` while it is open: `screen` for the browser's full screen, `window` for the replacement.
- `disabled` blocks the slider, not the button. With `keyboard: false` the button cannot be reached with Tab.

Without a build tool, load `plugins/fullscreen/style.css` and `plugins/fullscreen/fullscreen.global.js` from `dist`, and use `CompareSlideFullscreen.fullscreen()`. For React, Vue and the custom element, see [modes](modes.md#react-vue-and-the-custom-element); it works the same way.

In an iframe, the page around it must allow full screen: `<iframe allow="fullscreen">`.
