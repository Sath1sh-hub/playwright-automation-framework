import type { BrowserContext } from '@playwright/test';

/** The box on the public demo's login page that prints a user name and password. */
export const DEMO_CREDENTIALS = '.orangehrm-demo-credentials';

/**
 * Keeps that box out of videos and screenshots. It only turns the box invisible, so the layout and
 * the application's behaviour do not change. Call before the context opens a page: the style is
 * then in place before anything is drawn. A constructed stylesheet is used because the page's
 * content security policy does not apply to it.
 */
export async function hideDemoCredentials(context: BrowserContext): Promise<void> {
  await context.addInitScript((selector) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`${selector} { visibility: hidden !important; }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, DEMO_CREDENTIALS);
}
