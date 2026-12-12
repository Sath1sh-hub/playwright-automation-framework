import users from '../../test-data/users.json';
import { environment } from '../../config/environment';
import type { Credentials } from '../types/user.types';

export interface InvalidLoginCase extends Credentials {
  title: string;
  expectedError: string;
}

export const TestData = {
  /** Invalid-login scenarios; rows without a password use the configured valid one. */
  invalidLogins(): InvalidLoginCase[] {
    return users.invalidLogins.map((row) => ({
      title: row.title,
      username: row.username,
      expectedError: row.expectedError,
      password: row.password ?? environment.uiCredentials.password,
    }));
  },
};
