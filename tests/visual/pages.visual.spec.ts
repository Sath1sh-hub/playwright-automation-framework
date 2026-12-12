import { expect, test } from '../../src/fixtures/test-fixtures';
import { WaitUtils } from '../../src/utils/WaitUtils';

// Baselines are per platform. Refresh them with: npm run test:update-snapshots
test.describe('Visual', () => {
  test('login page', async ({ loginPage, page }) => {
    await loginPage.goto();

    await expect(page).toHaveScreenshot('login.png', { fullPage: true });
  });

  test.describe('authenticated', () => {
    test.use({ authenticated: true });

    test('dashboard', async ({ dashboardPage, page }) => {
      await dashboardPage.goto();
      await WaitUtils.forImages(page);

      await expect(page).toHaveScreenshot('dashboard.png', { fullPage: true });
    });
  });
});
