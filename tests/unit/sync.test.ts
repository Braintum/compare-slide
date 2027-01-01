import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CompareSlide, { type ComparePlugin, type CompareSlideOptions } from '../../src/index';
import { multiImage } from '../../src/plugins/multi-image';
import { sync } from '../../src/plugins/sync';
import { zoom } from '../../src/plugins/zoom';

const images = (count = 2) => '<img src="a.png" alt="A">'.repeat(count);
let made: CompareSlide[] = [];
const make = (plugins: ComparePlugin[], options: CompareSlideOptions = {}, count = 2) => {
  const element = document.createElement('div');
  element.innerHTML = images(count);
  document.body.append(element);
  const c = new CompareSlide(element, { ...options, plugins });
  made.push(c);
  return c;
};
const positions = () => made.map((c) => c.getPosition());

beforeEach(() => {
  made = [];
  document.body.innerHTML = '';
});
afterEach(() => made.forEach((c) => c.destroy()));

it('moves all sliders, each once, with the source sync', () => {
  const group = sync();
  const [a, b, c] = [make([group]), make([group]), make([group], { disabled: true })];
  const log = vi.fn();
  for (const slider of [a, b, c]) slider.on('change', ({ source }) => log(source));
  a.setPosition(20);
  expect(positions()).toEqual([20, 20, 20]);
  expect(log.mock.calls.flat()).toEqual(['api', 'sync', 'sync']);
  c.setPosition(70);
  expect(positions()).toEqual([70, 70, 70]);
});

it('a slider that joins takes over the shared value, and one that leaves is free', async () => {
  const group = sync();
  const a = make([group], { position: 30 });
  const b = make([group], { position: 80 });
  await Promise.resolve();
  expect(positions()).toEqual([30, 30]);
  b.destroy();
  a.setPosition(10);
  expect(positions()).toEqual([10, 30]);
  make([group]);
  await Promise.resolve();
  expect(positions()).toEqual([10, 30, 10]);
  // Once everyone has left, the group starts over.
  made.forEach((c) => c.destroy());
  make([group], { position: 60 });
  await Promise.resolve();
  expect(made.at(-1)!.getPosition()).toBe(60);
});

it('can be turned off and on', () => {
  const group = sync();
  const a = make([group]);
  make([group]);
  group.disable();
  a.setPosition(20);
  expect(positions()).toEqual([20, 50]);
  group.enable();
  expect(positions()).toEqual([20, 50]);
  a.setPosition(25);
  expect(positions()).toEqual([25, 25]);
});

it('links zoom in any plugin order, and only what was asked for', async () => {
  for (const options of [{}, { position: false }, { zoom: false }]) {
    const group = sync(options);
    const [x, y] = [zoom(), zoom({ maxScale: 2 })];
    x.setView({ scale: 1 });
    const a = make([group, x]);
    const b = make([y, group]);
    const plain = make([group]);
    await Promise.resolve();
    x.setView({ scale: 3, x: 30 });
    a.setPosition(20);
    const linked = options.zoom !== false;
    // The second slider stops at its own limit and does not pull the first one back.
    expect(y.getView().scale).toBe(linked ? 2 : 1);
    expect(x.getView().scale).toBe(3);
    expect(b.getPosition()).toBe(options.position === false ? 50 : 20);
    expect(plain.getPosition()).toBe(options.position === false ? 50 : 20);
  }
});

it('links multi-image sliders with equally many dividers, and nothing else', async () => {
  const group = sync();
  const [x, y, z] = [multiImage(), multiImage(), multiImage()];
  const a = make([group, x], {}, 3);
  make([group, y], {}, 3);
  make([group, z], {}, 4);
  const normal = make([group]);
  await Promise.resolve();
  x.setPositions([10, 40]);
  expect(y.getPositions()).toEqual([10, 40]);
  expect(z.getPositions()).toEqual([25, 50, 75]);
  normal.setPosition(5);
  expect(a.getPosition()).toBe(50);
});

it('follows a handler that corrects the position, and survives one that throws', () => {
  const group = sync();
  const a = make([group]);
  const b = make([group]);
  a.on('change', ({ position }) => a.setPosition(Math.round(position / 10) * 10));
  a.setPosition(33);
  expect(positions()).toEqual([30, 30]);
  b.on('change', () => b.destroy());
  a.setPosition(40);
  a.setPosition(60);
  expect(a.getPosition()).toBe(60);
  expect(() => sync({ zoom: 'yes' as never })).toThrow('Invalid zoom');
});
