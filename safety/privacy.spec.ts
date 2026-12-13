// What browser sessions may show in recordings, checked against a local stand-in for the
// application. Nothing here signs in anywhere. Run with: npm run test:privacy
import { rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { expect, test } from '../src/fixtures/test-fixtures';
import { AuthHelper } from '../src/helpers/AuthHelper';

/** Someone else's data, which must be blurred. */
const PRIVATE = [
  '.oxd-userdropdown',
  '.orangehrm-dashboard-widget-body',
  '#other-row',
  '#other-card',
  '#other-option',
  '#late-row',
];
/** The framework's own records and the page itself, which must stay readable. */
const READABLE = ['#own-row', '#own-card', '#own-option', '.oxd-topbar-header-title'];

const PHOTO =
  'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="black"/><circle cx="20" cy="20" r="12" fill="white"/></svg>';

const LOGIN = `<p class="orangehrm-demo-credentials">printed credentials</p>
<input placeholder="Username"><input placeholder="Password" type="password">
<button onclick="location.href='../dashboard/index?hint=' +
  getComputedStyle(document.querySelector('.orangehrm-demo-credentials')).visibility">Login</button>`;

const DASHBOARD = `<style>body{font:24px sans-serif}div{margin:8px}</style>
<h6 class="oxd-topbar-header-title">Dashboard</h6>
<div class="oxd-userdropdown"><img alt="" src='${PHOTO}'><span>Real Person</span></div>
<div class="orangehrm-dashboard-widget-body"><img alt="" src='${PHOTO}'>Someone posted a message</div>
<div class="oxd-table-card" id="other-row">Somebody Else 0042</div>
<div class="oxd-table-card" id="own-row">Ada Qa1a2b3c4d</div>
<div class="orangehrm-directory-card" id="other-card">Another Colleague</div>
<div class="orangehrm-directory-card" id="own-card">Grace Qa5e6f7a8b</div>
<div class="oxd-autocomplete-option" id="other-option">Third Stranger</div>
<div class="oxd-autocomplete-option" id="own-option">qa.9c0d1e2f</div>
<script>setTimeout(() => document.body.insertAdjacentHTML('beforeend',
  '<div class="oxd-table-card" id="late-row">Loaded Later</div>'), 50)</script>`;

let server: Server;
let baseURL: string;
let hintOnLogin: string | null = null;

test.beforeAll(async () => {
  server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const dashboard = url.pathname.endsWith('dashboard/index');
    if (dashboard) hintOnLogin = url.searchParams.get('hint') ?? hintOnLogin;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.end(`<!doctype html><body>${dashboard ? DASHBOARD : LOGIN}</body>`);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
});

test.afterAll(() => {
  server.close();
});

async function expectProtected(page: Page): Promise<void> {
  await page.locator('#late-row').waitFor();
  const filterOf = (selector: string) =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).filter);
  for (const selector of PRIVATE) {
    await expect.poll(() => filterOf(selector), { message: selector }).toContain('blur');
  }
  for (const selector of READABLE) {
    await expect.poll(() => filterOf(selector), { message: selector }).toBe('none');
  }
}

/** The same browser, but each context is inspected just before it closes, as screenshots are. */
function inspectOnClose(browser: Browser, inspect: (page: Page) => Promise<void>): Browser {
  return {
    newContext: async (options?: Parameters<Browser['newContext']>[0]): Promise<BrowserContext> => {
      const context = await browser.newContext(options);
      const close = context.close.bind(context);
      context.close = async () => {
        try {
          for (const page of context.pages()) await inspect(page);
        } finally {
          await close();
        }
      };
      return context;
    },
  } as Browser;
}

test('the background administrator sign-in is protected', async ({ browser }, testInfo) => {
  let inspected = 0;
  const watched = inspectOnClose(browser, async (page) => {
    await expectProtected(page);
    inspected++;
  });
  hintOnLogin = null;

  const file = `privacy-check-${testInfo.project.name}-${testInfo.parallelIndex}.json`;
  const statePath = await new AuthHelper(watched, baseURL).ensureStorageState(file, {
    username: 'dummy-user',
    password: 'dummy-password',
  });
  await rm(statePath, { force: true });

  expect(inspected).toBe(1);
  expect(hintOnLogin).toBe('hidden');
});

test('recorded sessions are protected', async ({ page, newSession }) => {
  for (const session of [page, await newSession()]) {
    await session.goto(`${baseURL}dashboard/index`);
    await expectProtected(session);
    // Long enough for the recording to hold the finished page.
    await session.waitForTimeout(700);
  }
});
