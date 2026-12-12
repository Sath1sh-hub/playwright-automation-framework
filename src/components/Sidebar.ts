import type { Locator, Page } from '@playwright/test';

export class Sidebar {
  readonly items: Locator;

  constructor(page: Page) {
    this.items = page.locator('.oxd-main-menu-item');
  }

  item(module: string): Locator {
    return this.items.filter({ hasText: new RegExp(`^\\s*${module}\\s*$`) });
  }

  async open(module: string): Promise<void> {
    await this.item(module).click();
  }
}
