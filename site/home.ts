import CompareSlide, { type ComparePlugin, type CompareSlideOptions } from 'compare-slide';
import * as modes from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';
import { fullscreen } from 'compare-slide/plugins/fullscreen';
import 'compare-slide/plugins/fullscreen/style.css';
import { zoom } from 'compare-slide/plugins/zoom';
import 'compare-slide/plugins/zoom/style.css';
import { $, $$, choices, slider } from './common';
import { tokens, type Lang } from './highlight';
import { snippet, type Extra, type Format, type Mode } from './snippets';

/* Hero. The headline moves into the slider, so it changes color exactly at the divider. */
const headline: ComparePlugin = {
  id: 'headline',
  install({ viewport }) {
    viewport.prepend($('.hero-copy'));
  },
};
const hero = new CompareSlide('#hero', {
  aspectRatio: 'auto',
  objectFit: 'cover',
  objectPosition: '68% 60%',
  dragArea: 'container',
  sliderLabel: 'Valley, day and night',
  labels: { before: 'day', after: 'night' },
  plugins: [headline],
});

/* One slow sway on arrival shows that the picture can move. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let frame = 0;
  void hero.ready.then(() => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.max(0, Math.min((now - start) / 2600, 1));
      hero.setPosition(50 - Math.sin(t * Math.PI * 2) * 22 * (1 - t), 'animation');
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });
  for (const type of ['pointerdown', 'keydown']) {
    hero.element.addEventListener(type, () => cancelAnimationFrame(frame));
  }
}

/* Features */
choices($('#directions'), (button) =>
  slider('#direction-demo').update(JSON.parse(button.dataset.set!) as CompareSlideOptions),
);

const plugins = { ...modes, fullscreen, zoom };

/** Plugins cannot change later, so this starts the slider again and keeps its position. */
function start(element: HTMLElement, extras: Extra[], options: CompareSlideOptions = {}) {
  const old = CompareSlide.get(element);
  const position = old?.getPosition() ?? 50;
  old?.destroy();
  return new CompareSlide(element, {
    position,
    ...options,
    plugins: extras.map((name) => plugins[name]()),
  });
}
const modeDemo = $<HTMLElement>('#mode-demo');
choices($('#modes'), (button) =>
  start(modeDemo, [button.dataset.mode as Mode, 'zoom', 'fullscreen']),
);
start(modeDemo, ['circle', 'zoom', 'fullscreen']);

const keyboard = slider('#keyboard-demo');
const range = $<HTMLInputElement>('.compare-slide__range', keyboard.element);
const speak = () => ($('#spoken').textContent = range.getAttribute('aria-valuetext'));
keyboard.on('change', speak);
speak();
$('#focus-demo').addEventListener('click', () => range.focus());

const show = (code: Element, text: string, lang: Lang) =>
  code.replaceChildren(
    ...tokens(text, lang).map(([kind, part]) => {
      if (!kind) return part;
      const token = document.createElement('i');
      token.className = `t-${kind}`;
      token.textContent = part;
      return token;
    }),
  );

const looks: Record<string, Record<string, string>> = {
  '': {},
  'look-bold': {
    'divider-width': '8px',
    'divider-color': '#ffbe4f',
    'handle-color': '#ffbe4f',
    'handle-size': '60px',
  },
  'look-slim': {
    'divider-width': '1px',
    'handle-color': '#17233f',
    'handle-icon-color': '#fff',
    'handle-offset': '86%',
  },
  'look-tab': {
    'divider-width': '4px',
    'divider-color': '#1f7a83',
    'handle-color': '#1f7a83',
    'handle-icon-color': '#fff',
    'handle-radius': '8px',
    'label-radius': '4px',
  },
};
const cssFor = (variables: Record<string, string>, selector: string) =>
  `${selector} {\n${Object.entries(variables)
    .map(([name, value]) => `  --compare-${name}: ${value};`)
    .join('\n')}\n}`;

const lookDemo = $<HTMLElement>('#look-demo');
let applied: string[] = [];
const setLook = (name: string) => {
  const look = looks[name]!;
  applied.forEach((key) => lookDemo.style.removeProperty(`--compare-${key}`));
  applied = Object.keys(look);
  applied.forEach((key) => lookDemo.style.setProperty(`--compare-${key}`, look[key]!));
  show(
    $('#look-code'),
    applied.length ? cssFor(look, '.my-comparison') : '/* Nothing to write */',
    'css',
  );
};
choices($('#looks'), (button) => setLook(button.dataset.look!));
setLook('');

/* Playground */
let demo = slider('#demo');
let extras: Extra[] = [];
const form = $<HTMLFormElement>('#controls');
const format = $<HTMLSelectElement>('#format');
const styles = $$<HTMLInputElement>('[type="range"], [type="color"]', form);

function readForm(): CompareSlideOptions {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name));
  return {
    orientation: text('orientation') as CompareSlideOptions['orientation'],
    dragArea: text('dragArea') as CompareSlideOptions['dragArea'],
    objectFit: text('objectFit') as CompareSlideOptions['objectFit'],
    aspectRatio: text('aspectRatio'),
    reverse: data.has('reverse'),
    clickToMove: data.has('clickToMove'),
    hover: data.has('hover'),
    disabled: data.has('disabled'),
    labels: { enabled: data.has('labels'), before: text('before'), after: text('after') },
  };
}

const showCode = () => {
  const position = Math.round(demo.getPosition());
  const code = snippet(format.value as Format, { ...readForm(), position }, extras);
  const changed = styles.filter((input) => input.value !== input.defaultValue);
  const css = Object.fromEntries(
    changed.map((input) => [input.name, input.value + (input.dataset.unit ?? '')]),
  );
  const target = {
    html: extras.length ? '#comparison' : '[data-compare-slide]',
    npm: '#comparison',
    element: 'compare-slide',
  };
  const selector = target[format.value as keyof typeof target] ?? '.compare-slide';
  const lang = ['npm', 'react'].includes(format.value) ? 'js' : 'html';
  show(
    $('#snippet'),
    changed.length ? `${code}\n\n/* CSS */\n${cssFor(css, selector)}` : code,
    lang,
  );
};
const apply = () => {
  const data = new FormData(form);
  const chosen = [
    data.get('mode'),
    ...['zoom', 'fullscreen'].filter((name) => data.has(name)),
  ].filter(Boolean) as Extra[];
  if (chosen.join() !== extras.join()) {
    extras = chosen;
    demo = start(demo.element, extras, readForm());
    demo.on('change', showCode);
  }
  demo.update(readForm());
  for (const input of styles) {
    const value = input.value === input.defaultValue ? '' : input.value;
    const style = value && value + (input.dataset.unit ?? '');
    (demo.element as HTMLElement).style.setProperty(`--compare-${input.name}`, style);
  }
  showCode();
};

form.addEventListener('input', apply);
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('reset', () =>
  // The fields change right after this event.
  setTimeout(() => {
    demo.reset();
    apply();
  }),
);
format.addEventListener('input', showCode);
demo.on('change', showCode);
apply();
