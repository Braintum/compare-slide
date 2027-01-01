import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { colours, events, images, move, open, position, swipe } from './helpers';

type Points = [number, number][];
const corners: Points = [
  [2, 3],
  [98, 3],
  [2, 97],
  [98, 97],
];
const frame = async (page: Page) => (await page.locator('#c').boundingBox())!;
const handle = async (page: Page, index = 0) => {
  const box = (await page.locator('.compare-slide__handle:visible').nth(index).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const drag = async (page: Page, from: { x: number; y: number }, x: number, y: number) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + x) / 2, (from.y + y) / 2, { steps: 3 });
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.up();
};
const three = `<div id="c" class="frame">${images()}<img src="/clear.svg" alt="Clear" width="600" height="400"></div>`;

for (const name of ['diagonal', 'circle', 'blend'] as const) {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    for (const reverse of [false, true]) {
      test(`${name} ${orientation} reverse=${reverse} shows one whole image at each end`, async ({
        page,
      }) => {
        // Off-center, so the farthest corner differs from the others.
        const options = name === 'circle' ? { x: 30, y: 60 } : { angle: 35 };
        await open(page, { orientation, reverse }, undefined, [name, options]);
        // No line or handle in the way, only the images.
        await page.addStyleTag({ content: '.compare-slide__ui { visibility: hidden }' });
        const all: Points = [...corners, [50, 50], [30, 60]];
        await move(page, 0);
        expect(await colours(page, all)).toBe((reverse ? 'r' : 'b').repeat(6));
        await move(page, 100);
        expect(await colours(page, all)).toBe((reverse ? 'b' : 'r').repeat(6));
      });
    }
  }
}

test('diagonal leans to the right, and a click puts the line under the pointer', async ({
  page,
}) => {
  await open(page, {}, undefined, ['diagonal', { angle: 30 }]);
  // Half of 200px times tan 30 is 58px, or 19% of the width.
  const points: Points = [
    [60, 5],
    [40, 95],
    [76, 5],
    [24, 95],
  ];
  expect(await colours(page, points)).toBe('rbbr');
  const box = await frame(page);
  await page.mouse.click(box.x + 210, box.y + 20);
  await expect
    .poll(() =>
      colours(page, [
        [66, 10],
        [74, 10],
      ]),
    )
    .toBe('rb');
});

test('diagonal follows the shape of the frame', async ({ page }) => {
  await open(page, {}, undefined, ['diagonal', { angle: 45 }]);
  await page.locator('#c').evaluate((el) => (el.style.width = '600px'));
  // Now 600x400: the line crosses the top at 300 + 200.
  await expect
    .poll(() =>
      colours(page, [
        [80, 2],
        [87, 2],
      ]),
    )
    .toBe('rb');
});

for (const [name, options] of [
  ['diagonal', { angle: 40 }],
  ['circle', {}],
  ['circle', { x: 80, y: 20 }],
  ['blend', {}],
] as const) {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    test(`${name} ${JSON.stringify(options)} ${orientation} drags to both ends inside the frame`, async ({
      page,
    }) => {
      await open(page, { orientation }, undefined, [name, options]);
      const box = await frame(page);
      const start = await handle(page);
      const circle = name === 'circle';
      const center = 'x' in options ? { x: 240, y: 40 } : { x: 150, y: 100 };
      const flat = orientation === 'horizontal';
      const low = circle ? (flat ? center.x : center.y) : 0;
      // The circle's handle is on the side with more room.
      const high = circle && low > (flat ? 150 : 100) ? 0 : flat ? 299 : 199;
      const to = async (at: number) =>
        drag(page, await handle(page), flat ? box.x + at : start.x, flat ? start.y : box.y + at);
      await to(high);
      expect(await position(page)).toBeGreaterThan(99);
      await to(low);
      expect(await position(page)).toBeLessThan(1);
      expect(await events(page)).toContain('dragend');
    });
  }
}

test('circle keeps the handle on its edge while dragging', async ({ page }) => {
  await open(page, {}, undefined, ['circle', {}]);
  const box = await frame(page);
  await drag(page, await handle(page), box.x + 200, box.y + 100);
  expect((await handle(page)).x - box.x).toBeCloseTo(200, -1);
  expect(
    await colours(page, [
      [40, 50],
      [50, 30],
      [85, 50],
      [50, 95],
    ]),
  ).toBe('rrbb');
});

