import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4179';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A test takes about a second. Fail fast when the page itself is broken.
  timeout: 15_000,
  maxFailures: process.env.CI ? 0 : 25,
  retries: 0,
  workers: process.env.CI ? 2 : '75%',
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'dot',
  use: { baseURL: url, trace: process.env.CI ? 'retain-on-failure' : 'off' },
  webServer: {
    // Prebuilt pages load much faster than unbundled ones. Always built fresh.
    command:
      'npx vite build --config tests/fixtures/vite.config.ts && npx vite preview --config tests/fixtures/vite.config.ts --port 4179 --strictPort',
    url: `${url}/blank-page.html`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'iphone', use: devices['iPhone 14'] },
  ],
});
