import type { ComparePlugin, Locate, PluginContext } from './types';

type BaseContext = Pick<
  PluginContext,
  'root' | 'viewport' | 'layers' | 'getState' | 'getOptions' | 'setPosition' | 'on'
>;

/** Installs plugins in order. On failure everything already installed is rolled back. */
export class PluginHost {
  private cleanups: (() => void)[] = [];
  private renderers = new Set<Parameters<PluginContext['onRender']>[0]>();
  /** Set by the plugin that owns the mode. */
  locate: Locate | undefined;
  private gestureHandler: ((event: PointerEvent) => boolean) | null = null;

  constructor(
    private base: BaseContext,
    private setMode: (id: string | null) => void,
  ) {}

  install(plugins: readonly ComparePlugin[]): void {
    const ids = new Set<string>();
    for (const plugin of plugins) {
      const { id } = plugin;
      if (ids.has(id)) throw new Error(`[compare-slide] Duplicate plugin: ${id}`);
      const missing = plugin.requires?.find((required) => !ids.has(required));
      if (missing) throw new Error(`[compare-slide] Plugin ${id} needs ${missing} before it`);
      const cleanup = plugin.install(this.context(id));
      if (cleanup) this.cleanups.push(cleanup);
      ids.add(id);
    }
  }

  render(): void {
    if (this.renderers.size) {
      const state = this.base.getState();
      this.renderers.forEach((renderer) => renderer(state));
    }
  }

  gesture(event: PointerEvent): boolean {
    return this.gestureHandler?.(event) ?? false;
  }

  destroy(): void {
    // One faulty cleanup must not stop the others.
    for (const cleanup of this.cleanups.splice(0).reverse()) {
      try {
        cleanup();
      } catch (error) {
        console.error(error);
      }
    }
  }

  private modeOwner = '';

  private context(owner: string): PluginContext {
    const { base, cleanups, renderers } = this;
    return {
      ...base,
      onRender(callback) {
        renderers.add(callback);
        cleanups.push(() => renderers.delete(callback));
        callback(base.getState());
      },
      schedule(callback) {
        const frame = requestAnimationFrame(callback);
        cleanups.push(() => cancelAnimationFrame(frame));
      },
      claimMode: (id, locate) => {
        if (this.modeOwner) this.conflict(owner, 'mode');
        this.modeOwner = owner;
        this.locate = locate;
        this.setMode(id);
        cleanups.push(() => {
          this.modeOwner = '';
          this.locate = undefined;
          this.setMode(null);
        });
      },
      claimGesture: (handler) => {
        if (this.gestureHandler) this.conflict(owner, 'gesture');
        this.gestureHandler = handler;
        cleanups.push(() => (this.gestureHandler = null));
      },
      addCleanup: (callback) => void cleanups.push(callback),
    };
  }

  private conflict(owner: string, what: string): never {
    throw new Error(`[compare-slide] Plugin ${owner}: another plugin already owns the ${what}`);
  }
}
