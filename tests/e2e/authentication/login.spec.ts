import { environment } from '../../../config/environment';
import { expect, test } from '../../../src/fixtures/test-fixtures';
import { TestData } from '../../../src/utils/TestData';

test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('logs in with valid credentials and shows the dashboard', async ({
    loginPage,
    dashboardPage,
    page,
  }) => {
    await loginPage.login(environment.uiCredentials);

    await expect(page).toHaveURL(/inventory\.html$/);
    await expect(dashboardPage.header.title).toHaveText('Products');
    await expect(dashboardPage.header.cartLink).toBeVisible();
  });

  for (const scenario of TestData.invalidLogins()) {
    test(`rejects ${scenario.title}`, async ({ loginPage }) => {
      await loginPage.login(scenario);

      await expect(loginPage.errorMessage).toContainText(scenario.expectedError);
      await expect(loginPage.loginButton).toBeVisible();
    });
  }

  test('logs out through the sidebar', async ({ loginPage, dashboardPage }) => {
    await loginPage.login(environment.uiCredentials);
    await dashboardPage.sidebar.logout();

    await expect(loginPage.loginButton).toBeVisible();
  });
});
