import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open } from './helpers';

for (const options of [
  { labels: { enabled: true } },
  { orientation: 'vertical', reverse: true },
  { disabled: true },
] as const) {
  test(`has no axe violations with ${JSON.stringify(options)}`, async ({ page }) => {
    await open(page, options);
    // Legacy mode scans this page only, without opening a second one. There are no iframes here.
    const { violations } = await new AxeBuilder({ page })
      .setLegacyMode(true)
      .include('#c')
      .analyze();
    expect(violations).toEqual([]);
  });
}

test('exposes one named slider with orientation and spoken value', async ({ page }) => {
  await open(page, { sliderLabel: 'Kitchen', orientation: 'vertical', position: 30 });
  const slider = page.getByRole('slider', { name: 'Kitchen' });
  await expect(slider).toHaveCount(1);
  await expect(slider).toHaveAttribute('aria-orientation', 'vertical');
  await expect(slider).toHaveAttribute('aria-valuetext', '30% Before, 70% After');
  await expect(page.getByRole('img', { name: 'Red' })).toHaveCount(1);
});

test('shows focus for keyboard users and has a 44px target', async ({ page, browserName }) => {
  await open(page);
  // Safari skips some controls with Tab unless the user turns on full keyboard access.
  if (browserName === 'webkit') await page.locator('.compare-slide__range').focus();
  else await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.compare-slide__grip')).toHaveCSS('outline-width', '3px');
  const box = (await page.locator('.compare-slide__handle').boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
});

test('turns motion off when the user asks for that', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.mouse.click(75, 30);
  await expect(page.locator('#c')).toHaveCSS('transition-duration', '0s');
});
