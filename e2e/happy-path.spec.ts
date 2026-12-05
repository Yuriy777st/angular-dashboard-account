import { expect, test } from '@playwright/test';

/**
 * The main flow of an underwriter: narrow the accounts on the Dashboard, reload (the view
 * comes back from the URL), open an account and add a policy to it.
 */
test('filter accounts, reload, open an account and add a policy', async ({ page }) => {
  // The mock API keeps data in memory, so a reused API may know earlier numbers.
  const policyNo = String(10_000_000 + Math.floor(Math.random() * 90_000_000));
  const accounts = page.getByRole('table', { name: /My accounts/ });

  await page.goto('/dashboard');
  await expect(accounts).toBeVisible();

  // Filter by status and sort by premium; both go to the URL.
  await page.getByRole('button', { name: 'Filter' }).click();
  await page.getByRole('menuitemradio', { name: 'Active' }).click();
  await accounts.getByRole('button', { name: 'Premium', exact: true }).click();
  await expect(page).toHaveURL(/[?&]status=Active/);
  await expect(page).toHaveURL(/[?&]sort=premium/);

  // A reload restores the same view from the query params.
  await page.reload();
  await expect(page.getByRole('list', { name: 'Active filters' })).toContainText('Status: Active');
  await expect(
    accounts.getByRole('columnheader', { name: 'Premium', exact: true }),
  ).toHaveAttribute('aria-sort', 'ascending');
  const statuses = accounts.locator('tbody app-status-dot');
  await expect(statuses.first()).toBeVisible();
  for (const status of await statuses.allTextContents()) expect(status).toContain('Active');

  // Open the account from its row.
  await accounts.getByRole('link', { name: 'Maritime Logistics Corp' }).click();
  await expect(page).toHaveURL(/\/accounts\/103$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maritime Logistics Corp');

  // Add a policy through the dialog.
  await page.getByRole('button', { name: '+ New policy' }).click();
  const dialog = page.getByRole('dialog', { name: 'New policy' });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/accounts\/103\/policies\/new$/);

  await dialog.getByLabel('Policy number').fill(policyNo);
  await dialog.getByRole('combobox', { name: 'Line' }).click();
  await page.getByRole('option', { name: 'General Liability' }).click();
  await expect(dialog.getByRole('combobox', { name: 'Line' })).toContainText('General Liability');
  for (const [label, value] of [
    ['Renewal to tech', '410000'],
    ['Renewal tech', '420000'],
    ['Renewal premium', '430000'],
  ]) {
    await dialog.getByLabel(label, { exact: true }).fill(value);
  }
  await dialog.getByRole('button', { name: 'Add policy' }).click();

  // The dialog closes, the policy is in the table, and a toast confirms it.
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/accounts\/103$/);
  await expect(page.getByText(`Policy ${policyNo} added.`)).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Policies table' })
      .getByRole('row', { name: new RegExp(policyNo) }),
  ).toBeVisible();
});
