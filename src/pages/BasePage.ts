import { expect, type Locator, type Page } from '@playwright/test';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';

export abstract class BasePage {
  /** Path relative to the configured baseURL. */
  protected abstract readonly path: string;
  readonly header: Header;
  readonly sidebar: Sidebar;
  /** Success or error message shown after an action. */
  readonly toast: Locator;
  /** For pages that reload a list afterwards, which can raise a second, informational toast. */
  readonly successToast: Locator;
  private readonly spinners: Locator;

  constructor(readonly page: Page) {
    this.header = new Header(page);
    this.sidebar = new Sidebar(page);
    this.toast = page.locator('.oxd-toast');
    this.successToast = page.locator('.oxd-toast--success');
    this.spinners = page.locator('.oxd-loading-spinner');
  }

  /** Element whose visibility means the page is ready. */
  protected abstract get readyLocator(): Locator;

  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitUntilLoaded();
  }

  /** The screen is rendered and its data has finished loading. */
  async waitUntilLoaded(): Promise<void> {
    await this.readyLocator.waitFor({ state: 'visible' });
    await expect(this.spinners).toHaveCount(0);
  }

  /** Clicks a search button and waits for the results it requested. */
  protected async searchAndWait(button: Locator, apiPath: string): Promise<void> {
    await Promise.all([
      this.page.waitForResponse((response) => response.url().includes(`/api/v2/${apiPath}`)),
      button.click(),
    ]);
    await expect(this.spinners).toHaveCount(0);
  }
}
