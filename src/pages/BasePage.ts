import type { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  /** Path relative to the configured baseURL. */
  protected abstract readonly path: string;

  constructor(readonly page: Page) {}

  /** Element whose visibility means the page is ready. */
  protected abstract get readyLocator(): Locator;

  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitUntilLoaded();
  }

  async waitUntilLoaded(): Promise<void> {
    await this.readyLocator.waitFor({ state: 'visible' });
  }
}
