/**
 * playwright.config.ts
 *
 * End-to-end tests in e2e/, against the app served with mocked auth and API
 * (vite.e2e.config.ts). Desktop and phone sizes, Chromium.
 *
 *   npx playwright install chromium   # once
 *   npm run test:e2e
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5199',
    locale: 'ar',
    timezoneId: 'Asia/Jerusalem',
    trace: 'retain-on-failure',
    // Optional: use an installed browser instead of Playwright's download
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx vite --config vite.e2e.config.ts',
    url: 'http://localhost:5199',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
