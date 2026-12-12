import { environment } from '../../config/environment';
import { expect, test } from '../../src/fixtures/test-fixtures';

test('@smoke the login page is available', async ({ loginPage }) => {
  await loginPage.goto();

  await expect(loginPage.usernameInput).toBeEditable();
  await expect(loginPage.passwordInput).toBeEditable();
  await expect(loginPage.loginButton).toBeEnabled();
});

test('@smoke an administrator can sign in and reach the main modules', async ({
  loginPage,
  dashboardPage,
}) => {
  await loginPage.goto();
  await loginPage.login(environment.adminCredentials);
  await dashboardPage.waitUntilLoaded();

  for (const module of ['Admin', 'PIM', 'Leave', 'Directory']) {
    await expect(dashboardPage.sidebar.item(module)).toBeVisible();
  }
});
