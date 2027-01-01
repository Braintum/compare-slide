# Browser and device support

## Supported

| Browser                      | Minimum | Tested                                      |
| ---------------------------- | ------- | ------------------------------------------- |
| Chrome, Edge, Android Chrome | 105     | Chromium 161, desktop and emulated Pixel 7  |
| Firefox                      | 121     | Firefox 162                                 |
| Safari, all iOS browsers     | 16      | WebKit 27.2, desktop and emulated iPhone 14 |

Tests run with Playwright 1.66 (1 January 2027). The minimum versions come from the build target and have **not** been run. Internet Explorer is not supported.

**Not tested yet:** real phones and tablets, pens, Samsung Internet, and in-app browsers such as Instagram's. Emulation covers layout, taps and, in Chromium, real touch scrolling. It does not cover Safari's touch handling on a real iPhone.

## Differences between browsers

| Situation                         | What happens                                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Safari 16.0–16.3, Firefox 121–127 | Clicks and keys move the divider at once, without the glide. Dragging is the same                                                        |
| Safari on macOS                   | Tab may skip the slider unless keyboard navigation is on in system settings. This applies to most controls                               |
| JavaScript off or failed          | Both images show, one above the other. [Static classes](frameworks.md#avoid-layout-shift-in-plain-html) give a still 50/50 split instead |

## Known limitations

- **Vertical sliders with `dragArea: 'container'` block page scrolling** on touch screens when the finger starts on the image. Keep the default `'handle'` for vertical sliders on phones.
- **Scrolling and dragging:** a finger on the handle always drags and never scrolls the page. With `dragArea: 'container'`, a finger elsewhere on a horizontal slider scrolls the page if it starts up or down, and drags if it starts sideways. Once a drag has started, the page stays still until the finger lifts, even if the movement curves.
- **`hover` needs a mouse.** Fingers cannot hover, so on touch screens the slider is dragged as usual. A hovering pen should work too, but has not been tested.
- **Carousels:** inside a horizontally scrolling carousel, dragging the slider will not scroll the carousel.
- **iOS back gesture:** a swipe from the very edge of the screen may go back instead of moving a full-width slider.
- **Modes before the script runs:** server HTML shows the normal 50/50 split until JavaScript starts the [mode](modes.md).
- **Multi-image on small screens:** with many images, handles lie partly on top of each other. The one used last is in front.
- **Full screen** needs browser support for showing any element. Where that is missing or not allowed, the slider fills the browser window instead. Browsers without `popover` (Safari before 17, Chrome before 114, Firefox before 125) cannot lift it out of a container that has a `transform`, so there it only fills that container.
- **Zoom does not load larger files,** so small images look blurry. See [image sizes](zoom.md#good-to-know).
- **Zoomed in on touch screens,** a finger on the image moves the image and does not scroll the page. Keep some space around a slider that fills the screen.
- **Pinching on a Mac trackpad in Safari** uses Safari's own events. This was only tested with simulated ones.
- **Images must be direct children.** `<figure>`, links and videos are not supported as layers.
- **Images of different shapes** are fitted into the frame of the first one. Subjects line up only if both photos were framed the same way.
- **Two copies of the library** on one page do not know about each other's instances.

Found something else? Please open an issue with the browser, version and device, and add it to this page when confirmed.
