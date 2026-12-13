import type { BrowserContext } from '@playwright/test';

/** The box on the public demo's login page that prints a user name and password. */
export const DEMO_CREDENTIALS = '.orangehrm-demo-credentials';

/** Records made by this framework's factories: "Qa1a2b3c4d" surnames and "qa.1a2b3c4d" users. */
const OWN_RECORD = 'qa\\.?[0-9a-f]{8}';

/** Lists on the shared demo, where other people's records appear next to the test's own. */
const LISTED_RECORDS = [
  '.oxd-table-card',
  '.orangehrm-directory-card',
  '.oxd-autocomplete-option',
];

/** Always someone's personal content: the signed-in person, and dashboard posts and reminders. */
const PERSONAL_AREAS = ['.oxd-userdropdown', '.orangehrm-dashboard-widget-body'];

/**
 * Keeps the demo's printed credentials and other people's records out of videos and screenshots.
 * Elements are only hidden or blurred, so they can still be clicked and asserted on. Listed records
 * start blurred and are cleared only if they belong to this framework, so nothing shows while the
 * page is still being checked. This reduces what a recording shows; it does not prove it is safe.
 *
 * Call before the context opens a page. A constructed stylesheet is used because the page's content
 * security policy does not apply to it.
 */
export async function protectRecordings(context: BrowserContext): Promise<void> {
  await context.addInitScript(
    ({ credentials, records, personal, own }) => {
      const blurred = [...personal, ...records.map((record) => `${record}:not([data-own-record])`)];
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        `${credentials} { visibility: hidden !important; }` +
          `${blurred.join(',')} { filter: blur(8px) !important; }`,
      );
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

      const pattern = new RegExp(own, 'i');
      new MutationObserver(() => {
        // Checked on every change: the application reuses elements for different records.
        for (const element of document.querySelectorAll(records.join(','))) {
          element.toggleAttribute('data-own-record', pattern.test(element.textContent ?? ''));
        }
      }).observe(document, { childList: true, subtree: true, characterData: true });
    },
    {
      credentials: DEMO_CREDENTIALS,
      records: LISTED_RECORDS,
      personal: PERSONAL_AREAS,
      own: OWN_RECORD,
    },
  );
}