test('circle and blend do not let images show through transparent ones', async ({ page }) => {
  const html = `<div id="c" class="frame">${images('red', 'clear')}</div>`;
  for (const name of ['circle', 'blend'] as const) {
    await open(page, {}, html, [name]);
    await move(page, name === 'circle' ? 40 : 0);
    expect(
      await colours(page, [
        [5, 50],
        [50, 5],
      ]),
    ).toBe('ww');
  }
});

test('blend mixes both images', async ({ page }) => {
  await open(page, {}, undefined, ['blend']);
  expect(await colours(page, [[20, 20]])).toBe('?');
  const slider = page.getByRole('slider');
  await slider.press('End');
  await expect.poll(() => colours(page, [[20, 20]])).toBe('r');
  await expect(slider).toHaveAttribute('aria-valuetext', '100% Before, 0% After');
});

test('toggle shows one image, by button, key and click', async ({ page }) => {
  await open(page, { sliderLabel: 'Kitchen' }, undefined, ['toggle']);
  const [before, after] = [
    page.getByRole('button', { name: 'Before' }),
    page.getByRole('button', { name: 'After' }),
  ];
  const seen = () =>
    colours(page, [
      [10, 10],
      [90, 10],
    ]);
  await expect(page.getByRole('group', { name: 'Kitchen' })).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(await seen()).toBe('rr');
  await after.click();
  await expect(after).toHaveAttribute('aria-pressed', 'true');
  expect(await seen()).toBe('bb');
  await expect(page.getByRole('img')).toHaveCount(1);
  await before.focus();
  await page.keyboard.press('Enter');
  expect(await seen()).toBe('rr');
  await page.locator('#c').click({ position: { x: 30, y: 30 } });
  expect(await seen()).toBe('bb');
  const sources = await page.evaluate(() =>
    window.log.map(([, detail]) => (detail as { source: string }).source),
  );
  expect(sources).toEqual(['pointer', 'keyboard', 'pointer']);
  await page.evaluate(() => window.CompareSlide.get(document.querySelector('#c')!)!.disable());
  await page.locator('#c').click({ position: { x: 30, y: 30 } });
  expect(await seen()).toBe('bb');
  await expect(after).toBeDisabled();
});

test('toggle with hold goes back when released', async ({ page }) => {
  await open(page, { position: 70 }, undefined, ['toggle', { hold: true }]);
  const box = await frame(page);
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  expect(await colours(page, [[10, 10]])).toBe('b');
  await page.mouse.move(box.x + 60, box.y + 260, { steps: 3 });
  expect(await position(page)).toBe(0);
  await page.mouse.up();
  expect(await position(page)).toBe(70);
});

test('side by side shows both images whole', async ({ page }) => {
  // The red image is 600x400, the square one has bars above and below, or beside it.
  await open(page, { labels: { enabled: true } }, undefined, ['sideBySide']);
  expect((await frame(page)).height).toBeCloseTo((148 * 2) / 3, 0);
  expect(
    await colours(page, [
      [45, 50],
      [50, 50],
      [55, 50],
      [97, 50],
    ]),
  ).toBe('rwbb');
  const label = (await page.getByText('After', { exact: true }).boundingBox())!;
  expect(label.x).toBeGreaterThan((await frame(page)).x + 150);

  const update = (options: object) =>
    page.evaluate(
      (o) => window.CompareSlide.get(document.querySelector('#c')!)!.update(o),
      options,
    );
  await update({ reverse: true });
  expect(
    await colours(page, [
      [45, 50],
      [55, 50],
    ]),
  ).toBe('br');
  await update({ reverse: false, orientation: 'vertical' });
  expect((await frame(page)).height).toBeCloseTo(404, 0);
  expect(
    await colours(page, [
      [50, 48],
      [50, 52],
    ]),
  ).toBe('rb');
  await update({ aspectRatio: '1 / 1', objectFit: 'cover' });
  expect((await frame(page)).height).toBeCloseTo(300, 0);
  expect(
    await colours(page, [
      [3, 45],
      [97, 55],
    ]),
  ).toBe('rb');
  await page.locator('#c').click({ position: { x: 20, y: 200 } });
  expect(await position(page)).toBe(50);
  expect(await events(page)).toEqual([]);
});

test('side by side works with picture elements', async ({ page }) => {
  const html = `<div id="c" class="frame"><picture><img src="/red.svg" alt="Red" width="600" height="400"></picture><picture><img src="/blue.svg" alt="Blue" width="600" height="400"></picture></div>`;
  await open(page, {}, html, ['sideBySide']);
  expect((await frame(page)).height).toBeCloseTo((148 * 2) / 3, 0);
  expect(
    await colours(page, [
      [25, 50],
      [75, 50],
    ]),
  ).toBe('rb');
});

