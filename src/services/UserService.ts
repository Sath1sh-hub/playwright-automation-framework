import { ApiClient } from '../api/ApiClient';
import type { UserApi } from '../api/UserApi';
import { UserFactory } from '../factories/UserFactory';
import type { SystemAccount, SystemUser } from '../types/user.types';

/** Creates test system users and removes exactly those. */
export class UserService {
  private readonly owned = new Set<number>();

  constructor(private readonly userApi: UserApi) {}

  async create(empNumber: number, overrides: Partial<SystemAccount> = {}): Promise<SystemAccount> {
    const account = UserFactory.build(overrides);
    const { data } = ApiClient.ensureOk(await this.userApi.create(empNumber, account));
    this.owned.add(data.id);
    return account;
  }

  async findByUsername(username: string): Promise<SystemUser | undefined> {
    const { data } = ApiClient.ensureOk(await this.userApi.list({ username }));
    return data.find((user) => user.userName === username);
  }

  /** Takes ownership of an account the test created through the UI. */
  async adopt(username: string): Promise<SystemUser | undefined> {
    const user = await this.findByUsername(username);
    if (user) this.owned.add(user.id);
    return user;
  }

  async cleanup(): Promise<void> {
    if (this.owned.size === 0) return;
    ApiClient.ensureOk(await this.userApi.delete([...this.owned]));
    this.owned.clear();
  }
}
