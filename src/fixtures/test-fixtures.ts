import { test as base, expect } from '@playwright/test';
import { environment } from '../../config/environment';
import { ApiClient } from '../api/ApiClient';
import { OrderApi } from '../api/OrderApi';
import { UserApi } from '../api/UserApi';
import { AuthHelper } from '../helpers/AuthHelper';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { OrderService } from '../services/OrderService';
import { UserService } from '../services/UserService';

interface Options {
  /** Start the test already logged in to the UI: test.use({ authenticated: true }). */
  authenticated: boolean;
}

interface Fixtures {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  apiClient: ApiClient;
  userApi: UserApi;
  orderApi: OrderApi;
  userService: UserService;
  orderService: OrderService;
}

export const test = base.extend<Options & Fixtures>({
  authenticated: [false, { option: true }],

  // Extends `context`, not `storageState`: Playwright's automatic fixtures depend on storageState,
  // so work done there runs for every test (API ones too) and before `use` options are applied.
  context: async ({ context, authenticated, browser, baseURL }, use, testInfo) => {
    if (authenticated) {
      if (!baseURL) {
        throw new Error(`Project "${testInfo.project.name}" has no baseURL to authenticate against.`);
      }
      // One file per environment, browser and parallel worker avoids write races.
      const fileName = `${environment.name}-${testInfo.project.name}-${testInfo.parallelIndex}.json`;
      const authHelper = new AuthHelper(browser, baseURL);
      await context.setStorageState(
        await authHelper.ensureStorageState(fileName, environment.uiCredentials),
      );
    }
    await use(context);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  apiClient: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({ baseURL: environment.apiBaseUrl });
    await use(new ApiClient(context));
    await context.dispose();
  },
  userApi: async ({ apiClient }, use) => {
    await use(new UserApi(apiClient));
  },
  orderApi: async ({ apiClient }, use) => {
    await use(new OrderApi(apiClient));
  },
  userService: async ({ apiClient, userApi }, use) => {
    await use(new UserService(apiClient, userApi));
  },
  orderService: async ({ orderApi }, use) => {
    await use(new OrderService(orderApi));
  },
});

export { expect };
