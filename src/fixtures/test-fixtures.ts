import { test as base, expect, type Browser, type Page, type TestInfo } from '@playwright/test';
import { environment } from '../../config/environment';
import { ApiClient } from '../api/ApiClient';
import { EmployeeApi } from '../api/EmployeeApi';
import { LeaveApi } from '../api/LeaveApi';
import { UserApi } from '../api/UserApi';
import { AuthHelper } from '../helpers/AuthHelper';
import { AdminPage } from '../pages/AdminPage';
import { DashboardPage } from '../pages/DashboardPage';
import { DirectoryPage } from '../pages/DirectoryPage';
import { EmployeeDetailsPage } from '../pages/EmployeeDetailsPage';
import { LeavePage } from '../pages/LeavePage';
import { LoginPage } from '../pages/LoginPage';
import { PIMPage } from '../pages/PIMPage';
import { EmployeeService } from '../services/EmployeeService';
import { LeaveService } from '../services/LeaveService';
import { UserService } from '../services/UserService';
import type { Employee } from '../types/employee.types';
import type { SystemAccount } from '../types/user.types';

/** A second, separately signed-in person: a new employee with a self-service account. */
export interface EssUser {
  employee: Employee;
  account: SystemAccount;
  page: Page;
  /** API client that carries this person's session. */
  api: ApiClient;
}

interface Options {
  /** Start the test already logged in as administrator: test.use({ authenticated: true }). */
  authenticated: boolean;
}

interface Fixtures {
  adminSession: string;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  pimPage: PIMPage;
  employeeDetailsPage: EmployeeDetailsPage;
  adminPage: AdminPage;
  leavePage: LeavePage;
  directoryPage: DirectoryPage;
  anonymousClient: ApiClient;
  adminClient: ApiClient;
  employeeApi: EmployeeApi;
  userApi: UserApi;
  leaveApi: LeaveApi;
  employeeService: EmployeeService;
  userService: UserService;
  leaveService: LeaveService;
  employee: Employee;
  essUser: EssUser;
}

/** Signs in once per environment, project and parallel worker, which avoids write races. */
function adminStorageState(
  browser: Browser,
  baseURL: string | undefined,
  testInfo: TestInfo,
): Promise<string> {
  if (!baseURL) {
    throw new Error(`Project "${testInfo.project.name}" has no baseURL to authenticate against.`);
  }
  const fileName = `${environment.name}-${testInfo.project.name}-${testInfo.parallelIndex}.json`;
  return new AuthHelper(browser, baseURL).ensureStorageState(fileName, environment.adminCredentials);
}

export const test = base.extend<Options & Fixtures>({
  authenticated: [false, { option: true }],

  /** Path of a saved administrator session. */
  adminSession: async ({ browser, baseURL }, use, testInfo) => {
    await use(await adminStorageState(browser, baseURL, testInfo));
  },

  // Extends `context`, not `storageState`: Playwright's automatic fixtures depend on storageState,
  // so work done there runs for every test and before `use` options are applied.
  context: async ({ context, authenticated, browser, baseURL }, use, testInfo) => {
    if (authenticated) {
      await context.setStorageState(await adminStorageState(browser, baseURL, testInfo));
    }
    await use(context);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  pimPage: async ({ page }, use) => {
    await use(new PIMPage(page));
  },
  employeeDetailsPage: async ({ page }, use) => {
    await use(new EmployeeDetailsPage(page));
  },
  adminPage: async ({ page }, use) => {
    await use(new AdminPage(page));
  },
  leavePage: async ({ page }, use) => {
    await use(new LeavePage(page));
  },
  directoryPage: async ({ page }, use) => {
    await use(new DirectoryPage(page));
  },

  anonymousClient: async ({ playwright }, use) => {
    const request = await playwright.request.newContext({ baseURL: environment.apiBaseUrl });
    await use(new ApiClient(request));
    await request.dispose();
  },
  adminClient: async ({ playwright, adminSession }, use) => {
    const request = await playwright.request.newContext({
      baseURL: environment.apiBaseUrl,
      storageState: adminSession,
    });
    await use(new ApiClient(request));
    await request.dispose();
  },
  employeeApi: async ({ adminClient }, use) => {
    await use(new EmployeeApi(adminClient));
  },
  userApi: async ({ adminClient }, use) => {
    await use(new UserApi(adminClient));
  },
  leaveApi: async ({ adminClient }, use) => {
    await use(new LeaveApi(adminClient));
  },

  // Services delete what they created once the test ends, whether it passed or failed.
  employeeService: async ({ employeeApi }, use) => {
    const service = new EmployeeService(employeeApi);
    await use(service);
    await service.cleanup();
  },
  // Depends on employeeService so accounts are removed before the employees behind them.
  userService: async ({ userApi, employeeService: _employeeService }, use) => {
    const service = new UserService(userApi);
    await use(service);
    await service.cleanup();
  },
  leaveService: async ({ leaveApi }, use) => {
    await use(new LeaveService(leaveApi));
  },

  employee: async ({ employeeService }, use) => {
    await use(await employeeService.create());
  },

  essUser: async ({ employee, userService, browser, playwright }, use) => {
    const account = await userService.create(employee.empNumber);
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(account);
      await new DashboardPage(page).waitUntilLoaded();
      // page.request resolves paths against the UI base URL, so API calls need their own context.
      const request = await playwright.request.newContext({
        baseURL: environment.apiBaseUrl,
        storageState: await context.storageState(),
      });
      try {
        await use({ employee, account, page, api: new ApiClient(request) });
      } finally {
        await request.dispose();
      }
    } finally {
      await context.close();
    }
  },
});

export { expect };
