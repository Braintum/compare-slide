import {
  Children,
  cloneElement,
  createElement,
  forwardRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CompareSlide as Core } from '../core/CompareSlide';
import { defaults } from '../core/options';
import type { CompareSlideEvents, CompareSlideOptions } from '../core/types';
import { pickOptions, staticAttributes, staticStyle } from '../core/wrapper';

type Handler<K extends keyof CompareSlideEvents> = (detail: CompareSlideEvents[K]) => void;

export interface CompareSlideProps
  extends
    CompareSlideOptions,
    Omit<
      HTMLAttributes<HTMLDivElement>,
      'onChange' | 'onError' | 'onDragStart' | 'onDragEnd' | 'children'
    > {
  /** Props for the first image. Use `children` instead for `<picture>` or `next/image`. */
  before?: ImgHTMLAttributes<HTMLImageElement>;
  /** Props for the second image. */
  after?: ImgHTMLAttributes<HTMLImageElement>;
  /** Exactly two elements that render an `<img>` or `<picture>`. */
  children?: ReactNode;
  onChange?: Handler<'change'>;
  onReady?: Handler<'ready'>;
  onDragStart?: Handler<'dragstart'>;
  onDragEnd?: Handler<'dragend'>;
  onError?: Handler<'error'>;
}

export type CompareSlideRef = Core;

const useClientLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;
const join = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ');

export const CompareSlide = forwardRef<Core | null, CompareSlideProps>(
  function CompareSlide(props, ref) {
    const { options, rest } = pickOptions(props);
    const {
      before,
      after,
      children,
      className,
      style,
      onChange,
      onReady,
      onDragStart,
      onDragEnd,
      onError,
      ...attributes
    } = rest;

    const root = useRef<HTMLDivElement>(null);
    const [instance, setInstance] = useState<Core | null>(null);
    // Written once. After mounting, the core owns these values.
    const [initial] = useState(() => ({
      style: staticStyle(options) as CSSProperties,
      attributes: staticAttributes(options),
    }));

    const latest = useRef({ options, onChange, onReady, onDragStart, onDragEnd, onError });
    useClientLayoutEffect(() => {
      latest.current = { options, onChange, onReady, onDragStart, onDragEnd, onError };
    });

    useClientLayoutEffect(() => {
      const core = new Core(root.current!, latest.current.options);
      core.on('change', (detail) => latest.current.onChange?.(detail));
      core.on('ready', (detail) => latest.current.onReady?.(detail));
      core.on('dragstart', (detail) => latest.current.onDragStart?.(detail));
      core.on('dragend', (detail) => latest.current.onDragEnd?.(detail));
      core.on('error', (detail) => latest.current.onError?.(detail));
      setInstance(core);
      return () => {
        core.destroy();
        setInstance(null);
      };
    }, []);

    useImperativeHandle<Core | null, Core | null>(ref, () => instance, [instance]);

    // Position is separate: a re-render must not undo what the user dragged.
    const { position, plugins: _plugins, ...others } = options;
    const { labels, ...flat } = others;
    useClientLayoutEffect(() => {
      instance?.update({ ...others });
    }, [instance, ...Object.values(flat), ...Object.values(labels)]);
    useClientLayoutEffect(() => {
      instance?.setPosition(position);
    }, [instance, position]);

    const layers = children
      ? Children.toArray(children).filter(isValidElement)
      : [before, after].map((image, i) => createElement('img', { key: i, alt: '', ...image }));

    return createElement(
      'div',
      {
        ...initial.attributes,
        ...attributes,
        ref: root,
        className: join('compare-slide', className),
        style: { ...initial.style, ...style },
      },
      layers.map((layer, i) => {
        const element = layer as ReactElement<{ className?: string }>;
        return cloneElement(element, {
          className: join(
            i ? 'compare-slide__after' : 'compare-slide__before',
            element.props.className,
          ),
        });
      }),
    );
  },
);

export default CompareSlide;
export { defaults };
export type * from '../core/types';
