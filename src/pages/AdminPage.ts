import type { Locator, Page } from '@playwright/test';
import { Form } from '../components/Form';
import { API_ROUTES, ROUTES } from '../constants/test-constants';
import type { SystemAccount } from '../types/user.types';
import { fillSecret } from '../utils/fillSecret';
import { BasePage } from './BasePage';

/** System user management. */
export class AdminPage extends BasePage {
  protected readonly path = ROUTES.systemUsers;
  readonly form: Form;
  readonly rows: Locator;
  private readonly searchButton: Locator;
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = new Form(page);
    this.rows = page.locator('.oxd-table-body .oxd-table-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  protected get readyLocator(): Locator {
    return this.searchButton;
  }

  async searchByUsername(username: string): Promise<void> {
    await this.form.input('Username').fill(username);
    await this.searchAndWait(this.searchButton, API_ROUTES.users);
  }

  async gotoAddUser(): Promise<void> {
    await this.page.goto(ROUTES.addSystemUser);
    await this.saveButton.waitFor();
  }

  async fillUser(account: SystemAccount, employeeName: string): Promise<void> {
    await this.form.select('User Role', account.role);
    await this.form.autocomplete('Employee Name', employeeName);
    await this.form.select('Status', account.enabled ? 'Enabled' : 'Disabled');
    await this.form.input('Username').fill(account.username);
    await fillSecret(this.form.input('Password'), account.password);
    await fillSecret(this.form.input('Confirm Password'), account.password);
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }
}
