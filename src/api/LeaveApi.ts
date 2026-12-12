import { API_ROUTES } from '../constants/test-constants';
import type { Envelope } from '../types/api.types';
import type { LeavePeriod, LeaveType, NewEntitlement } from '../types/leave.types';
import type { ApiClient, ApiResponse } from './ApiClient';

export class LeaveApi {
  constructor(private readonly client: ApiClient) {}

  types(): Promise<ApiResponse<Envelope<LeaveType[]>>> {
    return this.client.get(API_ROUTES.leaveTypes, { params: { limit: 0 } });
  }

  periods(): Promise<ApiResponse<Envelope<LeavePeriod[]>>> {
    return this.client.get(API_ROUTES.leavePeriods);
  }

  holidays(fromDate: string, toDate: string): Promise<ApiResponse<Envelope<{ date: string }[]>>> {
    return this.client.get(API_ROUTES.holidays, { params: { fromDate, toDate } });
  }

  addEntitlement(entitlement: NewEntitlement): Promise<ApiResponse<Envelope<{ id: number }>>> {
    return this.client.post(API_ROUTES.entitlements, { data: entitlement });
  }
}
