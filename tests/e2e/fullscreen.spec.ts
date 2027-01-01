import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { colours, events, images, move, position } from './helpers';

/** A comparison inside a small box that clips and moves its content, with a link after it. */
async function open(
  page: Page,
  {
    native = false,
    options = {},
    mode = '',
    html = images(),
    fullscreen = {},
  }: { native?: boolean; options?: object; mode?: string; html?: string; fullscreen?: object } = {},
) {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate(
    async ([html, options, mode, native, fullscreen]) => {
      if (!native) Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
      document.querySelector('#app')!.innerHTML =
        `<div style="overflow:hidden;transform:translateX(5px);width:300px"><div id="c" class="frame" style="border-radius:20px">${html}</div></div><a href="#x" id="next">Next</a>`;
      const { plugins } = window;
      const full = plugins.fullscreen({
        ...fullscreen,
        onChange: (active) => window.log.push(['full', active]),
      });
      const first = mode ? [(plugins[mode as 'blend'] as typeof plugins.blend)()] : [];
      const c = new window.CompareSlide('#c', { ...options, plugins: [...first, full] });
      c.on('change', (detail) => window.log.push(['change', detail]));
      Object.assign(window, { full });
      await c.ready;
    },
    [html, options, mode, native, fullscreen] as const,
  );
}
const button = (page: Page, name = 'Enter full screen') => page.getByRole('button', { name });
const box = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())!;
const state = (page: Page) => page.locator('#c').getAttribute('data-cs-fullscreen');
const log = (page: Page) =>
  page.evaluate(() => window.log.filter(([name]) => name === 'full').map(([, active]) => active));

test('uses the full screen of the browser where there is one', async ({ page }, info) => {
  await open(page, { native: true });
  const supported = await page.evaluate(() => document.fullscreenEnabled);
  const before = await box(page, '#c');
  await button(page).click();
  await expect(button(page, 'Exit full screen')).toBeVisible();
  info.annotations.push({ type: 'full screen', description: `${supported} ${await state(page)}` });
  if (info.project.name === 'chromium' || info.project.name === 'firefox') {
    expect(await state(page)).toBe('screen');
  }
  await button(page, 'Exit full screen').click();
  await expect(button(page)).toBeVisible();
  expect(await state(page)).toBeNull();
  expect(await box(page, '#c')).toEqual(before);
  expect(await log(page)).toEqual([true, false]);
});

test('notices when the browser leaves full screen by itself', async ({ page }, info) => {
  test.skip(!['chromium', 'firefox'].includes(info.project.name), 'needs real full screen');
  await open(page, { native: true });
  await button(page).click();
  await expect(button(page, 'Exit full screen')).toBeVisible();
  await page.evaluate(() => document.exitFullscreen());
  await expect(button(page)).toBeVisible();
  expect(await log(page)).toEqual([true, false]);
});

test('fills the window where full screen is refused, and keeps the shape', async ({ page }) => {
  await open(page, { options: { position: 30 } });
  await button(page).click();
  expect(await state(page)).toBe('window');
  const view = page.viewportSize()!;
  const root = await box(page, '#c');
  expect([root.x, root.y, root.width, root.height]).toEqual([0, 0, view.width, view.height]);
  const frame = await box(page, '.compare-slide__ui');
  expect(frame.width / frame.height).toBeCloseTo(1.5, 1);
  expect(Math.max(frame.width / view.width, frame.height / view.height)).toBeCloseTo(1, 1);
  for (const side of ['before', 'after']) {
    const image = await box(page, `.compare-slide__${side}`);
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(image[key], `${side} ${key}`).toBeCloseTo(frame[key], 0);
    }
  }
  expect(
    await colours(
      page,
      [
        [20, 15],
        [28, 15],
        [32, 15],
        [80, 15],
      ],
      '.compare-slide__ui',
    ),
  ).toBe('rrbb');
  expect(await position(page)).toBe(30);
  expect(await events(page)).not.toContain('change');

  await page.mouse.move(frame.x + frame.width * 0.3, frame.y + frame.height / 2);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width - 1, frame.y + frame.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await position(page)).toBeGreaterThan(99);
});

