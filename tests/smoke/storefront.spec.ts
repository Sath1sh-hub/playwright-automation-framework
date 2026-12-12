import { environment } from '../../config/environment';
import { PRODUCTS } from '../../src/constants/test-constants';
import { expect, test } from '../../src/fixtures/test-fixtures';

test('@smoke a user can log in and see the products', async ({ loginPage, dashboardPage }) => {
  await loginPage.goto();
  await loginPage.login(environment.uiCredentials);

  await expect(dashboardPage.productCards).toHaveCount(Object.keys(PRODUCTS).length);
});