for (const orientation of ['horizontal', 'vertical'] as const) {
  for (const reverse of [false, true]) {
    test(`multi-image ${orientation} reverse=${reverse} divides without gaps`, async ({ page }) => {
      await open(page, { orientation, reverse }, three, ['multiImage', { positions: [30, 60] }]);
      await page.addStyleTag({ content: '.compare-slide__ui { visibility: hidden }' });
      const line = [2, 28, 32, 58, 62, 98];
      const seen = await colours(
        page,
        line.map((at) => (orientation === 'horizontal' ? [at, 15] : [15, at])),
      );
      expect(seen).toBe(reverse ? 'wwbbrr' : 'rrbbww');
    });
  }
}

test('multi-image drags, clicks and keys stop at the neighbor', async ({ page }) => {
  await open(page, {}, three, ['multiImage', { positions: [30, 60], minSize: 10 }]);
  const values = () =>
    page
      .getByRole('slider')
      .evaluateAll((all) => all.map((el) => Math.round(Number((el as HTMLInputElement).value))));
  const box = await frame(page);
  const [first, second] = [page.getByRole('slider').nth(0), page.getByRole('slider').nth(1)];
  await expect(first).toHaveAccessibleName('Image comparison: Red / Blue');
  await expect(second).toHaveAccessibleName('Image comparison: Blue / Clear');

  await drag(page, await handle(page, 0), box.x + 290, box.y + 100);
  expect(await values()).toEqual([50, 60]);
  await expect(first).toBeFocused();
  await second.press('End');
  expect(await values()).toEqual([50, 90]);
  await second.press('Shift+ArrowLeft');
  expect(await values()).toEqual([50, 80]);
  await second.press('Home');
  expect(await values()).toEqual([50, 60]);
  await page.mouse.click(box.x + 60, box.y + 20);
  expect(await values()).toEqual([20, 60]);
  await page.mouse.click(box.x + 240, box.y + 20);
  expect(await values()).toEqual([20, 80]);
});

test('multi-image dividers on the same spot can be pulled apart both ways', async ({ page }) => {
  await open(page, {}, three, ['multiImage', { positions: [100, 100], minSize: 0 }]);
  const box = await frame(page);
  const values = () =>
    page
      .getByRole('slider')
      .evaluateAll((all) => all.map((el) => Math.round(Number((el as HTMLInputElement).value))));
  await drag(page, await handle(page, 1), box.x + 100, box.y + 100);
  const [a, b] = await values();
  expect(a).toBeLessThan(50);
  expect(b).toBe(100);
});

test('modes have no axe violations', async ({ page }) => {
  for (const [name, html] of [
    ['toggle', undefined],
    ['blend', undefined],
    ['sideBySide', undefined],
    ['multiImage', three],
  ] as const) {
    await open(page, { labels: { enabled: true } }, html, [name]);
    const { violations } = await new AxeBuilder({ page }).include('#c').analyze();
    expect(violations, name).toEqual([]);
  }
});

test('the custom element accepts more images with the multi-image plugin', async ({ page }) => {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate((html) => {
    window.defineCompareSlideElement();
    const element = document.createElement('compare-slide');
    element.options = { plugins: [window.plugins.multiImage()] };
    element.innerHTML = html;
    document.querySelector('#app')!.append(element);
  }, `${images()}${images()}`);
  await expect(page.getByRole('slider')).toHaveCount(3);
});

test('real touch: modes drag through a curve, and the image still scrolls the page', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'android', 'needs the Chrome DevTools protocol');
  const scrolling = (html: string) =>
    `<div style="height:600px"></div>${html}<div style="height:3000px"></div>`;
  const top = () => page.evaluate(() => scrollY);

  await open(page, {}, scrolling(three), ['multiImage', { positions: [30, 60] }]);
  await page.evaluate(() => scrollTo(0, 600));
  await swipe(page, [90, 100], [70, 104], [60, 20], [30, 20]);
  const first = page.getByRole('slider').first();
  expect(Number(await first.inputValue())).toBeCloseTo(10, 0);
  expect(await top()).toBe(600);
  await swipe(page, [150, 180], [154, 20]);
  expect(Number(await first.inputValue())).toBeCloseTo(10, 0);
  expect(await top()).toBeGreaterThan(650);

  await open(page, {}, scrolling(`<div id="c" class="frame">${images()}</div>`), ['circle']);
  await page.evaluate(() => scrollTo(0, 600));
  const { x, y } = await handle(page);
  await swipe(page, [x, y], [x - 30, y + 2], [152, 101]);
  expect(await position(page)).toBeLessThan(2);
  expect(await top()).toBe(600);
});
