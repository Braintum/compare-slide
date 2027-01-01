import { clamp } from './geometry';
import type { ResolvedOptions } from './types';

const PREFIX = 'compare-slide';

function create(tag: string, name: string, parent: Element): HTMLElement {
  const element = document.createElement(tag);
  element.className = `${PREFIX}__${name}`;
  parent.append(element);
  return element;
}

export type Layers = [HTMLElement, HTMLElement, ...HTMLElement[]];

/** Finds the `img`/`picture` children, or throws. Only a plugin can ask for more than two. */
export function findLayers(root: Element, multiple = false): Layers {
  const layers = [...root.children].filter((el) => /^(img|picture)$/i.test(el.tagName));
  if (layers.length < 2 || (!multiple && layers.length > 2)) {
    throw new Error(
      `[compare-slide] Expected 2 direct <img> or <picture> children, found ${layers.length}`,
    );
  }
  return layers as Layers;
}

/** Owns every DOM change the library makes, and can undo all of them. */
export class View {
  readonly ui: HTMLElement;
  readonly handle: HTMLElement;
  readonly range: HTMLInputElement;
  private grip: HTMLElement;
  private labels: HTMLElement[];
  private undo: (() => void)[] = [];

  constructor(
    private root: HTMLElement,
    layers: Layers,
  ) {
    this.addClass(root, PREFIX);
    layers.forEach((layer, i) => this.addClass(layer, `${PREFIX}__${i ? 'after' : 'before'}`));

    this.ui = create('div', 'ui', root);
    this.labels = ['before', 'after'].map((side) => {
      const clip = create('div', `label-clip ${PREFIX}__label-clip--${side}`, this.ui);
      clip.setAttribute('aria-hidden', 'true');
      return create('span', 'label', clip);
    });
    create('div', 'divider', this.ui);
    this.handle = create('div', 'handle', this.ui);
    this.range = create('input', 'range', this.handle) as HTMLInputElement;
    this.range.type = 'range';
    this.range.dir = 'ltr';
    this.grip = create('div', 'grip', this.handle);
    this.undo.push(() => this.ui.remove());
  }

  /** Applies everything except the position. */
  options(o: ResolvedOptions): void {
    this.attribute('orientation', o.orientation);
    this.attribute('reverse', o.reverse ? '' : null);
    this.attribute('disabled', o.disabled ? '' : null);
    this.attribute('drag', o.dragArea);
    this.attribute('ratio', o.aspectRatio ? '' : null);
    this.variable('aspect-ratio', o.aspectRatio);
    this.variable('object-fit', o.objectFit);
    this.variable('object-position', o.objectPosition);

    this.labels.forEach((label, i) => {
      label.textContent = i ? o.labels.after : o.labels.before;
      label.hidden = !o.labels.enabled;
    });
    const { range } = this;
    range.disabled = o.disabled;
    range.tabIndex = o.keyboard ? 0 : -1;
    range.step = String(o.keyboardStep);
    range.setAttribute('aria-label', o.sliderLabel);
    range.setAttribute('aria-orientation', o.orientation);
    if (this.grip.firstChild !== o.handle)
      this.grip.replaceChildren(...(o.handle ? [o.handle] : []));
  }

  position(position: number, o: ResolvedOptions, glide: boolean): void {
    this.attribute('glide', glide ? '' : null);
    this.variable('position', `${position}%`);
    const before = Math.round(clamp(o.reverse ? 100 - position : position));
    this.range.value = String(position);
    this.range.setAttribute(
      'aria-valuetext',
      o.valueText
        ? o.valueText(position)
        : `${before}% ${o.labels.before}, ${100 - before}% ${o.labels.after}`,
    );
  }

  attribute(name: string, value: string | null): void {
    const attribute = `data-cs-${name}`;
    if (value === null) this.root.removeAttribute(attribute);
    else if (this.root.getAttribute(attribute) !== value) this.root.setAttribute(attribute, value);
  }

  destroy(): void {
    for (const { name } of [...this.root.attributes]) {
      if (name.startsWith('data-cs-')) this.root.removeAttribute(name);
    }
    this.undo.reverse().forEach((undo) => undo());
    if (!this.root.getAttribute('style')) this.root.removeAttribute('style');
  }

  private saved = new Set<string>();

  private variable(name: string, value: string): void {
    const { style } = this.root;
    const property = `--compare-${name}`;
    if (!this.saved.has(property)) {
      this.saved.add(property);
      const original = style.getPropertyValue(property);
      this.undo.push(() => style.setProperty(property, original));
    }
    style.setProperty(property, value);
  }

  private addClass(element: Element, name: string): void {
    if (element.classList.contains(name)) return;
    element.classList.add(name);
    this.undo.push(() => {
      element.classList.remove(name);
      if (!element.classList.length) element.removeAttribute('class');
    });
  }
}
