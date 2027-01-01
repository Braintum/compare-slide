import { clamp, dragPosition, keyPosition, toPercent } from '../../core/geometry';
import type { ComparePlugin, PluginContext } from '../../core/types';

export interface MultiImageChange {
  /** All dividers, from left to right or top to bottom. */
  positions: number[];
  previousPositions: number[];
  /** The divider that moved, or null when `setPositions` or `reset` changed them. */
  index: number | null;
  source: 'pointer' | 'keyboard' | 'api';
}

export interface MultiImageOptions {
  /** Starting positions, one less than there are images. Default: evenly spaced. */
  positions?: readonly number[];
  /** Smallest share of the frame each image keeps, in percent. Default `5`. */
  minSize?: number;
  /** Names of the images, for labels and screen readers. Default: their alt texts. */
  names?: readonly string[];
  onChange?: (detail: MultiImageChange) => void;
}

/** The plugin itself, with methods that work while it is in use. */
export interface MultiImagePlugin extends ComparePlugin {
  getPositions(): number[];
  /** Values that are out of order or too close together are moved to the nearest valid place. */
  setPositions(positions: readonly number[]): void;
  /** Back to the starting positions. */
  reset(): void;
}

const fail = (message: string): never => {
  throw new TypeError(`[compare-slide] ${message}`);
};

/** Keeps every divider `gap` away from the last one and leaves room for those that follow. */
export function spread(positions: readonly number[], gap: number): number[] {
  let last = 0;
  return positions.map((position, i) => {
    last = clamp(position, last + gap, 100 - (positions.length - i) * gap);
    return last;
  });
}

interface Drag {
  id: number;
  index: number;
  start: number;
  from: number;
  moved: boolean;
}

