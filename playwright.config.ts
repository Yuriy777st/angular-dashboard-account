import { defineConfig, devices } from '@playwright/test';

/*
 * E2E runs its own app and mock API on ports of its own, not the dev ones (4200, 3001):
 * the tests write data (a new policy), which must not end up in the API you develop
 * against, and a running dev server must not be mistaken for the one under test.
 */
const PORT = 4300;
const API_PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
    },
  ],
  webServer: [
    {
      command: 'npm run start:api',
      env: { PORT: String(API_PORT) },
      url: `http://localhost:${API_PORT}/api/news`,
      // Playwright treats 401 (no token) as "server is up".
      reuseExistingServer: !process.env['CI'],
      timeout: 30_000,
    },
    {
      // Proxies /api to the API above (e2e/proxy.conf.json).
      command: `npx ng serve --port ${PORT} --proxy-config e2e/proxy.conf.json`,
      url: BASE_URL,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
