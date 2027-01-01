import { toPercent } from '../../core/geometry';
import type { ComparePlugin, PluginContext } from '../../core/types';

const invalid = (name: string, value: unknown): never => {
  throw new TypeError(`[compare-slide] Invalid ${name}: ${String(value)}`);
};

const checked = (name: string, value: number, min: number, max: number): number =>
  typeof value === 'number' && value >= min && value <= max ? value : invalid(name, value);

/** Sets CSS variables on the container and removes them on destroy. */
function variables({ root, addCleanup }: PluginContext) {
  const names = new Set<string>();
  addCleanup(() => names.forEach((name) => root.style.removeProperty(name)));
  return (values: Record<string, number | string>) => {
    for (const [name, value] of Object.entries(values)) {
      names.add(`--cs-${name}`);
      root.style.setProperty(`--cs-${name}`, String(value));
    }
  };
}

/** Calls back with the size of the frame, now and whenever it changes. */
function onResize(
  { viewport, addCleanup }: PluginContext,
  callback: (width: number, height: number) => void,
): void {
  const measure = () => {
    const { clientWidth, clientHeight } = viewport;
    if (clientWidth && clientHeight) callback(clientWidth, clientHeight);
  };
  const observer = new ResizeObserver(measure);
  observer.observe(viewport);
  addCleanup(() => observer.disconnect());
  measure();
}

export interface DiagonalOptions {
  /** How far the divider leans, in degrees from -60 to 60. Default `20`. */
  angle?: number;
}

/** A divider that leans. At 0 and 100 one image fills the frame, corners included. */
export function diagonal({ angle = 20 }: DiagonalOptions = {}): ComparePlugin {
  const slope = Math.tan((checked('angle', angle, -60, 60) * Math.PI) / 180);
  return {
    id: 'diagonal',
    install(context) {
      const { claimMode, getState, onRender } = context;
      const set = variables(context);
      let size: [number, number] = [0, 0];
      const vertical = () => getState().orientation === 'vertical';
      /** Along the direction of travel first, then across. */
      const turn = (a: number, b: number) => (vertical() ? [b, a] : [a, b]) as [number, number];
      const draw = () => {
        const [along, across] = turn(...size);
        const skew = along ? (slope * across) / along : 0;
        set({
          skew,
          grow: Math.abs(skew),
          angle: `${vertical() ? -angle : angle}deg`,
        });
      };

      claimMode('diagonal', (x, y, width, height, dragging) => {
        const [at, side] = turn(x, y);
        const [along, across] = turn(width, height);
        // The handle travels straight, so a drag only counts that direction.
        if (dragging) return toPercent(at, along);
        const extra = Math.abs(slope) * across;
        return toPercent(at + (side - across / 2) * slope + extra / 2, along + extra);
      });
      onResize(context, (...next) => {
        size = next;
        draw();
      });
      let last = '';
      onRender(({ orientation }) => {
        if (orientation !== last) draw();
        last = orientation;
      });
    },
  };
}

export interface CircleOptions {
  /** Center, in percent from the left. Default `50`. */
  x?: number;
  /** Center, in percent from the top. Default `50`. */
  y?: number;
}

/** Pointers rarely hit the exact center or side. This close, in px, counts as there. */
const NEAR = 6;

/** Shows the first image inside a circle, or outside it with `reverse`. */
export function circle({ x = 50, y = 50 }: CircleOptions = {}): ComparePlugin {
  checked('x', x, 0, 100);
  checked('y', y, 0, 100);
  return {
    id: 'circle',
    install(context) {
      const { claimMode, getState } = context;
      const set = variables(context);
      /** Distance from the center to the farthest side and corner. */
      const reach = (width: number, height: number) => {
        const across = (Math.max(x, 100 - x) / 100) * width;
        const down = (Math.max(y, 100 - y) / 100) * height;
        return { across, down, corner: Math.hypot(across, down) };
      };

      claimMode('circle', (px, py, width, height, dragging) => {
        const distance = Math.hypot(px - (x / 100) * width, py - (y / 100) * height);
        const { across, down, corner } = reach(width, height);
        if (!dragging) return toPercent(distance, corner);
        // The handle stops at the side of the frame, and must reach 100 there.
        const side = getState().orientation === 'vertical' ? down : across;
        return toPercent(distance - NEAR, side - 2 * NEAR);
      });
      // The handle sits on the side with more room.
      set({ x: `${x}%`, y: `${y}%`, 'side-x': x > 50 ? -1 : 1, 'side-y': y > 50 ? -1 : 1 });
      onResize(context, (width, height) => {
        const { corner } = reach(width, height);
        set({
          // A percentage in `circle()` refers to this diagonal.
          radius: (corner * Math.SQRT2) / Math.hypot(width, height),
          'radius-x': corner / width,
          'radius-y': corner / height,
        });
      });
    },
  };
}

