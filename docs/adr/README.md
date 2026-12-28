# Decisions

Why things are the way they are. Add a new entry when you change one; do not rewrite history.

1. **Position is physical.** Percent from the left or top, whatever `reverse` or text direction say. Code that syncs or stores positions never has to convert.

2. **The first image sets the frame.** It stays in normal flow, so the browser reserves the height from its `width` and `height` attributes. The second image is laid over it. With `aspectRatio`, both are.

3. **Both images are clipped,** not only the first. Otherwise the second image shows through a transparent first one, which breaks background-removal comparisons.

4. **A native range input, with our own keys.** Phone screen readers adjust a native input directly, which is the most reliable route. Arrow keys are handled by us, because native vertical and right-to-left behavior does not match physical positions. Pointers never reach the input.

5. **The handle stops at the frame edge,** although the line goes all the way. At 0 and 100 the whole handle stays visible and easy to grab. Dragging is scaled slightly so both ends are reachable without leaving the screen.

6. **The size budget is 5 KiB, not 3.** The core includes validation with clear messages, full markup restoration, touch and scroll handling, events and plugins. Cutting to 3 KiB would remove one of these.

7. **ES modules only, plus script-tag files.** No CommonJS build. Current Node versions can `require` ES modules, and two formats risk loading the library twice.

8. **React and Vue components are in version 1.0.** They are thin: all behavior stays in the core.

9. **The custom element uses light DOM.** Images stay in the page for search engines, `srcset` and frameworks, and one stylesheet works everywhere.

10. **`dragArea` defaults to `handle`.** `container` feels better on horizontal sliders, but blocks page scrolling on vertical ones.

11. **TypeScript 6, not 7.** The linter (`typescript-eslint` 8) does not support 7 yet.

12. **A running drag blocks page scrolling.** `touch-action` alone is not enough: on some phones a curved swipe turned into a scroll and cancelled the drag. The handle therefore allows no scrolling, and a `touchmove` listener stops it while a drag runs. The cost is a listener that is not passive, only on the slider itself.

13. **`hover` is off by default.** A divider that moves whenever the mouse crosses it surprises people who only want to scroll past. It sends no drag events and never takes focus. While it is on, a mouse press drags from anywhere, because the divider is already under the pointer.