/** Three or more images with a divider between each pair. Use one for each comparison. */
export function multiImage(options: MultiImageOptions = {}): MultiImagePlugin {
  const { minSize = 5, names = [], onChange } = options;
  if (!(minSize >= 0 && minSize <= 100)) fail(`Invalid minSize: ${minSize}`);

  let positions: number[] = [];
  let initial: number[] = [];
  let gap = minSize;
  let draw: ((glide: boolean) => void) | null = null;

  const check = (values: readonly number[], count: number): number[] => {
    if (values.length !== count || !values.every(Number.isFinite)) {
      fail(`Expected ${count} positions, got: ${values.join(', ')}`);
    }
    return spread(values, gap);
  };
  const commit = (
    next: number[],
    index: number | null,
    source: MultiImageChange['source'],
    glide = false,
  ) => {
    if (!draw || next.every((value, i) => value === positions[i])) return;
    const previousPositions = positions;
    positions = next;
    draw(glide);
    onChange?.({ positions: [...next], previousPositions, index, source });
  };
  /** Moves one divider as far as its neighbors allow. */
  const move = (index: number, to: number, source: 'pointer' | 'keyboard', glide = false) => {
    const next = [...positions];
    next[index] = clamp(to, ...limits(index));
    commit(next, index, source, glide);
  };
  const limits = (index: number): [number, number] => [
    (positions[index - 1] ?? 0) + gap,
    (positions[index + 1] ?? 100) - gap,
  ];

  const install = (context: PluginContext): (() => void) => {
    const { root, viewport, layers, getState, getOptions } = context;
    if (draw) fail('Use a new multiImage() for each comparison');
    const count = layers.length - 1;
    gap = Math.min(minSize, 100 / layers.length);
    initial = check(
      options.positions ?? layers.slice(1).map((_, i) => ((i + 1) * 100) / layers.length),
      count,
    );
    // A comparison that restarts, such as a remounted component, keeps its dividers.
    if (positions.length !== count) positions = initial;

    const controller = new AbortController();
    const { signal } = controller;
    const added: Element[] = [];
    const add = (tag: string, name: string, parent: Element = viewport) => {
      const element = document.createElement(tag);
      element.className = `compare-slide__${name}`;
      parent.append(element);
      if (parent === viewport) added.push(element);
      return element;
    };
    const name = (i: number) => {
      const layer = layers[i]!;
      const image = layer.querySelector('img') ?? (layer as HTMLImageElement);
      return names[i] || image.alt || `${i + 1}`;
    };

    const labels = layers.map(() => {
      const clip = add('div', 'label-clip compare-slide__multi');
      clip.setAttribute('aria-hidden', 'true');
      return { clip, text: add('span', 'label', clip) };
    });
    const dividers = positions.map((_, i) => {
      const line = add('div', 'divider compare-slide__multi');
      const handle = add('div', 'handle compare-slide__multi');
      const range = add('input', 'range', handle) as HTMLInputElement;
      range.type = 'range';
      range.dir = 'ltr';
      range.step = 'any';
      const grip = add('div', 'grip', handle);
      range.addEventListener('keydown', (event) => {
        const { disabled, keyboard, keyboardStep, orientation } = getOptions();
        if (disabled || !keyboard || event.altKey || event.ctrlKey || event.metaKey) return;
        const next = keyPosition(
          event.key,
          event.shiftKey,
          orientation === 'vertical',
          positions[i]!,
          keyboardStep,
        );
        if (next !== null) move(i, next, 'keyboard', true);
        if (next !== null || /^(Arrow|Page)/.test(event.key)) event.preventDefault();
      });
      // Screen readers on phones change the native input directly, without key events.
      range.addEventListener('input', (event) => {
        event.stopPropagation();
        move(i, Number(range.value), 'keyboard', true);
        range.value = String(positions[i]);
      });
      range.addEventListener('change', (event) => event.stopPropagation());
      return { line, handle, range, grip };
    });

    /** Runs after every change, so it only touches what depends on the positions. */
    draw = (glide) => {
      const { reverse } = getState();
      const { valueText } = getOptions();
      root.toggleAttribute('data-cs-multi-glide', glide);
      layers.forEach((layer, i) => {
        const at = reverse ? count - i : i;
        for (const { style } of [layer, labels[i]!.clip]) {
          style.setProperty('--cs-from', `${positions[at - 1] ?? 0}%`);
          style.setProperty('--compare-position', `${positions[at] ?? 100}%`);
        }
      });
      dividers.forEach(({ line, handle, range }, i) => {
        const position = positions[i]!;
        for (const { style } of [line, handle]) {
          style.setProperty('--compare-position', `${position}%`);
        }
        const [min, max] = limits(i);
        range.min = String(min);
        range.max = String(max);
        range.value = String(position);
        range.setAttribute(
          'aria-valuetext',
          valueText ? valueText(position) : `${Math.round(position)}%`,
        );
      });
    };

    let drag: Drag | null = null;
    let rect: DOMRect | null = null;
    let latest: PointerEvent | null = null;
    let frame = 0;

    const locate = (event: PointerEvent) => {
      const { left, top, width, height } = (rect ??= viewport.getBoundingClientRect());
      return getState().orientation === 'vertical'
        ? toPercent(event.clientY - top, height)
        : toPercent(event.clientX - left, width);
    };
    const activate = (index: number | null) =>
      dividers.forEach(({ handle }, i) => handle.toggleAttribute('data-cs-active', i === index));
    const flush = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (latest && drag) {
        const to = dragPosition(locate(latest), drag.start, drag.from);
        if (!drag.moved && to !== drag.from) {
          // Dividers can lie on top of each other. Take the one that is free to go this way.
          drag.moved = true;
          const step = to < drag.from ? -1 : 1;
          while (positions[drag.index + step] === positions[drag.index]) drag.index += step;
          activate(drag.index);
        }
        move(drag.index, to, 'pointer');
      }
      latest = null;
    };
    const finish = () => {
      if (!drag) return;
      flush();
      const { id } = drag;
      drag = null;
      rect = null;
      activate(null);
      root.removeAttribute('data-cs-dragging');
      if (root.hasPointerCapture(id)) root.releasePointerCapture(id);
    };

    context.claimMode('multi-image', () => getState().position);
    context.claimGesture((event) => {
      const index = dividers.findIndex(({ handle }) => handle.contains(event.target as Node));
      if (drag || index < 0) return true;
      const start = locate(event);
      drag = { id: event.pointerId, index, start, from: positions[index]!, moved: false };
      activate(index);
      // The handle used last stays on top of its neighbors.
      dividers.forEach(({ handle }, i) => (handle.style.zIndex = i === index ? '1' : ''));
      root.setAttribute('data-cs-dragging', '');
      root.setPointerCapture(event.pointerId);
      return true;
    });

    root.addEventListener(
      'mousedown',
      (event) => {
        // No native image dragging or text selection. Focus goes to the handle that was pressed.
        event.preventDefault();
        if (drag && getOptions().keyboard) {
          dividers[drag.index]!.range.focus({ preventScroll: true });
        }
      },
      { signal },
    );
    root.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId !== drag?.id) return;
        latest = event;
        frame ||= requestAnimationFrame(flush);
      },
      { signal },
    );
    root.addEventListener(
      'touchmove',
      (event) => {
        if (drag && event.touches.length === 1 && event.cancelable) event.preventDefault();
      },
      { signal, passive: false },
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      root.addEventListener(type, (event) => event.pointerId === drag?.id && finish(), { signal });
    }
    // A click moves the nearest divider. The browser only sends one if nothing was scrolled.
    root.addEventListener(
      'click',
      (event) => {
        const { disabled, clickToMove } = getOptions();
        const onHandle = dividers.some(({ handle }) => handle.contains(event.target as Node));
        if (disabled || !clickToMove || onHandle || event.target === root) return;
        rect = null;
        const to = locate(event as PointerEvent);
        const distances = positions.map((position) => Math.abs(position - to));
        const nearest = distances.indexOf(Math.min(...distances));
        // Of several on the same spot, only the last one can move right or down.
        const last = positions.lastIndexOf(positions[nearest]!);
        move(to > positions[nearest]! ? last : nearest, to, 'pointer', true);
        rect = null;
      },
      { signal },
    );
    window.addEventListener('blur', finish, { signal });
    const remeasure = () => (rect = null);
    window.addEventListener('scroll', remeasure, { signal, passive: true, capture: true });
    window.addEventListener('resize', remeasure, { signal, passive: true });

    let orientation = getState().orientation;
    context.onRender((state) => {
      if (state.disabled || state.orientation !== orientation) finish();
      orientation = state.orientation;
      const o = getOptions();
      labels.forEach(({ text }, i) => {
        text.textContent = name(i);
        text.hidden = !o.labels.enabled;
      });
      dividers.forEach(({ range, grip }, i) => {
        range.disabled = o.disabled;
        range.tabIndex = o.keyboard ? 0 : -1;
        const pair = o.reverse ? [count - i, count - i - 1] : [i, i + 1];
        range.setAttribute('aria-label', `${o.sliderLabel}: ${pair.map(name).join(' / ')}`);
        range.setAttribute('aria-orientation', o.orientation);
        grip.replaceChildren(...(o.handle ? [o.handle.cloneNode(true)] : []));
      });
      draw?.(false);
    });

    return () => {
      drag = latest = null;
      cancelAnimationFrame(frame);
      controller.abort();
      draw = null;
      added.forEach((element) => element.remove());
      for (const layer of layers) {
        layer.style.removeProperty('--cs-from');
        layer.style.removeProperty('--compare-position');
        if (!layer.getAttribute('style')) layer.removeAttribute('style');
      }
    };
  };

  return {
    id: 'multi-image',
    multiple: true,
    install,
    getPositions: () => [...positions],
    setPositions: (next) => {
      if (draw) commit(check(next, positions.length), null, 'api');
    },
    reset: () => commit(initial, null, 'api'),
  };
}
