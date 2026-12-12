import { PRODUCTS } from '../../../src/constants/test-constants';
import { OrderFactory } from '../../../src/factories/OrderFactory';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.use({ authenticated: true });

test.describe('Checkout', () => {
  test.beforeEach(async ({ dashboardPage, cartPage }) => {
    await dashboardPage.goto();
    await dashboardPage.addToCart(PRODUCTS.backpack);
    await dashboardPage.header.openCart();
    await cartPage.checkout();
  });

  test('completes a purchase', async ({ checkoutPage, page }) => {
    await checkoutPage.submitCustomer(OrderFactory.buildCustomer());
    await checkoutPage.finish();

    await expect(page).toHaveURL(/checkout-complete\.html$/);
    await expect(checkoutPage.confirmationHeader).toHaveText('Thank you for your order!');
  });

  const requiredFields = [
    { field: 'firstName', expectedError: 'First Name is required' },
    { field: 'lastName', expectedError: 'Last Name is required' },
    { field: 'postalCode', expectedError: 'Postal Code is required' },
  ] as const;

  for (const { field, expectedError } of requiredFields) {
    test(`requires ${field}`, async ({ checkoutPage }) => {
      await checkoutPage.submitCustomer(OrderFactory.buildCustomer({ [field]: '' }));

      await expect(checkoutPage.errorMessage).toContainText(expectedError);
    });
  }
});
