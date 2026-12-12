import { ApiClient } from '../api/ApiClient';
import type { EmployeeApi } from '../api/EmployeeApi';
import { EmployeeFactory } from '../factories/EmployeeFactory';
import type { Employee, NewEmployee } from '../types/employee.types';

/** Creates test employees and removes exactly those, never anyone else's records. */
export class EmployeeService {
  private readonly owned = new Set<number>();

  constructor(private readonly employeeApi: EmployeeApi) {}

  async create(overrides: Partial<NewEmployee> = {}): Promise<Employee> {
    const data = EmployeeFactory.build(overrides);
    const { data: employee } = ApiClient.ensureOk(await this.employeeApi.create(data));
    this.owned.add(employee.empNumber);
    return employee;
  }

  async findByEmployeeId(employeeId: string): Promise<Employee | undefined> {
    const { data } = ApiClient.ensureOk(await this.employeeApi.list({ employeeId }));
    return data.find((employee) => employee.employeeId === employeeId);
  }

  /** Takes ownership of a record the test created through the UI, so cleanup removes it. */
  async adopt(data: NewEmployee): Promise<Employee | undefined> {
    const employee = await this.findByEmployeeId(data.employeeId);
    if (employee && employee.lastName === data.lastName) {
      this.owned.add(employee.empNumber);
    }
    return employee;
  }

  /** For records the test has already deleted itself. */
  release(empNumber: number): void {
    this.owned.delete(empNumber);
  }

  async cleanup(): Promise<void> {
    if (this.owned.size === 0) return;
    ApiClient.ensureOk(await this.employeeApi.delete([...this.owned]));
    this.owned.clear();
  }
}
