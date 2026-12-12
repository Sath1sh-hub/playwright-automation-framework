import { OrderFactory } from '../../src/factories/OrderFactory';
import { expect, test } from '../../src/fixtures/test-fixtures';

const SEEDED_USER_ID = 1;

test.describe('Orders API', () => {
  test('places an order with consistent totals', async ({ orderService }) => {
    const order = OrderFactory.build(SEEDED_USER_ID);

    const placed = await orderService.placeOrder(order);

    expect(placed.userId).toBe(SEEDED_USER_ID);
    expect(placed.products.map(({ id, quantity }) => ({ id, quantity }))).toEqual(order.products);
    expect(placed.total).toBeCloseTo(orderService.calculateTotal(placed), 1);
  });

  test('refuses an empty order before calling the API', async ({ orderService }) => {
    const order = OrderFactory.build(SEEDED_USER_ID, { products: [] });

    await expect(orderService.placeOrder(order)).rejects.toThrow('at least one product');
  });

  test('returns the order history of a user', async ({ orderService, orderApi }) => {
    // Find an existing owner rather than assuming which seeded user has orders.
    const { body: order } = await orderApi.getById(1);

    const history = await orderService.getOrderHistory(order.userId);

    expect(history.map((entry) => entry.id)).toContain(order.id);
  });
});
