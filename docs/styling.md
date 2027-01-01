# Styling

Set CSS variables on the container or any parent:

```css
.my-comparison {
  --compare-divider-width: 4px;
  --compare-handle-color: #f0b45b;
  --compare-handle-radius: 10px;
}
```

| Variable                      | Default                     | Styles                               |
| ----------------------------- | --------------------------- | ------------------------------------ |
| `--compare-divider-width`     | `2px`                       | Line thickness                       |
| `--compare-divider-color`     | `#fff`                      | Line color                           |
| `--compare-handle-size`       | `44px`                      | Handle size. Keep at least 44px      |
| `--compare-handle-color`      | `#fff`                      | Handle background                    |
| `--compare-handle-icon-color` | `#1f2937`                   | Arrows                               |
| `--compare-handle-radius`     | `50%`                       | Handle corners                       |
| `--compare-handle-offset`     | `50%`                       | Where the handle sits along the line |
| `--compare-focus-color`       | `#1d4ed8`                   | Focus ring                           |
| `--compare-duration`          | `0.28s`                     | Glide after a click or key press     |
| `--compare-label-color`       | `#fff`                      | Label text                           |
| `--compare-label-background`  | dark, slightly transparent  | Label background                     |
| `--compare-label-radius`      | `999px`                     | Label corners                        |
| `--compare-label-font`        | `500 13px/1.3 system-ui, …` | Label font                           |

[Side by side](modes.md#side-by-side) adds `--compare-gap`, the space between the images (default `4px`).

[Full screen](fullscreen.md) adds `--compare-fullscreen-background`, the color around the image (default `#000`). Its button uses the label colors, and so do the [zoom](zoom.md) buttons.

The library sets these itself, so change them through [options](api.md#options): `--compare-position`, `--compare-aspect-ratio`, `--compare-object-fit`, `--compare-object-position`.

## Custom handle

Pass an element. It replaces the arrows inside the handle:

```js
const icon = document.createElement('span');
icon.textContent = '⇆';
new CompareSlide('#comparison', { handle: icon });
```

## State attributes

The container carries `data-cs-orientation`, `data-cs-reverse`, `data-cs-disabled` and, during a drag, `data-cs-dragging`. Use them as selectors, and do not change them.

```css
.my-comparison[data-cs-dragging] .compare-slide__label {
  opacity: 0;
}
```
