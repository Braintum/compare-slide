import { clamp } from '../../core/geometry';
import type { ComparePlugin, PluginContext } from '../../core/types';

const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export type ZoomCorner = (typeof corners)[number];

/** What is visible. It does not depend on the size of the slider, so it can be stored or shared. */
export interface ZoomView {
  /** 1 shows the whole image. */
  scale: number;
  /** The point of the image in the middle of the frame, in percent from the left. */
  x: number;
  /** The same, in percent from the top. */
  y: number;
}

export interface ZoomOptions {
  /** How far people can zoom in. Default `4`. */
  maxScale?: number;
  /** Zoom with the mouse wheel alone. Otherwise it needs Ctrl or a pinch. Default `false`. */
  wheel?: boolean;
  /** Where the buttons sit. Default `bottom-right`. */
  corner?: ZoomCorner;
  /** Name of the button. Default `Zoom in`. */
  inLabel?: string;
  /** Name of the button. Default `Zoom out`. */
  outLabel?: string;
  /** Name of the button that shows the whole image again. Default `Reset zoom`. */
  resetLabel?: string;
  /** Called after every change, whatever caused it. */
  onChange?: (view: ZoomView) => void;
}

/** The plugin itself, with methods that work while it is in use. */
export interface ZoomPlugin extends ComparePlugin {
  getView(): ZoomView;
  /** Changes one or more values. What is out of range moves to the nearest valid value. */
  setView(view: Partial<ZoomView>): void;
  /** Shows the whole image again. */
  reset(): void;
}

type Point = [x: number, y: number];

const SVG = 'http://www.w3.org/2000/svg';
const OUT = 'M5 12h14';
const IN = 'M12 5v14M5 12h14';
const RESET = 'M4 4v5h5M4.6 9a8 8 0 1 1-.5 4';
/** Zoom factor of a button or key press. */
const STEP = 1.5;
/** Movement in px before a press pans instead of being a click. */
const SLOP = 4;

const whole: ZoomView = { scale: 1, x: 50, y: 50 };

const fail = (message: string): never => {
  throw new TypeError(`[compare-slide] ${message}`);
};

