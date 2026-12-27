// Takes the social sharing picture from the built site: npm run docs:build && node scripts/og.mjs
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({
  configFile: 'site/vite.config.ts',
  preview: { port: 4191, strictPort: true },
});
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 694 },
  reducedMotion: 'reduce',
});
await page.goto('http://localhost:4191/');
await page.addStyleTag({ content: '.hero-actions { display: none !important }' });
await page.waitForLoadState('networkidle');
await page.screenshot({
  path: 'site/public/og.png',
  clip: { x: 0, y: 64, width: 1200, height: 630 },
});
await browser.close();
await server.close();
