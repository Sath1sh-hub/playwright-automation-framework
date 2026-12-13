import { expect, test } from '../../src/fixtures/test-fixtures';

// Only the signed-out page is stable: everything behind login shows shared, changing data.
// Baselines are per platform. Refresh them with: npm run test:update-snapshots
test.describe('Visual', () => {
  // The baseline images include the demo's credentials box, so it stays visible here.
  test.use({ privateRecordings: false });

  test('login form layout', async ({ loginPage, page }) => {
    await loginPage.goto();

    await expect(page.locator('.orangehrm-login-slot')).toHaveScreenshot('login-form.png', {
      // Any demo administrator can change the brand colour, so hide what is painted with it.
      mask: [loginPage.loginButton, page.locator('.orangehrm-login-forgot')],
    });
  });
});
