# Writing plugins

The [modes](modes.md), [full screen](fullscreen.md), [zoom](zoom.md) and [linked sliders](sync.md) are plugins, and you can write your own. A plugin is an object with an `id` and an `install` function:

```ts
import CompareSlide, { type ComparePlugin } from 'compare-slide';

const percentage = (): ComparePlugin => ({
  id: 'percentage',
  install({ viewport, onRender }) {
    const badge = document.createElement('output');
    viewport.append(badge);
    onRender(({ position }) => (badge.textContent = `${Math.round(position)}%`));
    return () => badge.remove();
  },
});

new CompareSlide('#comparison', { plugins: [percentage()] });
```

## Context

| Member                          | Use                                                                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `root`, `viewport`, `layers`    | The container, an overlay of exactly the frame's size, and the images. The overlay ignores pointers                              |
| `getState()`                    | Position, orientation, reverse and disabled                                                                                      |
| `getOptions()`                  | All current options. They can change, so read them again in `onRender`. Do not modify them                                       |
| `setPosition(position, source)` | Move the divider. Pass `'sync'` or `'animation'` as source where it fits, so listeners can avoid feedback loops                  |
| `on(event, handler)`            | Subscribe to [events](api.md#events)                                                                                             |
| `onRender(callback)`            | Runs now and after every render                                                                                                  |
| `schedule(callback)`            | Runs in the next frame, unless the comparison is destroyed first                                                                 |
| `claimMode(id, locate)`         | Turn off the built-in clipping and draw your own. Sets `data-cs-mode`. See below for `locate`                                    |
| `claimGesture(handler)`         | See pointer presses first. Return `true` to keep one, or `'drag'` to keep drags beside the handle and leave clicks to the slider |
| `cancelPress()`                 | End the current press or drag of the divider, for example when a second finger arrives                                           |
| `addCleanup(callback)`          | Runs on destroy                                                                                                                  |

## Drawing your own mode

If your divider is not a straight line, pass `claimMode` a second argument that turns a pointer into a position:

```js
claimMode('corner', (x, y, width, height, dragging) => (100 * (x / width + y / height)) / 2);
```

`x` and `y` are pixels from the top left of the frame. The result must be from 0 to 100. When `dragging` is true, only the change since the press counts, so make sure both ends can be reached without leaving the frame: a finger cannot go past the edge of a phone.

## Rules

- Plugins install in the order given and clean up in reverse. If one fails to install, everything is undone and the constructor throws.
- Ids must be unique. List ids you depend on in `requires`; they must come earlier.
- Set `multiple: true` on the plugin to accept more than two images. `layers` then holds all of them.
- Only one plugin can claim the mode. Several can claim gestures: they are asked in order, but the one with the mode last, and the first to return `true` keeps the press.
- Undo every change you make, either in the function `install` returns or through `addCleanup`.
