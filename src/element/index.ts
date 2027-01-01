import { CompareSlide } from '../core/CompareSlide';
import { attributes, defaults, mergeOptions, readAttributes } from '../core/options';
import type { CompareSlideOptions, Orientation } from '../core/types';

export interface CompareSlideElement extends HTMLElement {
  /** The controller, or null until both images are present. */
  readonly instance: CompareSlide | null;
  /** Options that cannot be attributes, such as `plugins` or `valueText`. Attributes win. */
  options: CompareSlideOptions;
  position: number;
  orientation: Orientation;
  reverse: boolean;
  disabled: boolean;
  reset(): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'compare-slide': CompareSlideElement;
  }
}

/**
 * Registers the custom element. Calling it again is harmless, and it does
 * nothing on a server. The class is created here, not at import time, because
 * HTMLElement does not exist on a server.
 */
export function defineCompareSlideElement(tag = 'compare-slide'): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;

  class Element extends HTMLElement implements CompareSlideElement {
    static observedAttributes = Object.keys(attributes);

    instance: CompareSlide | null = null;
    #options: CompareSlideOptions = {};
    #layers: globalThis.Element[] = [];
    /** Survives reconnects and swapped images. */
    #position: number | undefined;
    #observer = new MutationObserver(() => this.#sync());

    connectedCallback(): void {
      // Frameworks may set properties before the element is upgraded.
      for (const name of ['options', 'position', 'orientation', 'reverse', 'disabled'] as const) {
        if (Object.hasOwn(this, name)) {
          const value = this[name];
          delete (this as Partial<CompareSlideElement>)[name];
          Object.assign(this, { [name]: value });
        }
      }
      this.#observer.observe(this, { childList: true });
      this.#sync();
    }

    disconnectedCallback(): void {
      // Moving an element disconnects and reconnects it in the same task.
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.#observer.disconnect();
        this.#stop();
      });
    }

    attributeChangedCallback(name: string): void {
      if (name === 'position') this.#position = undefined;
      this.instance?.update(this.#resolve());
    }

    get options(): CompareSlideOptions {
      return this.#options;
    }
    set options(value: CompareSlideOptions) {
      this.#options = value;
      this.#stop();
      if (this.isConnected) this.#sync();
    }

    get position(): number {
      return this.instance?.getPosition() ?? this.#resolve().position;
    }
    set position(value: number) {
      const { position } = mergeOptions(defaults, { position: Number(value) });
      this.#position = position;
      this.instance?.setPosition(position);
    }

    get orientation(): Orientation {
      return this.#resolve().orientation;
    }
    set orientation(value: Orientation) {
      this.setAttribute('orientation', value);
    }

    get reverse(): boolean {
      return this.#resolve().reverse;
    }
    set reverse(value: boolean) {
      this.setAttribute('reverse', String(Boolean(value)));
    }

    get disabled(): boolean {
      return this.#resolve().disabled;
    }
    set disabled(value: boolean) {
      this.setAttribute('disabled', String(Boolean(value)));
    }

    reset(): void {
      this.instance?.reset();
    }

    #resolve() {
      const options = mergeOptions(mergeOptions(defaults, this.#options), readAttributes(this));
      const position = this.instance?.getPosition() ?? this.#position;
      return this.#position === undefined ? options : { ...options, position: position! };
    }

    /** Starts when two images exist, and restarts when a framework swaps them. */
    #sync(): void {
      const layers = [...this.children].filter((el) => /^(img|picture)$/i.test(el.tagName));
      if (
        layers.length === this.#layers.length &&
        layers.every((el, i) => el === this.#layers[i])
      ) {
        return;
      }
      this.#stop();
      const options = this.#resolve();
      const multiple = options.plugins.some((plugin) => plugin.multiple);
      if (layers.length < 2 || (layers.length > 2 && !multiple)) return;
      this.instance = new CompareSlide(this, options);
      this.#layers = layers;
      this.#position = this.instance.getPosition();
      this.instance.on('change', ({ position }) => (this.#position = position));
    }

    #stop(): void {
      this.instance?.destroy();
      this.instance = null;
      this.#layers = [];
    }
  }

  customElements.define(tag, Element);
}
