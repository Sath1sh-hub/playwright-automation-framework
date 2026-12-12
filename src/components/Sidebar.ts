import type { Locator, Page } from '@playwright/test';
import { WaitUtils } from '../utils/WaitUtils';

export class Sidebar {
  readonly logoutLink: Locator;
  private readonly menu: Locator;
  private readonly openButton: Locator;
  private readonly closeButton: Locator;
  private readonly resetLink: Locator;

  constructor(page: Page) {
    this.menu = page.locator('.bm-menu-wrap');
    this.openButton = page.getByRole('button', { name: 'Open Menu' });
    this.closeButton = page.getByRole('button', { name: 'Close Menu' });
    this.logoutLink = page.getByTestId('logout-sidebar-link');
    this.resetLink = page.getByTestId('reset-sidebar-link');
  }

  async open(): Promise<void> {
    await this.openButton.click();
    await this.logoutLink.waitFor({ state: 'visible' });
    await WaitUtils.forAnimations(this.menu);
  }

  async close(): Promise<void> {
    await this.closeButton.click();
    await this.logoutLink.waitFor({ state: 'hidden' });
  }

  async logout(): Promise<void> {
    await this.open();
    await this.logoutLink.click();
  }

  async resetAppState(): Promise<void> {
    await this.open();
    await this.resetLink.click();
    await this.close();
  }
}