test('closes with Escape or by tabbing on, and restores the page', async ({ page }) => {
  await open(page);
  const before = await box(page, '#c');
  const markup = () => page.locator('#c').evaluate((el) => el.outerHTML);
  const clean = await markup();
  await button(page).focus();
  await page.keyboard.press('Enter');
  expect(await state(page)).toBe('window');
  await page.keyboard.press('Escape');
  expect(await state(page)).toBeNull();
  expect(await box(page, '#c')).toEqual(before);
  expect(await markup()).toBe(clean);
  await expect(button(page)).toBeFocused();

  await page.keyboard.press('Enter');
  expect(await state(page)).toBe('window');
  await page.locator('#next').focus();
  expect(await state(page)).toBeNull();
  await expect(page.locator('#next')).toBeFocused();
  expect(await log(page)).toEqual([true, false, true, false]);
});

test('destroy leaves full screen and nothing behind', async ({ page }, info) => {
  for (const native of [false, true]) {
    if (native && !['chromium', 'firefox'].includes(info.project.name)) continue;
    await open(page, { native });
    await button(page).click();
    await expect(button(page, 'Exit full screen')).toBeVisible();
    await page.evaluate(() => window.CompareSlide.get(document.querySelector('#c')!)!.destroy());
    await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
    expect(await page.locator('#c').evaluate((el) => el.outerHTML)).toBe(
      `<div id="c" class="frame" style="border-radius: 20px;">${images()}</div>`.replace(
        'border-radius: 20px;',
        (await page.locator('#c').getAttribute('style'))!,
      ),
    );
    expect(await page.locator('#c').getAttribute('style')).toContain('20px');
    expect(await page.locator('#c').getAttribute('style')).not.toContain('--');
  }
});

for (const mode of ['', 'diagonal', 'circle', 'blend', 'toggle', 'sideBySide', 'multiImage']) {
  test(`works with ${mode || 'the normal slider'}, both ways and with a fixed ratio`, async ({
    page,
  }) => {
    for (const options of [
      { orientation: 'horizontal' },
      { orientation: 'vertical', aspectRatio: '1 / 1', objectFit: 'cover' },
    ]) {
      await open(page, { mode, options });
      const small = await box(page, '.compare-slide__ui');
      await button(page).click();
      // The press on the button did not count as a press on the image.
      expect(await position(page)).toBe(50);
      const view = page.viewportSize()!;
      const frame = await box(page, '.compare-slide__ui');
      expect(frame.width / frame.height).toBeCloseTo(small.width / small.height, 1);
      expect(frame.width > small.width || frame.height > small.height).toBe(true);
      expect(frame.x + frame.width).toBeLessThanOrEqual(view.width + 1);
      expect(frame.y + frame.height).toBeLessThanOrEqual(view.height + 1);
      await page.addStyleTag({ content: '.compare-slide__ui > * { visibility: hidden }' });
      // Every corner of the frame shows an image, so nothing is shifted or cut short.
      const seen = await colours(
        page,
        [
          [3, 3],
          [97, 3],
          [3, 97],
          [97, 97],
        ],
        '.compare-slide__ui',
      );
      if (mode !== 'blend') expect(seen).toMatch(/^[rb]{4}$/);
    }
  });
}

test('enter and exit work from your own code, without the button moving anything', async ({
  page,
}) => {
  await open(page, { fullscreen: { corner: 'top-left', enterLabel: 'Vollbild' } });
  await expect(button(page, 'Vollbild')).toBeVisible();
  const call = (name: 'enter' | 'exit') =>
    page.evaluate(
      (name) => (window as unknown as { full: Record<string, () => Promise<void>> }).full[name]!(),
      name,
    );
  await call('enter');
  await call('enter');
  expect(await state(page)).toBe('window');
  await move(page, 10);
  await call('exit');
  await call('exit');
  expect(await state(page)).toBeNull();
  expect(await position(page)).toBe(10);
  expect(await log(page)).toEqual([true, false]);
});

test('has no axe violations', async ({ page }) => {
  await open(page);
  await button(page).click();
  const { violations } = await new AxeBuilder({ page }).include('#c').analyze();
  expect(violations).toEqual([]);
});
