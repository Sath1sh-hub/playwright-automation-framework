import { randomInt } from 'node:crypto';
import type { CheckoutCustomer, NewOrder } from '../types/order.types';
import { UserFactory } from './UserFactory';

export const OrderFactory = {
  build(userId: number, overrides: Partial<Omit<NewOrder, 'userId'>> = {}): NewOrder {
    return {
      userId,
      // Two distinct id ranges so the lines never collide.
      products: [
        { id: randomInt(1, 50), quantity: randomInt(1, 4) },
        { id: randomInt(50, 100), quantity: randomInt(1, 4) },
      ],
      ...overrides,
    };
  },

  buildCustomer(overrides: Partial<CheckoutCustomer> = {}): CheckoutCustomer {
    const { firstName, lastName } = UserFactory.build();
    return {
      firstName,
      lastName,
      postalCode: String(randomInt(10_000, 100_000)),
      ...overrides,
    };
  },
};
