import type { CompareSlideOptions } from 'compare-slide';

/** Functions and elements cannot be written as JSON, so `docs.ts` provides these by name. */
type Preview = Omit<CompareSlideOptions, 'handle' | 'valueText' | 'plugins'> & { use?: string };

export interface OptionDoc {
  name: string;
  type: string;
  /** Default value, as HTML. */
  value: string;
  attribute?: string;
  text: string;
  scene?: string;
  /** Buttons under the preview. The first one is the state the preview starts in. */
  choices?: [label: string, set: Preview][];
  /** Show what a screen reader says. */
  spoken?: boolean;
}

const code = (text: string) => `<code>${text}</code>`;

export const options: OptionDoc[] = [
  {
    name: 'orientation',
    type: "'horizontal' | 'vertical'",
    value: code("'horizontal'"),
    attribute: 'orientation',
    text: 'The direction the divider moves in.',
    scene: 'season',
    choices: [
      ['horizontal', { orientation: 'horizontal' }],
      ['vertical', { orientation: 'vertical' }],
    ],
  },
  {
    name: 'reverse',
    type: 'boolean',
    value: code('false'),
    attribute: 'reverse',
    text: 'Shows the before image on the right, or at the bottom of a vertical slider. Positions still count from the left or top.',
    choices: [
      ['false', { reverse: false, labels: { enabled: true } }],
      ['true', { reverse: true }],
    ],
  },
  {
    name: 'position',
    type: 'number',
    value: code('50'),
    attribute: 'position',
    text: 'Where the divider starts, in percent from the left or top. Values outside 0–100 are clamped.',
    scene: 'house',
    choices: [
      ['50', { position: 50 }],
      ['20', { position: 20 }],
      ['80', { position: 80 }],
      ['100', { position: 100 }],
    ],
  },
  {
    name: 'dragArea',
    type: "'handle' | 'container'",
    value: code("'handle'"),
    attribute: 'drag-area',
    text: 'Where a drag can start. Once it has started, the page does not scroll until the finger lifts. With <code>container</code>, vertical sliders block page scrolling on touch screens, so keep <code>handle</code> for those.',
    scene: 'valley',
    choices: [
      ['handle', { dragArea: 'handle' }],
      ['container', { dragArea: 'container' }],
    ],
  },
  {
    name: 'clickToMove',
    type: 'boolean',
    value: code('true'),
    attribute: 'click-to-move',
    text: 'Click or tap the image to move the divider there.',
    scene: 'shop',
    choices: [
      ['true', { clickToMove: true }],
      ['false', { clickToMove: false }],
    ],
  },
  {
    name: 'hover',
    type: 'boolean',
    value: code('false'),
    attribute: 'hover',
    text: 'The divider follows the mouse, with no button pressed, and stays where the mouse leaves. Pressing starts a drag from anywhere on the image. Touch screens cannot hover, so fingers drag as usual.',
    scene: 'valley',
    choices: [
      ['true', { hover: true }],
      ['false', { hover: false }],
    ],
  },
  {
    name: 'disabled',
    type: 'boolean',
    value: code('false'),
    attribute: 'disabled',
    text: 'Blocks user input. Methods such as <code>setPosition()</code> still work.',
    choices: [
      ['false', { disabled: false }],
      ['true', { disabled: true }],
    ],
  },
  {
    name: 'keyboard',
    type: 'boolean',
    value: code('true'),
    attribute: 'keyboard',
    text: 'Allows keyboard control. Turning it off also takes the slider out of the tab order, so some people can no longer use it.',
  },
  {
    name: 'keyboardStep',
    type: 'number',
    value: code('1'),
    attribute: 'keyboard-step',
    text: 'How far an arrow key moves the divider, in percentage points. Shift moves ten times as far. Focus the handle and try it.',
    scene: 'app',
    choices: [
      ['1', { keyboardStep: 1 }],
      ['5', { keyboardStep: 5 }],
      ['10', { keyboardStep: 10 }],
    ],
  },
  {
    name: 'aspectRatio',
    type: 'string',
    value: 'from the first image',
    attribute: 'aspect-ratio',
    text: 'Any CSS ratio. The images are fitted into the frame as <code>objectFit</code> says.',
    scene: 'valley',
    choices: [
      ['first image', { aspectRatio: '', objectFit: 'cover' }],
      ['1 / 1', { aspectRatio: '1 / 1' }],
      ['21 / 9', { aspectRatio: '21 / 9' }],
    ],
  },
  {
    name: 'objectFit',
    type: "'contain' | 'cover' | 'fill'",
    value: code("'contain'"),
    attribute: 'object-fit',
    text: 'How images fill a frame of another shape. The preview uses a square frame.',
    scene: 'house',
    choices: [
      ['contain', { objectFit: 'contain', aspectRatio: '1 / 1' }],
      ['cover', { objectFit: 'cover' }],
      ['fill', { objectFit: 'fill' }],
    ],
  },
  {
    name: 'objectPosition',
    type: 'string',
    value: code("'center'"),
    attribute: 'object-position',
    text: 'Which part of the image stays visible when it is cropped. Any CSS <code>object-position</code>.',
    scene: 'valley',
    choices: [
      ['center', { objectPosition: 'center', objectFit: 'cover', aspectRatio: '1 / 1' }],
      ['left', { objectPosition: 'left' }],
      ['70% center', { objectPosition: '70% center' }],
    ],
  },
  {
    name: 'labels.enabled',
    type: 'boolean',
    value: code('false'),
    attribute: 'labels',
    text: 'Shows a label on each image.',
    choices: [
      ['false', { labels: { enabled: false } }],
      ['true', { labels: { enabled: true } }],
    ],
  },
  {
    name: 'labels.before',
    type: 'string',
    value: code("'Before'"),
    attribute: 'label-before',
    text: 'Text for the first image. Screen readers use it too, even when labels are hidden.',
    scene: 'season',
    spoken: true,
    choices: [
      ['Before', { labels: { enabled: true, before: 'Before' } }],
      ['Summer', { labels: { before: 'Summer' } }],
    ],
  },
  {
    name: 'labels.after',
    type: 'string',
    value: code("'After'"),
    attribute: 'label-after',
    text: 'Text for the second image.',
    scene: 'season',
    spoken: true,
    choices: [
      ['After', { labels: { enabled: true, after: 'After' } }],
      ['Winter', { labels: { after: 'Winter' } }],
    ],
  },
  {
    name: 'sliderLabel',
    type: 'string',
    value: code("'Image comparison'"),
    attribute: 'slider-label',
    text: 'The name screen readers announce. Give every slider on a page its own.',
  },
  {
    name: 'valueText',
    type: '(position: number) => string',
    value: 'the share of both images',
    text: 'Writes the sentence screen readers speak for a position.',
    spoken: true,
    choices: [
      ['default', { use: 'default-text' }],
      ['custom', { use: 'custom-text' }],
    ],
  },
  {
    name: 'handle',
    type: 'Element',
    value: 'two arrows',
    text: 'An element to show inside the handle.',
    scene: 'valley',
    choices: [
      ['arrows', { use: 'default-handle' }],
      ['your element', { use: 'custom-handle' }],
    ],
  },
  {
    name: 'plugins',
    type: 'ComparePlugin[]',
    value: code('[]'),
    text: 'Optional extensions. They are set when the slider is created and cannot change later. See <a href="#plugins">plugins</a>.',
  },
];
