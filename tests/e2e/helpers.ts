import type { Page } from '@playwright/test';
import type { CompareSlideOptions } from '../../src/index';

export const images = (a = 'red', b = 'blue') =>
  `<img src="/${a}.svg" alt="Red" width="600" height="400"><img src="/${b}.svg" alt="Blue" width="600" height="400">`;

/** Opens the blank page with one 300x200 comparison and logs its events. */
export async function open(
  page: Page,
  options: Omit<CompareSlideOptions, 'handle' | 'plugins' | 'valueText'> = {},
  html = `<div id="c" class="frame">${images()}</div>`,
) {
  await page.goto('/blank-page.html');
  await page.locator('html[data-loaded]').waitFor({ state: 'attached' });
  await page.evaluate(
    async ([html, options]) => {
      document.querySelector('#app')!.innerHTML = html;
      const c = new window.CompareSlide('#c', options);
      for (const name of ['change', 'dragstart', 'dragend'] as const) {
        c.on(name, (detail) => window.log.push([name, detail]));
      }
      await c.ready;
    },
    [html, options] as const,
  );
}

export const position = (page: Page) =>
  page.evaluate(() => window.CompareSlide.get(document.querySelector('#c')!)!.getPosition());

export const events = (page: Page) => page.evaluate(() => window.log.map(([name]) => name));

/** Colours at points given in percent of the element: r(ed), b(lue), w(hite) or ?. */
export async function colours(page: Page, points: [number, number][], selector = '#c') {
  const shot = await page.locator(selector).first().screenshot({ animations: 'disabled' });
  return page.evaluate(
    async ([data, points]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);
      return points
        .map(([x, y]) => {
          const [r, g, b] = context.getImageData(
            Math.min(image.width - 1, (image.width * x) / 100),
            Math.min(image.height - 1, (image.height * y) / 100),
            1,
            1,
          ).data as unknown as [number, number, number];
          if (r > 200 && g > 200 && b > 200) return 'w';
          return r > 200 && b < 60 ? 'r' : b > 200 && r < 60 ? 'b' : '?';
        })
        .join('');
    },
    [shot.toString('base64'), points] as const,
  );
}
