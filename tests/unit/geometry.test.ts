import { describe, expect, it } from 'vitest';
import { clamp, dragPosition, keyPosition, toPercent } from '../../src/core/geometry';

describe('geometry', () => {
  it('clamps and converts', () => {
    expect([clamp(-5), clamp(33.3), clamp(500)]).toEqual([0, 33.3, 100]);
    expect(toPercent(75, 300)).toBe(25);
    expect(toPercent(10, 0)).toBe(0);
  });

  it('drags without a jump and always reaches both ends', () => {
    for (const [pointer, position] of [
      [50, 50],
      [52, 50],
      [6, 0],
      [94, 100],
      [0, 0],
      [100, 100],
    ] as const) {
      expect(dragPosition(pointer, pointer, position)).toBe(position);
      if (pointer > 0) expect(dragPosition(0, pointer, position)).toBeCloseTo(0);
      if (pointer < 100) expect(dragPosition(100, pointer, position)).toBeCloseTo(100);
    }
    expect(dragPosition(-40, 50, 50)).toBe(0);
  });

  it('maps keys to physical directions', () => {
    const key = (name: string, vertical = false, shift = false) =>
      keyPosition(name, shift, vertical, 50, 2);
    expect([key('ArrowLeft'), key('ArrowRight'), key('ArrowUp')]).toEqual([48, 52, null]);
    expect([key('ArrowUp', true), key('ArrowDown', true), key('ArrowLeft', true)]).toEqual([
      48,
      52,
      null,
    ]);
    expect(key('ArrowRight', false, true)).toBe(70);
    expect([key('Home'), key('End'), key('a')]).toEqual([0, 100, null]);
  });
});
