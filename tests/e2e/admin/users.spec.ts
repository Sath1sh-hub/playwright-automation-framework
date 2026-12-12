import { EmployeeApi } from '../../../src/api/EmployeeApi';
import { UserApi } from '../../../src/api/UserApi';
import { ROUTES } from '../../../src/constants/test-constants';
import { UserFactory } from '../../../src/factories/UserFactory';
import { expect, test } from '../../../src/fixtures/test-fixtures';
import { LoginPage } from '../../../src/pages/LoginPage';

test.use({ authenticated: true });
test.describe.configure({ mode: 'default' });

test.describe('User administration', { tag: '@mutating' }, () => {
  test('creates an ESS user and shows its role', async ({ adminPage, employee, userService }) => {
    const account = UserFactory.build();
    await adminPage.gotoAddUser();
    await adminPage.fillUser(account, employee.lastName);
    await adminPage.save();

    try {
      await expect(adminPage.toast).toContainText('Successfully Saved');
      await adminPage.goto();
      await adminPage.searchByUsername(account.username);
      await expect(adminPage.rows).toHaveCount(1);
      await expect(adminPage.rows).toContainText('ESS');
      await expect(adminPage.rows).toContainText('Enabled');
    } finally {
      expect((await userService.adopt(account.username))?.userRole.name).toBe('ESS');
    }
  });

  test('rejects a duplicate username', async ({ adminPage, employee, userService }) => {
    const existing = await userService.create(employee.empNumber);
    await adminPage.gotoAddUser();
    await adminPage.form.input('Username').fill(existing.username);

    await expect(adminPage.form.error('Username')).toContainText(/already exists/i);
  });

  test('limits an ESS user to self-service', async ({ essUser }) => {
    const { page, api, employee } = essUser;
    const menu = page.locator('.oxd-main-menu-item');

    await expect(menu.filter({ hasText: 'My Info' })).toBeVisible();
    await expect(menu.filter({ hasText: /^\s*(Admin|PIM)\s*$/ })).toHaveCount(0);

    // The server must refuse too, not only hide the menu.
    // The first call proves the session works, so the 403 is about permission.
    expect((await new EmployeeApi(api).get(employee.empNumber)).status).toBe(200);
    expect((await new UserApi(api).list()).status).toBe(403);
  });

  test('blocks a disabled account', async ({ employee, userService, browser }) => {
    const account = await userService.create(employee.empNumber, { enabled: false });
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      const loginPage = new LoginPage(await context.newPage());
      await loginPage.goto();
      await loginPage.login(account);

      await expect(loginPage.errorMessage).toHaveText('Account disabled');
    } finally {
      await context.close();
    }
  });
});

test.describe('User form validation', () => {
  test('requires every field', async ({ adminPage, page }) => {
    await adminPage.gotoAddUser();
    await adminPage.save();

    for (const field of ['User Role', 'Employee Name', 'Status', 'Username', 'Password']) {
      await expect(adminPage.form.error(field)).toHaveText('Required');
    }
    await expect(page).toHaveURL(new RegExp(`${ROUTES.addSystemUser}$`));
  });
});
