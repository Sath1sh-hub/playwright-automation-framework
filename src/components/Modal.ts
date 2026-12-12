import type { Locator, Page } from '@playwright/test';

/** Any accessible dialog (role="dialog" or <dialog>), optionally picked by its name. */
export class Modal {
  readonly root: Locator;
  readonly heading: Locator;

  constructor(page: Page, name?: string | RegExp) {
    this.root = page.getByRole('dialog', name === undefined ? {} : { name });
    this.heading = this.root.getByRole('heading');
  }

  async clickButton(name: string | RegExp): Promise<void> {
    await this.root.getByRole('button', { name }).click();
  }

  /** Clicks the button and waits for the dialog to disappear. */
  async dismiss(buttonName: string | RegExp): Promise<void> {
    await this.clickButton(buttonName);
    await this.root.waitFor({ state: 'hidden' });
  }
}
