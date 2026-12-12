/** Extracts the amount from labels such as "$29.99" or "Item total: $39.98". */
export function parsePrice(label: string): number {
  const match = /\$(\d+(?:\.\d+)?)/.exec(label);
  if (!match?.[1]) {
    throw new Error(`No price found in "${label}".`);
  }
  return Number(match[1]);
}

/** Adds amounts without floating-point drift. */
export function sumPrices(prices: readonly number[]): number {
  return prices.reduce((cents, price) => cents + Math.round(price * 100), 0) / 100;
}
