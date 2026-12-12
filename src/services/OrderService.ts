import { ApiClient } from '../api/ApiClient';
import type { OrderApi } from '../api/OrderApi';
import type { NewOrder, Order } from '../types/order.types';
import { sumPrices } from '../utils/price';

export class OrderService {
  constructor(private readonly orderApi: OrderApi) {}

  async placeOrder(order: NewOrder): Promise<Order> {
    this.validate(order);
    return ApiClient.ensureOk(await this.orderApi.create(order));
  }

  async getOrderHistory(userId: number): Promise<Order[]> {
    return ApiClient.ensureOk(await this.orderApi.listByUser(userId)).carts;
  }

  /** Total before discounts, derived from the order lines. */
  calculateTotal(order: Order): number {
    return sumPrices(order.products.map((line) => line.price * line.quantity));
  }

  private validate({ products }: NewOrder): void {
    if (products.length === 0) {
      throw new Error('An order needs at least one product.');
    }
    if (products.some((line) => !Number.isInteger(line.quantity) || line.quantity < 1)) {
      throw new Error('Order quantities must be positive whole numbers.');
    }
  }
}
