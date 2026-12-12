import type { Locator, Page } from '@playwright/test';
import { Form } from '../components/Form';
import { API_ROUTES, ROUTES } from '../constants/test-constants';
import type { LeaveAllowance } from '../types/leave.types';
import { BasePage } from './BasePage';

export type LeaveDecision = 'Approve' | 'Reject';

/** Apply, assign, "My Leave" and the administrator's leave list. */
export class LeavePage extends BasePage {
  protected readonly path = ROUTES.leaveList;
  readonly form: Form;
  readonly rows: Locator;
  private readonly searchButton: Locator;
  private readonly applyButton: Locator;
  private readonly assignButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = new Form(page);
    this.rows = page.locator('.oxd-table-body .oxd-table-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.applyButton = page.getByRole('button', { name: 'Apply' });
    this.assignButton = page.getByRole('button', { name: 'Assign' });
  }

  protected get readyLocator(): Locator {
    return this.searchButton;
  }

  async gotoApply(): Promise<void> {
    await this.page.goto(ROUTES.applyLeave);
    await this.applyButton.waitFor();
  }

  async apply({ leaveType, date }: LeaveAllowance): Promise<void> {
    await this.fillRequest({ leaveType, date });
    await this.applyButton.click();
  }

  async submitEmptyApplication(): Promise<void> {
    await this.applyButton.click();
  }

  async assign(employeeName: string, allowance: LeaveAllowance): Promise<void> {
    await this.page.goto(ROUTES.assignLeave);
    await this.form.autocomplete('Employee Name', employeeName);
    await this.fillRequest(allowance);
    await this.assignButton.click();
  }

  async gotoMyLeave(): Promise<void> {
    await this.page.goto(ROUTES.myLeave);
    await this.waitUntilLoaded();
  }

  /** Shows one employee's requests that await approval (the list's default status filter). */
  async findPendingFor(employeeName: string): Promise<void> {
    await this.goto();
    await this.form.autocomplete('Employee Name', employeeName);
    await this.searchAndWait(this.searchButton, API_ROUTES.leaveRequests);
  }

  async decide(employeeName: string, decision: LeaveDecision): Promise<void> {
    await this.rows.filter({ hasText: employeeName }).getByRole('button', { name: decision }).click();
  }

  private async fillRequest({ leaveType, date }: LeaveAllowance): Promise<void> {
    await this.form.select('Leave Type', leaveType);
    await this.form.date('From Date', date);
    await this.form.date('To Date', date);
  }
}
