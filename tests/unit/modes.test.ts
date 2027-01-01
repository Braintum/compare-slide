import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CompareSlide, { type ComparePlugin, type CompareSlideOptions } from '../../src/index';
import { blend, circle, diagonal, sideBySide, toggle } from '../../src/plugins/modes';
import { spread } from '../../src/core/geometry';
import { multiImage } from '../../src/plugins/multi-image';

const two =
  '<div id="a" style="color: red;"><img src="a.png" alt="A"><img src="b.png" alt="B"></div>';
const four =
  '<div id="a"><img alt="A" src="a.png"><img alt="B" src="b.png"><img alt="" src="c.png"><picture><img alt="D" src="d.png"></picture></div>';
const root = () => document.querySelector<HTMLElement>('#a')!;
const make = (plugin: ComparePlugin, options?: CompareSlideOptions) =>
  new CompareSlide('#a', { ...options, plugins: [plugin] });

beforeEach(() => {
  document.body.innerHTML = two;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(200);
});
afterEach(() => {
  if (root()) CompareSlide.get(root())?.destroy();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('modes', () => {
  it('restores the exact markup', () => {
    for (const plugin of [diagonal(), circle(), blend(), toggle(), sideBySide()]) {
      for (const orientation of ['horizontal', 'vertical'] as const) {
        const c = make(plugin, { orientation });
        expect(root().dataset.csMode).toBe(plugin.id);
        c.setPosition(0);
        c.update({ reverse: true });
        c.destroy();
        expect(document.body.innerHTML).toBe(two);
      }
    }
  });

  it('rejects invalid options and a second mode', () => {
    expect(() => diagonal({ angle: 80 })).toThrow('Invalid angle');
    expect(() => diagonal({ angle: NaN })).toThrow('Invalid angle');
    expect(() => circle({ x: -1 })).toThrow('Invalid x');
    expect(() => circle({ y: '5' as never })).toThrow('Invalid y');
    expect(() => toggle({ hold: 1 as never })).toThrow('Invalid hold');
    expect(() => new CompareSlide('#a', { plugins: [blend(), toggle()] })).toThrow('owns the mode');
    expect(document.body.innerHTML).toBe(two);
  });

  it('turns the diagonal with the orientation', () => {
    const c = make(diagonal({ angle: 45 }));
    const skew = () => Number(root().style.getPropertyValue('--cs-skew'));
    expect(skew()).toBeCloseTo(2 / 3);
    c.setOrientation('vertical');
    expect(skew()).toBeCloseTo(1.5);
    expect(root().style.getPropertyValue('--cs-angle')).toBe('-45deg');
  });

  it('keeps toggle buttons in step with position, reverse and options', () => {
    const c = make(toggle(), { labels: { before: 'Old', after: 'New' } });
    const state = () =>
      [...root().querySelectorAll('button')].map(
        (b) => `${b.textContent} ${b.getAttribute('aria-pressed')}`,
      );
    expect(state()).toEqual(['Old true', 'New false']);
    c.setPosition(20);
    expect(state()).toEqual(['Old false', 'New true']);
    c.setReverse(true);
    expect(state()).toEqual(['Old true', 'New false']);
    root().querySelectorAll('button')[1]!.click();
    expect(c.getPosition()).toBe(100);
    c.update({ keyboard: false, labels: { after: 'Neu' } });
    expect(state()).toEqual(['Old false', 'Neu true']);
    expect(root().querySelector('button')!.tabIndex).toBe(-1);
  });

  it('gives the image back when disabled during a hold', () => {
    const c = make(toggle({ hold: true }), { position: 80 });
    root().setPointerCapture = () => {};
    const press = { bubbles: true, isPrimary: true, button: 0, pointerId: 1 };
    root().dispatchEvent(new PointerEvent('pointerdown', press));
    expect(c.getPosition()).toBe(0);
    c.disable();
    expect(c.getPosition()).toBe(80);
  });
});

describe('multi-image', () => {
  beforeEach(() => {
    document.body.innerHTML = four;
  });

  it('needs the plugin for more than two images', () => {
    expect(() => new CompareSlide('#a')).toThrow('found 4');
    expect(() => make(blend())).toThrow('found 4');
    expect(document.body.innerHTML).toBe(four);
  });

  it('spreads evenly, keeps order and restores the markup', () => {
    const onChange = vi.fn();
    const images = multiImage({ minSize: 10, onChange });
    const c = make(images);
    expect(images.getPositions()).toEqual([25, 50, 75]);
    images.setPositions([80, 20, 90]);
    expect(images.getPositions()).toEqual([70, 80, 90]);
    expect(onChange).toHaveBeenLastCalledWith({
      positions: [70, 80, 90],
      previousPositions: [25, 50, 75],
      index: null,
      source: 'api',
    });
    images.setPositions([70, 80, 90]);
    expect(onChange).toHaveBeenCalledOnce();
    expect(() => images.setPositions([1])).toThrow('Expected 3 positions');
    images.reset();
    expect(images.getPositions()).toEqual([25, 50, 75]);
    c.destroy();
    expect(document.body.innerHTML).toBe(four);
    images.setPositions([10, 20, 30]);
    expect(images.getPositions()).toEqual([25, 50, 75]);
  });

  it('names every slider after its neighbors, also in reverse', () => {
    const c = make(multiImage({ names: ['One'] }), { sliderLabel: 'House' });
    const names = () =>
      [...root().querySelectorAll('.compare-slide__multi input')].map(
        (i) => i.ariaLabel ?? i.getAttribute('aria-label'),
      );
    expect(names()).toEqual(['House: One / B', 'House: B / 3', 'House: 3 / D']);
    c.setReverse(true);
    expect(names()).toEqual(['House: D / 3', 'House: 3 / B', 'House: B / One']);
  });

  it('keeps positions when it restarts, and refuses a second comparison', () => {
    const images = multiImage();
    const c = make(images);
    images.setPositions([10, 20, 30]);
    root().insertAdjacentHTML('afterend', four.replace('id="a"', 'id="b"'));
    expect(() => new CompareSlide('#b', { plugins: [images] })).toThrow('new multiImage()');
    c.setPosition(10);
    expect(images.getPositions()).toEqual([10, 20, 30]);
    c.destroy();
    make(images);
    expect(images.getPositions()).toEqual([10, 20, 30]);
  });

  it('rejects invalid options', () => {
    expect(() => multiImage({ minSize: -1 })).toThrow('Invalid minSize');
    expect(() => make(multiImage({ positions: [1, 2] }))).toThrow('Expected 3 positions');
    expect(() => make(multiImage({ positions: [1, 2, NaN] }))).toThrow('Expected 3 positions');
    expect(document.body.innerHTML).toBe(four);
  });

  it('always finds valid places', () => {
    expect(spread([50, 50, 50], 5)).toEqual([50, 55, 60]);
    expect(spread([100, 100], 10)).toEqual([80, 90]);
    expect(spread([0, 0], 0)).toEqual([0, 0]);
  });
});
