import {
  test as base,
  expect,
  type Browser,
  type BrowserContext,
  type Page,
  type TestInfo,
} from '@playwright/test';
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
import { EvidenceHelper } from '../utils/EvidenceHelper';
import { protectRecordings } from '../utils/recordingPrivacy';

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
  /** Keep the printed demo password and other people's records out of videos and screenshots. */
  privateRecordings: boolean;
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
  evidence: EvidenceHelper;
  /** Opens a page in a separate, signed-out browser session that is recorded like the main one. */
  newSession: () => Promise<Page>;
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
  privateRecordings: [true, { option: true }],

  /** Path of a saved administrator session. */
  adminSession: async ({ browser, baseURL }, use, testInfo) => {
    await use(await adminStorageState(browser, baseURL, testInfo));
  },

  // Extends `context`, not `storageState`: Playwright's automatic fixtures depend on storageState,
  // so work done there runs for every test and before `use` options are applied.
  context: async (
    { context, authenticated, privateRecordings, browser, baseURL },
    use,
    testInfo,
  ) => {
    if (privateRecordings) await protectRecordings(context);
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

  evidence: async ({}, use, testInfo) => {
    await use(new EvidenceHelper(testInfo));
  },

  // Playwright's `video` setting only records its built-in context, so extra ones are recorded here.
  newSession: async ({ browser, video, privateRecordings }, use, testInfo) => {
    const contexts: BrowserContext[] = [];
    const record = video !== 'off';
    await use(async () => {
      const context = await browser.newContext({
        storageState: { cookies: [], origins: [] },
        ...(record ? { recordVideo: { dir: testInfo.outputPath('.recording') } } : {}),
      });
      contexts.push(context);
      if (privateRecordings) await protectRecordings(context);
      return context.newPage();
    });
    for (const [index, context] of contexts.entries()) {
      const videos = context.pages().flatMap((page) => page.video() ?? []);
      await context.close();
      for (const [page, recording] of videos.entries()) {
        const file = testInfo.outputPath(`video-session-${index + 1}-${page + 1}.webm`);
        await recording.saveAs(file);
        await recording.delete();
        testInfo.attachments.push({ name: 'video', path: file, contentType: 'video/webm' });
      }
    }
  },

  essUser: async ({ employee, userService, newSession, playwright }, use) => {
    const account = await userService.create(employee.empNumber);
    const page = await newSession();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(account);
    await new DashboardPage(page).waitUntilLoaded();
    // page.request resolves paths against the UI base URL, so API calls need their own context.
    const request = await playwright.request.newContext({
      baseURL: environment.apiBaseUrl,
      storageState: await page.context().storageState(),
    });
    try {
      await use({ employee, account, page, api: new ApiClient(request) });
    } finally {
      await request.dispose();
    }
  },
});

export { expect };
