export type Category = 'uses' | 'basics' | 'modes' | 'look' | 'code';

export interface Example {
  id: string;
  category: Category;
  title: string;
  text: string;
  /** Pictures come from `scenes.ts`: `{{room}}`, `{{room.after}}` or `{{url room.after}}`. */
  html: string;
  css?: string;
  js?: string;
}

export const categories: Record<Category, { title: string; text: string }> = {
  uses: { title: 'Real uses', text: 'What people compare, with the settings that suit each case.' },
  basics: { title: 'Basics', text: 'One attribute each, and modules for zoom and full screen.' },
  modes: {
    title: 'Other modes',
    text: 'More ways to compare, from optional modules that you load only when you use them.',
  },
  look: { title: 'Your own look', text: 'Colors, shapes and labels, set with a few lines of CSS.' },
  code: {
    title: 'With JavaScript',
    text: 'Connect the slider to the rest of your page through its methods and events.',
  },
};

export const examples: Example[] = [
  {
    id: 'renovation',
    category: 'uses',
    title: 'Renovation',
    text: 'Labels tell visitors which side is which. Each one disappears with its image.',
    html: `
<div data-compare-slide data-labels data-slider-label="Living room renovation">
{{room}}
</div>`,
  },
  {
    id: 'design-handoff',
    category: 'uses',
    title: 'Wireframe to design',
    text: 'Show a client how a sketch became the finished page.',
    html: `
<div
  data-compare-slide
  data-labels
  data-label-before="Wireframe"
  data-label-after="Design"
  data-slider-label="Shop page, wireframe and design"
>
{{shop}}
</div>`,
  },
  {
    id: 'themes',
    category: 'uses',
    title: 'Light and dark theme',
    text: 'Both themes of an app in one screenshot. Drag from anywhere on the image.',
    html: `
<div
  data-compare-slide
  data-drag-area="container"
  data-label-before="Light"
  data-label-after="Dark"
  data-slider-label="Dashboard themes"
>
{{app}}
</div>`,
  },
  {
    id: 'background-removal',
    category: 'uses',
    title: 'Background removal',
    text: 'Transparent images work. The checkerboard is the background of the container.',
    html: `
<div class="cutout" data-compare-slide data-position="55" data-slider-label="Background removal">
{{product}}
</div>`,
    css: `
.cutout {
  background: repeating-conic-gradient(#d8dee6 0 25%, #fff 0 50%) 0 0 / 28px 28px;
  --compare-divider-color: #17233f;
}`,
  },
  {
    id: 'plan-to-building',
    category: 'uses',
    title: 'Plan to building',
    text: 'A blueprint and the house that came out of it.',
    html: `
<div
  data-compare-slide
  data-position="40"
  data-labels
  data-label-before="Plan"
  data-label-after="Built"
  data-slider-label="House, plan and result"
>
{{house}}
</div>`,
  },
  {
    id: 'photo-edit',
    category: 'uses',
    title: 'One photo, two edits',
    text: 'Use the same file twice and change one copy with a CSS filter.',
    html: `
<div class="edit" data-compare-slide data-slider-label="Photo edit">
  {{season.before}}
  {{season.before}}
</div>`,
    css: `
.edit img:first-of-type {
  filter: grayscale(1) contrast(1.1);
}`,
  },
  {
    id: 'vertical',
    category: 'basics',
    title: 'Vertical',
    text: 'For changes that run from top to bottom.',
    html: `
<div data-compare-slide data-orientation="vertical" data-labels data-slider-label="Summer and winter">
{{season}}
</div>`,
  },
  {
    id: 'reversed',
    category: 'basics',
    title: 'Reversed',
    text: 'The before image moves to the right, or to the bottom when vertical.',
    html: `
<div data-compare-slide data-reverse data-labels data-slider-label="Room, reversed">
{{room}}
</div>`,
  },
  {
    id: 'drag-anywhere',
    category: 'basics',
    title: 'Drag from anywhere',
    text: 'Start on the image instead of the handle. Best for horizontal sliders.',
    html: `
<div data-compare-slide data-drag-area="container" data-slider-label="Valley, day and night">
{{valley}}
</div>`,
  },
  {
    id: 'follow-mouse',
    category: 'basics',
    title: 'Follow the mouse',
    text: 'The divider moves as soon as the mouse is over the image. Touch and keyboard work as usual.',
    html: `
<div data-compare-slide data-hover data-slider-label="Dashboard, follows the mouse">
{{app}}
</div>`,
  },
  {
    id: 'square-crop',
    category: 'basics',
    title: 'Fixed shape',
    text: 'Set a ratio and let the images fill it. Useful in grids and cards.',
    html: `
<div
  data-compare-slide
  data-aspect-ratio="3 / 2"
  data-object-fit="cover"
  data-object-position="70% center"
  data-slider-label="Valley, cropped"
>
{{valley}}
</div>`,
  },
  {
    id: 'diagonal',
    category: 'modes',
    title: 'Diagonal',
    text: 'A divider that leans. Set the angle to match your design.',
    html: `
<div id="diagonal">
{{valley}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { diagonal } from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#diagonal', {
  plugins: [diagonal({ angle: 20 })],
  sliderLabel: 'Valley, diagonal',
});`,
  },
  {
    id: 'circle',
    category: 'modes',
    title: 'Circle',
    text: 'Open a window into the other image. Drag the handle on its edge.',
    html: `
<div id="circle">
{{room}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { circle } from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#circle', {
  plugins: [circle({ x: 50, y: 55 })],
  reverse: true,
  position: 45,
  sliderLabel: 'Room, circle',
});`,
  },
  {
    id: 'blend',
    category: 'modes',
    title: 'Blend',
    text: 'Fade between two images. Good for small changes in light or color.',
    html: `
<div id="blend">
{{season}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { blend } from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#blend', {
  plugins: [blend()],
  labels: { enabled: true, before: 'Summer', after: 'Winter' },
  sliderLabel: 'Seasons, blend',
});`,
  },
  {
    id: 'toggle',
    category: 'modes',
    title: 'Toggle',
    text: 'One image at a time. Use the buttons or click the image.',
    html: `
<div id="toggle">
{{app}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { toggle } from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#toggle', {
  plugins: [toggle()],
  labels: { before: 'Light', after: 'Dark' },
  sliderLabel: 'Dashboard, light or dark',
});`,
  },
  {
    id: 'side-by-side',
    category: 'modes',
    title: 'Side by side',
    text: 'Both images whole, when nothing should be hidden.',
    html: `
<div id="side-by-side">
{{house}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { sideBySide } from 'compare-slide/plugins/modes';
import 'compare-slide/plugins/modes/style.css';

new CompareSlide('#side-by-side', {
  plugins: [sideBySide()],
  labels: { enabled: true, before: 'Plan', after: 'Built' },
  sliderLabel: 'House, side by side',
});`,
  },
  {
    id: 'multi-image',
    category: 'modes',
    title: 'Three images or more',
    text: 'A divider between each pair. They stop at each other, and each has its own slider control.',
    html: `
<div id="multi-image">
  {{valley.before}}
  {{valley.before class="gray"}}
  {{valley.after}}
</div>`,
    css: `
#multi-image .gray {
  filter: grayscale(1);
}`,
    js: `
import CompareSlide from 'compare-slide';
import { multiImage } from 'compare-slide/plugins/multi-image';
import 'compare-slide/plugins/multi-image/style.css';

new CompareSlide('#multi-image', {
  plugins: [multiImage({ names: ['Day', 'Black and white', 'Night'] })],
  labels: { enabled: true },
  sliderLabel: 'Valley',
});`,
  },
  {
    id: 'zoom',
    category: 'basics',
    title: 'Zoom and pan',
    text: 'Pinch, use the buttons or hold Ctrl and turn the wheel. Then drag the image to look around.',
    html: `
<div id="zoom">
{{valley}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { zoom } from 'compare-slide/plugins/zoom';
import 'compare-slide/plugins/zoom/style.css';

new CompareSlide('#zoom', {
  plugins: [zoom({ maxScale: 5 })],
  sliderLabel: 'Valley, with zoom',
});`,
  },
  {
    id: 'fullscreen',
    category: 'basics',
    title: 'Full screen',
    text: 'A button to see every detail. It is an optional module and works with every mode.',
    html: `
<div id="fullscreen">
{{valley}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';
import { fullscreen } from 'compare-slide/plugins/fullscreen';
import 'compare-slide/plugins/fullscreen/style.css';

new CompareSlide('#fullscreen', {
  plugins: [fullscreen()],
  sliderLabel: 'Valley, with full screen',
});`,
  },
  {
    id: 'square-handle',
    category: 'look',
    title: 'Square handle, thick line',
    text: 'Five CSS variables change the whole look.',
    html: `
<div class="bold" data-compare-slide data-slider-label="House, bold style">
{{house}}
</div>`,
    css: `
.bold {
  --compare-divider-width: 8px;
  --compare-divider-color: #ffbe4f;
  --compare-handle-color: #ffbe4f;
  --compare-handle-radius: 10px;
  --compare-handle-size: 52px;
}`,
  },
  {
    id: 'low-handle',
    category: 'look',
    title: 'Handle out of the way',
    text: 'Move the handle down the line so that it does not cover the subject.',
    html: `
<div class="low" data-compare-slide data-slider-label="Seasons, low handle">
{{season}}
</div>`,
    css: `
.low {
  --compare-handle-offset: 88%;
  --compare-handle-color: #17233f;
  --compare-handle-icon-color: #fff;
}`,
  },
  {
    id: 'label-style',
    category: 'look',
    title: 'Labels that step aside',
    text: 'Restyle the labels, and fade them while someone drags.',
    html: `
<div class="tags" data-compare-slide data-labels data-slider-label="Room, styled labels">
{{room}}
</div>`,
    css: `
.tags {
  --compare-label-background: #fff;
  --compare-label-color: #17233f;
  --compare-label-radius: 6px;
  --compare-label-font: 700 15px/1.3 system-ui, sans-serif;
}
.tags .compare-slide__label {
  transition: opacity 0.2s;
}
.tags[data-cs-dragging] .compare-slide__label {
  opacity: 0;
}`,
  },
  {
    id: 'custom-handle',
    category: 'look',
    title: 'Your own handle',
    text: 'Put any element inside the handle: an icon, a logo or text.',
    html: `
<div id="custom-handle">
{{valley}}
</div>`,
    css: `
#custom-handle {
  --compare-handle-size: 64px;
  --compare-handle-color: #ffbe4f;
}
#custom-handle .word {
  font: 800 15px system-ui, sans-serif;
}`,
    js: `
import CompareSlide from 'compare-slide';

const word = document.createElement('span');
word.className = 'word';
word.textContent = 'Drag';

new CompareSlide('#custom-handle', {
  handle: word,
  sliderLabel: 'Valley, custom handle',
});`,
  },
  {
    id: 'linked',
    category: 'code',
    title: 'Linked sliders',
    text: 'Move one and the other follows. The source tells you which moves to pass on.',
    html: `
<div class="linked-pair">
  <div class="linked" data-slider-label="Season, linked">
{{season}}
  </div>
  <div class="linked" data-slider-label="Room, linked">
{{room}}
  </div>
</div>`,
    css: `
.linked-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.linked {
  --compare-handle-size: 44px;
}`,
    js: `
import CompareSlide from 'compare-slide';

const sliders = [...document.querySelectorAll('.linked')].map((el) => new CompareSlide(el));

for (const slider of sliders) {
  slider.on('change', ({ position, source }) => {
    if (source === 'sync') return;
    for (const other of sliders) {
      if (other !== slider) other.setPosition(position, 'sync');
    }
  });
}`,
  },
  {
    id: 'gallery',
    category: 'code',
    title: 'Gallery',
    text: 'One slider, several projects. Swap the images and keep the slider.',
    html: `
<div id="gallery" data-aspect-ratio="3 / 2">
{{room}}
</div>
<div class="picks">
  <button type="button" data-before="{{url room.before}}" data-after="{{url room.after}}">Room</button>
  <button type="button" data-before="{{url house.before}}" data-after="{{url house.after}}">House</button>
  <button type="button" data-before="{{url shop.before}}" data-after="{{url shop.after}}">Shop</button>
</div>`,
    css: `
.picks {
  display: flex;
  gap: 8px;
  padding: 12px;
}`,
    js: `
import CompareSlide from 'compare-slide';

const gallery = new CompareSlide('#gallery', { sliderLabel: 'Room' });
const [before, after] = gallery.element.querySelectorAll('img');

for (const button of document.querySelectorAll('.picks button')) {
  button.addEventListener('click', () => {
    const name = button.textContent;
    Object.assign(before, { src: button.dataset.before, alt: name + ' before' });
    Object.assign(after, { src: button.dataset.after, alt: name + ' after' });
    gallery.update({ sliderLabel: name, position: 50 });
  });
}`,
  },
  {
    id: 'intro',
    category: 'code',
    title: 'Hint on first view',
    text: 'A short sway shows that the image can move. It stops at the first touch and respects reduced motion.',
    html: `
<div id="intro">
{{house}}
</div>
<div class="picks"><button type="button" id="replay">Play again</button></div>`,
    js: `
import CompareSlide from 'compare-slide';

const intro = new CompareSlide('#intro', { sliderLabel: 'House, with hint' });
let frame = 0;

function sway() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cancelAnimationFrame(frame);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min((now - start) / 1600, 1);
    intro.setPosition(50 + Math.sin(t * Math.PI * 2) * 18 * (1 - t), 'animation');
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

const stop = () => cancelAnimationFrame(frame);
intro.element.addEventListener('pointerdown', stop);
intro.element.addEventListener('keydown', stop);

const seen = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    sway();
  },
  { threshold: 0.6 },
);
seen.observe(intro.element);
document.querySelector('#replay').addEventListener('click', sway);`,
  },
  {
    id: 'snap',
    category: 'code',
    title: 'Snap to quarters',
    text: 'When a drag ends, the divider jumps to the nearest quarter.',
    html: `
<div id="snap">
{{shop}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';

const snap = new CompareSlide('#snap', { sliderLabel: 'Shop page, snaps to quarters' });

snap.on('dragend', ({ position, cancelled }) => {
  if (!cancelled) snap.setPosition(Math.round(position / 25) * 25);
});`,
  },
  {
    id: 'buttons',
    category: 'code',
    title: 'Buttons and live value',
    text: 'Control the slider from your own interface and read its position.',
    html: `
<div id="remote">
{{season}}
</div>
<div class="picks">
  <button type="button" data-to="100">Summer</button>
  <button type="button" data-to="50">Both</button>
  <button type="button" data-to="0">Winter</button>
  <output id="remote-value">50%</output>
</div>`,
    css: `
#remote-value {
  align-self: center;
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}`,
    js: `
import CompareSlide from 'compare-slide';

const remote = new CompareSlide('#remote', { sliderLabel: 'Seasons, with buttons' });
const value = document.querySelector('#remote-value');

remote.on('change', ({ position }) => {
  value.textContent = Math.round(position) + '%';
});
for (const button of document.querySelectorAll('[data-to]')) {
  button.addEventListener('click', () => remote.setPosition(Number(button.dataset.to)));
}`,
  },
  {
    id: 'badge-plugin',
    category: 'code',
    title: 'A small plugin',
    text: 'Plugins can draw over the images and clean up after themselves. This one shows the position.',
    html: `
<div id="badge">
{{valley}}
</div>`,
    css: `
.badge {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 4px 10px;
  color: #17233f;
  background: #ffbe4f;
  border-radius: 6px;
}`,
    js: `
import CompareSlide from 'compare-slide';

const percentage = () => ({
  id: 'percentage',
  install({ viewport, onRender }) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.ariaHidden = 'true';
    viewport.append(badge);
    onRender(({ position }) => (badge.textContent = Math.round(position) + '%'));
    return () => badge.remove();
  },
});

new CompareSlide('#badge', {
  plugins: [percentage()],
  sliderLabel: 'Valley, with percentage',
});`,
  },
  {
    id: 'translated',
    category: 'code',
    title: 'Another language',
    text: 'Translate the labels, the name and the sentence that screen readers speak.',
    html: `
<div id="german" lang="de">
{{room}}
</div>`,
    js: `
import CompareSlide from 'compare-slide';

new CompareSlide('#german', {
  labels: { enabled: true, before: 'Vorher', after: 'Nachher' },
  sliderLabel: 'Renovierung im Vergleich',
  valueText: (position) => Math.round(position) + ' Prozent vom alten Raum sichtbar',
});`,
  },
  {
    id: 'custom-element',
    category: 'code',
    title: 'Custom element',
    text: 'Use it as an HTML tag in Svelte, Angular, or any page that builds its content later.',
    html: `
<compare-slide labels label-before="Plan" label-after="Built" slider-label="House, custom element">
{{house}}
</compare-slide>`,
    js: `
import { defineCompareSlideElement } from 'compare-slide/element';

defineCompareSlideElement();`,
  },
];
