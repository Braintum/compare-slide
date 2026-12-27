import CompareSlide, { type CompareSlideOptions } from 'compare-slide';
import 'compare-slide/style.css';
import { snippet, type Format } from './snippets';

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

CompareSlide.initAll();

const demo = CompareSlide.get($('#demo'))!;
const form = $<HTMLFormElement>('#controls');
const format = $<HTMLSelectElement>('#format');
const copy = $<HTMLButtonElement>('#copy');
const code = $('#snippet');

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
    disabled: data.has('disabled'),
    labels: { enabled: data.has('labels'), before: text('before'), after: text('after') },
  };
}

const showCode = () => {
  const position = Math.round(demo.getPosition());
  $('#position').textContent = String(position);
  code.textContent = snippet(format.value as Format, { ...readForm(), position });
};
const apply = () => {
  demo.update(readForm());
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

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(code.textContent ?? '');
    copy.textContent = 'Copied';
  } catch {
    // No clipboard permission: select the code so it can be copied by hand.
    getSelection()?.selectAllChildren(code);
    copy.textContent = 'Selected, press Copy';
  }
  setTimeout(() => (copy.textContent = 'Copy code'), 1800);
});