/** Fades from one image to the other. The handle becomes a control along the edge. */
export const blend = (): ComparePlugin => ({
  id: 'blend',
  install: ({ claimMode }) => claimMode('blend'),
});

/** Shows both images whole, next to each other or stacked. There is nothing to drag. */
export const sideBySide = (): ComparePlugin => ({
  id: 'side-by-side',
  install({ claimMode, getState }) {
    // Presses and hovering must not change a position that nobody can see.
    claimMode('side-by-side', () => getState().position);
  },
});

export interface ToggleOptions {
  /** Press and hold the image to see the other one, instead of clicking. Default `false`. */
  hold?: boolean;
}

/** Shows one image at a time, with a button for each. */
export function toggle({ hold = false }: ToggleOptions = {}): ComparePlugin {
  if (typeof hold !== 'boolean') invalid('hold', hold);
  return {
    id: 'toggle',
    install(context) {
      const { root, viewport, claimMode, claimGesture, getState, getOptions, setPosition } =
        context;
      const controller = new AbortController();
      const { signal } = controller;
      /** While holding: the pointer, and the position to go back to. */
      let held: { id: number; position: number } | null = null;

      const firstShown = () => {
        const { position, reverse } = getState();
        return (reverse ? 100 - position : position) >= 50;
      };
      const show = (first: boolean, source: 'pointer' | 'keyboard') =>
        setPosition(first !== getState().reverse ? 100 : 0, source);
      const release = () => {
        if (!held) return;
        const { position } = held;
        held = null;
        setPosition(position, 'pointer');
      };

      const group = document.createElement('div');
      group.className = 'compare-slide__toggle';
      group.setAttribute('role', 'group');
      const buttons = [true, false].map((first) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.addEventListener('click', (event) =>
          // A click without a pointer comes from the keyboard or a screen reader.
          show(first, event.detail ? 'pointer' : 'keyboard'),
        );
        group.append(button);
        return button;
      });
      viewport.append(group);

      // The position stays where it is while the mouse hovers.
      claimMode('toggle', () => getState().position);
      claimGesture((event) => {
        if (hold && !held && !group.contains(event.target as Node)) {
          held = { id: event.pointerId, position: getState().position };
          // Without this, a release outside the window would go unnoticed.
          root.setPointerCapture(event.pointerId);
          show(!firstShown(), 'pointer');
        }
        return true;
      });

      const onImage = (event: Event) => !group.contains(event.target as Node);
      root.addEventListener(
        'click',
        (event) => {
          const { disabled, clickToMove } = getOptions();
          if (!hold && !disabled && clickToMove && onImage(event)) show(!firstShown(), 'pointer');
        },
        { signal },
      );
      // No native image dragging or text selection, which would end a hold.
      root.addEventListener('mousedown', (event) => onImage(event) && event.preventDefault(), {
        signal,
      });
      root.addEventListener('contextmenu', (event) => held && event.preventDefault(), { signal });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        window.addEventListener(type, (event) => event.pointerId === held?.id && release(), {
          signal,
        });
      }
      window.addEventListener('blur', release, { signal });

      context.onRender(({ disabled }) => {
        if (disabled) release();
        const { labels, sliderLabel, keyboard } = getOptions();
        const first = firstShown();
        group.setAttribute('aria-label', sliderLabel);
        root.setAttribute('data-cs-show', first ? 'before' : 'after');
        buttons.forEach((button, i) => {
          button.textContent = i ? labels.after : labels.before;
          button.disabled = disabled;
          button.tabIndex = keyboard ? 0 : -1;
          button.setAttribute('aria-pressed', String(first === !i));
        });
      });
      return () => {
        controller.abort();
        root.removeAttribute('data-cs-show');
        group.remove();
      };
    },
  };
}
