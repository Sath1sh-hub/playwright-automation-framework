import { API_ROUTES } from '../../src/constants/test-constants';
import { expect, test } from '../../src/fixtures/test-fixtures';

test('@smoke the API is reachable and protected', async ({ anonymousClient }) => {
  const response = await anonymousClient.get(API_ROUTES.myself);

  expect(response.status).toBe(401);
});
