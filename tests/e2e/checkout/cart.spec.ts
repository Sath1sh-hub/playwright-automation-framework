import { PRODUCTS } from '../../../src/constants/test-constants';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.use({ authenticated: true });

test.describe('Cart', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('adds products and shows them in the cart', async ({ dashboardPage, cartPage }) => {
    await dashboardPage.addToCart(PRODUCTS.backpack);
    await dashboardPage.addToCart(PRODUCTS.bikeLight);
    await expect(dashboardPage.header.cartBadge).toHaveText('2');

    await dashboardPage.header.openCart();

    await expect(cartPage.itemNames).toHaveText([PRODUCTS.backpack, PRODUCTS.bikeLight]);
  });

  test('removes products from the dashboard and the cart', async ({ dashboardPage, cartPage }) => {
    await dashboardPage.addToCart(PRODUCTS.backpack);
    await dashboardPage.addToCart(PRODUCTS.onesie);
    await dashboardPage.removeFromCart(PRODUCTS.backpack);
    await expect(dashboardPage.header.cartBadge).toHaveText('1');

    await dashboardPage.header.openCart();
    await cartPage.remove(PRODUCTS.onesie);

    await expect(cartPage.items).toHaveCount(0);
    await expect(cartPage.header.cartBadge).toBeHidden();
  });
});
