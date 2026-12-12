import type { Locator, Page } from '@playwright/test';
import { formatDate } from '../utils/date';

/**
 * OrangeHRM's inputs are not linked to their labels, so getByLabel() cannot find them.
 * This locates each field by the group that holds its visible label.
 */
export class Form {
  constructor(private readonly page: Page) {}

  group(label: string): Locator {
    return this.page.locator('.oxd-input-group').filter({
      has: this.page.locator('label', { hasText: new RegExp(`^${label}$`) }),
    });
  }

  input(label: string): Locator {
    return this.group(label).locator('input, textarea');
  }

  error(label: string): Locator {
    return this.group(label).locator('.oxd-input-field-error-message');
  }

  async select(label: string, option: string): Promise<void> {
    await this.group(label).locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
  }

  /** Types a term and picks the first suggestion containing it. */
  async autocomplete(label: string, term: string): Promise<void> {
    await this.input(label).fill(term);
    await this.page.getByRole('option').filter({ hasText: term }).first().click();
  }

  async date(label: string, value: Date): Promise<void> {
    const input = this.input(label);
    const pattern = (await input.getAttribute('placeholder')) ?? 'yyyy-mm-dd';
    await input.fill(formatDate(value, pattern));
    await input.press('Tab');
  }
}
