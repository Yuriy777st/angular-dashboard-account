import { expect, test } from '@playwright/test';

test('app shell loads', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('app-root')).toBeVisible();
});

test('mock API is reachable through the dev-server proxy', async ({ request }) => {
  const response = await request.get('/api/me', {
    headers: { Authorization: 'Bearer mock-underwriter' },
  });

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ firstName: 'Arthur' });
});
