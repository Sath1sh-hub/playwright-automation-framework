import { API_ROUTES } from '../constants/test-constants';
import type { NewOrder, Order, OrderList } from '../types/order.types';
import type { ApiClient, ApiResponse } from './ApiClient';

/** DummyJSON models orders as "carts". */
export class OrderApi {
  constructor(private readonly client: ApiClient) {}

  create(order: NewOrder): Promise<ApiResponse<Order>> {
    return this.client.post(`${API_ROUTES.orders}/add`, { data: order });
  }

  getById(id: number): Promise<ApiResponse<Order>> {
    return this.client.get(`${API_ROUTES.orders}/${id}`);
  }

  listByUser(userId: number): Promise<ApiResponse<OrderList>> {
    return this.client.get(`${API_ROUTES.orders}/user/${userId}`);
  }
}
