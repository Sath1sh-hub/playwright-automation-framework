import { environment } from '../../../config/environment';
import { ROUTES } from '../../../src/constants/test-constants';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.describe('Without a session', () => {
  for (const route of [ROUTES.dashboard, ROUTES.employeeList, ROUTES.systemUsers]) {
    test(`redirects ${route} to the login page`, async ({ page, loginPage }) => {
      await page.goto(route);

      await expect(loginPage.loginButton).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
    });
  }
});

test.describe('With a saved session', () => {
  test.use({ authenticated: true });

  test('opens the dashboard directly', async ({ dashboardPage }) => {
    await dashboardPage.goto();

    await expect(dashboardPage.timeAtWorkWidget).toBeVisible();
    await expect(dashboardPage.sidebar.item('Admin')).toBeVisible();
  });
});

test.describe('Logout', () => {
  // Signs in separately: logging out a shared session would break other tests.
  test('ends the session', async ({ loginPage, dashboardPage, page }) => {
    await loginPage.goto();
    await loginPage.login(environment.adminCredentials);
    await dashboardPage.waitUntilLoaded();

    await dashboardPage.header.logout();
    await expect(loginPage.loginButton).toBeVisible();

    await page.goto(ROUTES.dashboard);
    await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
  });
});
