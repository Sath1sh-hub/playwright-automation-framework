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

## Evidence, reports and credentials

| Output | Where | When |
| --- | --- | --- |
| Validation screenshots | `test-results/evidence/<project>/<test>/NN-name.png` | at the checks a test makes, via the `evidence` fixture |
| End-of-test screenshots | `test-results/artifacts/` | every browser test |
| Videos | `test-results/artifacts/` | every browser test, including second sign-ins (`newSession`) |
| Traces | `test-results/artifacts/` | failed tests only |
| HTML report, JUnit XML | `playwright-report/`, `test-results/junit.xml` | every run |
| Run log | `test-results/logs/test-run.log` | CI only |

API tests use no browser, so they have no screenshots or video.

> **Local output contains passwords.** Traces, error snapshots and report code snippets are not
> redacted on your machine. Do not share them when using real accounts.

### What becomes public

The repository is public, so CI artifacts are treated as public too.

| | Uploaded from CI | Why |
| --- | --- | --- |
| HTML report page | yes, if it passes the secret checks | text only; also published to GitHub Pages |
| JUnit XML, run log, error details | yes, redacted | text can be searched |
| Screenshots, videos | **no** | no check can tell what a picture shows, and the demo is shared |
| Traces, report attachments | **no** | they hold screen images, page content and sessions |

`.github/scripts/sanitize-artifacts.js` copies the allowed files to `public-artifacts/`, leaving
the originals untouched, and lists what it kept back in `SUMMARY.md`. If it fails, nothing is
uploaded. `npm run test:security` checks these rules with made-up secrets.

**Screenshots, videos and traces exist only where the tests ran.** Those made in CI are discarded
with the runner, so run the tests locally to get them. They can show other demo users' data: check
them before sharing. The login page's printed credentials are hidden in every browser test except
the visual one, whose baseline includes them. The same tests blur the signed-in person, dashboard
posts, and list rows that are not the framework's own test records.

Redaction recognises known kinds of secret. Text such as an assertion message can still quote
names or other data from the shared demo.

Passwords must be typed with `fillSecret`: `locator.fill` records the value in the report.

## Evidence gallery

GitHub Pages also serves `gallery.html`: the latest run's results, plus screenshots and videos that
**a person has approved**. Media made by CI is never published, because no check can prove what a
picture shows. To publish or replace media:

1. `npm test`
2. `npm run gallery:review` copies the Chromium validation screenshots and videos to
   `gallery-review/` (not committed).
3. Open `gallery-review/review.html`, look at each file, tick what may be public, and run the
   command it shows.
4. Commit `gallery/`.

The approved set is exactly what the last `approve` command named; `approve --add <id>` adds to it
and `approve --none` withdraws all. `node .github/scripts/gallery.js poster <video id>` cuts a still
from an approved video for its card. Visual, API, smoke and component checks show results only.
CI publishes a file only if its SHA-256 matches the list. Withdrawing stops publication but **does
not remove the file from Git history**.

## Docker

```bash
docker build -t playwright-framework .
docker run --rm --ipc=host --env-file .env playwright-framework
```

## GitHub Actions

`.github/workflows/playwright.yml` runs on pushes and pull requests to `main`, or manually.
It checks secrets, type-checks, runs the safety tests and the tests in the Playwright container, and
keeps the sanitized `playwright-public` artifact for 7 days. On `main` it also
publishes the report page, without any attachments, to GitHub Pages.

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
