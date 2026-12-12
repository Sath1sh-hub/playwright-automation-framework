import { API_ROUTES } from '../constants/test-constants';
import type { Envelope } from '../types/api.types';
import type { Employee, NewEmployee } from '../types/employee.types';
import type { ApiClient, ApiResponse } from './ApiClient';

export class EmployeeApi {
  constructor(private readonly client: ApiClient) {}

  list(params: Record<string, string | number> = {}): Promise<ApiResponse<Envelope<Employee[]>>> {
    return this.client.get(API_ROUTES.employees, { params });
  }

  get(empNumber: number): Promise<ApiResponse<Envelope<Employee>>> {
    return this.client.get(`${API_ROUTES.employees}/${empNumber}`);
  }

  create(employee: NewEmployee): Promise<ApiResponse<Envelope<Employee>>> {
    return this.client.post(API_ROUTES.employees, { data: { middleName: '', ...employee } });
  }

  delete(empNumbers: number[]): Promise<ApiResponse<Envelope<string[]>>> {
    return this.client.delete(API_ROUTES.employees, { data: { ids: empNumbers } });
  }
}
