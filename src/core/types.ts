import type { CompareSlide } from './CompareSlide';

export type Orientation = 'horizontal' | 'vertical';
export type DragArea = 'handle' | 'container';
export type ObjectFit = 'cover' | 'contain' | 'fill';
export type ChangeSource = 'pointer' | 'keyboard' | 'api' | 'sync' | 'animation';

export interface LabelOptions {
  /** Show the visible labels. Default `false`. */
  enabled?: boolean;
  /** Text for the first image. Also used in the slider's spoken value. Default `Before`. */
  before?: string;
  /** Text for the second image. Default `After`. */
  after?: string;
}

export interface CompareSlideOptions {
  /** Direction the divider travels. Default `horizontal`. */
  orientation?: Orientation;
  /** Reveal the before image from the right/bottom instead of the left/top. Default `false`. */
  reverse?: boolean;
  /** Physical divider position: percent from the left (horizontal) or top (vertical). Default `50`. */
  position?: number;
  /** Turn off user interaction. API calls keep working. Default `false`. */
  disabled?: boolean;
  /** Move the divider to where the user clicks or taps. Default `true`. */
  clickToMove?: boolean;
  /** Follow the mouse without a button pressed. Touch keeps dragging. Default `false`. */
  hover?: boolean;
  /** Allow keyboard control. Default `true`. */
  keyboard?: boolean;
  /** Percentage points per arrow key press. Shift moves ten times as far. Default `1`. */
  keyboardStep?: number;
  /** Where a drag may start. Default `handle`. */
  dragArea?: DragArea;
  /** CSS aspect ratio such as `16 / 9`. Default: the first image's own ratio. */
  aspectRatio?: string;
  /** How images fill the frame. Default `contain`. */
  objectFit?: ObjectFit;
  /** CSS object-position. Default `center`. */
  objectPosition?: string;
  labels?: LabelOptions;
  /** Accessible name of the slider control. Default `Image comparison`. */
  sliderLabel?: string;
  /** Builds the text a screen reader speaks for a position. */
  valueText?: ((position: number) => string) | null;
  /** Element to show inside the round handle instead of the default arrows. */
  handle?: Element | null;
  /** Fixed at construction. */
  plugins?: readonly ComparePlugin[];
}

export type ResolvedOptions = Required<Omit<CompareSlideOptions, 'labels'>> & {
  labels: Required<LabelOptions>;
};

export interface ChangeDetail {
  position: number;
  previousPosition: number;
  source: ChangeSource;
}

export interface CompareSlideEvents {
  /** Both images have finished loading or failing. */
  ready: { failed: HTMLImageElement[] };
  change: ChangeDetail;
  dragstart: { position: number };
  dragend: { position: number; cancelled: boolean };
  /** An image failed to load. */
  error: { error: Error; image: HTMLImageElement };
  destroy: Record<string, never>;
}

export type CompareSlideEventName = keyof CompareSlideEvents;
export type CompareSlideHandler<K extends CompareSlideEventName> = (
  detail: CompareSlideEvents[K],
) => void;

export interface CompareState {
  readonly position: number;
  readonly orientation: Orientation;
  readonly reverse: boolean;
  readonly disabled: boolean;
}

export interface PluginContext {
  readonly root: HTMLElement;
  /** Overlay with exactly the size of the comparison frame. */
  readonly viewport: HTMLElement;
  /** The `img` or `picture` elements, in document order. */
  readonly layers: readonly [HTMLElement, HTMLElement];
  getState(): CompareState;
  setPosition(position: number, source?: ChangeSource): void;
  on: CompareSlide['on'];
  /** Runs after every render, and once right away. */
  onRender(callback: (state: CompareState) => void): void;
  /** Runs once in the next animation frame, unless the comparison is destroyed first. */
  schedule(callback: () => void): void;
  /** Take over image clipping. Only one plugin may do this. */
  claimMode(id: string): void;
  /** Get first refusal of pointer presses. Return true to keep one. Only one plugin may do this. */
  claimGesture(handler: (event: PointerEvent) => boolean): void;
  addCleanup(callback: () => void): void;
}

export interface ComparePlugin {
  readonly id: string;
  /** Ids of plugins that must be listed earlier. */
  readonly requires?: readonly string[];
  install(context: PluginContext): void | (() => void);
}
