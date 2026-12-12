export interface LeaveType {
  id: number;
  name: string;
}

export interface LeavePeriod {
  startDate: string;
  endDate: string;
}

export interface NewEntitlement {
  empNumber: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  entitlement: number;
}

/** A leave type the employee has a balance for, and a working day to take it on. */
export interface LeaveAllowance {
  leaveType: string;
  date: Date;
}
