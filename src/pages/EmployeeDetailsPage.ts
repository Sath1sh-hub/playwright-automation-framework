import { expect, type Locator, type Page } from '@playwright/test';
import { Form } from '../components/Form';
import { ROUTES } from '../constants/test-constants';
import { BasePage } from './BasePage';

/** The "Personal Details" tab of an employee record. */
export class EmployeeDetailsPage extends BasePage {
  protected readonly path = ROUTES.personalDetails;
  readonly form: Form;
  readonly employeeName: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = new Form(page);
    this.employeeName = page.locator('.orangehrm-edit-employee-name');
    this.firstNameInput = page.locator('input[name="firstName"]');
    this.lastNameInput = page.locator('input[name="lastName"]');
    // The page has one Save button per form; personal details is the first.
    this.saveButton = page.getByRole('button', { name: 'Save' }).first();
  }

  protected get readyLocator(): Locator {
    return this.firstNameInput;
  }

  async open(empNumber: number): Promise<void> {
    await this.page.goto(`${this.path}/${empNumber}`);
    await this.waitUntilFilled();
  }

  /** The inputs render empty first; typing before the data arrives would be overwritten. */
  async waitUntilFilled(): Promise<void> {
    await this.waitUntilLoaded();
    await expect(this.firstNameInput).not.toHaveValue('');
  }

  async update(changes: { lastName: string; otherId: string }): Promise<void> {
    await this.lastNameInput.fill(changes.lastName);
    await this.form.input('Other Id').fill(changes.otherId);
    await this.saveButton.click();
  }
}
