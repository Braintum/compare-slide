import type { ComparePlugin, PluginContext } from '../../core/types';

const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export type FullscreenCorner = (typeof corners)[number];

export interface FullscreenOptions {
  /** Where the button sits. Default `bottom-right`. */
  corner?: FullscreenCorner;
  /** Name of the button. Default `Enter full screen`. */
  enterLabel?: string;
  /** Name of the button while full screen is on. Default `Exit full screen`. */
  exitLabel?: string;
  /** Called after full screen was entered or left, whatever caused it. */
  onChange?: (active: boolean) => void;
}

/** The plugin itself, with methods for your own buttons. */
export interface FullscreenPlugin extends ComparePlugin {
  /** Browsers only allow this right after a click or key press. Otherwise it fills the window. */
  enter(): Promise<void>;
  exit(): Promise<void>;
}

interface Controls {
  enter(): Promise<void>;
  exit(): Promise<void>;
}

const SVG = 'http://www.w3.org/2000/svg';
const ENTER = 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5';
const EXIT = 'M8 3v5H3M21 8h-5V3M16 21v-5h5M3 16h5v5';

const fail = (message: string): never => {
  throw new TypeError(`[compare-slide] ${message}`);
};

/** Adds a button that shows the comparison on the whole screen. Use one for each comparison. */
export function fullscreen(options: FullscreenOptions = {}): FullscreenPlugin {
  const {
    corner = 'bottom-right',
    enterLabel = 'Enter full screen',
    exitLabel = 'Exit full screen',
    onChange,
  } = options;
  if (!corners.includes(corner)) fail(`Invalid corner: ${String(corner)}`);
  let controls: Controls | null = null;

  const install = ({ root, viewport, getOptions, onRender }: PluginContext): (() => void) => {
    if (controls) fail('Use a new fullscreen() for each comparison');
    const controller = new AbortController();
    const { signal } = controller;
    /** `screen` is the browser's full screen, `window` our replacement for it. */
    let active: 'screen' | 'window' | null = null;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `compare-slide__fullscreen compare-slide__fullscreen--${corner}`;
    const icon = document.createElementNS(SVG, 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    const path = icon.appendChild(document.createElementNS(SVG, 'path'));
    button.append(icon);
    viewport.append(button);

    const label = () => {
      path.setAttribute('d', active ? EXIT : ENTER);
      button.title = active ? exitLabel : enterLabel;
      button.setAttribute('aria-label', button.title);
    };
    const set = (next: typeof active) => {
      if (next === active) return;
      active = next;
      if (next) root.setAttribute('data-cs-fullscreen', next);
      else {
        root.removeAttribute('data-cs-fullscreen');
        root.style.removeProperty('--cs-ratio');
      }
      label();
      onChange?.(Boolean(next));
    };

    const enter = async () => {
      if (active) return;
      // The frame keeps its shape, so that 0 and 100 stay at the edges of the image.
      const { clientWidth, clientHeight } = viewport;
      const ratio = clientWidth && clientHeight ? clientWidth / clientHeight : 1.5;
      root.style.setProperty('--cs-ratio', String(ratio));
      try {
        await root.requestFullscreen();
        // Destroyed while the browser was asking.
        if (signal.aborted && root.matches(':fullscreen')) await document.exitFullscreen();
      } catch {
        // Not supported, as on many iPhones, or not allowed, as in some iframes.
        if (signal.aborted || active) return;
        set('window');
        if ('popover' in root) {
          // Above everything else on the page, whatever the slider is nested in.
          root.popover = 'manual';
          root.showPopover();
        }
      }
    };
    const exit = async () => {
      if (active === 'window') {
        root.removeAttribute('popover');
        set(null);
      } else if (active && root.matches(':fullscreen')) await document.exitFullscreen();
    };

    // Also fires when the browser leaves full screen by itself, for example with Escape.
    root.addEventListener(
      'fullscreenchange',
      (event) => {
        if (event.target === root) set(root.matches(':fullscreen') ? 'screen' : null);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (active !== 'window' || event.key !== 'Escape') return;
        // Close only this, not a dialog around it.
        event.preventDefault();
        event.stopPropagation();
        void exit();
      },
      { signal, capture: true },
    );
    // Focus is never trapped. Tabbing on to the page behind closes the window view.
    root.addEventListener(
      'focusout',
      ({ relatedTarget }) => {
        if (active === 'window' && relatedTarget && !root.contains(relatedTarget as Node)) {
          void exit();
        }
      },
      { signal },
    );
    root.addEventListener('wheel', (event) => active === 'window' && event.preventDefault(), {
      signal,
      passive: false,
    });

    button.addEventListener('click', () => void (active ? exit() : enter()));
    // A press on the button is not a press on the image.
    for (const type of ['pointerdown', 'mousedown', 'click']) {
      button.addEventListener(type, (event) => event.stopPropagation());
    }
    onRender(() => (button.tabIndex = getOptions().keyboard ? 0 : -1));
    label();
    controls = { enter, exit };

    return () => {
      controls = null;
      controller.abort();
      void exit().catch(() => {});
      set(null);
      root.style.removeProperty('--cs-ratio');
      button.remove();
    };
  };

  return {
    id: 'fullscreen',
    install,
    enter: async () => controls?.enter(),
    exit: async () => controls?.exit(),
  };
}
