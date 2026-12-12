import { randomBytes, randomInt } from 'node:crypto';
import type { NewEmployee } from '../types/employee.types';

const FIRST_NAMES = ['Ada', 'Grace', 'Alan', 'Katherine', 'Linus', 'Margaret'] as const;

export const EmployeeFactory = {
  /** The random suffix makes the record unique and marks it as test data. */
  build(overrides: Partial<NewEmployee> = {}): NewEmployee {
    const suffix = randomBytes(4).toString('hex');
    return {
      firstName: FIRST_NAMES[randomInt(FIRST_NAMES.length)] ?? FIRST_NAMES[0],
      lastName: `Qa${suffix}`,
      employeeId: `Q${suffix}`,
      ...overrides,
    };
  },
};
