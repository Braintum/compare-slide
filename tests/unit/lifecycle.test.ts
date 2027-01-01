import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CompareSlide, { type ComparePlugin, type CompareSlideOptions } from '../../src/index';

const markup =
  '<div id="a" class="mine" style="color: red;" data-compare-slide=""><img src="a.png" alt="A"><img src="b.png" alt="B" class="x"></div>';
const root = () => document.querySelector<HTMLElement>('#a')!;
const make = (options?: CompareSlideOptions) => new CompareSlide('#a', options);

beforeEach(() => {
  document.body.innerHTML = markup;
});
afterEach(() => {
  const instance = root() && CompareSlide.get(root());
  instance?.destroy();
});

describe('construction', () => {
  it('fails clearly', () => {
    expect(() => new CompareSlide('#nope')).toThrow('matched 0');
    expect(() => new CompareSlide(null as never)).toThrow(TypeError);
    make();
    expect(() => make()).toThrow('already has an instance');
    root().insertAdjacentHTML('afterend', '<div id="b"><img></div>');
    expect(() => new CompareSlide('#b')).toThrow('found 1');
    expect(document.querySelector('#b')!.outerHTML).toBe('<div id="b"><img></div>');
  });

  it('lets caller options win over attributes', () => {
    root().dataset.position = '10';
    root().dataset.reverse = '';
    const c = make({ position: 20 });
    expect(c.getPosition()).toBe(20);
    expect(root().hasAttribute('data-cs-reverse')).toBe(true);
  });

  it('initAll starts each container once and skips broken ones', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    document.body.insertAdjacentHTML('beforeend', '<div data-compare-slide></div>');
    const [first] = CompareSlide.initAll();
    expect(CompareSlide.initAll()).toEqual([first]);
    expect(CompareSlide.initAll(root())).toEqual([first]);
    expect(error).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });

  it('treats label text as text', () => {
    make({ labels: { enabled: true, before: '<img src=x onerror=alert(1)>' } });
    expect(root().querySelectorAll('img')).toHaveLength(2);
    expect(root().querySelector('.compare-slide__label')!.textContent).toContain('<img');
  });
});

describe('destroy', () => {
  it('restores the exact markup, repeatedly, and keeps unrelated changes', () => {
    for (let i = 0; i < 20; i++) {
      const c = make({ reverse: true, aspectRatio: '1 / 1', labels: { enabled: true } });
      c.setPosition(5);
      c.destroy();
      c.destroy();
      expect(document.body.innerHTML).toBe(markup);
    }
    const c = make();
    root().classList.add('later');
    c.destroy();
    expect(root().className).toBe('mine later');
    expect(CompareSlide.get(root())).toBeUndefined();
  });

  it('goes silent afterwards', async () => {
    const c = make();
    const log = vi.fn();
    c.on('change', log);
    c.on('ready', log);
    c.on('destroy', log);
    c.destroy();
    c.setPosition(1);
    c.update({ reverse: true });
    await c.ready;
    expect(log.mock.calls).toEqual([[{}]]);
    expect(document.body.innerHTML).toBe(markup);
  });
});

describe('events and state', () => {
  it('emits change once per real change, in order, with a DOM event', () => {
    const c = make();
    const log: unknown[] = [];
    c.on('change', (d) => log.push(d));
    const dom = vi.fn();
    document.addEventListener('compare-slide:change', dom, { once: true });
    c.setPosition(70);
    c.setPosition(70);
    c.setPosition(500, 'sync');
    expect(log).toEqual([
      { position: 70, previousPosition: 50, source: 'api' },
      { position: 100, previousPosition: 70, source: 'sync' },
    ]);
    expect(dom).toHaveBeenCalledOnce();
  });

  it('unsubscribes both ways', () => {
    const c = make();
    const a = vi.fn();
    const b = vi.fn();
    const stop = c.on('change', a);
    c.on('change', b);
    stop();
    c.off('change', b);
    c.setPosition(1);
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
  });

  it('changes nothing when an update is invalid', () => {
    const c = make();
    expect(() => c.update({ position: 10, orientation: 'x' as never })).toThrow();
    expect(() => c.update({ plugins: [] })).toThrow('cannot change');
    expect(c.getPosition()).toBe(50);
  });

  it('resets, and accepts API calls while disabled', () => {
    const c = make({ position: 30, disabled: true });
    c.setPosition(80);
    c.setOrientation('vertical');
    c.setReverse(true);
    c.reset();
    expect(c.getPosition()).toBe(30);
    expect(root().dataset.csOrientation).toBe('horizontal');
    expect(root().hasAttribute('data-cs-reverse')).toBe(false);
    c.enable();
    expect(root().querySelector('input')!.disabled).toBe(false);
    c.disable();
    expect(root().querySelector('input')!.disabled).toBe(true);
  });

  it('describes the visible share of each image', () => {
    const c = make({ position: 30 });
    const text = () => root().querySelector('input')!.getAttribute('aria-valuetext');
    expect(text()).toBe('30% Before, 70% After');
    c.setReverse(true);
    expect(text()).toBe('70% Before, 30% After');
    c.update({ valueText: (p) => `at ${p}` });
    expect(text()).toBe('at 30');
  });
});

