import { UserFactory } from '../../src/factories/UserFactory';
import { expect, test } from '../../src/fixtures/test-fixtures';

// DummyJSON simulates writes: it echoes the result but does not persist it,
// so each test targets a seeded record instead of chaining create -> read.
const SEEDED_USER_ID = 1;

test.describe('Users API', () => {
  test('GET returns a page of users', async ({ userApi }) => {
    const response = await userApi.list(5, 10);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toMatchObject({ limit: 5, skip: 10 });
    expect(response.body.users).toHaveLength(5);
  });

  test('GET returns a single user', async ({ userApi }) => {
    const response = await userApi.getById(SEEDED_USER_ID);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: SEEDED_USER_ID, email: expect.any(String) });
  });

  test('GET returns 404 for a missing user', async ({ userApi }) => {
    const response = await userApi.getById(999_999);

    expect(response.status).toBe(404);
    expect(response.ok).toBe(false);
  });

  test('POST creates a user', async ({ userService }) => {
    const user = UserFactory.build();

    const created = await userService.registerUser(user);

    expect(created).toMatchObject({ firstName: user.firstName, email: user.email });
    expect(created.id).toBeGreaterThan(0);
  });

  test('PUT replaces a user', async ({ userApi }) => {
    const replacement = UserFactory.build();

    const response = await userApi.replace(SEEDED_USER_ID, replacement);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: SEEDED_USER_ID,
      firstName: replacement.firstName,
      lastName: replacement.lastName,
    });
  });

  test('PATCH updates part of a user', async ({ userApi }) => {
    const response = await userApi.update(SEEDED_USER_ID, { lastName: 'Updated' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: SEEDED_USER_ID, lastName: 'Updated' });
  });

  test('DELETE removes a user', async ({ userApi }) => {
    const response = await userApi.delete(SEEDED_USER_ID);

    expect(response.status).toBe(200);
    expect(response.body.isDeleted).toBe(true);
  });
});
