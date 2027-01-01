# Size and performance

Measured on 1 January 2027. Repeat with `npm run build`, then `npm run size` and `npm run bench`.

## Size

Each entry bundled and minified on its own, in bytes. React and Vue themselves are not counted.

| Entry                                         | gzip  | brotli | Budget (gzip) |
| --------------------------------------------- | ----- | ------ | ------------- |
| `compare-slide`                               | 5,066 | 4,544  | 5,120         |
| `compare-slide/element`                       | 5,576 | 5,008  | 6,144         |
| `compare-slide/react`                         | 5,704 | 5,144  | 6,144         |
| `compare-slide/vue`                           | 5,762 | 5,183  | 6,144         |
| `style.css`                                   | 1,558 | 1,347  | 2,048         |
| `compare-slide/plugins/modes`                 | 1,772 | 1,576  | 2,560         |
| `compare-slide/plugins/modes/style.css`       | 1,782 | 1,581  | 2,048         |
| `compare-slide/plugins/multi-image`           | 2,636 | 2,348  | 3,072         |
| `compare-slide/plugins/multi-image/style.css` | 500   | 423    | 1,024         |
| `compare-slide/plugins/fullscreen`            | 1,215 | 1,022  | 1,536         |
| `compare-slide/plugins/fullscreen/style.css`  | 799   | 642    | 1,024         |
| `compare-slide/plugins/zoom`                  | 2,593 | 2,308  | 3,072         |
| `compare-slide/plugins/zoom/style.css`        | 1,554 | 1,362  | 2,048         |
| `compare-slide/plugins/sync`                  | 812   | 701    | 1,024         |

The plugin rows come on top of the core, and only if you import them. The modes row holds all five; a bundler keeps only the ones you use.

The original target was 3 KiB for the core and 5 KiB with CSS. We missed it on purpose; see [decision 6](adr/README.md).

## Speed

All sliders on the page moving at once for 240 frames:

| Instances | Median frame | 95th percentile | Script time per frame |
| --------- | ------------ | --------------- | --------------------- |
| 1         | 16.7 ms      | 16.8 ms         | 0.1 ms                |
| 10        | 16.7 ms      | 16.8 ms         | 0.2 ms                |
| 50        | 16.7 ms      | 16.7 ms         | 0.3 ms                |

That is the normal slider, at a steady 60 frames per second in headless Chromium 161 on an Apple M1, with blank images. Large photos on a phone will cost more; this has not been measured.

Memory stayed flat (5 KiB growth) over 6,000 create and destroy cycles.
