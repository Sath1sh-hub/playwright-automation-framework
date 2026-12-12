import type { Locator } from '@playwright/test';

/**
 * Types a password without putting it in the report: locator.fill() records the value in
 * the step title, an evaluate step does not.
 */
export async function fillSecret(input: Locator, secret: string): Promise<void> {
  await input.evaluate((element, value) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, secret);
}
