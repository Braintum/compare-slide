import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import CompareSlide from 'compare-slide';
import 'compare-slide/style.css';

export const $ = <T extends Element>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
export const $$ = <T extends Element>(selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(selector),
];
export const slider = (selector: string) => CompareSlide.get($(selector))!;

CompareSlide.initAll();

/** Makes a group of buttons behave like one choice. */
export function choices(group: Element, pick: (button: HTMLButtonElement) => void): void {
  const buttons = $$<HTMLButtonElement>('button', group);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      pick(button);
    });
  }
}

async function copy(text: string, label: Element, code: Element): Promise<void> {
  const before = (label.textContent ??= 'Copy');
  if (before !== 'Copy') return;
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied';
  } catch {
    // No clipboard permission: select the code so it can be copied by hand.
    getSelection()?.selectAllChildren(code);
    label.textContent = 'Selected';
  }
  setTimeout(() => (label.textContent = 'Copy'), 1800);
}

for (const button of $$<HTMLButtonElement>('[data-copy]')) {
  const code = $('code', button.parentElement!);
  button.addEventListener('click', () => copy(code.textContent ?? '', button, code));
}
for (const button of $$<HTMLButtonElement>('[data-copy-text]')) {
  button.addEventListener('click', () =>
    copy(button.dataset.copyText!, $('span', button), $('code', button)),
  );
}

// Without this script every panel is simply shown below the other.
$$('[data-tabs]').forEach((tabs, group) => {
  const panels = $$<HTMLElement>('.panel', tabs);
  const list = document.createElement('div');
  list.className = 'tab-list';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Choose your setup');
  const buttons = panels.map((panel, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `tab-${group}-${i}`;
    button.textContent = panel.dataset.title!;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', (panel.id = `panel-${group}-${i}`));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => select(i));
    list.append(button);
    return button;
  });
  const select = (index: number) =>
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      buttons[i]!.setAttribute('aria-selected', String(i === index));
      buttons[i]!.tabIndex = i === index ? 0 : -1;
    });
  list.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (buttons.indexOf(event.target as HTMLButtonElement) + step) % buttons.length;
    const index = (next + buttons.length) % buttons.length;
    select(index);
    buttons[index]!.focus();
  });
  tabs.prepend(list);
  select(0);
});
