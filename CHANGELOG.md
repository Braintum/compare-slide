# Changelog

Format: [Keep a Changelog](https://keepachangelog.com). Versions follow [SemVer](https://semver.org).

## 1.4.0 (2027-01-01)

- New optional module `compare-slide/plugins/sync`: links sliders, so that they move and zoom together
- Zoom and multi-image also report changes as DOM events: `compare-slide:zoom` and `compare-slide:multi-image`

## 1.3.0 (2027-01-01)

- New optional module `compare-slide/plugins/zoom`: zoom and pan all images together while the divider stays in place. Works with every mode and in full screen
- Plugins: several plugins can use `claimGesture`, which can now also return `'drag'`. New `cancelPress()`

## 1.2.0 (2027-01-01)

- New optional module `compare-slide/plugins/fullscreen`: a button that shows the comparison on the whole screen. Works with every mode
- Removed `spread` from `compare-slide/plugins/multi-image`. It was an undocumented helper, exported by mistake

## 1.1.0 (2027-01-01)

- New optional module `compare-slide/plugins/modes`: diagonal, circle, blend, toggle and side by side
- New optional module `compare-slide/plugins/multi-image`: three or more images with a divider between each pair
- Plugins: `getOptions()`, a pointer function for `claimMode`, and `multiple` to accept more than two images
- Vue: images made with `v-for` in the default slot are now recognized

## 1.0.0 (2026-12-28)

First stable release. The code is the same as in 1.0.0-rc.1.

## 1.0.0-rc.1 (2026-12-28)

- New option `hover` (`data-hover`): the divider follows the mouse without a press

## 1.0.0-rc.0 (2026-12-28)

First release candidate.

- Before/after slider, horizontal and vertical, with reverse
- Mouse, touch, pen and keyboard input. A drag keeps going when the finger moves in a curve
- Labels, custom handle and CSS variables
- `<picture>`, `srcset` and transparent images
- React and Vue components, `<compare-slide>` custom element, script-tag files
- Server rendering without layout shift
- Plugin interface
