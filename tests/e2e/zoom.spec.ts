import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { colours, events, images, move, position } from './helpers';

interface View {
  scale: number;
  x: number;
  y: number;
}

/** A 300x200 comparison with zoom, and optionally a mode or full screen. */
async function open(
  page: Page,
  {
    options = {},
    zoom = {},
    plugins = [],
    html = images(),
    zoomFirst = false,
  }: {
    options?: object;
    zoom?: object;
    plugins?: [name: string, options?: object][];
    html?: string;
    zoomFirst?: boolean;
  } = {},
) {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate(
    async ([html, options, zoom, plugins, zoomFirst]) => {
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
      document.querySelector('#app')!.innerHTML = `<div id="c" class="frame">${html}</div>`;
      const closer = window.plugins.zoom({
        ...zoom,
        onChange: (view) => window.log.push(['zoom', view]),
      });
      const others = plugins.map(([name, options]) =>
        (window.plugins[name as 'circle'] as (options?: object) => never)(options),
      );
      const c = new window.CompareSlide('#c', {
        ...options,
        plugins: zoomFirst ? [closer, ...others] : [...others, closer],
      });
      for (const name of ['change', 'dragstart', 'dragend'] as const) {
        c.on(name, (detail) => window.log.push([name, detail]));
      }
      Object.assign(window, { closer });
      await c.ready;
    },
    [html, options, zoom, plugins, zoomFirst] as const,
  );
}
type Zoomed = Window & { closer: { getView(): View; setView(v: object): void; reset(): void } };
const view = (page: Page) => page.evaluate(() => (window as unknown as Zoomed).closer.getView());
const setView = (page: Page, next: Partial<View>) =>
  page.evaluate((next) => (window as unknown as Zoomed).closer.setView(next), next);
const box = async (page: Page, selector = '#c') =>
  (await page.locator(selector).first().boundingBox())!;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const clean = (page: Page) =>
  page.addStyleTag({ content: '.compare-slide__ui > * { visibility: hidden }' });

