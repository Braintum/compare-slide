import { expect, test } from '@playwright/test';
import { colours, images, open } from './helpers';

for (const orientation of ['horizontal', 'vertical'] as const) {
  for (const reverse of [false, true]) {
    test(`${orientation} reverse=${reverse} reveals the right pixels`, async ({ page }) => {
      await open(page, { orientation, reverse });
      const line = [1, 20, 30, 45, 55, 70, 80, 99];
      for (const position of [0, 25, 50, 75, 100]) {
        await page.evaluate(
          (p) => window.CompareSlide.get(document.querySelector('#c')!)!.setPosition(p),
          position,
        );
        const seen = await colours(
          page,
          line.map((at) => (orientation === 'horizontal' ? [at, 15] : [15, at])),
        );
        const expected = line.map((at) => (at < position !== reverse ? 'r' : 'b')).join('');
        // At 0 and 100 half the divider line covers the outermost pixel.
        const inner = (s: string) => s.slice(1, -1);
        expect(inner(seen), `position ${position}`).toBe(inner(expected));
      }
    });
  }
}

test('keeps the handle fully inside the frame at both ends', async ({ page }) => {
  await open(page);
  for (const [position, x] of [
    [0, 0],
    [100, 256],
  ] as const) {
    await page.evaluate(
      (p) => window.CompareSlide.get(document.querySelector('#c')!)!.setPosition(p),
      position,
    );
    const box = (await page.locator('.compare-slide__handle').boundingBox())!;
    expect(box.x).toBeCloseTo(x, 0);
    expect(box.width).toBe(44);
  }
});

test('does not let images show through transparent ones', async ({ page }) => {
  await open(page, {}, `<div id="c" class="frame">${images('clear', 'blue')}</div>`);
  expect(
    await colours(page, [
      [20, 15],
      [80, 15],
    ]),
  ).toBe('wb');
});

test('fits images of different shapes', async ({ page }) => {
  const html = `<div id="c" class="frame">${images('red', 'square')}</div>`;
  await open(page, { position: 0 }, html);
  const points: [number, number][] = [
    [5, 15],
    [30, 15],
  ];
  expect(await colours(page, points)).toBe('wb');
  await page.evaluate(() =>
    window.CompareSlide.get(document.querySelector('#c')!)!.update({ objectFit: 'cover' }),
  );
  expect(await colours(page, points)).toBe('bb');
});

test('supports picture, aspect ratio, resize, RTL and hide/show', async ({ page }) => {
  const html = `<div id="c" dir="rtl"><picture><source srcset="/red.svg"><img src="/blue.svg" alt="Red"></picture><img src="/blue.svg" alt="Blue"></div>`;
  await open(page, { aspectRatio: '2 / 1', position: 25 }, html);
  for (const width of [320, 1920]) {
    await page.setViewportSize({ width, height: 700 });
    const box = (await page.locator('#c').boundingBox())!;
    expect(box.width).toBe(width);
    expect(box.height).toBeCloseTo(width / 2, 0);
  }
  await page.setViewportSize({ width: 600, height: 700 });
  await page.locator('#c').evaluate((el) => (el.style.display = 'none'));
  await page.locator('#c').evaluate((el) => (el.style.display = ''));
  expect(
    await colours(page, [
      [20, 15],
      [30, 15],
    ]),
  ).toBe('rb');
});

test('reports failed images and still becomes ready', async ({ page }) => {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  const result = await page.evaluate(async () => {
    document.querySelector('#app')!.innerHTML =
      '<div id="c"><img src="/red.svg" alt=""><img src="data:image/png,broken" alt=""></div>';
    const c = new window.CompareSlide('#c');
    const log: unknown[] = [];
    c.on('error', ({ image }) => log.push(image.src));
    c.on('ready', ({ failed }) => log.push(failed.length));
    await c.ready;
    return log;
  });
  expect(result).toEqual(['data:image/png,broken', 1]);
});

test('works under a strict content security policy', async ({ page }) => {
  await page.route('**/blank-page.html', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'content-security-policy': "script-src 'self'; object-src 'none'",
      },
    });
  });
  await open(page);
  expect(await page.locator('.compare-slide__handle').count()).toBe(1);
});

test('static classes show a 50/50 split before any script runs', async ({ page }) => {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate((html) => {
    const app = document.querySelector('#app')!;
    app.innerHTML = `<div id="c" class="compare-slide frame">${html}</div>`;
    const [before, after] = app.querySelectorAll('img');
    before!.className = 'compare-slide__before';
    after!.className = 'compare-slide__after';
  }, images());
  expect((await page.locator('#c').boundingBox())!.height).toBe(200);
  expect(
    await colours(page, [
      [45, 15],
      [55, 15],
    ]),
  ).toBe('rb');
});
