import { EmployeeFactory } from '../../src/factories/EmployeeFactory';
import { expect, test } from '../../src/fixtures/test-fixtures';

test.describe.configure({ mode: 'default' });

test.describe('Employees API', { tag: '@mutating' }, () => {
  test('lists employees with paging metadata', async ({ employeeApi }) => {
    const response = await employeeApi.list({ limit: 1 });

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta.total).toBeGreaterThan(0);
  });

  test('creates, reads and deletes an employee', async ({ employeeApi, employeeService }) => {
    const created = await employeeService.create();

    const read = await employeeApi.get(created.empNumber);
    expect(read.status).toBe(200);
    expect(read.body.data).toMatchObject({
      firstName: created.firstName,
      lastName: created.lastName,
      employeeId: created.employeeId,
    });

    const removed = await employeeApi.delete([created.empNumber]);
    expect(removed.status).toBe(200);
    employeeService.release(created.empNumber);

    // OrangeHRM validates the employee number before looking it up, so a deleted one is
    // refused as an invalid parameter (422) rather than reported as not found (404).
    const gone = await employeeApi.get(created.empNumber);
    expect(gone.status).toBe(422);
    expect(gone.body).toMatchObject({ error: { data: { invalidParamKeys: ['empNumber'] } } });
    expect(await employeeService.findByEmployeeId(created.employeeId)).toBeUndefined();
  });

  test('rejects an employee ID that is too long', async ({ employeeApi }) => {
    const response = await employeeApi.create(
      EmployeeFactory.build({ employeeId: 'X'.repeat(11) }),
    );

    expect(response.status).toBe(422);
  });
});
