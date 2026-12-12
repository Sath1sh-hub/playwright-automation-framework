import { mkdir, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Browser } from '@playwright/test';
import { ROOT_DIR } from '../../config/environment';
import { SESSION_COOKIE_NAME } from '../constants/test-constants';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import type { Credentials } from '../types/user.types';
import { Logger } from '../utils/Logger';

export const AUTH_DIR = path.join(ROOT_DIR, 'playwright', '.auth');

// Log in again when the saved session would expire in the middle of a test.
const MIN_REMAINING_SECONDS = 90;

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

interface SavedState {
  cookies: { name: string; expires: number }[];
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

  private async hasLiveSession(statePath: string): Promise<boolean> {
    let content: string;
    try {
      content = await readFile(statePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return false;
      }
      throw error;
    }
    const { cookies } = JSON.parse(content) as SavedState;
    const session = cookies.find((cookie) => cookie.name === SESSION_COOKIE_NAME);
    return session !== undefined && session.expires - Date.now() / 1000 > MIN_REMAINING_SECONDS;
  }
}
