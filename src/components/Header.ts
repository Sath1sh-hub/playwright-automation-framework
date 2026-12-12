import type { Locator, Page } from '@playwright/test';

export class Header {
  readonly title: Locator;
  readonly userName: Locator;
  private readonly userMenu: Locator;
  private readonly logoutItem: Locator;

  constructor(page: Page) {
    this.title = page.locator('.oxd-topbar-header-title');
    this.userName = page.locator('.oxd-userdropdown-name');
    this.userMenu = page.locator('.oxd-userdropdown-tab');
    this.logoutItem = page.getByRole('menuitem', { name: 'Logout' });
  }

  async logout(): Promise<void> {
    await this.userMenu.click();
    await this.logoutItem.click();
  }
}
