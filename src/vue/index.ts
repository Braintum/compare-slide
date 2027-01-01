import {
  defineComponent,
  Fragment,
  h,
  markRaw,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type ImgHTMLAttributes,
  type PropType,
  type VNode,
} from 'vue';
import { CompareSlide as Core } from '../core/CompareSlide';
import { defaults } from '../core/options';
import type {
  CompareSlideEvents,
  ComparePlugin,
  DragArea,
  LabelOptions,
  ObjectFit,
  Orientation,
} from '../core/types';
import { pickOptions, staticAttributes, staticStyle } from '../core/wrapper';

/** What a template ref on the component gives you. */
export interface CompareSlideExposed {
  instance: Core | null;
}

/** The images in a slot, including those from `v-for`. Skips comments and text. */
const images = (nodes: VNode[]): VNode[] =>
  nodes.flatMap((node) =>
    node.type === Fragment
      ? images(node.children as VNode[])
      : typeof node.type === 'symbol'
        ? []
        : node,
  );

/** `default: undefined` stops Vue from turning a missing boolean into `false`. */
const flag = { type: Boolean, default: undefined };

export const CompareSlide = defineComponent({
  name: 'CompareSlide',
  props: {
    /** Attributes for the first image. Use the default slot instead for `<picture>`. */
    before: Object as PropType<ImgHTMLAttributes>,
    /** Attributes for the second image. */
    after: Object as PropType<ImgHTMLAttributes>,
    orientation: String as PropType<Orientation>,
    reverse: flag,
    /** Supports `v-model:position`. */
    position: Number,
    disabled: flag,
    clickToMove: flag,
    hover: flag,
    keyboard: flag,
    keyboardStep: Number,
    dragArea: String as PropType<DragArea>,
    aspectRatio: String,
    objectFit: String as PropType<ObjectFit>,
    objectPosition: String,
    labels: Object as PropType<LabelOptions>,
    sliderLabel: String,
    valueText: Function as PropType<(position: number) => string>,
    handle: Object as PropType<Element>,
    plugins: Array as PropType<ComparePlugin[]>,
  },
  emits: {
    'update:position': (_position: number) => true,
    change: (_detail: CompareSlideEvents['change']) => true,
    ready: (_detail: CompareSlideEvents['ready']) => true,
    dragstart: (_detail: CompareSlideEvents['dragstart']) => true,
    dragend: (_detail: CompareSlideEvents['dragend']) => true,
    error: (_detail: CompareSlideEvents['error']) => true,
  },
  setup(props, { emit, expose, slots }) {
    const root = shallowRef<HTMLElement>();
    const instance = shallowRef<Core | null>(null);
    const resolve = () => {
      const { before: _before, after: _after, ...options } = props;
      return pickOptions(options).options;
    };
    // Written once. After mounting, the core owns these values.
    const first = resolve();
    const initial = { ...staticAttributes(first), style: staticStyle(first) };

    onMounted(() => {
      const core = markRaw(new Core(root.value!, resolve()));
      core.on('change', (detail) => {
        emit('update:position', detail.position);
        emit('change', detail);
      });
      core.on('ready', (detail) => emit('ready', detail));
      core.on('dragstart', (detail) => emit('dragstart', detail));
      core.on('dragend', (detail) => emit('dragend', detail));
      core.on('error', (detail) => emit('error', detail));
      instance.value = core;
    });
    onBeforeUnmount(() => {
      instance.value?.destroy();
      instance.value = null;
    });

    // Position is separate: other prop changes must not undo what the user dragged.
    watch(
      () => {
        const { position: _position, plugins: _plugins, ...others } = resolve();
        return others;
      },
      (options) => instance.value?.update(options),
      { flush: 'post' },
    );
    watch(
      () => props.position ?? defaults.position,
      (position) => instance.value?.setPosition(position),
      { flush: 'post' },
    );

    expose({ instance });

    return () => {
      const layers: VNode[] =
        (slots.default && images(slots.default())) ??
        [props.before, props.after].map((image) => h('img', { alt: '', ...image }));
      return h(
        'div',
        { ...initial, ref: root, class: 'compare-slide' },
        layers.map((node, i) =>
          h(node, { class: i ? 'compare-slide__after' : 'compare-slide__before' }),
        ),
      );
    };
  },
});

export default CompareSlide;
export { defaults };
export type * from '../core/types';
