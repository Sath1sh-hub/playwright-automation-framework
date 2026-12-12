/** Every OrangeHRM API response wraps its payload like this. */
export interface Envelope<T> {
  data: T;
  meta: { total?: number };
}
