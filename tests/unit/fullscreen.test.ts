import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CompareSlide from '../../src/index';
import { fullscreen } from '../../src/plugins/fullscreen';

const markup = '<div id="a"><img src="a.png" alt="A"><img src="b.png" alt="B"></div>';
const root = () => document.querySelector<HTMLElement>('#a')!;

beforeEach(() => {
  document.body.innerHTML = markup;
});
afterEach(() => {
  CompareSlide.get(root())?.destroy();
});

it('fills the window without browser support, and cleans up', async () => {
  const onChange = vi.fn();
  const full = fullscreen({ onChange, exitLabel: 'Zu' });
  const c = new CompareSlide('#a', { keyboard: false, plugins: [full] });
  const button = root().querySelector('button')!;
  expect(button.tabIndex).toBe(-1);
  await full.enter();
  expect(root().dataset.csFullscreen).toBe('window');
  expect(button.getAttribute('aria-label')).toBe('Zu');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(root().dataset.csFullscreen).toBeUndefined();
  await full.enter();
  root().dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.body }));
  expect(onChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  await full.enter();
  c.destroy();
  expect(document.body.innerHTML).toBe(markup);
  await full.enter();
  expect(document.body.innerHTML).toBe(markup);
});

it('rejects invalid options and a second comparison', () => {
  expect(() => fullscreen({ corner: 'middle' as never })).toThrow('Invalid corner');
  const full = fullscreen();
  new CompareSlide('#a', { plugins: [full] });
  root().insertAdjacentHTML('afterend', markup.replace('id="a"', 'id="b"'));
  expect(() => new CompareSlide('#b', { plugins: [full] })).toThrow('new fullscreen()');
});

it('follows the full screen of the browser', async () => {
  const onChange = vi.fn();
  const full = fullscreen({ onChange });
  const c = new CompareSlide('#a', { plugins: [full] });
  let on = false;
  const change = (next: boolean) => {
    on = next;
    root().dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
  };
  root().matches = ((selector: string) => selector === ':fullscreen' && on) as Element['matches'];
  root().requestFullscreen = async () => change(true);
  document.exitFullscreen = async () => change(false);

  root().querySelector('button')!.click();
  await Promise.resolve();
  expect(root().dataset.csFullscreen).toBe('screen');
  // Scrolling the wheel is only blocked in our own replacement.
  const wheel = new WheelEvent('wheel', { cancelable: true });
  root().dispatchEvent(wheel);
  expect(wheel.defaultPrevented).toBe(false);
  await full.exit();
  expect(root().dataset.csFullscreen).toBeUndefined();

  // Destroyed while the browser was still asking.
  let allow!: () => void;
  root().requestFullscreen = () => new Promise((done) => (allow = done));
  const entering = full.enter();
  c.destroy();
  on = true;
  allow();
  await entering;
  expect(on).toBe(false);
  expect(document.body.innerHTML).toBe(markup);
  expect(onChange.mock.calls).toEqual([[true], [false]]);
});
