import users from '../../test-data/users.json';

export interface InvalidLoginCase {
  title: string;
  username: string;
  password: string;
}

export interface EmptyFieldCase extends InvalidLoginCase {
  requiredFields: number;
}

export const TestData = {
  /** Credentials OrangeHRM must reject. None of them are real. */
  invalidLogins(): InvalidLoginCase[] {
    return users.invalidLogins;
  },

  /** Submissions the login form must block before sending. */
  emptyFieldLogins(): EmptyFieldCase[] {
    return users.emptyFieldLogins;
  },
};
