# Other libraries

Checked on 27 December 2026. JavaScript size uses the same method for all: import everything, bundle, minify, gzip level 9, without React (`npm run bench`). CSS is not included, except where a library ships it inside its JavaScript.

| Library                 | Version    | License | JS gzip (bytes) |
| ----------------------- | ---------- | ------- | --------------- |
| `image-compare-viewer`  | 1.6.2      | MIT     | 3,376           |
| `react-compare-slider`  | 4.0.0      | MIT     | 3,419           |
| `img-comparison-slider` | 8.0.7      | MIT     | 3,688           |
| `compare-slide`         | 1.0.0-rc.0 | MIT     | 4,845           |
| `compare-slide/react`   | 1.0.0-rc.0 | MIT     | 5,490           |
| `beerslider`            | 1.0.3      | MIT     | 9,021           |

So compare-slide is **not** the smallest, and we should not say it is.

Not measured: `juxtaposejs` 1.1.6 (MPL-2.0), TwentyTwenty, and Cloudimage Before After, which is not on npm under the name `cloudimage-before-after`.

Features were not compared hands-on. Do that, with dates and versions, before publishing any feature comparison.
