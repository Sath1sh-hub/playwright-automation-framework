import { expect, type Locator, type Page } from '@playwright/test';
import { ROUTES } from '../constants/test-constants';
import type { CheckoutCustomer } from '../types/order.types';
import { parsePrice } from '../utils/price';
import { BasePage } from './BasePage';

export interface OrderSummary {
  itemPrices: number[];
  itemTotal: number;
  tax: number;
  total: number;
}

/** The three checkout steps: customer information, overview and confirmation. */
export class CheckoutPage extends BasePage {
  protected readonly path = ROUTES.checkoutInformation;
  readonly errorMessage: Locator;
  readonly confirmationHeader: Locator;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueButton: Locator;
  private readonly finishButton: Locator;
  private readonly itemPrices: Locator;
  private readonly subtotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;

  constructor(page: Page) {
    super(page);
    this.errorMessage = page.getByTestId('error');
    this.confirmationHeader = page.getByTestId('complete-header');
    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.finishButton = page.getByTestId('finish');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
  }

  protected get readyLocator(): Locator {
    return this.continueButton;
  }

  async submitCustomer({ firstName, lastName, postalCode }: CheckoutCustomer): Promise<void> {
    const entries: [Locator, string][] = [
      [this.firstNameInput, firstName],
      [this.lastNameInput, lastName],
      [this.postalCodeInput, postalCode],
    ];
    // WebKit can drop text typed while the form is still mounting, so retry until all of it sticks.
    await expect(async () => {
      for (const [input, value] of entries) {
        await input.fill(value);
      }
      for (const [input, value] of entries) {
        await expect(input).toHaveValue(value, { timeout: 500 });
      }
    }).toPass({ timeout: 10_000 });
    await this.continueButton.click();
  }

  async getSummary(): Promise<OrderSummary> {
    await this.finishButton.waitFor({ state: 'visible' });
    return {
      itemPrices: (await this.itemPrices.allTextContents()).map(parsePrice),
      itemTotal: parsePrice(await this.subtotalLabel.innerText()),
      tax: parsePrice(await this.taxLabel.innerText()),
      total: parsePrice(await this.totalLabel.innerText()),
    };
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
