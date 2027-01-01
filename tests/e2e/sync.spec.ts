import { expect, test, type Page } from '@playwright/test';
import { images } from './helpers';

/** Two 300x200 sliders in one group, both with zoom. */
async function open(page: Page) {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate(async (html) => {
    document.querySelector('#app')!.innerHTML = ['a', 'b']
      .map((id) => `<div id="${id}" class="frame">${html}</div>`)
      .join('');
    const { sync, zoom } = window.plugins;
    const group = sync();
    for (const id of ['a', 'b']) {
      const c = new window.CompareSlide(`#${id}`, { plugins: [zoom(), group] });
      c.on('change', ({ source }) => window.log.push([id, source]));
      await c.ready;
    }
  }, images());
}
const value = (page: Page, id: string) => page.locator(`#${id} .compare-slide__range`).inputValue();
const style = (page: Page, id: string) => page.locator(`#${id}`).getAttribute('style');

test('a drag, a key and a zoom reach the other slider', async ({ page }) => {
  await open(page);
  const { x, y } = (await page.locator('#a').boundingBox())!;
  await page.mouse.move(x + 150, y + 100);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 100, { steps: 4 });
  await page.mouse.up();
  expect(Math.round(Number(await value(page, 'b')))).toBe(20);
  expect(await value(page, 'b')).toBe(await value(page, 'a'));
  const sources = await page.evaluate(() => window.log.map(([id, source]) => `${id} ${source}`));
  expect(new Set(sources)).toEqual(new Set(['a pointer', 'b sync']));

  await page.locator('#b .compare-slide__range').press('End');
  expect(await value(page, 'a')).toBe('100');
  await page.locator('#b').getByRole('button', { name: 'Zoom in' }).click();
  await page.locator('#b').getByRole('button', { name: 'Zoom in' }).press('ArrowRight');
  await expect(page.locator('#a')).toHaveAttribute('data-cs-zoom', 'in');
  expect(await style(page, 'a')).toBe(await style(page, 'b'));
});

test('a click glides in both sliders at the same time', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: '.compare-slide { --compare-duration: 2s }' });
  const { x, y } = (await page.locator('#a').boundingBox())!;
  await page.mouse.click(x + 30, y + 30);
  const shown = () =>
    page.evaluate(() =>
      ['a', 'b'].map((id) => {
        const handle = document.querySelector(`#${id} .compare-slide__handle`)!;
        return (
          handle.getBoundingClientRect().left -
          document.querySelector(`#${id}`)!.getBoundingClientRect().left
        );
      }),
    );
  const [a, b] = (await shown()) as [number, number];
  // The same picture in both, whether the browser glides or jumps.
  expect(Math.abs(a - b)).toBeLessThan(2);
  await expect(page.locator('#b')).toHaveAttribute('data-cs-glide');
});