describe('plugins', () => {
  const plugin = (id: string, install: ComparePlugin['install'], requires?: string[]) => ({
    id,
    install,
    ...(requires && { requires }),
  });

  it('offers pointer presses to the gesture owner first', () => {
    const owner = vi.fn(() => true);
    make({ plugins: [plugin('g', (context) => context.claimGesture(owner))] });
    const press = { bubbles: true, isPrimary: true, button: 0 };
    root().dispatchEvent(new PointerEvent('pointerdown', press));
    expect(owner).toHaveBeenCalledOnce();
  });

  it('asks the plugin with the mode last, and stops at the first that keeps the press', () => {
    const log: string[] = [];
    const gesture = (id: string, answer: boolean | 'drag', mode = false) =>
      plugin(id, (context) => {
        if (mode) context.claimMode(id);
        context.claimGesture(() => {
          log.push(id);
          return answer;
        });
      });
    make({
      plugins: [gesture('mode', true, true), gesture('a', 'drag'), gesture('b', false)],
    });
    const press = { bubbles: true, isPrimary: true, button: 0 };
    root().dispatchEvent(new PointerEvent('pointerdown', press));
    expect(log).toEqual(['a', 'b', 'mode']);
  });

  it('moves with the keyboard', () => {
    const c = make({ keyboardStep: 5 });
    const input = root().querySelector('input')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(c.getPosition()).toBe(55);
  });

  it('installs in order and cleans up in reverse', () => {
    const log: string[] = [];
    const add = (id: string) =>
      plugin(id, (context) => {
        log.push(`+${id}`);
        context.addCleanup(() => log.push(`-${id}`));
      });
    make({ plugins: [add('a'), add('b')] }).destroy();
    expect(log).toEqual(['+a', '+b', '-b', '-a']);
  });

  it('rolls everything back when one fails', () => {
    const cleanup = vi.fn();
    const plugins = [
      plugin('ok', () => cleanup),
      plugin('bad', () => {
        throw new Error('boom');
      }),
    ];
    expect(() => make({ plugins })).toThrow('boom');
    expect(cleanup).toHaveBeenCalledOnce();
    expect(document.body.innerHTML).toBe(markup);
  });

  it('rejects duplicates, missing requirements and double claims', () => {
    const noop = () => {};
    const mode = (id: string) => plugin(id, (context) => context.claimMode(id));
    expect(() => make({ plugins: [plugin('a', noop), plugin('a', noop)] })).toThrow('Duplicate');
    expect(() => make({ plugins: [plugin('a', noop, ['b'])] })).toThrow('needs b');
    expect(() => make({ plugins: [mode('a'), mode('b')] })).toThrow('owns the mode');
  });

  it('renders with state, carries sources and schedules frames', async () => {
    const render = vi.fn();
    const frame = vi.fn();
    const change = vi.fn();
    let set!: (position: number) => void;
    const c = make({
      plugins: [
        plugin('p', (context) => {
          context.onRender(render);
          context.on('change', change);
          context.claimMode('custom');
          context.schedule(frame);
          set = (position) => context.setPosition(position, 'animation');
        }),
      ],
    });
    set(12);
    expect(render).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenLastCalledWith(expect.objectContaining({ position: 12 }));
    expect(change.mock.calls[0]![0].source).toBe('animation');
    expect(root().dataset.csMode).toBe('custom');
    await new Promise((done) => setTimeout(done, 50));
    expect(frame).toHaveBeenCalledOnce();
    c.destroy();
    expect(root().hasAttribute('data-cs-mode')).toBe(false);
  });
});
