import { API_ROUTES, USER_ROLES } from '../constants/test-constants';
import type { Envelope } from '../types/api.types';
import type { SystemAccount, SystemUser } from '../types/user.types';
import type { ApiClient, ApiResponse } from './ApiClient';

/** OrangeHRM system users (the accounts that can sign in). */
export class UserApi {
  constructor(private readonly client: ApiClient) {}

  list(params: Record<string, string | number> = {}): Promise<ApiResponse<Envelope<SystemUser[]>>> {
    return this.client.get(API_ROUTES.users, { params });
  }

  create(empNumber: number, account: SystemAccount): Promise<ApiResponse<Envelope<SystemUser>>> {
    return this.client.post(API_ROUTES.users, {
      data: {
        empNumber,
        username: account.username,
        password: account.password,
        status: account.enabled,
        userRoleId: USER_ROLES[account.role],
      },
    });
  }

  delete(ids: number[]): Promise<ApiResponse<Envelope<string[]>>> {
    return this.client.delete(API_ROUTES.users, { data: { ids } });
  }
}
