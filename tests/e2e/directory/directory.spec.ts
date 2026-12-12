import { expect, test } from '../../../src/fixtures/test-fixtures';

test.use({ authenticated: true });

test.describe('Directory', { tag: '@mutating' }, () => {
  test('finds a new employee', async ({ directoryPage, employee }) => {
    await directoryPage.goto();

    await directoryPage.search(employee.lastName);

    await expect(directoryPage.cards).toHaveCount(1);
    await expect(directoryPage.cards).toContainText(employee.lastName);
  });
});
