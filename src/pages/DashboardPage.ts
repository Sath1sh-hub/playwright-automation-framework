import type { Locator, Page } from '@playwright/test';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { ROUTES } from '../constants/test-constants';
import { parsePrice } from '../utils/price';
import { BasePage } from './BasePage';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

/** The product inventory shown after login. */
export class DashboardPage extends BasePage {
  protected readonly path = ROUTES.inventory;
  readonly header: Header;
  readonly sidebar: Sidebar;
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly productImages: Locator;
  private readonly productPrices: Locator;
  private readonly sortSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.sidebar = new Sidebar(page);
    this.productCards = page.getByTestId('inventory-item');
    this.productNames = page.getByTestId('inventory-item-name');
    this.productImages = this.productCards.getByRole('img');
    this.productPrices = page.getByTestId('inventory-item-price');
    this.sortSelect = page.getByTestId('product-sort-container');
  }

  protected get readyLocator(): Locator {
    return this.sortSelect;
  }

  async getProductPrices(): Promise<number[]> {
    await this.waitUntilLoaded();
    return (await this.productPrices.allTextContents()).map(parsePrice);
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async addToCart(productName: string): Promise<void> {
    await this.productCard(productName).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(productName: string): Promise<void> {
    await this.productCard(productName).getByRole('button', { name: 'Remove' }).click();
  }

  private productCard(productName: string): Locator {
    return this.productCards.filter({ has: this.page.getByText(productName, { exact: true }) });
  }
}
