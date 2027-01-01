import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CompareSlide from '../../src/index';
import { zoom, type ZoomOptions } from '../../src/plugins/zoom';

const markup = '<div id="a"><img src="a.png" alt="A"><img src="b.png" alt="B"></div>';
const root = () => document.querySelector<HTMLElement>('#a')!;
const make = (options: ZoomOptions = {}) => {
  const closer = zoom(options);
  return { closer, c: new CompareSlide('#a', { plugins: [closer] }) };
};

beforeEach(() => {
  document.body.innerHTML = markup;
});
afterEach(() => {
  CompareSlide.get(root())?.destroy();
});

it('keeps the image over the frame and reports changes once', () => {
  const onChange = vi.fn();
  const { closer, c } = make({ onChange });
  closer.setView({ scale: 2, x: 0, y: 100 });
  expect(closer.getView()).toEqual({ scale: 2, x: 25, y: 75 });
  closer.setView({ scale: 2, x: 10 });
  expect(onChange).toHaveBeenCalledOnce();
  closer.setView({ scale: 99 });
  expect(closer.getView().scale).toBe(4);
  // Zooming out moves the image back in, so that it covers the frame.
  closer.setView({ scale: 0.1 });
  expect(closer.getView()).toEqual({ scale: 1, x: 50, y: 50 });
  closer.setView({ scale: 3 });
  closer.reset();
  expect(closer.getView().scale).toBe(1);
  expect(c.getPosition()).toBe(50);
});

it('two sliders can follow each other without a loop', () => {
  document.body.insertAdjacentHTML('beforeend', markup.replace('id="a"', 'id="b"'));
  const calls = vi.fn();
  const first = zoom({ onChange: (view) => (calls(), second.setView(view)) });
  const second = zoom({ onChange: (view) => (calls(), first.setView(view)) });
  new CompareSlide('#a', { plugins: [first] });
  const b = new CompareSlide('#b', { plugins: [second] });
  first.setView({ scale: 2, x: 30 });
  expect(second.getView()).toEqual(first.getView());
  expect(calls).toHaveBeenCalledTimes(2);
  b.destroy();
});

it('understands the trackpad events of Safari', () => {
  const { closer, c } = make();
  const gesture = (type: string, scale: number) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    Object.assign(event, { scale });
    root().querySelector('img')!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(gesture('gesturestart', 1)).toBe(true);
  gesture('gesturechange', 1.5);
  gesture('gesturechange', 2);
  expect(closer.getView().scale).toBe(2);
  gesture('gesturestart', 1);
  gesture('gesturechange', 1.5);
  expect(closer.getView().scale).toBe(3);
  c.disable();
  expect(gesture('gesturestart', 1)).toBe(false);
});

it('rejects invalid values and a second comparison, and cleans up', () => {
  expect(() => zoom({ maxScale: 0.5 })).toThrow('Invalid maxScale');
  expect(() => zoom({ corner: 'middle' as never })).toThrow('Invalid corner');
  const { closer, c } = make();
  expect(() => closer.setView({ scale: NaN })).toThrow('Invalid view');
  document.body.insertAdjacentHTML('beforeend', markup.replace('id="a"', 'id="b"'));
  expect(() => new CompareSlide('#b', { plugins: [closer] })).toThrow('new zoom()');
  closer.setView({ scale: 2 });
  c.destroy();
  expect(root().outerHTML).toBe(markup);
  closer.setView({ scale: 3 });
  expect(root().outerHTML).toBe(markup);
});
