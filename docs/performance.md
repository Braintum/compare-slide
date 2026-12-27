# Size and performance

Measured on 27 December 2026 with version 1.0.0-rc.0. Repeat with `npm run build`, then `npm run size` and `npm run bench`.

## Size

Each entry bundled and minified on its own, in bytes. React and Vue themselves are not counted.

| Entry                   | gzip  | brotli | Budget (gzip) |
| ----------------------- | ----- | ------ | ------------- |
| `compare-slide`         | 4,781 | 4,273  | 5,120         |
| `compare-slide/element` | 5,271 | 4,724  | 6,144         |
| `compare-slide/react`   | 5,429 | 4,892  | 6,144         |
| `compare-slide/vue`     | 5,449 | 4,892  | 6,144         |
| `style.css`             | 1,558 | 1,347  | 2,048         |

The original target was 3 KiB for the core and 5 KiB with CSS. We missed it on purpose; see [decision 6](adr/README.md).

## Speed

All sliders on the page moving at once for 240 frames:

| Instances | Median frame | 95th percentile | Script time per frame |
| --------- | ------------ | --------------- | --------------------- |
| 1         | 16.7 ms      | 16.8 ms         | 0.1 ms                |
| 10        | 16.7 ms      | 16.8 ms         | 0.2 ms                |
| 50        | 16.7 ms      | 16.7 ms         | 0.3 ms                |

That is a steady 60 frames per second in headless Chromium 161 on an Apple M1, with blank images. Large photos on a phone will cost more; this has not been measured.

Memory stayed flat (5 KiB growth) over 6,000 create and destroy cycles.
