import type { Locator, Page } from '@playwright/test';
import { Header } from '../components/Header';
import { ROUTES } from '../constants/test-constants';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = ROUTES.cart;
  readonly header: Header;
  readonly items: Locator;
  readonly itemNames: Locator;
  private readonly checkoutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.checkoutButton = page.getByTestId('checkout');
  }

  protected get readyLocator(): Locator {
    return this.checkoutButton;
  }

  async remove(productName: string): Promise<void> {
    // The dashboard uses the same item markup and lingers briefly during the route change.
    await this.waitUntilLoaded();
    await this.items
      .filter({ has: this.page.getByText(productName, { exact: true }) })
      .getByRole('button', { name: 'Remove' })
      .click();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
