import type { ComparePlugin, PluginContext } from '../../core/types';
import type { MultiImagePlugin } from '../multi-image';
import type { ZoomPlugin, ZoomView } from '../zoom';

export interface SyncOptions {
  /** Link the dividers. Default `true`. */
  position?: boolean;
  /** Link zoom and pan, for sliders that use `zoom()`. Default `true`. */
  zoom?: boolean;
}

/** The plugin itself, with methods that apply to every slider it was given to. */
export interface SyncPlugin extends ComparePlugin {
  /** Links the sliders again. They line up at the next change. */
  enable(): void;
  /** Lets every slider move on its own. */
  disable(): void;
}

/** One thing that sliders can share. */
interface Channel {
  /** Only channels with the same key are linked. */
  key: string;
  event: string;
  /** Attribute that is set while a change glides. */
  glide: string;
  read(): unknown;
  write(value: unknown): void;
}

interface Member {
  root: HTMLElement;
  channels: Channel[];
}

/** Links sliders. Unlike other plugins, give the same `sync()` to each of them. */
export function sync(options: SyncOptions = {}): SyncPlugin {
  const { position = true, zoom = true } = options;
  for (const [name, value] of Object.entries({ position, zoom })) {
    if (typeof value !== 'boolean') {
      throw new TypeError(`[compare-slide] Invalid ${name}: ${String(value)}`);
    }
  }
  const members = new Set<Member>();
  /** The latest value of each channel, for sliders that join later. */
  const shared = new Map<string, unknown>();
  let enabled = true;
  /** The changes we make ourselves must not start another round. */
  let busy = false;

  const channels = (context: PluginContext): Channel[] => {
    const { layers, getState, getOptions, setPosition } = context;
    const find = <T extends ComparePlugin>(id: string) =>
      getOptions().plugins.find((plugin) => plugin.id === id) as T | undefined;
    const multi = find<MultiImagePlugin>('multi-image');
    const closer = find<ZoomPlugin>('zoom');
    const list: Channel[] = [];
    if (position && multi) {
      list.push({
        // Dividers only match if there are equally many.
        key: `positions-${layers.length}`,
        event: 'multi-image',
        glide: 'multi-glide',
        read: () => multi.getPositions(),
        write: (value) => multi.setPositions(value as number[]),
      });
    } else if (position) {
      list.push({
        key: 'position',
        event: 'change',
        glide: 'glide',
        read: () => getState().position,
        write: (value) => setPosition(value as number, 'sync'),
      });
    }
    if (zoom && closer) {
      list.push({
        key: 'zoom',
        event: 'zoom',
        glide: 'zoom-glide',
        read: () => closer.getView(),
        write: (value) => closer.setView(value as ZoomView),
      });
    }
    return list;
  };

  /** Brings one slider, or all others, to the shared value. */
  const apply = (key: string, targets: Iterable<Member>, leader?: HTMLElement) => {
    busy = true;
    try {
      for (const { root, channels } of targets) {
        const channel = root !== leader && channels.find((other) => other.key === key);
        if (!channel) continue;
        channel.write(shared.get(key));
        // A click glides, a drag does not. The others do the same.
        const glide = `data-cs-${channel.glide}`;
        root.toggleAttribute(glide, Boolean(leader?.hasAttribute(glide)));
      }
    } finally {
      busy = false;
    }
  };

  const install = (context: PluginContext): (() => void) => {
    const { root } = context;
    const controller = new AbortController();
    const { signal } = controller;
    const member: Member = { root, channels: channels(context) };
    members.add(member);

    for (const { key, event, read } of member.channels) {
      root.addEventListener(
        `compare-slide:${event}`,
        ({ target }) => {
          if (busy || !enabled || target !== root) return;
          shared.set(key, read());
          // A handler may destroy a slider meanwhile.
          apply(key, [...members], root);
        },
        { signal },
      );
    }
    // Later than the constructor, so that plugins listed after this one are ready too.
    queueMicrotask(() => {
      if (signal.aborted || !enabled) return;
      for (const { key, read } of member.channels) {
        if (shared.has(key)) apply(key, [member]);
        else shared.set(key, read());
      }
    });

    return () => {
      controller.abort();
      members.delete(member);
      if (!members.size) shared.clear();
    };
  };

  return {
    id: 'sync',
    install,
    enable: () => void (enabled = true),
    disable: () => {
      enabled = false;
      // Out of date by the time the sliders are linked again.
      shared.clear();
    },
  };
}
