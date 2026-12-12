import { API_ROUTES } from '../../src/constants/test-constants';
import { expect, test } from '../../src/fixtures/test-fixtures';

test.describe('API without a session', () => {
  const protectedRoutes = [
    API_ROUTES.employees,
    API_ROUTES.users,
    API_ROUTES.leaveRequests,
    API_ROUTES.directory,
  ];

  for (const route of protectedRoutes) {
    test(`refuses GET ${route}`, async ({ anonymousClient }) => {
      const response = await anonymousClient.get<{ error: { message: string } }>(route);

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Session expired');
    });
  }
});
