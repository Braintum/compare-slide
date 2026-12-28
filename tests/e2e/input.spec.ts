import { expect, test, type Page } from '@playwright/test';
import { events, images, open, position } from './helpers';

test('drags the handle without a jump, past the edges, and to both ends', async ({ page }) => {
  await open(page);
  const { mouse } = page;
  await mouse.move(160, 100); // 10px right of the handle centre
  await mouse.down();
  expect(await position(page)).toBe(50);
  await mouse.move(200, 100, { steps: 4 });
  await expect.poll(() => position(page)).toBeCloseTo(100 - (50 * 100) / 140, 1);
  await mouse.move(500, 400);
  await expect.poll(() => position(page)).toBe(100);
  await mouse.move(0, 100);
  await mouse.up();
  expect(await position(page)).toBe(0);
  const log = await events(page);
  expect([log[0], log.at(-1)]).toEqual(['dragstart', 'dragend']);

  // Grab the inset handle at the end and bring it back.
  await mouse.move(22, 100);
  await mouse.down();
  await mouse.move(161, 100, { steps: 3 });
  await mouse.up();
  expect(await position(page)).toBeCloseTo(50, 0);
});

test('click moves the divider, unless turned off', async ({ page }) => {
  await open(page);
  await page.mouse.click(75, 30);
  expect(await position(page)).toBe(25);
  expect(await events(page)).toEqual(['change']);
  await page.evaluate(() =>
    window.CompareSlide.get(document.querySelector('#c')!)!.update({ clickToMove: false }),
  );
  await page.mouse.click(225, 30);
  expect(await position(page)).toBe(25);
});

test('container dragging follows the pointer in both orientations', async ({ page }) => {
  await open(page, { dragArea: 'container' });
  await page.mouse.move(30, 40);
  await page.mouse.down();
  expect(await position(page)).toBe(10);
  await page.mouse.move(240, 150, { steps: 3 });
  await expect.poll(() => position(page)).toBeCloseTo(80);
  await page.mouse.up();
  await page.evaluate(() =>
    window.CompareSlide.get(document.querySelector('#c')!)!.setOrientation('vertical'),
  );
  await page.mouse.move(30, 40);
  await page.mouse.down();
  await page.mouse.move(240, 150, { steps: 3 });
  await page.mouse.up();
  expect(await position(page)).toBeCloseTo(75);
});

test('limits work to one change per frame and measures once per drag', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(async () => {
    const root = document.querySelector<HTMLElement>('#c')!;
    const ui = root.querySelector<HTMLElement>('.compare-slide__ui')!;
    let reads = 0;
    const original = ui.getBoundingClientRect.bind(ui);
    ui.getBoundingClientRect = () => (reads++, original());
    root.setPointerCapture = () => {};
    const send = (type: string, clientX: number) =>
      root.querySelector('.compare-slide__handle')!.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          isPrimary: true,
          pointerId: 1,
          clientX,
          clientY: 100,
        }),
      );
    send('pointerdown', 150);
    for (let x = 150; x < 250; x++) send('pointermove', x);
    const during = window.log.filter(([name]) => name === 'change').length;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const after = window.log.filter(([name]) => name === 'change').length;
    send('pointerup', 249);
    return { during, after, reads };
  });
  expect(result).toEqual({ during: 0, after: 1, reads: 1 });
});

test('cancels a drag on blur, disable and destroy', async ({ page }) => {
  await open(page);
  for (const action of ['blur', 'disable', 'destroy']) {
    await page.evaluate(() => {
      const c = window.CompareSlide.get(document.querySelector('#c')!)!;
      c.reset();
      c.enable();
      window.log.length = 0;
    });
    await page.mouse.move(150, 100);
    await page.mouse.down();
    await page.evaluate((action) => {
      const c = window.CompareSlide.get(document.querySelector('#c')!)!;
      if (action === 'blur') window.dispatchEvent(new Event('blur'));
      else c[action as 'disable' | 'destroy']();
    }, action);
    await page.mouse.move(250, 100);
    await page.mouse.up();
    expect(await page.evaluate(() => window.log)).toEqual([
      ['dragstart', { position: 50 }],
      ['dragend', { position: 50, cancelled: true }],
    ]);
  }
});

