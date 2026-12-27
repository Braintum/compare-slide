/** Helpers shared by the React and Vue wrappers. DOM-free, so they run on a server. */
import { defaults, mergeOptions } from './options';
import type { CompareSlideOptions, ResolvedOptions } from './types';

/**
 * Splits component props into comparison options and the rest. Options that are
 * missing or undefined get their default, so removing a prop resets it.
 */
export function pickOptions<T extends CompareSlideOptions>(
  props: T,
): { options: ResolvedOptions; rest: Omit<T, keyof CompareSlideOptions> } {
  const picked: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    (Object.hasOwn(defaults, key) ? picked : rest)[key] = value;
  }
  return {
    options: mergeOptions(defaults, picked as CompareSlideOptions),
    rest: rest as Omit<T, keyof CompareSlideOptions>,
  };
}

/** Root style for server HTML, so the comparison looks right before JavaScript runs. */
export const staticStyle = (o: ResolvedOptions): Record<string, string> => ({
  '--compare-position': `${o.position}%`,
  '--compare-object-fit': o.objectFit,
  '--compare-object-position': o.objectPosition,
  ...(o.aspectRatio && { '--compare-aspect-ratio': o.aspectRatio }),
});

/** Root attributes for server HTML. */
export const staticAttributes = (o: ResolvedOptions): Record<string, string> => ({
  'data-cs-orientation': o.orientation,
  ...(o.reverse && { 'data-cs-reverse': '' }),
  ...(o.aspectRatio && { 'data-cs-ratio': '' }),
});
