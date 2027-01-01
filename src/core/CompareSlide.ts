import { clamp } from './geometry';
import { attachInput } from './input';
import { defaults, mergeOptions, readAttributes } from './options';
import { PluginHost } from './plugins';
import type {
  ChangeSource,
  CompareSlideEventName,
  CompareSlideEvents,
  CompareSlideHandler,
  CompareSlideOptions,
  CompareState,
  Orientation,
  ResolvedOptions,
} from './types';
import { findLayers, View } from './view';

const instances = new WeakMap<Element, CompareSlide>();

function resolve(target: HTMLElement | string): HTMLElement {
  if (typeof target !== 'string') {
    if (target instanceof HTMLElement) return target;
    throw new TypeError('[compare-slide] Expected an HTMLElement or a selector');
  }
  const found = document.querySelectorAll<HTMLElement>(target);
  if (found.length !== 1) {
    throw new Error(`[compare-slide] "${target}" matched ${found.length} elements, expected 1`);
  }
  return found[0]!;
}

/** A before/after comparison bound to one container element. */
export class CompareSlide {
  /** The container element. */
  readonly element: HTMLElement;
  /** Resolves when both images have loaded or failed, or on destroy. Never rejects. */
  readonly ready: Promise<void>;

  private o: ResolvedOptions;
  private initial: Pick<ResolvedOptions, 'position' | 'orientation' | 'reverse'>;
  private view: View;
  private input: ReturnType<typeof attachInput>;
  private plugins: PluginHost;
  private handlers = new Map<string, Set<(detail: never) => void>>();
  private teardown = new AbortController();
  private destroyed = false;

  constructor(target: HTMLElement | string, options: CompareSlideOptions = {}) {
    const root = (this.element = resolve(target));
    if (instances.has(root)) {
      throw new Error(
        '[compare-slide] This element already has an instance. Use CompareSlide.get()',
      );
    }
    const o = (this.o = mergeOptions(
      mergeOptions(defaults, readAttributes(root, 'data-')),
      options,
    ));
    this.initial = { position: o.position, orientation: o.orientation, reverse: o.reverse };
    const layers = findLayers(
      root,
      o.plugins.some((plugin) => plugin.multiple),
    );

    this.view = new View(root, layers);
    this.input = attachInput(root, this.view, {
      options: () => this.o,
      position: () => this.o.position,
      move: (position, source, glide) => this.commit(position, source, glide),
      dragStart: () => this.emit('dragstart', { position: this.o.position }),
      dragEnd: (cancelled) => this.emit('dragend', { position: this.o.position, cancelled }),
      gesture: (event) => this.plugins.gesture(event),
      locate: (...args) => this.plugins.locate?.(...args),
    });
    this.plugins = new PluginHost(
      {
        root,
        viewport: this.view.ui,
        layers,
        getState: () => this.state(),
        getOptions: () => this.o,
        setPosition: (position, source) => this.setPosition(position, source),
        cancelPress: () => this.input.cancel(),
        on: this.on.bind(this),
      },
      (id) => this.view.attribute('mode', id),
    );
    instances.set(root, this);
    this.view.options(o);
    this.render();
    try {
      this.plugins.install(o.plugins);
    } catch (error) {
      this.destroy();
      throw error;
    }
    this.ready = this.watchImages(layers);
  }

  /** The instance bound to an element, if there is one. */
  static get(element: Element): CompareSlide | undefined {
    return instances.get(element);
  }

  /** Starts every `[data-compare-slide]` container inside `root`. Safe to call repeatedly. */
  static initAll(root: ParentNode = document): CompareSlide[] {
    const found = [...root.querySelectorAll<HTMLElement>('[data-compare-slide]')];
    if (root instanceof HTMLElement && root.matches('[data-compare-slide]')) found.unshift(root);
    return found.flatMap((element) => {
      try {
        return [instances.get(element) ?? new CompareSlide(element)];
      } catch (error) {
        // One broken container must not stop the rest of the page.
        console.error(error, element);
        return [];
      }
    });
  }

