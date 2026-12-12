import { environment } from '../../config/environment';
import { expect, test } from '../../src/fixtures/test-fixtures';

test.describe('Authentication API', () => {
  test('signs in and reads the profile with the bearer token', async ({ userService }) => {
    const session = await userService.signIn(environment.apiCredentials);

    const profile = await userService.getProfile();

    expect(session.accessToken).toBeTruthy();
    expect(profile.username).toBe(environment.apiCredentials.username);
  });

  test('rejects a wrong password', async ({ userApi }) => {
    const response = await userApi.login({
      username: environment.apiCredentials.username,
      password: 'not-the-password',
    });

    expect(response.status).toBe(400);
  });

  test('rejects a protected request without a token', async ({ userApi }) => {
    const response = await userApi.getCurrentUser();

    expect(response.status).toBe(401);
  });
});
