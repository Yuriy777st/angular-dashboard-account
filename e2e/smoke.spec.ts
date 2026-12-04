import { expect, test } from '@playwright/test';

test('app shell loads with greeting and main navigation', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('Hi Arthur, welcome! You have 12 open tasks.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Brokers' })
    .click();
  await expect(page.getByRole('heading', { name: 'Brokers' })).toBeVisible();
  await expect(page).toHaveTitle('Brokers · Underwriting Workbench');
});

test('mock API is reachable through the dev-server proxy', async ({ request }) => {
  const response = await request.get('/api/me', {
    headers: { Authorization: 'Bearer mock-underwriter' },
  });

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ firstName: 'Arthur' });
});
