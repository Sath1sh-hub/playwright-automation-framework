export const ROUTES = {
  login: 'auth/login',
  passwordReset: 'auth/requestPasswordResetCode',
  dashboard: 'dashboard/index',
  employeeList: 'pim/viewEmployeeList',
  addEmployee: 'pim/addEmployee',
  personalDetails: 'pim/viewPersonalDetails/empNumber',
  systemUsers: 'admin/viewSystemUsers',
  addSystemUser: 'admin/saveSystemUser',
  applyLeave: 'leave/applyLeave',
  assignLeave: 'leave/assignLeave',
  leaveList: 'leave/viewLeaveList',
  myLeave: 'leave/viewMyLeaveList',
  directory: 'directory/viewDirectory',
} as const;

/** Paths relative to environment.apiBaseUrl. */
export const API_ROUTES = {
  myself: 'pim/myself',
  employees: 'pim/employees',
  users: 'admin/users',
  leaveTypes: 'leave/leave-types',
  leavePeriods: 'leave/leave-periods',
  holidays: 'leave/holidays',
  entitlements: 'leave/leave-entitlements',
  leaveRequests: 'leave/employees/leave-requests',
  directory: 'directory/employees',
} as const;

export const USER_ROLES = { Admin: 1, ESS: 2 } as const;
