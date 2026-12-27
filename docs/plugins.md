# Writing plugins

Version 1.0 ships the plugin interface but no plugins. A plugin is an object with an `id` and an `install` function:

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

| Member                          | Use                                                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `root`, `viewport`, `layers`    | The container, an overlay of exactly the frame's size, and the two images. The overlay ignores pointers         |
| `getState()`                    | Position, orientation, reverse and disabled                                                                     |
| `setPosition(position, source)` | Move the divider. Pass `'sync'` or `'animation'` as source where it fits, so listeners can avoid feedback loops |
| `on(event, handler)`            | Subscribe to [events](api.md#events)                                                                            |
| `onRender(callback)`            | Runs now and after every render                                                                                 |
| `schedule(callback)`            | Runs in the next frame, unless the comparison is destroyed first                                                |
| `claimMode(id)`                 | Turn off the built-in clipping and draw your own. Sets `data-cs-mode`                                           |
| `claimGesture(handler)`         | See pointer presses first. Return `true` to keep one                                                            |
| `addCleanup(callback)`          | Runs on destroy                                                                                                 |

## Rules

- Plugins install in the order given and clean up in reverse. If one fails to install, everything is undone and the constructor throws.
- Ids must be unique. List ids you depend on in `requires`; they must come earlier.
- Only one plugin can claim the mode, and one the gesture.
- Undo every change you make, either in the function `install` returns or through `addCleanup`.
