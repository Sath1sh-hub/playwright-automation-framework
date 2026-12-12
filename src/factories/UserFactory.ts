import { randomBytes } from 'node:crypto';
import type { SystemAccount } from '../types/user.types';

export const UserFactory = {
  /** A throwaway account with a password generated for this run only. */
  build(overrides: Partial<SystemAccount> = {}): SystemAccount {
    return {
      username: `qa.${randomBytes(4).toString('hex')}`,
      password: `Aa1!${randomBytes(9).toString('base64url')}`,
      role: 'ESS',
      enabled: true,
      ...overrides,
    };
  },
};
