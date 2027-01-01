/** Pure maths. Nothing in this file touches the DOM. */

export const clamp = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, value));

/** Offset in pixels to percent of the frame. */
export const toPercent = (offset: number, size: number): number =>
  size > 0 ? clamp((offset / size) * 100) : 0;

/**
 * Position while dragging, all values in percent of the frame.
 *
 * The divider starts exactly where it was, so grabbing the handle off-centre
 * never makes it jump. Each side is scaled so that 0 and 100 are reached when
 * the pointer meets the frame edge, which matters on phones where the pointer
 * cannot travel past the edge of the screen.
 */
export function dragPosition(pointer: number, startPointer: number, startPosition: number): number {
  const p = clamp(pointer);
  const s = clamp(startPointer);
  if (p === s) return startPosition;
  return p < s ? (startPosition * p) / s : 100 - ((100 - startPosition) * (100 - p)) / (100 - s);
}

/** Position after a key press, or null when the key is not ours. */
export function keyPosition(
  key: string,
  shift: boolean,
  vertical: boolean,
  position: number,
  step: number,
): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return 100;
  const delta =
    key === (vertical ? 'ArrowDown' : 'ArrowRight')
      ? step
      : key === (vertical ? 'ArrowUp' : 'ArrowLeft')
        ? -step
        : 0;
  return delta ? clamp(position + delta * (shift ? 10 : 1)) : null;
}

/** Keeps every divider `gap` away from the last one and leaves room for those that follow. */
export function spread(positions: readonly number[], gap: number): number[] {
  let last = 0;
  return positions.map((position, i) => {
    last = clamp(position, last + gap, 100 - (positions.length - i) * gap);
    return last;
  });
}
