import { environment } from '../../../config/environment';
import { ROUTES } from '../../../src/constants/test-constants';
import { expect, test } from '../../../src/fixtures/test-fixtures';
import { TestData } from '../../../src/utils/TestData';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('signs in with valid credentials', async ({ loginPage, dashboardPage, page }) => {
    await loginPage.login(environment.adminCredentials);

    await expect(page).toHaveURL(new RegExp(`${ROUTES.dashboard}$`));
    await expect(dashboardPage.header.title).toHaveText('Dashboard');
    await expect(dashboardPage.header.userName).not.toBeEmpty();
  });

  for (const scenario of TestData.invalidLogins()) {
    test(`rejects ${scenario.title}`, async ({ loginPage, page }) => {
      await loginPage.login(scenario);

      await expect(loginPage.errorMessage).toHaveText('Invalid credentials');
      await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
    });
  }

  for (const scenario of TestData.emptyFieldLogins()) {
    test(`requires input: ${scenario.title}`, async ({ loginPage, page }) => {
      await loginPage.login(scenario);

      await expect(loginPage.requiredMessages).toHaveText(
        Array<string>(scenario.requiredFields).fill('Required'),
      );
      await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
    });
  }

  test('offers a password reset', async ({ loginPage, page }) => {
    await loginPage.openPasswordReset();

    await expect(page).toHaveURL(new RegExp(`${ROUTES.passwordReset}$`));
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();
  });
});
