export interface OrderLine {
  id: number;
  quantity: number;
}

export interface NewOrder {
  userId: number;
  products: OrderLine[];
}

export interface OrderedProduct extends OrderLine {
  title: string;
  price: number;
  total: number;
}

export interface Order {
  id: number;
  userId: number;
  products: OrderedProduct[];
  total: number;
  totalProducts: number;
  totalQuantity: number;
}

export interface OrderList {
  carts: Order[];
  total: number;
}

/** Customer details requested by the UI checkout form. */
export interface CheckoutCustomer {
  firstName: string;
  lastName: string;
  postalCode: string;
}
