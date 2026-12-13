# OrangeHRM Automation Framework

[![Playwright Tests](https://github.com/Sath1sh-hub/playwright-automation-framework/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Sath1sh-hub/playwright-automation-framework/actions/workflows/playwright.yml)
![TypeScript 5.9 strict](https://img.shields.io/badge/TypeScript-5.9_strict-3178C6?logo=typescript&logoColor=white)
![Playwright 1.66](https://img.shields.io/badge/Playwright-1.66-2EAD33)
![74 tests](https://img.shields.io/badge/tests-74-blue)

End-to-end, API and visual test automation for an HR application, built with Playwright Test and
TypeScript. It covers sign-in, employee, user, leave and directory workflows in Chromium, Firefox
and WebKit, and publishes its results, plus reviewed screenshots and videos, to a public site.

The application under test is the public
[OrangeHRM Open Source demo](https://opensource-demo.orangehrmlive.com/web/index.php/auth/login)
(OrangeHRM OS 5.9.1 when this framework was written).

## See it without cloning

| | |
| --- | --- |
| **[Live evidence gallery](https://sath1sh-hub.github.io/playwright-automation-framework/gallery.html)** | Latest results by browser and area, with screenshots and videos |
| **[HTML test report](https://sath1sh-hub.github.io/playwright-automation-framework/)** | Playwright's report for the latest published run |
| **[GitHub Actions](https://github.com/Sath1sh-hub/playwright-automation-framework/actions)** | Run history |

## Highlights

- **Page Object Model** with reusable components and typed fixtures.
- **API-driven test data:** tests create their own records and remove them afterwards.
- **Cross-browser and API projects** in one suite, with a visual check in Chromium.
- **Evidence:** validation screenshots, a video of every browser test, traces for failures.
- **Safe publishing from a public repository:** CI uploads only checked or redacted text, and media
  reaches the website only after a person has approved that exact file.
- **Runs the same way** locally, in Docker and in GitHub Actions.

## Architecture

```mermaid
flowchart LR
  T[tests] --> F[fixtures]
  F --> P[page objects]
  P --> C[components]
  F --> S[services]
  S --> A[API classes]
  A --> AC[ApiClient]
  F --> E[EvidenceHelper]
  P --> APP[(OrangeHRM)]
  AC --> APP
```

| Layer | Contents and responsibility |
| --- | --- |
| Tests (`tests/`) | Business scenarios and assertions |
| Fixtures (`src/fixtures/`) | Supply page objects, API clients, services, a ready-made `employee`, a separately signed-in `essUser`, extra browser sessions and `evidence` |
| Page objects (`src/pages/`) | One class per screen, all extending `BasePage` |
| Components (`src/components/`) | `Header`, `Sidebar`, `Modal`, and `Form`, which finds fields by their visible label |
| Services (`src/services/`) | Create test data and remove only what they created |
| API (`src/api/`) | `ApiClient` with `EmployeeApi`, `UserApi` and `LeaveApi` on top |
| Factories (`src/factories/`) | Unique employees and accounts with generated passwords |

Page objects: `LoginPage`, `DashboardPage`, `PIMPage`, `EmployeeDetailsPage`, `AdminPage`,
`LeavePage` and `DirectoryPage`.

**Sessions.** Tests that need an administrator opt in with `test.use({ authenticated: true })`.
`AuthHelper` signs in through the UI, saves the session per environment, project and worker, reuses
it while the server still accepts it, and clears saved sessions before and after each run.

**API.** The tests call the API that OrangeHRM's own web client uses (`/web/index.php/api/v2`),
authenticated by the session cookie. It is not a published integration API, so an upgrade can
change it.

## Test coverage

**74 tests in 12 files**, as run by `npm test`:

| Area | Chromium | Firefox | WebKit | API | Total |
| --- | --- | --- | --- | --- | --- |
| Authentication | 12 | 12 | 12 | | 36 |
| Employee management | 6 | 1 | 1 | 3 | 11 |
| User administration | 5 | 1 | 1 | | 7 |
| Leave management | 4 | | | | 4 |
| Directory | 1 | | | | 1 |
| Visual validation | 1 | | | | 1 |
| Smoke | 2 | 2 | 2 | 1 | 7 |
| API security | | | | 4 | 4 |
| Modal component | 1 | 1 | 1 | | 3 |
| **Total** | **32** | **17** | **17** | **8** | **74** |

| Area | What is verified |
| --- | --- |
| Authentication | Valid and invalid sign-in, empty fields, password-reset link, redirect when signed out, saved session, logout |
| Employee management | Create and verify, search by ID and name, edit and reload, delete with confirmation, duplicate ID, required fields; create, read, delete and ID validation through the API |
| User administration | Create a self-service (ESS) user and verify its role, duplicate username, required fields, ESS cannot reach admin menus or API, disabled account |
| Leave management | Administrator assigns leave; an employee applies and the administrator approves or rejects; required fields |
| Directory | Find a newly created employee |
| Visual validation | Login form layout against a stored baseline image |
| Smoke | Login page is available, an administrator signs in and sees the main module menus, the API is reachable and protected |
| API security | Protected endpoints answer 401 without a session |

Firefox and WebKit skip the API and visual tests, and the workflows that change records (tagged
`@mutating`), to limit churn on the shared demo. `ALL_BROWSERS=1` includes those workflows too,
for 102 tests.

## Getting started

Requires Node.js 22 or newer.

```bash
git clone https://github.com/Sath1sh-hub/playwright-automation-framework.git
cd playwright-automation-framework
npm ci
npx playwright install        # on Linux: npx playwright install --with-deps
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
npm test
```

`.env.example` is set up for the public demo. `.env` files are git-ignored.

### Commands

| Command | What it does |
| --- | --- |
| `npm test` | Every test in all projects |
| `npm run test:smoke` | The smoke tests |
| `npm run test:api` | The API project |
| `npm run test:ui` | Playwright UI mode |
| `npm run test:headed` | Visible browsers |
| `npm run test:debug` | Playwright Inspector |
| `npm run test:staging` | Every test with `TEST_ENV=staging` |
| `npm run test:update-snapshots` | Re-record visual baselines for this operating system |
| `npm run test:security` | Tests for the publishing safeguards (made-up data, no sign-in) |
| `npm run test:privacy` | Tests for what recordings may show (local stand-in page, no sign-in) |
| `npm run typecheck` | TypeScript strict check |
| `npm run report` | Open the last HTML report |
| `npm run gallery:review` | Prepare screenshots and videos for approval |

Extra Playwright arguments go after `--`:

```bash
npm test -- --project=chromium -g "leave"
```

## Configuration

`TEST_ENV` is `qa` (default), `staging` or `production`. Values come from shell or CI variables
first, then `.env.<environment>`, then `.env`. A prefixed name such as `STAGING_BASE_URL` wins over
`BASE_URL`. All three environments point to the public demo until you override the URL.

| Variable | Purpose |
| --- | --- |
| `ORANGEHRM_USERNAME`, `ORANGEHRM_PASSWORD` | Administrator sign-in |
| `BASE_URL` | Application URL, ending in `/web/index.php/` |
| `WORKERS` | Parallel workers, default 2 |
| `RETRIES` | Default 0 locally and 2 in CI |
| `ALL_BROWSERS` | Run `@mutating` tests in Firefox and WebKit too |
| `LOG_LEVEL` | `debug`, `info`, `warn` (default) or `error` |

## Docker

The image is based on the Playwright image that matches the project's Playwright version, and runs
`npm test` with `CI=true`. Pass credentials at run time, never at build time.

```bash
docker build -t playwright-framework .
docker run --rm --ipc=host --env-file .env playwright-framework
```

To keep the results, name the container instead of removing it, then copy them out:

```bash
docker run --name pw-run --ipc=host --env-file .env playwright-framework
docker cp pw-run:/app/playwright-report/. ./playwright-report
docker cp pw-run:/app/test-results/. ./test-results
docker rm pw-run
```

The copied files replace local results that have the same names.

## Continuous integration

[`playwright.yml`](.github/workflows/playwright.yml) runs on pushes and pull requests to `main`, and
manually with a choice of environment. It runs in the same Playwright container:

1. Check secrets, install, type-check and run the safety tests.
2. Check the recording privacy filters, then run the suite, redacting the job log as it is written.
3. Copy only approved kinds of output to `public-artifacts/` and upload it for 7 days.
4. On `main`, build the report page and evidence gallery and deploy them to GitHub Pages. An older
   run cannot overwrite a newer one.

### Repository secrets

Add these under **Settings → Secrets and variables → Actions**:

| Secret | Purpose |
| --- | --- |
| `ORANGEHRM_USERNAME` | Administrator user name |
| `ORANGEHRM_PASSWORD` | Administrator password |

Pull requests from forks receive no secrets and stop at the first step. To publish the site from a
fork or copy, also set **Settings → Pages → Source** to **GitHub Actions**.

## Reports and evidence

| Output | Where | When |
| --- | --- | --- |
| Validation screenshots | `test-results/evidence/<project>/<test>/` | At chosen checks, through the `evidence` fixture |
| End-of-test screenshots | `test-results/artifacts/` | Every browser test |
| Videos | `test-results/artifacts/` | Every browser test, including second sign-ins |
| Traces | `test-results/artifacts/` | Failed tests |
| HTML report | `playwright-report/` | Every run |
| JUnit XML | `test-results/junit.xml` | Every run |
| Run log | `test-results/logs/test-run.log` | CI only |

API tests use no browser, so they produce no screenshots or video.

## Evidence gallery and manual approval

The [gallery](https://sath1sh-hub.github.io/playwright-automation-framework/gallery.html) shows the
results of the CI run that published it. Its screenshots and videos are **not** from that run: they
were recorded locally and approved one by one, because no automated check can tell what a picture
shows and the demo is shared.

1. `npm test`
2. `npm run gallery:review` copies the Chromium validation screenshots and videos of passing tests
   to `gallery-review/`, which is git-ignored.
3. Open `gallery-review/review.html`, look at each file, tick what may be public and run the command
   the page shows.
4. Commit `gallery/`.

| Command | Effect |
| --- | --- |
| `node .github/scripts/gallery.js approve <id>...` | The approved set becomes exactly these files |
| `node .github/scripts/gallery.js approve --add <id>...` | Add to the approved set |
| `node .github/scripts/gallery.js approve --none` | Withdraw everything |
| `node .github/scripts/gallery.js poster <video id>` | Cut a still picture from an approved video |

CI publishes a file only if its SHA-256 matches `gallery/approved.json`; one mismatch blocks all
media and fails the job. Visual, API, smoke and component checks show results only. Withdrawing a
file stops publication but **does not remove it from Git history**.

## Security and sanitization

The repository is public, so everything CI uploads is treated as public.

| Output | Uploaded from CI | Reason |
| --- | --- | --- |
| HTML report page | Yes, if it passes the secret checks | Text; also published to GitHub Pages |
| JUnit XML, run log, error details | Yes, redacted | Text can be searched |
| Screenshots and videos | No | Their contents cannot be checked automatically |
| Traces and report attachments | No | They hold screen images, page content and sessions |

- [`sanitize-artifacts.js`](.github/scripts/sanitize-artifacts.js) copies allowed files, redacts
  passwords, cookies and tokens, and leaves the originals untouched. If it fails, nothing is
  uploaded.
- Passwords are typed with `fillSecret`, because `locator.fill` records the value in the report.
- Browser tests hide the demo's printed credentials and blur the signed-in person, dashboard posts
  and list rows that are not the framework's own records, including in the background administrator
  sign-in. The visual test is the exception: it shows the credentials box, because its baseline
  includes it.
- `npm run test:security` checks the publishing rules with made-up secrets, and `npm run test:privacy`
  checks the blurring in all three browsers against a local stand-in page.

> **Local output is not redacted.** Traces, error snapshots and reports on your machine can contain
> passwords and session data. Do not share them when using real accounts.

Redaction recognises known kinds of secret only. Test names and failure messages can still quote
data from the shared demo, and blurring reduces what a recording shows without proving it is safe.

## Project structure

```
.github/
  scripts/            Sanitizer, Pages and gallery builders, and their tests
  workflows/          playwright.yml
config/               Environment variables and browser projects
gallery/              Approved screenshots, videos, posters and approved.json
scripts/              Global setup and teardown
src/
  api/                API client and endpoint classes
  components/         Shared UI components
  constants/          Routes and constants
  factories/          Test data builders
  fixtures/           Playwright fixtures
  helpers/            Authentication
  pages/              Page objects
  services/           Test data creation and cleanup
  types/              TypeScript interfaces
  utils/              Evidence, recording privacy, logging, dates, secret typing
test-data/            Login cases
tests/
  api/                API tests
  e2e/                UI workflows by area
  smoke/              Smoke tests
  visual/             Visual test and baselines
safety/               Recording privacy tests, with their own configuration
playwright.config.ts
Dockerfile
```

## Known limitations

- **Shared public demo.** Other people change its data, branding, language, date format and
  password at any time, and it can be slow or reset. Any of these can fail a run.
- **Slow page loads.** A page can stay blank until navigation times out; this has been seen in
  WebKit. CI retries a failed test twice, and reports one that then passes as flaky.
- **Selectors** rely on OrangeHRM's CSS classes and visible English text; it has no test IDs.
- **Leave tests** need a configured leave type and a leave period that covers today. Working days
  are assumed to be Monday to Friday, minus holidays.
- **Test data.** A run killed part-way can leave records behind; their last names start with `Qa`.
- **Visual baselines** exist for Chromium on Windows and Linux, not macOS.
- **Gallery media** is a reviewed snapshot that changes only when someone approves new files. Videos
  are WebM, which some older browsers and devices cannot play.
- **Not covered:** the Recruitment, Time, Performance, Claim, Buzz and Maintenance modules.
