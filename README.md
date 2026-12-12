# OrangeHRM Automation Framework

UI, API and visual test automation for an HR application, built with Playwright Test and
TypeScript (strict mode). The application under test is the public
[OrangeHRM Open Source demo](https://opensource-demo.orangehrmlive.com/web/index.php/auth/login)
(OrangeHRM OS 5.9.1 when this framework was written).

## Installation

Requires Node.js 22 or newer.

```bash
npm ci
npx playwright install        # on Linux: npx playwright install --with-deps
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

`.env.example` holds the public credentials the demo shows on its login page. `.env` is git-ignored.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Every test in all projects |
| `npm run test:smoke` | Availability, sign-in and API protection |
| `npm run test:api` | API project |
| `npm run test:ui` / `test:headed` / `test:debug` | UI mode, visible browsers, Inspector |
| `npm run test:staging` | Every test with `TEST_ENV=staging` |
| `npm run test:update-snapshots` | Re-record visual baselines for this OS |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` |

Extra Playwright arguments go after `--`, for example `npm test -- --project=chromium -g "leave"`.

## Architecture

```
tests -> fixtures -> pages / components                 (UI)
                  -> services -> api -> ApiClient       (setup, cleanup, API tests)
```

| Path | Contents |
| --- | --- |
| `config/` | Environment variables and browser projects |
| `src/pages/` | `BasePage`, `LoginPage`, `DashboardPage`, `PIMPage`, `EmployeeDetailsPage`, `AdminPage`, `LeavePage`, `DirectoryPage` |
| `src/components/` | `Header`, `Sidebar`, `Modal`, `Form` (finds fields by visible label) |
| `src/api/` | `ApiClient`, `EmployeeApi`, `UserApi`, `LeaveApi` |
| `src/services/` | `EmployeeService`, `UserService`, `LeaveService`: create test data and remove it |
| `src/fixtures/` | Pages, API classes, services, a ready-made `employee` and a signed-in `essUser` |
| `src/factories/` | Unique employees and accounts with generated passwords |
| `src/helpers/`, `src/utils/`, `src/constants/`, `src/types/` | Sessions, logging, dates, routes, interfaces |
| `tests/` | `e2e/`, `api/`, `smoke/`, `visual/` |

## Test scenarios

**74 tests:** Chromium 32, Firefox 17, WebKit 17, API 8. Firefox and WebKit exclude API, visual
and record-changing tests. `ALL_BROWSERS=1` adds the record-changing browser tests, bringing the
total to 102.

| Area | Scenarios |
| --- | --- |
| Authentication | Valid and invalid sign-in, empty fields, password-reset link, redirect when signed out, saved session, logout |
| Employees (PIM) | Create and verify, search by ID and name, edit and reload, delete with confirmation, duplicate ID, required fields |
| Administration | Create ESS user and verify role, duplicate username, required fields, ESS cannot reach admin menu or API, disabled account |
| Leave | Administrator assigns leave; employee applies, administrator approves or rejects; required fields |
| Directory | Find a new employee |
| API | 401 without a session; list, create, read, delete employees; over-long employee ID |
| Visual | Login form layout |

The API is the one OrangeHRM's own web client calls (`/web/index.php/api/v2`). It is not a
published integration API, so an upgrade can change it. It uses the session cookie from a UI sign-in.

## Test data and the shared demo

- Every test creates its own uniquely named records, so no test depends on another or on seeded data.
- Services delete only what they created, after the test, whether it passed or failed.
- A run that is killed part-way can leave records behind; their last names start with `Qa`.
- Spec files that change data run their tests one at a time within a worker, and are tagged
  `@mutating`. In the browser projects, those run in Chromium only unless `ALL_BROWSERS=1`.

## Configuration

`TEST_ENV` is `qa` (default), `staging` or `production`. Values come from shell/CI variables,
then `.env.<environment>`, then `.env`. A prefixed name such as `STAGING_BASE_URL` wins over `BASE_URL`.

| Variable | Purpose |
| --- | --- |
| `ORANGEHRM_USERNAME`, `ORANGEHRM_PASSWORD` | Administrator sign-in |
| `BASE_URL` | Application URL, ending in `/web/index.php/` |
| `WORKERS`, `RETRIES` | Default 2 workers; retries 0 locally, 2 in CI |
| `ALL_BROWSERS` | Run `@mutating` tests in Firefox and WebKit too |
| `LOG_LEVEL` | `debug`, `info`, `warn` (default), `error` |

## Reporting and credentials

HTML report in `playwright-report/`, JUnit XML in `test-results/junit.xml`, screenshot and video
on failure, and locally a trace on the first retry (`RETRIES=1`).

> **Local reports can contain passwords.** Failure snapshots (`error-context.md`, also attached to
> the HTML report) show what is typed in password boxes, and traces record request bodies and
> session cookies. Do not share them when using real accounts.

In CI, traces are off and every `*.md` snapshot is deleted before upload. Passwords are typed with
`fillSecret`, so they do not appear in report step titles. Screenshots and videos show masked
password boxes, but can show data visible on screen.

## Docker

```bash
docker build -t playwright-framework .
docker run --rm --ipc=host --env-file .env playwright-framework
```

## GitHub Actions

`.github/workflows/playwright.yml` runs on pushes and pull requests to `main`, or manually.
It checks secrets, type-checks, runs the tests in the Playwright container, removes page
snapshots and keeps the report for 14 days.

Add two repository secrets: `ORANGEHRM_USERNAME` and `ORANGEHRM_PASSWORD`. Pull requests from
forks receive no secrets and stop at the first step.

## Known limitations

- The demo is public and shared. Other people change its data, branding, language, date format and
  password at any time, and it can be slow or reset. Any of these can fail a run.
- Selectors rely on OrangeHRM's CSS classes and visible English text: it has no test IDs.
- Leave tests need a configured leave type and a leave period that covers today. Working days
  are assumed to be Monday to Friday, minus holidays.
- QA, staging and production point to the same demo until you override the URLs.
- Visual baselines exist for Windows and Linux (Chromium), not macOS.
- Recruitment, Time, Performance, Claim, Buzz and Maintenance have no tests.
