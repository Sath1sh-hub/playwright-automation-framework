# Playwright Automation Framework

UI, API and visual test automation with Playwright Test and TypeScript (strict mode).
The demo targets are [SauceDemo](https://www.saucedemo.com/) for UI and [DummyJSON](https://dummyjson.com/) for API.

## Installation

Requires Node.js 22 or newer (developed on Node 24).

```bash
npm ci
npx playwright install        # on Linux: npx playwright install --with-deps
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

`.env.example` holds the public demo accounts published by both sites. `.env` is git-ignored.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Every test in all projects |
| `npm run test:smoke` | `tests/smoke` only |
| `npm run test:api` | API project only (no browser) |
| `npm run test:ui` | Playwright UI mode |
| `npm run test:headed` | Visible browsers |
| `npm run test:debug` | Playwright Inspector |
| `npm run test:staging` | Every test with `TEST_ENV=staging` |
| `npm run test:update-snapshots` | Re-record visual baselines for this OS |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` |

Extra Playwright arguments go after `--`, for example `npm test -- --project=chromium -g "cart"`.

## Architecture

```
tests  ->  fixtures  ->  pages / components        (UI)
                     ->  services -> api -> ApiClient  (API)
factories, test-data, constants, types, utils: shared by all layers
config: environment and browser projects
```

- Tests describe behaviour and hold the assertions. They get every object from `src/fixtures/test-fixtures.ts`.
- Selectors and page actions live only in `src/pages` and `src/components`.
- `src/api` maps one method to one endpoint and returns the status and body, including errors.
- `src/services` adds business rules on top (sign in and keep the token, validate an order) and throws on failure.
- The framework code is generic; demo-specific data sits in `constants`, `test-data` and the page objects.

## Folders

| Path | Contents |
| --- | --- |
| `config/` | `environment.ts` (env variables, URLs, credentials), `browser.config.ts` (chromium, firefox, webkit, api) |
| `src/pages/` | `BasePage`, `LoginPage`, `DashboardPage` (product inventory), `CartPage`, `CheckoutPage` |
| `src/components/` | `Header`, `Sidebar`, `Modal` |
| `src/api/` | `ApiClient` (GET/POST/PUT/PATCH/DELETE, headers, bearer token), `UserApi`, `OrderApi` |
| `src/services/` | `UserService`, `OrderService` |
| `src/fixtures/` | Extended `test` object with page, API and service fixtures |
| `src/factories/` | Random but typed users, orders and checkout customers |
| `src/helpers/` | `AuthHelper`: logs in once per worker and reuses the session |
| `src/utils/`, `src/constants/`, `src/types/` | Logger, waits, price parsing, test data access, routes, interfaces |
| `test-data/` | Data-driven invalid-login cases |
| `tests/` | `e2e/` (authentication, checkout, orders, components), `api/`, `visual/`, `smoke/` |
| `scripts/` | Global setup and teardown |
| `playwright/.auth/` | Saved sessions; emptied after each run |

## Writing tests

```ts
import { expect, test } from '../../src/fixtures/test-fixtures';

test.use({ authenticated: true }); // start logged in

test('shows the inventory', async ({ dashboardPage }) => {
  await dashboardPage.goto();
  await expect(dashboardPage.header.title).toHaveText('Products');
});
```

- File names ending `.api.spec.ts`, or anything under `tests/api/`, run in the `api` project.
- New page: extend `BasePage`, set `path` and `readyLocator`, then register a fixture.
- `getByTestId` reads SauceDemo's `data-test` attribute.

## Environments and configuration

`TEST_ENV` is `qa` (default), `staging` or `production`. Values are taken from, in order:
shell/CI variables, `.env.<environment>`, `.env`. A prefixed name such as `STAGING_BASE_URL`
beats `BASE_URL`.

| Variable | Purpose |
| --- | --- |
| `SAUCE_USERNAME`, `SAUCE_PASSWORD` | UI login |
| `API_USERNAME`, `API_PASSWORD` | API login |
| `BASE_URL`, `API_BASE_URL` | Override the targets |
| `WORKERS`, `RETRIES` | Default: 4 workers and 0 retries locally, 2 and 2 in CI |
| `LOG_LEVEL` | `debug`, `info`, `warn` (default), `error` |

## Reporting

- HTML report in `playwright-report/`, JUnit XML in `test-results/junit.xml`.
- Screenshot on failure, video kept on failure, trace recorded on the first retry.
  Locally retries are 0, so use `RETRIES=1` to get a trace.

## Visual tests

Chromium only, with one baseline per OS (`win32` and `linux` are committed). macOS users must
record their own with `npm run test:update-snapshots`. To refresh the Linux ones:

```bash
docker build -t playwright-framework .
docker run --rm --ipc=host --env-file .env -v "$PWD/tests/visual:/app/tests/visual" playwright-framework npm run test:update-snapshots
```

## Docker

```bash
docker build -t playwright-framework .
docker run --rm --ipc=host --env-file .env playwright-framework
```

To keep the report, add `-v "$PWD/playwright-report:/app/playwright-report"`.
When upgrading `@playwright/test`, change the image tag in `Dockerfile` and in the workflow too.

## CI/CD

`.github/workflows/playwright.yml` runs on pushes and pull requests to `main`, and manually with an
environment choice. It checks the secrets, type-checks, installs browsers, runs all tests and keeps the report and
artifacts for 14 days.

Before the first run add these repository secrets: `SAUCE_USERNAME`, `SAUCE_PASSWORD`,
`API_USERNAME`, `API_PASSWORD`. Pull requests from forks do not receive secrets, so the
workflow stops at the first step and runs no tests.

> **Warning: reports contain credentials.** Traces and the HTML report record typed passwords,
> request bodies and bearer tokens, and on a public repository other GitHub users can download
> the uploaded artifacts. That is harmless with the public demo accounts. Before using real
> accounts, remove both upload steps from the workflow and do not share local reports.

## Known limitations

- QA, staging and production all point at the same public sites until you override the URLs.
- DummyJSON simulates writes: create, update and delete are not persisted.
- SauceDemo has no dialogs or order history. `Modal` is tested against local markup, order tests
  cover the order summary and completion, and order history is tested through the API.
- The tests depend on two public sites being reachable and unchanged.
