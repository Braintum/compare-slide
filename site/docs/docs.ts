import CompareSlide, { type CompareSlideOptions } from 'compare-slide';
import { $, $$, choices, slider } from '../common';

/* Options */
const special: Record<string, () => CompareSlideOptions> = {
  'default-text': () => ({ valueText: null }),
  'custom-text': () => ({
    valueText: (position) => `${Math.round(position)} percent of the old room is visible`,
  }),
  'default-handle': () => ({ handle: null }),
  'custom-handle': () => {
    const handle = document.createElement('span');
    handle.textContent = '⇆';
    return { handle };
  },
};

for (const option of $$('[data-option]')) {
  const group = $('.choices', option);
  if (!group) continue;
  const preview = CompareSlide.get($('[data-compare-slide]', option))!;
  const spoken = $('.spoken output', option);
  const range = $('.compare-slide__range', preview.element);
  const speak = () => {
    if (spoken) spoken.textContent = range.getAttribute('aria-valuetext');
  };
  const set = (button: HTMLButtonElement) => {
    const { use, ...options } = JSON.parse(button.dataset.set!) as CompareSlideOptions & {
      use?: string;
    };
    preview.update(use ? special[use]!() : options);
    speak();
  };
  preview.on('change', speak);
  choices(group, set);
  set($('button', group));
}

/* Styling */
const styler = $<HTMLElement>('#styler');
for (const row of $$('#variables tbody tr')) {
  const name = $('code', row).textContent!;
  const input = $<HTMLInputElement>('input, select', row);
  input.setAttribute('aria-label', name);
  input.addEventListener('input', () =>
    styler.style.setProperty(name, input.value && input.value + (input.dataset.unit ?? '')),
  );
}

/* Methods */
const methods = slider('#method-demo');
const calls: Record<string, () => unknown> = {
  'setPosition(25)': () => methods.setPosition(25),
  "setOrientation('vertical')": () => methods.setOrientation('vertical'),
  'setReverse(true)': () => methods.setReverse(true),
  'update({ position: 80 })': () => methods.update({ position: 80 }),
  'disable()': () => methods.disable(),
  'enable()': () => methods.enable(),
  'reset()': () => methods.reset(),
  'getPosition()': () => methods.getPosition(),
};
for (const button of $$('#method-buttons button')) {
  const call = button.textContent!;
  button.addEventListener('click', () => {
    const result = calls[call]!();
    $('#method-result').textContent =
      `${call} → ${typeof result === 'number' ? Math.round(result * 10) / 10 : 'done'}`;
  });
}

/* Events */
const log = $('#event-log');
const events = slider('#event-demo');
const write = (name: string, detail: object) => {
  const line = document.createElement('li');
  const text = JSON.stringify(detail, (_, value: unknown) =>
    typeof value === 'number' ? Math.round(value * 10) / 10 : value,
  );
  line.textContent = `${name} ${text}`;
  // A drag sends many changes. Keep one line for them.
  const last = log.firstElementChild;
  if (name === 'change' && last?.textContent?.startsWith('change')) last.replaceWith(line);
  else log.prepend(line);
  while (log.children.length > 30) log.lastElementChild!.remove();
};
for (const name of ['ready', 'change', 'dragstart', 'dragend'] as const) {
  events.on(name, (detail) => write(name, detail));
}

/* Contents: collapsed on small screens, and it follows the reader. */
const contents = $<HTMLDetailsElement>('.toc');
const small = matchMedia('(max-width: 900px)');
const fit = () => (contents.open = !small.matches);
small.addEventListener('change', fit);
fit();
contents.addEventListener('click', (event) => {
  if (small.matches && (event.target as Element).matches('a')) contents.open = false;
});
const links = new Map($$<HTMLAnchorElement>('.toc a').map((a) => [a.hash.slice(1), a]));
const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      links.forEach((link) => link.removeAttribute('aria-current'));
      links.get(target.id)?.setAttribute('aria-current', 'true');
    }
  },
  { rootMargin: '-20% 0px -75%' },
);
$$('main > section').forEach((section) => observer.observe(section));
