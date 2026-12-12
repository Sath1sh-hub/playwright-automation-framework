import { ROUTES } from '../../../src/constants/test-constants';
import { EmployeeFactory } from '../../../src/factories/EmployeeFactory';
import { expect, test } from '../../../src/fixtures/test-fixtures';

test.use({ authenticated: true });
// Runs one at a time within a worker: these tests change shared demo data.
test.describe.configure({ mode: 'default' });

test.describe('Employee management', { tag: '@mutating' }, () => {
  test('creates an employee and verifies the record', async ({
    pimPage,
    employeeDetailsPage,
    employeeService,
    evidence,
  }) => {
    const data = EmployeeFactory.build();
    await pimPage.gotoAddEmployee();
    await pimPage.fillEmployee(data);
    await evidence.capture(pimPage.page, 'completed-form');
    await pimPage.save();

    try {
      await expect(pimPage.toast).toContainText('Successfully Saved');
      await employeeDetailsPage.waitUntilFilled();
      await expect(employeeDetailsPage.firstNameInput).toHaveValue(data.firstName);
      await expect(employeeDetailsPage.lastNameInput).toHaveValue(data.lastName);
      await evidence.capture(employeeDetailsPage.page, 'saved-employee-record');
    } finally {
      expect(await employeeService.adopt(data)).toBeDefined();
    }
  });

  test('finds an employee by ID and by name', async ({ pimPage, employee }) => {
    await pimPage.goto();
    await pimPage.searchById(employee.employeeId);
    await expect(pimPage.rows).toHaveCount(1);
    await expect(pimPage.row(employee.employeeId)).toContainText(employee.lastName);

    await pimPage.goto();
    await pimPage.searchByName(employee.lastName);
    await expect(pimPage.rows).toHaveCount(1);
    await expect(pimPage.row(employee.lastName)).toContainText(employee.employeeId);
  });

  test('edits personal details and keeps them after a reload', async ({
    employeeDetailsPage,
    employee,
    evidence,
  }) => {
    const changes = { lastName: `${employee.lastName}Edited`, otherId: employee.employeeId };
    await employeeDetailsPage.open(employee.empNumber);
    await employeeDetailsPage.update(changes);
    await expect(employeeDetailsPage.toast).toContainText('Successfully Updated');

    await employeeDetailsPage.open(employee.empNumber);
    await expect(employeeDetailsPage.lastNameInput).toHaveValue(changes.lastName);
    await expect(employeeDetailsPage.form.input('Other Id')).toHaveValue(changes.otherId);
    await evidence.capture(employeeDetailsPage.page, 'updated-details-after-reload');
  });

  test('deletes an employee after confirmation', async ({
    pimPage,
    employee,
    employeeService,
    evidence,
  }) => {
    await pimPage.goto();
    await pimPage.searchById(employee.employeeId);
    await pimPage.deleteEmployee(employee.employeeId, () =>
      evidence.capture(pimPage.page, 'delete-confirmation-dialog'),
    );
    await expect(pimPage.successToast).toContainText('Successfully Deleted');
    await evidence.capture(pimPage.page, 'result-after-delete');
    employeeService.release(employee.empNumber);

    expect(await employeeService.findByEmployeeId(employee.employeeId)).toBeUndefined();
  });

  test('rejects a duplicate employee ID', async ({ pimPage, employee, evidence, page }) => {
    await pimPage.gotoAddEmployee();
    await pimPage.fillEmployee(EmployeeFactory.build({ employeeId: employee.employeeId }));

    await expect(pimPage.form.error('Employee Id')).toContainText(/already exists/i);
    await evidence.capture(page, 'duplicate-employee-id-error');
    await pimPage.save();
    await expect(page).toHaveURL(new RegExp(`${ROUTES.addEmployee}$`));
  });
});

test.describe('Employee form validation', () => {
  test('requires a first and last name', async ({ pimPage, evidence, page }) => {
    await pimPage.gotoAddEmployee();
    await pimPage.save();

    await expect(page.locator('.oxd-input-field-error-message')).toHaveText([
      'Required',
      'Required',
    ]);
    await expect(page).toHaveURL(new RegExp(`${ROUTES.addEmployee}$`));
    await evidence.capture(page, 'required-field-messages');
  });
});
