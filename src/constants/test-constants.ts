export const PRODUCTS = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
  boltTShirt: 'Sauce Labs Bolt T-Shirt',
  fleeceJacket: 'Sauce Labs Fleece Jacket',
  onesie: 'Sauce Labs Onesie',
  redTShirt: 'Test.allTheThings() T-Shirt (Red)',
} as const;

export const ROUTES = {
  login: '',
  inventory: 'inventory.html',
  cart: 'cart.html',
  checkoutInformation: 'checkout-step-one.html',
  checkoutOverview: 'checkout-step-two.html',
  checkoutComplete: 'checkout-complete.html',
} as const;

export const API_ROUTES = {
  login: 'auth/login',
  currentUser: 'auth/me',
  users: 'users',
  orders: 'carts',
} as const;

export const SESSION_COOKIE_NAME = 'session-username';
