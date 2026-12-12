import { ApiClient } from '../api/ApiClient';
import type { LeaveApi } from '../api/LeaveApi';
import type { LeaveAllowance } from '../types/leave.types';
import { findWorkingDay, toIsoDate } from '../utils/date';

const ENTITLED_DAYS = 10;

export class LeaveService {
  constructor(private readonly leaveApi: LeaveApi) {}

  /** Gives a test employee a leave balance. It is removed together with the employee. */
  async grantAllowance(empNumber: number, today = new Date()): Promise<LeaveAllowance> {
    const { data: types } = ApiClient.ensureOk(await this.leaveApi.types());
    const type = types.find((candidate) => candidate.name.includes('Vacation')) ?? types[0];
    if (!type) throw new Error('The application has no leave types configured.');

    const { data: periods } = ApiClient.ensureOk(await this.leaveApi.periods());
    const todayIso = toIsoDate(today);
    const period = periods.find((p) => p.startDate <= todayIso && todayIso <= p.endDate);
    if (!period) throw new Error(`No leave period covers ${todayIso}.`);

    const { data: holidays } = ApiClient.ensureOk(
      await this.leaveApi.holidays(period.startDate, period.endDate),
    );
    ApiClient.ensureOk(
      await this.leaveApi.addEntitlement({
        empNumber,
        leaveTypeId: type.id,
        fromDate: period.startDate,
        toDate: period.endDate,
        entitlement: ENTITLED_DAYS,
      }),
    );

    const date = findWorkingDay(
      new Date(todayIso),
      new Date(period.startDate),
      new Date(period.endDate),
      new Set(holidays.map((holiday) => holiday.date)),
    );
    return { leaveType: type.name, date };
  }
}
