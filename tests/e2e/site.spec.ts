import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Whole pages with many sliders need more time than the single slider in the other tests.
test.setTimeout(60_000);
test.use({ baseURL: 'http://localhost:4180', reducedMotion: 'reduce' } as object);

for (const path of ['/', '/docs/', '/examples/']) {
  test(`${path} works and fits the screen`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.goto(path);
    await expect(page.locator('.compare-slide').first()).toBeVisible();

    const facts = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        twice: ids.filter((id, i) => ids.indexOf(id) !== i),
        unstarted: document.querySelectorAll('[data-compare-slide]:not(.compare-slide)').length,
        broken: [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
          .filter((a) => a.pathname === location.pathname && a.hash)
          .filter((a) => !document.getElementById(a.hash.slice(1)))
          .map((a) => a.hash),
      };
    });
    expect(facts).toEqual({ overflow: 0, twice: [], unstarted: 0, broken: [] });
    expect(problems).toEqual([]);
  });

  test(`${path} has no axe violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.compare-slide').first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).setLegacyMode(true).analyze();
    expect(violations).toEqual([]);
  });
}

test('playground writes code for the chosen settings', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Orientation').selectOption('vertical');
  await page.getByLabel('Line width').fill('6');
  const code = page.locator('#snippet');
  await expect(code).toContainText('data-orientation="vertical"');
  await expect(code).toContainText('--compare-divider-width: 6px;');
  await expect(page.locator('#demo')).toHaveAttribute('data-cs-orientation', 'vertical');
  await page.getByLabel('Code for').selectOption('react');
  await expect(code).toContainText("orientation={'vertical'}");
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(code).not.toContainText('vertical');
});

test('hover is shown on the home page, in the playground and in the docs', async ({ page }) => {
  await page.goto('/');
  const code = page.locator('#snippet');
  await expect(code).not.toContainText('data-hover');
  await page.getByLabel('Slide on hover').check();
  await expect(code).toContainText('data-hover');

  const follow = async (name: string) => {
    const slider = page.getByRole('slider', { name });
    const frame = page.locator('.compare-slide').filter({ has: slider });
    await frame.scrollIntoViewIfNeeded();
    const box = (await frame.boundingBox())!;
    await frame.hover({ position: { x: box.width / 4, y: box.height / 4 } });
    await expect.poll(async () => Math.round(Number(await slider.inputValue()))).toBe(25);
  };
  await follow('Dashboard, slides on hover');
  await page.goto('/examples/');
  await follow('Dashboard, follows the mouse');
  await page.goto('/docs/');
  await expect(page.locator('[data-option="hover"] .compare-slide')).toBeVisible();
});

test('docs previews, methods and event log respond', async ({ page }) => {
  await page.goto('/docs/');
  const option = page.locator('[data-option="orientation"]');
  await option.getByRole('button', { name: 'vertical' }).click();
  await expect(option.locator('.compare-slide')).toHaveAttribute('data-cs-orientation', 'vertical');
  await page.getByRole('button', { name: 'setPosition(25)' }).click();
  await expect(page.getByRole('slider', { name: 'Method preview' })).toHaveValue('25');
  await page.getByRole('slider', { name: 'Event preview' }).press('ArrowRight');
  await expect(page.locator('#event-log')).toContainText('"source":"keyboard"');
  await page.getByLabel('--compare-divider-width').fill('9');
  await expect(page.locator('#styler .compare-slide__divider')).toHaveCSS('width', '9px');
});

test('examples do what they say', async ({ page }) => {
  await page.goto('/examples/');
  await page.getByRole('slider', { name: 'Season, linked' }).press('End');
  await expect(page.getByRole('slider', { name: 'Room, linked' })).toHaveValue('100');
  await page.getByRole('button', { name: 'House', exact: true }).click();
  await expect(page.locator('#gallery img').first()).toHaveAttribute('alt', 'House before');
  await page.getByRole('button', { name: 'Winter', exact: true }).click();
  await expect(page.locator('#remote-value')).toHaveText('0%');
  await expect(page.getByRole('slider', { name: 'House, custom element' })).toHaveValue('50');
});

test('modes are shown on the home page, in the playground, examples and docs', async ({ page }) => {
  await page.goto('/');
  const demo = page.locator('#mode-demo');
  await expect(demo).toHaveAttribute('data-cs-mode', 'circle');
  await page.locator('#modes').getByRole('button', { name: 'Toggle' }).click();
  await demo.getByRole('button', { name: 'Built' }).click();
  await expect(demo).toHaveAttribute('data-cs-show', 'after');

  const code = page.locator('#snippet');
  await page.locator('#controls [name="mode"]').selectOption('diagonal');
  await expect(page.locator('#demo')).toHaveAttribute('data-cs-mode', 'diagonal');
  await expect(code).toContainText('CompareSlideModes.diagonal()');
  for (const format of ['npm', 'react', 'vue', 'element']) {
    await page.getByLabel('Code for').selectOption(format);
    await expect(code).toContainText("import { diagonal } from 'compare-slide/plugins/modes';");
    await expect(code).toContainText('plugins');
  }
  await page.getByRole('slider', { name: 'Playground' }).press('End');
  await page.getByLabel('Code for').selectOption('npm');
  await expect(code).toContainText('position: 100');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(code).not.toContainText('diagonal');
  await expect(page.locator('#demo')).not.toHaveAttribute('data-cs-mode');

  for (const path of ['/examples/', '/docs/']) {
    await page.goto(path);
    for (const id of ['diagonal', 'circle', 'blend', 'toggle', 'side-by-side', 'multi-image']) {
      await expect(page.locator(`#${id}`)).toHaveAttribute('data-cs-mode', id);
    }
    await expect(page.getByRole('slider', { name: 'Valley: Day / Black and white' })).toHaveCount(
      1,
    );
  }
});