/** Left half one color, right half another, so that moving the image is visible. */
const split = (left: string, right: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 6 4" width="600" height="400"><path fill="${left}" d="M0 0h3v4H0z"/><path fill="${right}" d="M3 0h3v4H3z"/></svg>`,
  )}`;
const halves = `<img src="${split('#f00', '#fff')}" alt="A" width="600" height="400"><img src="${split('#fff', '#00f')}" alt="B" width="600" height="400">`;

test('both images zoom together and the divider stays', async ({ page }) => {
  await open(page, { html: halves, options: { position: 50 } });
  await clean(page);
  const row = (...xs: number[]) => xs.map((x): [number, number] => [x, 50]);
  // Left of the divider the red half of A, right of it the blue half of B.
  expect(await colours(page, row(10, 45, 55, 90))).toBe('rrbb');
  // The middle of the image moves to 80% of the frame, in both images alike.
  await setView(page, { scale: 2, x: 35 });
  expect(await view(page)).toEqual({ scale: 2, x: 35, y: 50 });
  expect(await colours(page, row(10, 45, 55, 75, 85, 95))).toBe('rrwwbb');
  await move(page, 90);
  expect(await colours(page, row(45, 75, 85, 88, 92))).toBe('rrwwb');
  expect(await position(page)).toBe(90);
});

const cases: [name: string, plugins: [string, object?][], points: [number, number][]][] = [
  ['the normal slider', [], [[3, 3], [37, 50], [43, 50], [97, 97]]], // prettier-ignore
  ['diagonal', [['diagonal', { angle: 30 }]], [[3, 3], [45, 10], [20, 90], [97, 97], [60, 10], [45, 90]]], // prettier-ignore
  ['circle', [['circle', { x: 30, y: 40 }]], [[3, 3], [30, 40], [50, 40], [30, 75], [97, 97], [70, 20]]], // prettier-ignore
  [
    'toggle',
    [['toggle']],
    [
      [3, 3],
      [97, 97],
    ],
  ],
  ['side by side', [['sideBySide']], [[3, 3], [47, 47], [53, 53], [97, 97], [47, 97], [53, 3]]], // prettier-ignore
  ['multi-image', [['multiImage', { positions: [40] }]], [[3, 3], [37, 37], [43, 43], [97, 97]]], // prettier-ignore
];
for (const [name, plugins, points] of cases) {
  test(`the divider keeps its place while zoomed: ${name}`, async ({ page }) => {
    for (const options of [
      { orientation: 'horizontal' },
      { orientation: 'horizontal', reverse: true },
      { orientation: 'vertical' },
    ]) {
      await open(page, { plugins, options: { position: 40, ...options } });
      await clean(page);
      const before = await colours(page, points);
      expect(before, JSON.stringify(options)).toMatch(/^[rb]+$/);
      for (const next of [
        { scale: 4, x: 15, y: 80 },
        { scale: 1.7, x: 60, y: 45 },
        { scale: 3, x: 90, y: 20 },
      ]) {
        await setView(page, next);
        expect(await colours(page, points), JSON.stringify([options, next])).toBe(before);
      }
    }
  });
}

test('buttons and keys zoom, pan and reset', async ({ page }) => {
  await open(page, { zoom: { maxScale: 2 } });
  await expect(button(page, 'Reset zoom')).toBeHidden();
  await button(page, 'Zoom in').click();
  expect((await view(page)).scale).toBe(1.5);
  await expect(page.getByRole('status')).toHaveText('150%');
  await button(page, 'Zoom in').click();
  expect((await view(page)).scale).toBe(2);
  // At the limit it does nothing, but keeps the focus.
  await button(page, 'Zoom in').click({ force: true });
  expect((await view(page)).scale).toBe(2);
  await expect(button(page, 'Zoom in')).toHaveAttribute('aria-disabled', 'true');
  expect(await position(page)).toBe(50);

  await button(page, 'Zoom in').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  expect(await view(page)).toEqual({ scale: 2, x: 60, y: 40 });
  await button(page, 'Reset zoom').focus();
  await page.keyboard.press('Enter');
  expect(await view(page)).toEqual({ scale: 1, x: 50, y: 50 });
  await expect(button(page, 'Zoom in')).toBeFocused();

  // On the slider itself, arrows still belong to the divider.
  await page.getByRole('slider').focus();
  await page.keyboard.press('+');
  await page.keyboard.press('ArrowRight');
  expect(await view(page)).toEqual({ scale: 1.5, x: 50, y: 50 });
  expect(await position(page)).toBe(51);
  await page.keyboard.press('-');
  await page.keyboard.press('-');
  expect((await view(page)).scale).toBe(1);
  await page.keyboard.press('+');
  await page.keyboard.press('0');
  expect((await view(page)).scale).toBe(1);
});

test('dragging the image pans, and clicks and the handle move the divider', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'mouse');
  for (const options of [{}, { dragArea: 'container' }, { hover: true }]) {
    await open(page, { options });
    const { x, y } = await box(page);
    const drag = async (from: [number, number], to: [number, number]) => {
      await page.mouse.move(x + from[0], y + from[1]);
      await page.mouse.down();
      await page.mouse.move(x + to[0], y + to[1], { steps: 5 });
      await page.mouse.up();
    };
    await setView(page, { scale: 2 });
    await page.evaluate(() => (window.log = []));
    await move(page, 20);
    await page.evaluate(() => (window.log = []));
    await page.mouse.move(x + 200, y + 40);
    await page.mouse.down();
    const at = await position(page);
    await page.mouse.move(x + 205, y + 40);
    await page.mouse.move(x + 265, y + 70, { steps: 4 });
    await expect(page.locator('#c')).toHaveAttribute('data-cs-panning', '');
    await page.mouse.up();
    const panned = await view(page);
    // 60px of 300 at twice the size is 10% of the image.
    expect(panned.x).toBeCloseTo(40, 0);
    expect(panned.y).toBeCloseTo(42.5, 0);
    expect(await position(page)).toBe(at);
    await expect(page.locator('#c')).not.toHaveAttribute('data-cs-panning');
    expect(await events(page)).not.toContain('dragstart');

    // It stops at the edge of the image.
    await drag([40, 30], [290, 190]);
    await drag([40, 30], [290, 190]);
    expect(await view(page)).toEqual({ scale: 2, x: 25, y: 25 });

    await page.mouse.click(x + 90, y + 30);
    expect(await position(page)).toBeCloseTo(30, 0);
    await page.waitForTimeout(350);
    await drag([90, 100], [150, 100]);
    expect(await position(page)).toBeGreaterThan(45);
    expect(await view(page)).toEqual({ scale: 2, x: 25, y: 25 });
  }
});

test('panning does not count as a click in other modes or on links', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse');
  for (const zoomFirst of [false, true]) {
    for (const name of ['toggle', 'multiImage']) {
      await open(page, { plugins: [[name]], zoomFirst, options: { position: 100 } });
      await page.evaluate(() => {
        const seen = () => window.log.push(['click', null]);
        document.querySelector('#app')!.addEventListener('click', seen);
      });
      const { x, y } = await box(page);
      const handles = () =>
        page
          .locator('.compare-slide__range')
          .evaluateAll((ranges) => ranges.map((range) => (range as HTMLInputElement).value));
      const before = [await position(page), ...(await handles())];
      await setView(page, { scale: 2 });
      await page.mouse.move(x + 60, y + 30);
      await page.mouse.down();
      await page.mouse.move(x + 100, y + 30, { steps: 5 });
      await page.mouse.up();
      expect((await view(page)).x).toBeLessThan(46);
      expect([await position(page), ...(await handles())]).toEqual(before);
      expect(await events(page)).not.toContain('click');
      await page.mouse.click(x + 60, y + 30);
      expect(await events(page)).toContain('click');
      expect([await position(page), ...(await handles())]).not.toEqual(before);
    }
  }
});

test('the wheel zooms at the pointer, and only when asked to', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no wheel');
  const wheel = (x: number, y: number, deltaY: number, ctrlKey = false) =>
    page.locator('#c').evaluate(
      (el, [x, y, deltaY, ctrlKey]) => {
        const { left, top } = el.getBoundingClientRect();
        const event = new WheelEvent('wheel', {
          deltaY,
          ctrlKey,
          clientX: left + x,
          clientY: top + y,
          bubbles: true,
          cancelable: true,
        });
        (el.querySelector('img') as Element).dispatchEvent(event);
        return event.defaultPrevented;
      },
      [x, y, deltaY, ctrlKey] as const,
    );
  await open(page);
  expect(await wheel(75, 50, -100)).toBe(false);
  expect((await view(page)).scale).toBe(1);
  expect(await wheel(75, 50, -10, true)).toBe(true);
  const { scale } = await view(page);
  expect(scale).toBeGreaterThan(1);

  await open(page, { zoom: { wheel: true } });
  // The spot a quarter from the left and top stays where it is.
  for (let i = 0; i < 3; i++) expect(await wheel(75, 50, -100)).toBe(true);
  const after = await view(page);
  expect(after.scale).toBeGreaterThan(1.5);
  expect(after.x + (25 - 50) / after.scale).toBeCloseTo(25, 2);
  expect(after.y + (25 - 50) / after.scale).toBeCloseTo(25, 2);
  for (let i = 0; i < 6; i++) await wheel(250, 150, 100);
  expect(await view(page)).toEqual({ scale: 1, x: 50, y: 50 });
  // At the end the page may scroll on.
  expect(await wheel(75, 50, 100)).toBe(false);
});

/** Two real fingers, through the Chrome DevTools protocol. */
async function pinch(page: Page, from: [number, number][], to: [number, number][]) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at.map(([x, y], id) => ({ x, y, id })),
    });
  await send('touchStart', [from[0]!]);
  await send('touchStart', from);
  for (let i = 1; i <= 10; i++) {
    await send(
      'touchMove',
      from.map(([x, y], n) => [x + ((to[n]![0] - x) * i) / 10, y + ((to[n]![1] - y) * i) / 10]),
    );
    await page.waitForTimeout(16);
  }
  return { send, end: () => send('touchEnd', []) };
}

test('real touch: two fingers zoom, one finger pans, and the page stays', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'android', 'needs real touch input');
  for (const dragArea of ['handle', 'container']) {
    await open(page, { options: { dragArea } });
    await page.addStyleTag({ content: 'body { height: 3000px }' });
    const { x, y } = await box(page);
    const first = await pinch(
      page,
      [[x + 40, y + 40], [x + 80, y + 40]], // prettier-ignore
      [[x + 20, y + 60], [x + 100, y + 60]], // prettier-ignore
    );
    await first.end();
    const zoomed = await view(page);
    expect(zoomed.scale).toBeCloseTo(2, 1);
    // The spot between the fingers followed them: from 20% of the height to 30%.
    expect(zoomed.y + (30 - 50) / 2).toBeCloseTo(20, 0);
    expect(await position(page)).toBe(50);
    expect(await page.evaluate(() => [scrollY, visualViewport!.scale])).toEqual([0, 1]);

    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: [number, number][]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: at.map(([x, y]) => ({ x, y })),
      });
    await touch('touchStart', [[x + 60, y + 150]]);
    for (let i = 1; i <= 10; i++) {
      await touch('touchMove', [[x + 60, y + 150 - i * 6]]);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd', []);
    expect((await view(page)).y).toBeGreaterThan(zoomed.y + 10);
    expect(await page.evaluate(() => scrollY)).toBe(0);

    // A tap still moves the divider.
    await page.touchscreen.tap(x + 60, y + 30);
    expect(await position(page)).toBeCloseTo(20, 0);
  }
});

test('real touch: one finger scrolls the page until the image is zoomed in', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'android', 'needs real touch input');
  await open(page);
  await page.addStyleTag({ content: 'body { height: 3000px }' });
  const { x, y } = await box(page);
  const finger = await pinch(page, [[x + 60, y + 150]], [[x + 60, y + 50]]);
  await finger.end();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
  expect((await view(page)).scale).toBe(1);
});

test('works in full screen, where the image stays inside its frame', async ({ page }) => {
  await open(page, { plugins: [['fullscreen']] });
  await button(page, 'Enter full screen').click();
  await expect(page.locator('#c')).toHaveAttribute('data-cs-fullscreen', 'window');
  for (let i = 0; i < 4; i++) await button(page, 'Zoom in').click();
  expect((await view(page)).scale).toBe(4);
  await clean(page);
  const root = await box(page);
  const frame = await box(page, '.compare-slide__ui');
  const wide = frame.width < root.width - 10;
  // Just inside the frame is an image, just outside only the background.
  const inside = wide ? (frame.x - root.x) / root.width : (frame.y - root.y) / root.height;
  const at = (share: number): [number, number] => (wide ? [share, 40] : [20, share]);
  if (inside > 0.02) {
    expect(await colours(page, [at(inside * 100 - 1), at(inside * 100 + 1)])).toBe('?r');
  }
});

test('buttons do not cover each other, the handle or the labels', async ({ page }) => {
  const covered = (selectors: string[]) =>
    page.evaluate((selectors) => {
      const a = document.querySelector('.compare-slide__zoom')!.getBoundingClientRect();
      return selectors.filter((selector) =>
        [...document.querySelectorAll(selector)].some((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.width &&
            a.left < b.right - 1 &&
            b.left < a.right - 1 &&
            a.top < b.bottom - 1 &&
            b.top < a.bottom - 1
          );
        }),
      );
    }, selectors);
  for (const mode of ['', 'diagonal', 'circle', 'blend', 'toggle', 'sideBySide', 'multiImage']) {
    for (const orientation of ['horizontal', 'vertical']) {
      await open(page, {
        plugins: [...(mode ? ([[mode]] as [string][]) : []), ['fullscreen']],
        options: { orientation, labels: { enabled: true } },
      });
      await setView(page, { scale: 2 });
      for (const at of [0, 50, 100]) {
        await move(page, at);
        expect(
          await covered([
            '.compare-slide__fullscreen',
            '.compare-slide__handle',
            '.compare-slide__toggle',
            '.compare-slide__label:not(.compare-slide__multi *)',
          ]),
          `${mode} ${orientation} ${at}`,
        ).toEqual([]);
      }
    }
  }
});

test('disabled blocks zooming by hand, and destroy restores everything', async ({ page }) => {
  await open(page, { options: { disabled: true } });
  await expect(button(page, 'Zoom in')).toBeDisabled();
  await page.locator('#c').dispatchEvent('wheel', { deltaY: -100, ctrlKey: true });
  expect((await view(page)).scale).toBe(1);
  await setView(page, { scale: 2 });
  expect((await view(page)).scale).toBe(2);
  await page.evaluate(() => window.CompareSlide.get(document.querySelector('#c')!)!.destroy());
  expect(await page.locator('#c').evaluate((el) => el.outerHTML)).toBe(
    `<div id="c" class="frame">${images()}</div>`,
  );
});

test('the page does not move when the image zooms', async ({ page }) => {
  await open(page);
  const before = await box(page);
  await setView(page, { scale: 4, x: 90, y: 90 });
  expect(await box(page)).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('has no axe violations', async ({ page }) => {
  await open(page);
  await setView(page, { scale: 2 });
  const { violations } = await new AxeBuilder({ page }).include('#c').analyze();
  expect(violations).toEqual([]);
});
