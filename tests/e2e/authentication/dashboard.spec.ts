import { PRODUCTS } from '../../../src/constants/test-constants';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.use({ authenticated: true });

test.describe('Dashboard', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('lists every product with a name, price and image', async ({ dashboardPage }) => {
    const catalogue = Object.values(PRODUCTS);

    await expect(dashboardPage.productCards).toHaveCount(catalogue.length);
    await expect(dashboardPage.productNames).toHaveText(catalogue);
    await expect(dashboardPage.productImages).toHaveCount(catalogue.length);
    const prices = await dashboardPage.getProductPrices();
    expect(prices).toHaveLength(catalogue.length);
    expect(prices.every((price) => price > 0)).toBe(true);
  });

  test('sorts products by price, low to high', async ({ dashboardPage }) => {
    await dashboardPage.sortBy('lohi');

    const prices = await dashboardPage.getProductPrices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('sorts products by name, Z to A', async ({ dashboardPage }) => {
    await dashboardPage.sortBy('za');

    await expect(dashboardPage.productNames).toHaveText(Object.values(PRODUCTS).sort().reverse());
  });
});