test('ignores all pointers and keys when disabled', async ({ page }) => {
  await open(page, { disabled: true });
  await page.mouse.click(30, 30);
  await page.mouse.move(150, 100);
  await page.mouse.down();
  await page.mouse.move(250, 100);
  await page.mouse.up();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  expect(await position(page)).toBe(50);
  await expect(page.getByRole('slider')).toBeDisabled();
});

for (const dir of ['ltr', 'rtl']) {
  test(`keyboard moves in physical directions (${dir})`, async ({ page }) => {
    await open(
      page,
      { position: 50.5 },
      `<div id="c" dir="${dir}" class="frame">${images()}</div>`,
    );
    await page.locator('.compare-slide__range').focus();
    const press = async (key: string) => {
      await page.keyboard.press(key);
      return position(page);
    };
    expect(await press('ArrowRight')).toBe(51.5);
    expect(await press('ArrowLeft')).toBe(50.5);
    expect(await press('ArrowUp')).toBe(50.5);
    expect(await press('PageUp')).toBe(50.5);
    expect(await press('Shift+ArrowRight')).toBe(60.5);
    expect(await press('Home')).toBe(0);
    expect(await press('End')).toBe(100);
    await page.evaluate(() =>
      window.CompareSlide.get(document.querySelector('#c')!)!.update({
        orientation: 'vertical',
        reverse: true,
      }),
    );
    expect(await press('ArrowUp')).toBe(99);
    expect(await press('ArrowDown')).toBe(100);
    expect(await press('ArrowLeft')).toBe(100);
    expect(
      await page.evaluate(() =>
        window.log.every(([, d]) => (d as { source: string }).source === 'keyboard'),
      ),
    ).toBe(true);
  });
}

test('accepts changes a screen reader makes to the native input', async ({ page }) => {
  await open(page);
  await page.locator('.compare-slide__range').evaluate((input: HTMLInputElement) => {
    input.value = '55';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(await position(page)).toBe(55);
});

test('tap moves the divider on touch screens', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'touch devices only');
  await open(page);
  await page.touchscreen.tap(75, 30);
  expect(await position(page)).toBe(25);
});

type Point = [number, number];

/** Moves a real finger along the points, through the Chrome DevTools protocol. */
async function swipe(page: Page, ...points: Point[]) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: Point[]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at.map(([x, y]) => ({ x, y })),
    });
  await send('touchStart', [points[0]!]);
  for (const [n, to] of points.slice(1).entries()) {
    const from = points[n]!;
    for (let i = 1; i <= 10; i++) {
      const at = (axis: 0 | 1) => from[axis] + ((to[axis] - from[axis]) * i) / 10;
      await send('touchMove', [[at(0), at(1)]]);
      await page.waitForTimeout(16);
    }
  }
  await send('touchEnd', []);
}

/** A page that can scroll both up and down, with the comparison at the top of the screen. */
async function openScrolled(page: Page, options: Parameters<typeof open>[1]) {
  await open(
    page,
    options,
    `<div style="height:600px"></div><div id="c" class="frame">${images()}</div><div style="height:3000px"></div>`,
  );
  await page.evaluate(() => scrollTo(0, 600));
}

test('real touch: drags sideways, scrolls the page vertically', async ({ page }, info) => {
  test.skip(info.project.name !== 'android', 'needs the Chrome DevTools protocol');
  await openScrolled(page, { dragArea: 'container' });
  await swipe(page, [60, 50], [240, 60]);
  expect(await position(page)).toBeCloseTo(80, 0);
  expect(await page.evaluate(() => scrollY)).toBe(600);

  await swipe(page, [60, 180], [64, 20]);
  expect(await position(page)).toBeCloseTo(80, 0);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(650);
});

for (const dragArea of ['handle', 'container'] as const) {
  for (const [name, bend] of [
    ['down', 90],
    ['up', -90],
  ] as const) {
    test(`real touch: a drag from the ${dragArea} survives a curve ${name}`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== 'android', 'needs the Chrome DevTools protocol');
      await openScrolled(page, { dragArea });
      // Sideways, then mostly vertical, then sideways again.
      await swipe(page, [150, 100], [180, 104], [190, 100 + bend], [250, 100 + bend]);
      const log = await page.evaluate(() => window.log);
      expect(log.at(-1)).toEqual(['dragend', { position: expect.any(Number), cancelled: false }]);
      expect(await position(page)).toBeGreaterThan(80);
      expect(await page.evaluate(() => scrollY)).toBe(600);
    });
  }
}

