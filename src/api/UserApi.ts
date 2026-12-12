import { API_ROUTES } from '../constants/test-constants';
import type {
  AuthSession,
  Credentials,
  DeletedUser,
  NewUser,
  User,
  UserList,
} from '../types/user.types';
import type { ApiClient, ApiResponse } from './ApiClient';

export class UserApi {
  constructor(private readonly client: ApiClient) {}

  login(credentials: Credentials): Promise<ApiResponse<AuthSession>> {
    return this.client.post(API_ROUTES.login, { data: credentials });
  }

  getCurrentUser(): Promise<ApiResponse<User>> {
    return this.client.get(API_ROUTES.currentUser);
  }

  list(limit = 10, skip = 0): Promise<ApiResponse<UserList>> {
    return this.client.get(API_ROUTES.users, { params: { limit, skip } });
  }

  getById(id: number): Promise<ApiResponse<User>> {
    return this.client.get(`${API_ROUTES.users}/${id}`);
  }

  create(user: NewUser): Promise<ApiResponse<User>> {
    return this.client.post(`${API_ROUTES.users}/add`, { data: user });
  }

  replace(id: number, user: NewUser): Promise<ApiResponse<User>> {
    return this.client.put(`${API_ROUTES.users}/${id}`, { data: user });
  }

  update(id: number, changes: Partial<NewUser>): Promise<ApiResponse<User>> {
    return this.client.patch(`${API_ROUTES.users}/${id}`, { data: changes });
  }

  delete(id: number): Promise<ApiResponse<DeletedUser>> {
    return this.client.delete(`${API_ROUTES.users}/${id}`);
  }
}