/** Zooms the images together while the divider stays in place. Use one for each comparison. */
export function zoom(options: ZoomOptions = {}): ZoomPlugin {
  const {
    maxScale = 4,
    wheel = false,
    corner = 'bottom-right',
    inLabel = 'Zoom in',
    outLabel = 'Zoom out',
    resetLabel = 'Reset zoom',
    onChange,
  } = options;
  if (!(maxScale >= 1 && Number.isFinite(maxScale))) fail(`Invalid maxScale: ${maxScale}`);
  if (!corners.includes(corner)) fail(`Invalid corner: ${String(corner)}`);

  let view = whole;
  let draw: ((glide: boolean) => void) | null = null;
  let element: HTMLElement;

  /** The images always cover the frame, so nothing empty comes into view. */
  const set = (next: ZoomView, glide = false): boolean => {
    const scale = clamp(next.scale, 1, maxScale);
    const edge = 50 / scale;
    const x = clamp(next.x, edge, 100 - edge);
    const y = clamp(next.y, edge, 100 - edge);
    if (!draw || (scale === view.scale && x === view.x && y === view.y)) return false;
    view = { scale, x, y };
    draw(glide);
    onChange?.({ ...view });
    const detail: ZoomView = { ...view };
    element.dispatchEvent(new CustomEvent('compare-slide:zoom', { detail, bubbles: true }));
    return true;
  };
  const step = (factor: number) => set({ ...view, scale: view.scale * factor }, true);

  /** The view in which the spot of the image that was at `start` is at `end`. */
  const around = (from: ZoomView, start: Point, end: Point, to: number): ZoomView => {
    const scale = clamp(to, 1, maxScale);
    return {
      scale,
      x: from.x + start[0] / from.scale - end[0] / scale,
      y: from.y + start[1] / from.scale - end[1] / scale,
    };
  };

  const install = (context: PluginContext): (() => void) => {
    const { root, viewport, layers, getOptions, claimGesture, cancelPress } = context;
    if (draw) fail('Use a new zoom() for each comparison');
    element = root;
    const controller = new AbortController();
    const { signal } = controller;

    const group = document.createElement('div');
    group.className = `compare-slide__zoom compare-slide__zoom--${corner}`;
    group.setAttribute('role', 'group');
    const add = (name: string, label: string, shape: string, action: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `compare-slide__zoom-${name}`;
      button.title = label;
      button.setAttribute('aria-label', label);
      const icon = document.createElementNS(SVG, 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('aria-hidden', 'true');
      icon.appendChild(document.createElementNS(SVG, 'path')).setAttribute('d', shape);
      button.append(icon);
      button.addEventListener('click', action);
      group.append(button);
      return button;
    };
    const out = add('out', outLabel, OUT, () => step(1 / STEP));
    const into = add('in', inLabel, IN, () => step(STEP));
    const back = add('reset', resetLabel, RESET, () => set(whole, true));
    const status = document.createElement('span');
    status.className = 'compare-slide__zoom-status';
    status.setAttribute('role', 'status');
    group.append(status);
    // A press on a button is not a press on the image.
    for (const type of ['pointerdown', 'mousedown', 'click']) {
      group.addEventListener(type, (event) => event.stopPropagation());
    }
    viewport.append(group);

    draw = (glide) => {
      const { scale, x, y } = view;
      root.toggleAttribute('data-cs-zoom-glide', glide);
      root.setAttribute('data-cs-zoom', scale > 1 ? 'in' : 'out');
      root.style.setProperty('--cs-zoom', String(scale));
      root.style.setProperty('--cs-pan-x', `${50 - x * scale}%`);
      root.style.setProperty('--cs-pan-y', `${50 - y * scale}%`);
      // `disabled` would drop the keyboard focus at the last step.
      out.setAttribute('aria-disabled', String(scale === 1));
      into.setAttribute('aria-disabled', String(scale === maxScale));
      if (scale === 1 && document.activeElement === back) into.focus({ preventScroll: true });
      back.hidden = scale === 1;
      // Buttons and keys report the result. During a pinch this would be a flood.
      if (glide) status.textContent = `${Math.round(scale * 100)}%`;
    };

    /** Measures once, then turns client coordinates into percent from the middle of the frame. */
    const measure = (target: EventTarget | null) => {
      // A glide that is still running would falsify the numbers.
      root.removeAttribute('data-cs-zoom-glide');
      const layer = layers.find((element) => element.contains(target as Node)) ?? layers[0];
      const rect = layer.getBoundingClientRect();
      const { scale, x, y } = view;
      // The box without its transform. Side by side, that is one half of the frame.
      const width = rect.width / scale || 1;
      const height = rect.height / scale || 1;
      const left = rect.left - (width * (50 - x * scale)) / 100;
      const top = rect.top - (height * (50 - y * scale)) / 100;
      return (px: number, py: number): Point => [
        ((px - left) / width) * 100 - 50,
        ((py - top) / height) * 100 - 50,
      ];
    };

    /** Only controls inside the overlay receive pointers, so everything else is the image. */
    const onImage = (event: Event) => !viewport.contains(event.target as Node);

    /* Dragging and pinching. */

    /** Pointers that started on the image, by id. */
    const pointers = new Map<number, Point>();
    let locate = measure(null);
    let base = { view, at: [0, 0] as Point, distance: 1 };
    /** The press became a pan or pinch, so the click that may follow does not count. */
    let active = false;

    /** Starts over from where the fingers are now: their middle, and the distance between them. */
    const grip = () => {
      const [a, b = a] = [...pointers.values()] as [Point, Point?];
      return {
        view,
        at: locate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
        distance: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
      };
    };
    const begin = () => {
      active = true;
      root.setAttribute('data-cs-panning', '');
      for (const id of pointers.keys()) root.setPointerCapture(id);
      base = grip();
    };
    const release = (id?: number) => {
      if (id === undefined) pointers.clear();
      else if (!pointers.delete(id)) return;
      if (pointers.size) base = grip();
      else root.removeAttribute('data-cs-panning');
    };

    // While zoomed in, dragging the image pans. The handle and clicks keep moving the divider.
    claimGesture((event) => view.scale > 1 && onImage(event) && 'drag');
    root.addEventListener(
      'pointerdown',
      (event) => {
        if (event.isPrimary) {
          // Anything still held got lost on the way.
          release();
          active = false;
        }
        if (getOptions().disabled || event.button !== 0 || !onImage(event)) return;
        if (!pointers.size) locate = measure(event.target);
        pointers.set(event.pointerId, [event.clientX, event.clientY]);
        if (pointers.size > 1) {
          cancelPress();
          begin();
        }
      },
      { signal },
    );
    window.addEventListener(
      'pointermove',
      ({ pointerId, clientX, clientY }) => {
        const last = pointers.get(pointerId);
        if (!last) return;
        const zoomed = view.scale > 1;
        if (!active && zoomed && Math.hypot(clientX - last[0], clientY - last[1]) <= SLOP) return;
        pointers.set(pointerId, [clientX, clientY]);
        if (active) {
          const { at, distance } = grip();
          set(around(base.view, base.at, at, (base.view.scale * distance) / base.distance));
        } else if (zoomed) begin();
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, (event) => release(event.pointerId), { signal });
    }
    root.addEventListener(
      'lostpointercapture',
      // Taking over a finger from the image it started on sends one too.
      (event) => event.target === root && release(event.pointerId),
      { signal },
    );
    window.addEventListener('blur', () => release(), { signal });
    // No native image dragging or text selection.
    root.addEventListener(
      'mousedown',
      (event) => view.scale > 1 && onImage(event) && event.preventDefault(),
      { signal },
    );
    root.addEventListener(
      'click',
      (event) => {
        if (!active || !onImage(event)) return;
        event.preventDefault();
        event.stopPropagation();
      },
      { signal, capture: true },
    );
    root.addEventListener(
      'touchmove',
      (event) => pointers.size && active && event.cancelable && event.preventDefault(),
      { signal, passive: false },
    );

    /* Wheel and trackpad. Browsers report a trackpad pinch as a wheel with Ctrl. */
    root.addEventListener(
      'wheel',
      (event) => {
        const { ctrlKey, deltaMode, deltaY, clientX, clientY } = event;
        // Nothing behind a full screen slider can scroll.
        const plain = wheel || root.hasAttribute('data-cs-fullscreen');
        if (getOptions().disabled || !deltaY || !(ctrlKey || plain)) return;
        const pixels = clamp(deltaY * (deltaMode ? 16 : 1) * (ctrlKey ? 5 : 1), -120, 120);
        const at = measure(event.target)(clientX, clientY);
        const changed = set(around(view, at, at, view.scale * Math.exp(-pixels / 500)));
        // At either end the page scrolls on, so the slider is never a trap.
        if (changed || ctrlKey) event.preventDefault();
      },
      { signal, passive: false },
    );
    // Safari on a Mac has its own events for a trackpad pinch. On iPhones they come with touches.
    for (const type of ['gesturestart', 'gesturechange']) {
      root.addEventListener(
        type,
        (event) => {
          if (getOptions().disabled) return;
          event.preventDefault();
          if (pointers.size) return;
          const { scale, clientX, clientY } = event as MouseEvent & { scale: number };
          if (type === 'gesturestart') {
            base = { view, at: measure(event.target)(clientX, clientY), distance: 1 };
          } else set(around(base.view, base.at, base.at, base.view.scale * scale));
        },
        { signal },
      );
    }

    root.addEventListener(
      'keydown',
      (event) => {
        const { key } = event;
        const { disabled, keyboard } = getOptions();
        if (disabled || !keyboard || event.altKey || event.ctrlKey || event.metaKey) return;
        const arrow = /^Arrow(.+)/.exec(key)?.[1];
        if (key === '+' || key === '=') step(STEP);
        else if (key === '-') step(1 / STEP);
        else if (key === '0') set(whole, true);
        else if (arrow && view.scale > 1 && group.contains(event.target as Node)) {
          // On the slider itself, arrows move the divider.
          const axis = /Left|Right/.test(arrow) ? 'x' : 'y';
          const by = (/Left|Up/.test(arrow) ? -20 : 20) / view.scale;
          set({ ...view, [axis]: view[axis] + by }, true);
        } else return;
        event.preventDefault();
      },
      { signal },
    );

    context.onRender(({ disabled }) => {
      const { keyboard, sliderLabel } = getOptions();
      if (disabled) release();
      // The divider has its own glide, and only one can run.
      root.removeAttribute('data-cs-zoom-glide');
      group.setAttribute('aria-label', sliderLabel);
      for (const button of [out, into, back]) {
        button.disabled = disabled;
        button.tabIndex = keyboard ? 0 : -1;
      }
    });
    draw(false);

    return () => {
      draw = null;
      controller.abort();
      for (const name of ['--cs-zoom', '--cs-pan-x', '--cs-pan-y']) root.style.removeProperty(name);
      group.remove();
    };
  };

  return {
    id: 'zoom',
    install,
    getView: () => ({ ...view }),
    setView: (next) => {
      const all = { ...view, ...next };
      if (![all.scale, all.x, all.y].every(Number.isFinite)) {
        fail(`Invalid view: ${JSON.stringify(next)}`);
      }
      set(all);
    },
    reset: () => void set(whole),
  };
}
