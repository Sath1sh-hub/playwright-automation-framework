export interface Credentials {
  username: string;
  password: string;
}

export type UserRole = 'Admin' | 'ESS';

export interface SystemAccount extends Credentials {
  role: UserRole;
  enabled: boolean;
}

export interface SystemUser {
  id: number;
  userName: string;
  status: boolean;
  deleted: boolean;
  userRole: { id: number; name: string };
  employee: { empNumber: number; firstName: string; lastName: string };
}