test('real touch: a steep pull on the handle drags instead of scrolling', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'android', 'needs the Chrome DevTools protocol');
  await openScrolled(page, {});
  await swipe(page, [150, 100], [170, 20], [250, 20]);
  expect(await position(page)).toBeGreaterThan(80);
  expect(await page.evaluate(() => scrollY)).toBe(600);
});

test('keeps the browser from scrolling only while a drag is running', async ({ page }) => {
  await open(page, { dragArea: 'container' });
  const blocked = await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>('#c')!;
    root.setPointerCapture = () => {};
    const pointer = (type: string, clientX: number, clientY: number) =>
      root.dispatchEvent(
        new PointerEvent(type, {
          isPrimary: true,
          pointerId: 1,
          pointerType: 'touch',
          clientX,
          clientY,
        }),
      );
    /** Whether the slider stopped the browser from handling a finger movement. */
    const touch = (fingers = 1) => {
      const event = new Event('touchmove', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'touches', { value: Array(fingers).fill({}) });
      return !root.dispatchEvent(event);
    };
    pointer('pointerdown', 60, 100);
    const pressed = touch();
    pointer('pointermove', 62, 130);
    const scrolling = touch();
    pointer('pointermove', 120, 130);
    const dragging = touch();
    const pinching = touch(2);
    pointer('pointerup', 120, 130);
    return { pressed, scrolling, dragging, pinching, after: touch() };
  });
  expect(blocked).toEqual({
    pressed: false,
    scrolling: false,
    dragging: true,
    pinching: false,
    after: false,
  });
});

test('hover follows the mouse without a press, a drag event or focus', async ({ page }) => {
  await open(page, { hover: true });
  const { mouse } = page;
  await mouse.move(75, 30);
  await expect.poll(() => position(page)).toBe(25);
  await mouse.move(240, 150, { steps: 3 });
  await expect.poll(() => position(page)).toBe(80);
  // A fast exit still reaches the edge, and the divider stays there.
  await mouse.move(500, 100);
  await expect.poll(() => position(page)).toBe(100);
  expect([...new Set(await events(page))]).toEqual(['change']);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  // The keyboard still works while the mouse rests on the image.
  await mouse.move(150, 30);
  await expect.poll(() => position(page)).toBe(50);
  await page.getByRole('slider').press('ArrowRight');
  await page.waitForTimeout(100);
  expect(await position(page)).toBe(51);

  // Pressing drags from anywhere and keeps going outside the frame.
  await mouse.down();
  await mouse.move(60, 400, { steps: 3 });
  await expect.poll(() => position(page)).toBeCloseTo(20);
  await mouse.up();
  expect(await events(page)).toContain('dragend');
});

test('hover works vertically, and stops when turned off or disabled', async ({ page }) => {
  await open(page, { hover: true, orientation: 'vertical' });
  const update = (options: object) =>
    page.evaluate(
      (options) => window.CompareSlide.get(document.querySelector('#c')!)!.update(options),
      options,
    );
  await page.mouse.move(30, 50);
  await expect.poll(() => position(page)).toBe(25);
  for (const options of [{ disabled: true }, { disabled: false, hover: false }]) {
    await update(options);
    await page.mouse.move(30, 150, { steps: 3 });
    await page.waitForTimeout(100);
    expect(await position(page)).toBe(25);
  }
});

test('hover ignores touch and measures once per visit', async ({ page }) => {
  await open(page, { hover: true });
  const result = await page.evaluate(async () => {
    const root = document.querySelector<HTMLElement>('#c')!;
    const ui = root.querySelector<HTMLElement>('.compare-slide__ui')!;
    let reads = 0;
    const original = ui.getBoundingClientRect.bind(ui);
    ui.getBoundingClientRect = () => (reads++, original());
    const send = async (type: string, pointerType: string, clientX: number) => {
      root.dispatchEvent(new PointerEvent(type, { pointerType, pointerId: 1, clientX }));
      await new Promise(requestAnimationFrame);
    };
    const get = () => window.CompareSlide.get(root)!.getPosition();
    await send('pointerenter', 'touch', 30);
    await send('pointermove', 'touch', 30);
    const touch = get();
    await send('pointerenter', 'mouse', 60);
    for (const x of [60, 90, 120]) await send('pointermove', 'mouse', x);
    return { touch, mouse: get(), reads };
  });
  expect(result).toEqual({ touch: 50, mouse: 40, reads: 1 });
});
