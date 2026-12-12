import type { Locator, Page } from '@playwright/test';

/**
 * Waits that Playwright's auto-waiting does not cover. Prefer locator actions
 * and web-first assertions; never add fixed sleeps.
 */
export const WaitUtils = {
  /** Resolves once every image on the page has finished loading. */
  async forImages(page: Page): Promise<void> {
    await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete));
  },

  /** Resolves once CSS animations and transitions on the element and its children end. */
  async forAnimations(locator: Locator): Promise<void> {
    await locator.evaluate(async (element) => {
      const animations = element.getAnimations({ subtree: true });
      await Promise.all(animations.map((animation) => animation.finished));
    });
  },
};
