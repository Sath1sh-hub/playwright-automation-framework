import { access, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Browser } from '@playwright/test';
import { environment, ROOT_DIR } from '../../config/environment';
import { API_ROUTES } from '../constants/test-constants';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import type { Credentials } from '../types/user.types';
import { Logger } from '../utils/Logger';
import { protectRecordings } from '../utils/recordingPrivacy';

export const AUTH_DIR = path.join(ROOT_DIR, 'playwright', '.auth');

/** Deletes every saved session, so no run can pick up another run's login. */
export async function clearSavedSessions(): Promise<void> {
  await mkdir(AUTH_DIR, { recursive: true });
  const files = await readdir(AUTH_DIR);
  await Promise.all(
    files
      .filter((file) => file.endsWith('.json'))
      .map((file) => rm(path.join(AUTH_DIR, file), { force: true })),
  );
}

export class AuthHelper {
  private readonly logger = new Logger('AuthHelper');

  constructor(
    private readonly browser: Browser,
    private readonly baseURL: string,
  ) {}

  /** Returns a storage-state file holding a live session, logging in through the UI if needed. */
  async ensureStorageState(fileName: string, credentials: Credentials): Promise<string> {
    const statePath = path.join(AUTH_DIR, fileName);
    if (await this.hasLiveSession(statePath)) {
      return statePath;
    }

    this.logger.info(`Creating authenticated session ${fileName}`);
    const context = await this.browser.newContext({
      baseURL: this.baseURL,
      storageState: { cookies: [], origins: [] },
    });
    try {
      // Playwright's automatic screenshots include this context, so it is filtered like any other.
      await protectRecordings(context);
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(credentials);
      await new DashboardPage(page).waitUntilLoaded();
      await context.storageState({ path: statePath });
      return statePath;
    } finally {
      await context.close();
    }
  }

  /** OrangeHRM's cookie has no expiry date, so only the server knows if it is still valid. */
  private async hasLiveSession(statePath: string): Promise<boolean> {
    try {
      await access(statePath);
    } catch {
      return false;
    }
    const context = await this.browser.newContext({ storageState: statePath });
    try {
      const response = await context.request.get(`${environment.apiBaseUrl}${API_ROUTES.myself}`);
      return response.ok();
    } finally {
      await context.close();
    }
  }
}
