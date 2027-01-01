import { dragPosition, keyPosition, toPercent } from './geometry';
import type { GestureHandler, Locate, ResolvedOptions } from './types';
import type { View } from './view';

export interface InputHost {
  options(): ResolvedOptions;
  position(): number;
  move(position: number, source: 'pointer' | 'keyboard', glide?: boolean): void;
  dragStart(): void;
  dragEnd(cancelled: boolean): void;
  /** Lets a plugin claim the press. */
  gesture: GestureHandler;
  /** Lets a mode decide which position a pointer means. */
  locate(...args: Parameters<Locate>): number | undefined;
}

/** Movement in px before a touch counts as a drag, or a press stops being a click. */
const SLOP = 4;

interface Press {
  id: number;
  x: number;
  y: number;
  /** Where a click here moves the divider. */
  target: number;
  /** Press position and divider position at the time, in percent. */
  start: number;
  from: number;
  /** Starts a drag when it moves. Otherwise it can only become a click. */
  draggable: boolean;
  dragging: boolean;
  moved: boolean;
}

/** Connects pointer and keyboard input. Returns `cancel` for drags and `destroy` for listeners. */
export function attachInput(root: HTMLElement, view: View, host: InputHost) {
  const controller = new AbortController();
  const { signal } = controller;
  const { range } = view;
  let press: Press | null = null;
  let rect: DOMRect | null = null;
  let latest: PointerEvent | null = null;
  let frame = 0;

  const vertical = () => host.options().orientation === 'vertical';

  /** Pointer position in percent of the frame. Measures only when the cache is empty. */
  const locate = (event: PointerEvent, dragging = false): number => {
    const { left, top, width, height } = (rect ??= view.ui.getBoundingClientRect());
    const x = event.clientX - left;
    const y = event.clientY - top;
    return (
      host.locate(x, y, width, height, dragging) ??
      (vertical() ? toPercent(y, height) : toPercent(x, width))
    );
  };

  /** A finger cannot hover, so touch never does. */
  const hovers = (event: PointerEvent) => host.options().hover && event.pointerType !== 'touch';

  const flush = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (latest && press?.dragging) {
      host.move(dragPosition(locate(latest, true), press.start, press.from), 'pointer');
    } else if (latest && !press && hovers(latest) && !host.options().disabled) {
      host.move(locate(latest), 'pointer');
    }
    latest = null;
  };

  const queue = (event: PointerEvent) => {
    latest = event;
    frame ||= requestAnimationFrame(flush);
  };

  const startDrag = () => {
    if (!press) return;
    press.dragging = true;
    view.attribute('dragging', '');
    host.dragStart();
  };

  const finish = (cancelled: boolean) => {
    if (!press) return;
    const { id, draggable, dragging } = press;
    if (cancelled) latest = null;
    flush();
    press = null;
    rect = null;
    view.attribute('dragging', null);
    // Without a drag of ours, the capture belongs to a plugin.
    if (draggable && root.hasPointerCapture(id)) root.releasePointerCapture(id);
    if (dragging) host.dragEnd(cancelled);
  };

  root.addEventListener(
    'pointerdown',
    (event) => {
      const o = host.options();
      if (press || o.disabled || !event.isPrimary || event.button !== 0) return;
      const kept = host.gesture(event);
      if (kept === true) return;
      const onHandle = view.handle.contains(event.target as Node);
      const draggable = onHandle || (!kept && (o.dragArea === 'container' || hovers(event)));
      if (!draggable && !o.clickToMove) return;

      rect = view.ui.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const target = locate(event);
      latest = null;
      press = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        target,
        start: locate(event, true),
        from: host.position(),
        draggable,
        dragging: false,
        moved: false,
      };
      if (draggable) root.setPointerCapture(event.pointerId);
      if (onHandle) startDrag();
      else if (draggable && event.pointerType !== 'touch') {
        // Mouse and pen: go to the pointer at once. Touch waits, it may be a scroll.
        if (o.clickToMove) {
          press.from = target;
          host.move(target, 'pointer', true);
        }
        if (press) startDrag();
      }
    },
    { signal },
  );

  // Keeps focus on the slider and stops text selection and native image dragging.
  root.addEventListener(
    'mousedown',
    (event) => {
      if (!press) return;
      event.preventDefault();
      if (host.options().keyboard) range.focus({ preventScroll: true });
    },
    { signal },
  );

  root.addEventListener(
    'pointermove',
    (event) => {
      // A button held without a press belongs to someone else, such as a text selection.
      if (!press && !event.buttons && hovers(event)) queue(event);
      if (event.pointerId !== press?.id) return;
      const dx = Math.abs(event.clientX - press.x);
      const dy = Math.abs(event.clientY - press.y);
      if (Math.max(dx, dy) > SLOP) press.moved = true;
      if (!press.dragging) {
        if (!press.draggable || !press.moved || (vertical() ? dy < dx : dx < dy)) return;
        if (host.options().clickToMove) press.from = press.target;
        startDrag();
      }
      queue(event);
    },
    { signal },
  );

  // Hovering measures the frame once per visit. Leaving counts as a last move, so a fast mouse
  // still reaches the edge.
  root.addEventListener('pointerenter', () => !press && remeasure(), { signal });
  root.addEventListener(
    'pointerleave',
    (event) => {
      if (!press && !event.buttons && hovers(event)) queue(event);
    },
    { signal },
  );

  // A finger rarely moves in a straight line. Once it drags, the page must not scroll and end the
  // drag. A second finger can still zoom.
  root.addEventListener(
    'touchmove',
    (event) => {
      if (press?.dragging && event.touches.length === 1 && event.cancelable) event.preventDefault();
    },
    { signal, passive: false },
  );

  root.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerId !== press?.id) return;
      const tap = !press.dragging && !press.moved && host.options().clickToMove;
      const { target } = press;
      finish(false);
      if (tap) host.move(target, 'pointer', true);
    },
    { signal },
  );

  const cancel = () => finish(true);
  const cancelPointer = (event: PointerEvent) => {
    if (event.pointerId === press?.id) cancel();
  };
  root.addEventListener('pointercancel', cancelPointer, { signal });
  root.addEventListener('lostpointercapture', cancelPointer, { signal });
  window.addEventListener('blur', cancel, { signal });

  // The frame can move under a held pointer.
  const remeasure = () => (rect = null);
  window.addEventListener('scroll', remeasure, { signal, passive: true, capture: true });
  window.addEventListener('resize', remeasure, { signal, passive: true });

  range.addEventListener(
    'keydown',
    (event) => {
      const o = host.options();
      if (o.disabled || !o.keyboard || event.altKey || event.ctrlKey || event.metaKey) return;
      const next = keyPosition(
        event.key,
        event.shiftKey,
        vertical(),
        host.position(),
        o.keyboardStep,
      );
      if (next !== null) host.move(next, 'keyboard', true);
      // Off-axis arrows and Page keys would otherwise move the native input.
      if (next !== null || /^(Arrow|Page)/.test(event.key)) event.preventDefault();
    },
    { signal },
  );

  // Screen readers on phones change the native input directly, without key events.
  range.addEventListener(
    'input',
    (event) => {
      event.stopPropagation();
      host.move(Number(range.value), 'keyboard', true);
    },
    { signal },
  );
  range.addEventListener('change', (event) => event.stopPropagation(), { signal });

  return {
    cancel,
    destroy() {
      cancel();
      controller.abort();
    },
  };
}
