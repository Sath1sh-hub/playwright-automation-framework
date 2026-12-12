import { ApiClient } from '../api/ApiClient';
import type { UserApi } from '../api/UserApi';
import type { AuthSession, Credentials, NewUser, User } from '../types/user.types';

export class UserService {
  constructor(
    private readonly client: ApiClient,
    private readonly userApi: UserApi,
  ) {}

  /** Logs in and authorises every later request made through the shared client. */
  async signIn(credentials: Credentials): Promise<AuthSession> {
    const session = ApiClient.ensureOk(await this.userApi.login(credentials));
    this.client.setAuthToken(session.accessToken);
    return session;
  }

  async getProfile(): Promise<User> {
    return ApiClient.ensureOk(await this.userApi.getCurrentUser());
  }

  async registerUser(user: NewUser): Promise<User> {
    return ApiClient.ensureOk(await this.userApi.create(user));
  }
}