  getPosition(): number {
    return this.o.position;
  }

  setPosition(position: number, source: ChangeSource = 'api'): void {
    this.commit(mergeOptions(this.o, { position }).position, source);
  }

  setOrientation(orientation: Orientation): void {
    this.update({ orientation });
  }

  setReverse(reverse: boolean): void {
    this.update({ reverse });
  }

  /** Changes any options except `plugins`. If one value is invalid, nothing changes. */
  update(options: CompareSlideOptions): void {
    if (this.destroyed) return;
    if (options.plugins && options.plugins !== this.o.plugins) {
      throw new Error('[compare-slide] Plugins cannot change after construction');
    }
    const next = mergeOptions(this.o, options);
    const { position } = next;
    if (next.disabled || next.orientation !== this.o.orientation) this.input.cancel();
    this.o = { ...next, position: this.o.position };
    this.view.options(this.o);
    if (position === this.o.position) this.render();
    else this.commit(position, 'api');
  }

  /** Back to the position, orientation and reverse the instance started with. */
  reset(): void {
    this.update(this.initial);
  }

  enable(): void {
    this.update({ disabled: false });
  }

  disable(): void {
    this.update({ disabled: true });
  }

  /** Subscribes to an event and returns a function that unsubscribes. */
  on<K extends CompareSlideEventName>(event: K, handler: CompareSlideHandler<K>): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    set.add(handler);
    return () => this.off(event, handler);
  }

  off<K extends CompareSlideEventName>(event: K, handler: CompareSlideHandler<K>): void {
    this.handlers.get(event)?.delete(handler);
  }

  /** Removes everything the library added and restores the original markup. */
  destroy(): void {
    if (this.destroyed) return;
    this.input.destroy();
    this.destroyed = true;
    this.plugins.destroy();
    this.teardown.abort();
    this.view.destroy();
    instances.delete(this.element);
    this.emit('destroy', {});
    this.handlers.clear();
  }

  private state(): CompareState {
    const { position, orientation, reverse, disabled } = this.o;
    return { position, orientation, reverse, disabled };
  }

  private commit(value: number, source: ChangeSource, glide = false): void {
    const position = clamp(value);
    const previousPosition = this.o.position;
    if (this.destroyed || position === previousPosition) return;
    this.o = { ...this.o, position };
    this.render(glide);
    this.emit('change', { position, previousPosition, source });
  }

  private render(glide = false): void {
    this.view.position(this.o.position, this.o, glide);
    this.plugins.render();
  }

  private emit<K extends CompareSlideEventName>(event: K, detail: CompareSlideEvents[K]): void {
    for (const handler of [...(this.handlers.get(event) ?? [])]) {
      try {
        handler(detail as never);
      } catch (error) {
        // Surface the error without breaking the drag or the other handlers.
        queueMicrotask(() => {
          throw error;
        });
      }
    }
    this.element.dispatchEvent(
      new CustomEvent(`compare-slide:${event}`, { detail, bubbles: true }),
    );
  }

  private async watchImages(layers: readonly HTMLElement[]): Promise<void> {
    const { signal } = this.teardown;
    const failed: HTMLImageElement[] = [];
    // Always asynchronous, so handlers added right after construction are called.
    await Promise.resolve();
    if (signal.aborted) return;
    await Promise.all(
      layers.map(async (layer) => {
        const image = layer.querySelector('img') ?? (layer as HTMLImageElement);
        if (!image.complete) {
          await new Promise((done) => {
            for (const type of ['load', 'error']) image.addEventListener(type, done, { signal });
            signal.addEventListener('abort', done);
          });
        }
        if (this.destroyed || image.naturalWidth) return;
        failed.push(image);
        this.emit('error', {
          error: new Error(
            `[compare-slide] Image failed to load: ${image.currentSrc || image.src}`,
          ),
          image,
        });
      }),
    );
    if (!this.destroyed) this.emit('ready', { failed });
  }
}
