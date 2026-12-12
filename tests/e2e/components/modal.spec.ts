import { Modal } from '../../../src/components/Modal';
import { expect, test } from '../../../src/fixtures/test-fixtures';

// SauceDemo has no dialogs, so the reusable Modal component is verified against local markup.
test.describe('Modal component', () => {
  test('reads and dismisses a named dialog', async ({ page }) => {
    await page.setContent(`
      <dialog open aria-label="Delete item">
        <h2>Delete this item?</h2>
        <button onclick="this.closest('dialog').close()">Confirm</button>
      </dialog>`);
    const modal = new Modal(page, 'Delete item');

    await expect(modal.heading).toHaveText('Delete this item?');
    await modal.dismiss('Confirm');

    await expect(modal.root).toBeHidden();
  });
});
