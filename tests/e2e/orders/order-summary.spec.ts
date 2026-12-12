import { PRODUCTS } from '../../../src/constants/test-constants';
import { OrderFactory } from '../../../src/factories/OrderFactory';
import { expect, test } from '../../../src/fixtures/test-fixtures';
import { sumPrices } from '../../../src/utils/price';

test.use({ authenticated: true });

test.describe('Orders', () => {
  test.beforeEach(async ({ dashboardPage, cartPage, checkoutPage }) => {
    await dashboardPage.goto();
    await dashboardPage.addToCart(PRODUCTS.backpack);
    await dashboardPage.addToCart(PRODUCTS.fleeceJacket);
    await dashboardPage.header.openCart();
    await cartPage.checkout();
    await checkoutPage.submitCustomer(OrderFactory.buildCustomer());
  });

  test('totals a multi-item order correctly', async ({ checkoutPage }) => {
    const { itemPrices, itemTotal, tax, total } = await checkoutPage.getSummary();

    expect(itemPrices).toHaveLength(2);
    expect(itemTotal).toBe(sumPrices(itemPrices));
    expect(total).toBe(sumPrices([itemTotal, tax]));
  });

  test('empties the cart once the order is placed', async ({ checkoutPage, dashboardPage }) => {
    await checkoutPage.finish();

    await expect(checkoutPage.confirmationHeader).toBeVisible();
    await expect(dashboardPage.header.cartBadge).toBeHidden();
  });
});
