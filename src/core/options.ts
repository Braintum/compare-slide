import { clamp } from './geometry';
import type { CompareSlideOptions, ResolvedOptions } from './types';

export const defaults: ResolvedOptions = {
  orientation: 'horizontal',
  reverse: false,
  position: 50,
  disabled: false,
  clickToMove: true,
  hover: false,
  keyboard: true,
  keyboardStep: 1,
  dragArea: 'handle',
  aspectRatio: '',
  objectFit: 'contain',
  objectPosition: 'center',
  labels: { enabled: false, before: 'Before', after: 'After' },
  sliderLabel: 'Image comparison',
  valueText: null,
  handle: null,
  plugins: [],
};

const choices: Record<string, readonly string[]> = {
  orientation: ['horizontal', 'vertical'],
  dragArea: ['handle', 'container'],
  objectFit: ['cover', 'contain', 'fill'],
};

const invalid = (name: string, value: unknown): never => {
  throw new TypeError(`[compare-slide] Invalid ${name}: ${String(value)}`);
};

type Bag = Record<string, unknown>;

function merge(base: Bag, input: Bag, path = ''): Bag {
  const out = { ...base };
  for (const key of Object.keys(input)) {
    const name = path + key;
    const value = input[key];
    if (!Object.hasOwn(base, key)) invalid('option', name);
    if (value === undefined) continue;
    const type = typeof base[key];
    if (key === 'labels') {
      if (!value || typeof value !== 'object') invalid(name, value);
      out[key] = merge(base[key] as Bag, value as Bag, 'labels.');
    } else if (key === 'plugins') {
      if (!Array.isArray(value)) invalid(name, value);
      out[key] = value;
    } else if (key === 'valueText' || key === 'handle') {
      const wanted = key === 'handle' ? 'object' : 'function';
      if (value !== null && typeof value !== wanted) invalid(name, value);
      out[key] = value;
    } else {
      if (typeof value !== type || (choices[key] && !choices[key].includes(value as string))) {
        invalid(name, value);
      }
      if (type === 'number' && !Number.isFinite(value)) invalid(name, value);
      if (key === 'keyboardStep' && ((value as number) <= 0 || (value as number) > 100)) {
        invalid(name, value);
      }
      out[key] = key === 'position' ? clamp(value as number) : value;
    }
  }
  return out;
}

/** Validates everything before returning, so a failed update changes nothing. */
export const mergeOptions = (base: ResolvedOptions, input: CompareSlideOptions): ResolvedOptions =>
  merge(base as unknown as Bag, input as Bag) as unknown as ResolvedOptions;

/** Options that can be written in HTML. Keys are attribute names without the `data-` prefix. */
export const attributes = {
  orientation: 'orientation',
  reverse: 'reverse',
  position: 'position',
  disabled: 'disabled',
  'click-to-move': 'clickToMove',
  hover: 'hover',
  keyboard: 'keyboard',
  'keyboard-step': 'keyboardStep',
  'drag-area': 'dragArea',
  'aspect-ratio': 'aspectRatio',
  'object-fit': 'objectFit',
  'object-position': 'objectPosition',
  'slider-label': 'sliderLabel',
  labels: 'enabled',
  'label-before': 'before',
  'label-after': 'after',
} as const;

/** Reads options from attributes. Missing attributes are left out of the result. */
export function readAttributes(element: Element, prefix = ''): CompareSlideOptions {
  const options: Bag = {};
  const labels: Bag = {};
  for (const [attribute, key] of Object.entries(attributes)) {
    const raw = element.getAttribute(prefix + attribute);
    if (raw === null) continue;
    const isLabel = key in defaults.labels;
    const type = typeof (isLabel ? defaults.labels : defaults)[key as never];
    let value: unknown = raw;
    if (type === 'boolean') {
      value = raw === '' || raw === 'true' || (raw === 'false' ? false : invalid(attribute, raw));
    } else if (type === 'number') {
      value = raw.trim() ? Number(raw) : NaN;
    }
    (isLabel ? labels : options)[key] = value;
  }
  if (Object.keys(labels).length) options.labels = labels;
  return options as CompareSlideOptions;
}
