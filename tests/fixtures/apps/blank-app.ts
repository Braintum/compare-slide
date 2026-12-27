import CompareSlide from 'compare-slide';
import { defineCompareSlideElement } from 'compare-slide/element';
import 'compare-slide/style.css';

declare global {
  interface Window {
    CompareSlide: typeof CompareSlide;
    defineCompareSlideElement: typeof defineCompareSlideElement;
    log: [string, unknown][];
  }
}
Object.assign(window, { CompareSlide, defineCompareSlideElement, log: [] });
document.documentElement.dataset.loaded = '';
