import { ROUTES, SESSION_COOKIE_NAME } from '../../../src/constants/test-constants';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.describe('Without a session', () => {
  test('the dashboard is not accessible', async ({ page, context, loginPage }) => {
    await page.goto(ROUTES.inventory);

    await expect(loginPage.errorMessage).toContainText('when you are logged in');
    expect(await context.cookies()).toEqual([]);
  });
});

test.describe('With a saved session', () => {
  test.use({ authenticated: true });

  test('the dashboard opens directly', async ({ context, dashboardPage }) => {
    await dashboardPage.goto();

    await expect(dashboardPage.header.title).toHaveText('Products');
    const cookieNames = (await context.cookies()).map((cookie) => cookie.name);
    expect(cookieNames).toContain(SESSION_COOKIE_NAME);
  });
});
