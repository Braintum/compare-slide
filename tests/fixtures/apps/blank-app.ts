import CompareSlide from 'compare-slide';
import { defineCompareSlideElement } from 'compare-slide/element';
import * as modes from 'compare-slide/plugins/modes';
import { multiImage } from 'compare-slide/plugins/multi-image';
import { fullscreen } from 'compare-slide/plugins/fullscreen';
import { zoom } from 'compare-slide/plugins/zoom';
import { sync } from 'compare-slide/plugins/sync';
import 'compare-slide/style.css';
import 'compare-slide/plugins/fullscreen/style.css';
import 'compare-slide/plugins/zoom/style.css';
import 'compare-slide/plugins/modes/style.css';
import 'compare-slide/plugins/multi-image/style.css';

declare global {
  interface Window {
    CompareSlide: typeof CompareSlide;
    defineCompareSlideElement: typeof defineCompareSlideElement;
    plugins: typeof modes & {
      multiImage: typeof multiImage;
      fullscreen: typeof fullscreen;
      zoom: typeof zoom;
      sync: typeof sync;
    };
    log: [string, unknown][];
  }
}
Object.assign(window, {
  CompareSlide,
  defineCompareSlideElement,
  plugins: { ...modes, multiImage, fullscreen, zoom, sync },
  log: [],
});
document.documentElement.dataset.loaded = '';
