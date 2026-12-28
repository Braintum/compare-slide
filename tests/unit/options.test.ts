import { describe, expect, it } from 'vitest';
import { defaults, mergeOptions, readAttributes } from '../../src/core/options';

const merge = (input: object) => mergeOptions(defaults, input);

describe('options', () => {
  it('merges labels, clamps position and ignores undefined', () => {
    const o = merge({ position: 140, reverse: undefined, labels: { before: 'Old' } });
    expect(o.position).toBe(100);
    expect(o.reverse).toBe(false);
    expect(o.labels).toEqual({ enabled: false, before: 'Old', after: 'After' });
  });

  it.each([
    { position: NaN },
    { position: Infinity },
    { position: '50' },
    { orientation: 'diagonal' },
    { reverse: 1 },
    { hover: 'yes' },
    { keyboardStep: 0 },
    { labels: { enabled: 'yes' } },
    { labels: null },
    { plugins: {} },
    { valueText: 'x' },
    { handle: '<b>' },
    { typo: true },
  ])('rejects %o', (input) => {
    expect(() => merge(input)).toThrow(TypeError);
  });

  it('reads attributes', () => {
    const div = document.createElement('div');
    div.innerHTML =
      '<p data-position="25" data-reverse data-keyboard="false" data-labels="true" data-label-after="New"></p>';
    expect(readAttributes(div.firstElementChild!, 'data-')).toEqual({
      position: 25,
      reverse: true,
      keyboard: false,
      labels: { enabled: true, after: 'New' },
    });
    div.setAttribute('reverse', 'maybe');
    expect(() => readAttributes(div)).toThrow('reverse');
  });
});
