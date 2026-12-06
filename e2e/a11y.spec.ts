import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** Screens and dialogs to check, each in the state it opens in. */
const SCREENS = [
  { name: 'Dashboard', path: '/dashboard', ready: 'My accounts' },
  { name: 'Accounts', path: '/accounts', ready: 'Accounts' },
  { name: 'Account', path: '/accounts/103', ready: 'Maritime Logistics Corp' },
  { name: 'New policy dialog', path: '/accounts/103/policies/new', ready: 'New policy' },
  { name: 'New account dialog', path: '/dashboard(modal:new-account)', ready: 'New account' },
];

const VIEWPORTS = [
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'tablet', width: 768, height: 1024 },
];

for (const viewport of VIEWPORTS) {
  test.describe(`a11y on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const screen of SCREENS) {
      test(`${screen.name} has no axe violations and no page-wide horizontal scroll`, async ({
        page,
      }) => {
        await page.goto(screen.path);
        await expect(page.getByRole('heading', { name: screen.ready }).first()).toBeVisible();
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

        // Wide tables scroll inside their own region; the page itself does not.
        const pageScrolls = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(pageScrolls).toBe(false);
      });
    }
  });
}
