import type { Locator, Page } from '@playwright/test';
import { Form } from '../components/Form';
import { API_ROUTES, ROUTES } from '../constants/test-constants';
import { BasePage } from './BasePage';

export class DirectoryPage extends BasePage {
  protected readonly path = ROUTES.directory;
  readonly form: Form;
  readonly cards: Locator;
  private readonly searchButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = new Form(page);
    this.cards = page.locator('.orangehrm-directory-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
  }

  protected get readyLocator(): Locator {
    return this.searchButton;
  }

  async search(employeeName: string): Promise<void> {
    await this.form.autocomplete('Employee Name', employeeName);
    await this.searchAndWait(this.searchButton, API_ROUTES.directory);
  }
}