test('full screen is shown in the playground, examples and docs', async ({ page }) => {
  // The replacement behaves the same in every browser.
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  });
  await page.goto('/');
  const code = page.locator('#snippet');
  await page.getByLabel('Full screen button').check();
  await expect(code).toContainText('CompareSlideFullscreen.fullscreen()');
  await page.locator('#controls [name="mode"]').selectOption('blend');
  await page.getByLabel('Code for').selectOption('npm');
  await expect(code).toContainText('plugins: [blend(), fullscreen()],');
  const demo = page.locator('#demo');
  await demo.getByRole('button', { name: 'Enter full screen' }).click();
  await expect(demo).toHaveAttribute('data-cs-fullscreen', 'window');
  await page.keyboard.press('Escape');
  await expect(demo).not.toHaveAttribute('data-cs-fullscreen');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(code).not.toContainText('fullscreen');

  for (const path of ['/examples/', '/docs/']) {
    await page.goto(path);
    const example = page.locator('#fullscreen');
    await example.getByRole('button', { name: 'Enter full screen' }).click();
    await expect(example).toHaveAttribute('data-cs-fullscreen', 'window');
    await example.getByRole('button', { name: 'Exit full screen' }).click();
    await expect(example).not.toHaveAttribute('data-cs-fullscreen');
  }
});

test('zoom is shown in the playground, examples and docs', async ({ page }) => {
  await page.goto('/');
  const code = page.locator('#snippet');
  await page.getByLabel('Zoom and pan').check();
  await expect(code).toContainText('CompareSlideZoom.zoom()');
  await expect(code).toContainText('plugins/zoom/zoom.global.js');
  await page.getByLabel('Full screen button').check();
  await page.getByLabel('Code for').selectOption('npm');
  await expect(code).toContainText('plugins: [zoom(), fullscreen()],');
  const demo = page.locator('#demo');
  await demo.getByRole('button', { name: 'Zoom in' }).click();
  await expect(demo).toHaveAttribute('data-cs-zoom', 'in');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(code).not.toContainText('zoom');
  await expect(demo).not.toHaveAttribute('data-cs-zoom');

  for (const path of ['/examples/', '/docs/']) {
    await page.goto(path);
    const example = page.locator('#zoom');
    await example.getByRole('button', { name: 'Zoom in' }).click();
    await expect(example).toHaveAttribute('data-cs-zoom', 'in');
    await example.getByRole('button', { name: 'Reset zoom' }).click();
    await expect(example).toHaveAttribute('data-cs-zoom', 'out');
  }
});

test('linked sliders move and zoom together on the home page, in examples and docs', async ({
  page,
}) => {
  for (const path of ['/', '/examples/', '/docs/']) {
    await page.goto(path);
    const first = page.locator('.linked').first();
    const second = page.locator('.linked').last();
    await first.getByRole('slider').press('Home');
    await expect(second.getByRole('slider')).toHaveValue('0');
    await second.getByRole('button', { name: 'Zoom in' }).click();
    await expect(first).toHaveAttribute('data-cs-zoom', 'in');
  }
});
