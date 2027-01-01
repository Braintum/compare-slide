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

14. **Modes are plugins in two modules.** The five two-image modes are a few lines each and share a module; tree shaking removes the unused ones. Multi-image has its own input handling and is larger, so it is separate. They import the pure maths from the core, never its classes.

15. **A mode may translate pointer positions.** `claimMode` takes an optional `locate` function, so slanted and round dividers reuse the core's dragging, touch and keyboard code. It is told whether a drag is running, because a click should land exactly under the pointer while a drag must reach both ends without leaving the frame.

16. **Multi-image keeps its own positions.** Mapping several dividers to the single `position` would make `change` events and `v-model` mean something different in one mode. The plugin has its own methods and callback instead.

17. **Full screen falls back to filling the window.** Hiding the button where the browser cannot do it would take it away from many phones, where it helps most. The fallback uses `popover`, because a fixed position alone breaks inside transformed or clipped containers. It does not trap focus; leaving it with Tab closes it.

18. **Zoom moves the images, not the clips.** A clip belongs to its image and would move with it. Wrapping the images to clip from outside would break frameworks that own the markup. So the zoom styles calculate, for each mode, where the divider lies inside the zoomed image. A mode added later needs its own rule there.

19. **Several plugins may see a press.** Toggle and multi-image already claimed gestures, so zoom could not work with them. The plugin that draws the mode is asked last, which makes the order in `plugins` irrelevant. `'drag'` exists because a press can still turn out to be a click.

20. **The wheel does not zoom by default.** People scroll past a slider more often than they zoom into it. A pinch and Ctrl with the wheel always work, and so does the wheel in full screen, where nothing can scroll.

21. **Linked sliders share one plugin object.** A function that links finished sliders would also have to be told about their zoom, and about every slider that is added or destroyed later. As a plugin, each slider joins and leaves by itself. Zoom and multi-image report changes as DOM events, because their `onChange` belongs to the page.
