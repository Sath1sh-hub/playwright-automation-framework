import { randomInt, randomUUID } from 'node:crypto';
import type { NewUser } from '../types/user.types';

const FIRST_NAMES = ['Ada', 'Grace', 'Alan', 'Katherine', 'Linus', 'Margaret'] as const;
const LAST_NAMES = ['Lovelace', 'Hopper', 'Turing', 'Johnson', 'Hamilton', 'Liskov'] as const;

function pickRandom<T>(values: readonly [T, ...T[]]): T {
  return values[randomInt(values.length)] ?? values[0];
}

export const UserFactory = {
  build(overrides: Partial<NewUser> = {}): NewUser {
    const firstName = overrides.firstName ?? pickRandom(FIRST_NAMES);
    const lastName = overrides.lastName ?? pickRandom(LAST_NAMES);
    const username = `${firstName}.${lastName}.${randomUUID().slice(0, 8)}`.toLowerCase();

    return {
      firstName,
      lastName,
      username,
      email: `${username}@example.com`,
      age: randomInt(18, 66),
      ...overrides,
    };
  },

  buildMany(count: number, overrides: Partial<NewUser> = {}): NewUser[] {
    return Array.from({ length: count }, () => UserFactory.build(overrides));
  },
};
