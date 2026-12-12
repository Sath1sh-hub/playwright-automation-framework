import { expect, type Locator, type Page } from '@playwright/test';
import { Form } from '../components/Form';
import { Modal } from '../components/Modal';
import { API_ROUTES, ROUTES } from '../constants/test-constants';
import type { NewEmployee } from '../types/employee.types';
import { BasePage } from './BasePage';

/** Employee list and "Add Employee". */
export class PIMPage extends BasePage {
  protected readonly path = ROUTES.employeeList;
  readonly form: Form;
  readonly rows: Locator;
  private readonly searchButton: Locator;
  private readonly saveButton: Locator;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;

  constructor(page: Page) {
    super(page);
    this.form = new Form(page);
    this.rows = page.locator('.oxd-table-body .oxd-table-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.firstNameInput = page.locator('input[name="firstName"]');
    this.lastNameInput = page.locator('input[name="lastName"]');
  }

  protected get readyLocator(): Locator {
    return this.searchButton;
  }

  row(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  async searchById(employeeId: string): Promise<void> {
    await this.form.input('Employee Id').fill(employeeId);
    await this.searchAndWait(this.searchButton, API_ROUTES.employees);
  }

  async searchByName(name: string): Promise<void> {
    await this.form.autocomplete('Employee Name', name);
    await this.searchAndWait(this.searchButton, API_ROUTES.employees);
  }

  async openEmployee(employeeId: string): Promise<void> {
    await this.row(employeeId).locator('.bi-pencil-fill').click();
  }

  /** beforeConfirm runs while the confirmation dialog is open. */
  async deleteEmployee(employeeId: string, beforeConfirm?: () => Promise<void>): Promise<void> {
    await this.row(employeeId).locator('.bi-trash').click();
    const dialog = new Modal(this.page);
    await dialog.root.waitFor();
    await beforeConfirm?.();
    await dialog.dismiss('Yes, Delete');
  }

  async gotoAddEmployee(): Promise<void> {
    await this.page.goto(ROUTES.addEmployee);
    // The suggested ID arrives asynchronously and would overwrite anything typed earlier.
    await expect(this.form.input('Employee Id')).not.toHaveValue('');
  }

  async fillEmployee({ firstName, lastName, employeeId }: NewEmployee): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.form.input('Employee Id').fill(employeeId);
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }
}
