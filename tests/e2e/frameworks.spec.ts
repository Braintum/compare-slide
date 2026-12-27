import { expect, test } from '@playwright/test';
import { colours } from './helpers';

for (const name of ['react', 'vue']) {
  test(`${name} wrapper`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (/error|warning/.test(message.type())) errors.push(message.text());
    });
    await page.goto(`/${name}-page.html`);
    const slide = page.locator('.compare-slide').first();
    const output = page.locator('output');
    const click = (text: string) => page.getByRole('button', { name: text, exact: true }).click();
    await expect(page.getByRole('slider')).toHaveCount(2);

    // reverse=true at 30: the first image is on the right.
    await expect
      .poll(() =>
        colours(
          page,
          [
            [10, 15],
            [60, 15],
          ],
          '.compare-slide',
        ),
      )
      .toBe('br');
    await expect(page.getByTestId('children').getByRole('slider')).toHaveValue('20');

    await slide.click({ position: { x: 225, y: 30 } });
    await expect(output).toHaveText('75');

    // Changing other props keeps the position and the library's own state.
    await click('unset reverse');
    await click('rename');
    await expect(slide).toHaveClass('compare-slide two');
    await expect(output).toHaveText('75');
    await expect
      .poll(() =>
        colours(
          page,
          [
            [10, 15],
            [90, 15],
          ],
          '.compare-slide',
        ),
      )
      .toBe('rb');

    await click('ref');
    await expect(output).toHaveText('90');

    await click('toggle');
    await expect(page.getByRole('slider')).toHaveCount(1);
    await click('toggle');
    await expect(page.getByRole('slider')).toHaveCount(2);
    await expect(slide.getByRole('slider')).toHaveValue('90');
    expect(errors).toEqual([]);
  });
}

test('svelte with the custom element', async ({ page }) => {
  await page.goto('/svelte-page.html');
  const output = page.locator('output');
  await expect(page.getByRole('slider')).toHaveValue('30');
  await page.locator('compare-slide').click({ position: { x: 225, y: 30 } });
  await expect(output).toHaveText('75');
  await page.getByRole('button', { name: 'set' }).click();
  await expect(page.getByRole('slider')).toHaveValue('90');
  await page.getByRole('button', { name: 'toggle' }).click();
  await expect(page.getByRole('slider')).toHaveCount(0);
  await page.getByRole('button', { name: 'toggle' }).click();
  await expect(page.getByRole('slider')).toHaveValue('90');
});

test('custom element lifecycle', async ({ page }) => {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  const result = await page.evaluate(async () => {
    const log: unknown[] = [];
    const tick = () => new Promise((done) => setTimeout(done));
    const app = document.querySelector('#app')!;
    const el = document.createElement('compare-slide');
    el.position = 20; // before upgrade
    app.append(el);
    window.defineCompareSlideElement();
    window.defineCompareSlideElement();
    log.push(el.instance, el.position);

    const add = (src: string) => {
      const img = new Image();
      img.src = src;
      el.append(img);
      return img;
    };
    add('/red.svg');
    const second = add('/blue.svg');
    await tick();
    log.push(el.instance?.getPosition());

    el.instance!.setPosition(35);
    el.setAttribute('reverse', '');
    log.push(el.position, el.hasAttribute('data-cs-reverse'));

    // Moving keeps the same instance.
    const before = el.instance;
    const box = document.createElement('div');
    app.append(box);
    box.append(el);
    await tick();
    log.push(el.instance === before);

    // Swapping an image, then removing and returning the element, keeps the position.
    second.remove();
    add('/square.svg');
    await tick();
    log.push(el.position, el.querySelectorAll('.compare-slide__ui').length);
    el.remove();
    await tick();
    log.push(el.instance, el.position);
    app.append(el);
    log.push(el.position);

    el.setAttribute('position', '60');
    log.push(el.position);
    return log;
  });
  expect(result).toEqual([null, 20, 20, 35, true, true, 35, 1, null, 35, 35, 60]);
});
