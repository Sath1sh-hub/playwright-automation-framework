import { expect, test } from '../../../src/fixtures/test-fixtures';
import { LeavePage, type LeaveDecision } from '../../../src/pages/LeavePage';

test.use({ authenticated: true });
test.describe.configure({ mode: 'default' });

test.describe('Leave management', { tag: '@mutating' }, () => {
  test('an administrator assigns leave', async ({
    leavePage,
    employee,
    leaveService,
    evidence,
  }) => {
    const allowance = await leaveService.grantAllowance(employee.empNumber);

    await leavePage.assign(employee.lastName, allowance);

    await expect(leavePage.toast).toContainText('Successfully Saved');
    await evidence.capture(leavePage.page, 'leave-assigned');
  });

  const decisions: { decision: LeaveDecision; status: RegExp }[] = [
    { decision: 'Approve', status: /Scheduled|Taken/ },
    { decision: 'Reject', status: /Rejected/ },
  ];

  for (const { decision, status } of decisions) {
    test(`${decision.toLowerCase()}s a request applied for by an employee`, async ({
      leavePage,
      essUser,
      leaveService,
      evidence,
    }) => {
      const { employee, page } = essUser;
      const allowance = await leaveService.grantAllowance(employee.empNumber);
      const employeeLeave = new LeavePage(page);

      await employeeLeave.gotoApply();
      await employeeLeave.apply(allowance);
      await expect(employeeLeave.toast).toContainText('Successfully Saved');
      await employeeLeave.gotoMyLeave();
      await expect(employeeLeave.rows).toContainText('Pending Approval');
      await evidence.capture(page, 'application-pending-approval');

      await leavePage.findPendingFor(employee.lastName);
      await leavePage.decide(employee.lastName, decision);
      await expect(leavePage.successToast).toContainText('Successfully Updated');

      await employeeLeave.gotoMyLeave();
      await expect(employeeLeave.rows).toContainText(status);
      await evidence.capture(page, `status-after-${decision}`);
    });
  }

  test('requires a leave type and dates', async ({ essUser, leaveService, evidence }) => {
    await leaveService.grantAllowance(essUser.employee.empNumber);
    const employeeLeave = new LeavePage(essUser.page);
    await employeeLeave.gotoApply();

    await employeeLeave.submitEmptyApplication();

    await expect(employeeLeave.form.error('Leave Type')).toHaveText('Required');
    await expect(employeeLeave.form.error('From Date')).toHaveText('Required');
    await evidence.capture(essUser.page, 'required-field-messages');
  });
});
