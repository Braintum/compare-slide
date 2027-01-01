# Linked sliders

An optional module that moves several sliders together: drag, click or zoom one, and the others follow. It has no stylesheet.

```js
import CompareSlide from 'compare-slide';
import { sync } from 'compare-slide/plugins/sync';
import 'compare-slide/style.css';

const group = sync();
new CompareSlide('#kitchen', { plugins: [group] });
new CompareSlide('#garden', { plugins: [group] });
```

Give the **same** `sync()` to every slider that should move together. This is different from the other modules, where each slider needs its own. For a second, separate group, call `sync()` again.

## With zoom

[Zoom and pan](zoom.md) is linked too, for the sliders that have it. Each still needs its own `zoom()`:

```js
const group = sync();
new CompareSlide('#kitchen', { plugins: [zoom(), group] });
new CompareSlide('#garden', { plugins: [zoom(), group] });
```

## Options and methods

| Option     | Default | Meaning                                      |
| ---------- | ------- | -------------------------------------------- |
| `position` | `true`  | Link the dividers                            |
| `zoom`     | `true`  | Link zoom and pan, for sliders with `zoom()` |

| Method      | Effect                                            |
| ----------- | ------------------------------------------------- |
| `disable()` | Lets every slider move on its own                 |
| `enable()`  | Links them again. They line up at the next change |

## What happens

- **Joining and leaving:** the first slider sets the position and zoom, and later ones take them over right after they are created. A destroyed slider leaves the group.
- **Events:** the sliders that follow send `change` with the source `sync`.
- **Direction:** the position is always percent from the left or top. Sliders with different `orientation` can be linked, and `reverse` does not turn the movement around.
- **Modes:** different [modes](modes.md) can be linked. [Multi-image](modes.md#multi-image) sliders are linked only to each other, and only with the same number of images.
- **Disabled:** a slider with `disabled` still follows, but nobody can move it.
- **Limits:** if a slider cannot zoom in as far as another, it stops at its own `maxScale`.

Without a build tool, load `plugins/sync/sync.global.js` from `dist` and use `CompareSlideSync.sync()`.

In React and Vue, create the group outside the component, so that all sliders and every render get the same one:

```jsx
const plugins = [sync()];

export const Pair = () => (
  <>
    <CompareSlide before={a} after={b} plugins={plugins} />
    <CompareSlide before={c} after={d} plugins={plugins} />
  </>
);
```
