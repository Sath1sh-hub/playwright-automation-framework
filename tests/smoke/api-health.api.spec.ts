import { expect, test } from '../../src/fixtures/test-fixtures';

test('@smoke the users API responds', async ({ userApi }) => {
  const response = await userApi.list(1);

  expect(response.status).toBe(200);
  expect(response.body.users).toHaveLength(1);
});
