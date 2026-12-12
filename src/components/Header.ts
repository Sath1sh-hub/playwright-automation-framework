import type { Locator, Page } from '@playwright/test';

export class Header {
  readonly title: Locator;
  readonly cartLink: Locator;
  /** Only present while the cart has items. */
  readonly cartBadge: Locator;

  constructor(page: Page) {
    this.title = page.getByTestId('title');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
