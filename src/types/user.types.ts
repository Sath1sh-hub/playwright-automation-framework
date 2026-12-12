export interface Credentials {
  username: string;
  password: string;
}

export interface NewUser {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  age: number;
}

export interface User extends NewUser {
  id: number;
}

export interface UserList {
  users: User[];
  total: number;
  skip: number;
  limit: number;
}

export interface DeletedUser extends User {
  isDeleted: boolean;
  deletedOn: string;
}

export interface AuthSession {
  id: number;
  username: string;
  accessToken: string;
  refreshToken: string;
}
